import { websiteContactMessageSchema, websiteContactTopics } from '@canadian-plans/contracts';
import type { EmailAdapter, SenderIdentity } from '@canadian-plans/adapters';
import { leads, outboxJobs, withTenantTx, type TenantTransaction } from '@canadian-plans/db';
import {
  JobHandlerError,
  type EmailDeliveryRecorder,
  type EmailEligibilityChecker,
  type JobHandler,
} from '@canadian-plans/jobs';
import { and, eq, isNull } from 'drizzle-orm';
import { z } from 'zod';
import { customerEmailEnvironmentFromEnv } from './senders.js';

export const WEBSITE_CONTACT_JOB_TYPE = 'website_contact_email';
const envelope = z.object({ schemaVersion: z.literal(1), payload: websiteContactMessageSchema });
const jobPayload = z.object({ leadId: z.uuid() }).strict();
const visitorIdentity = z.object({
  fullName: z.string().trim().min(1).max(160),
  email: z.email().max(254),
});
const senderSchema = z.object({ fromName: z.string().min(1), fromAddress: z.email() });
const inboxesSchema = z.record(z.uuid(), z.email());

export function websiteContactInbox(workspaceId: string, env: NodeJS.ProcessEnv = process.env) {
  const customerEmail = customerEmailEnvironmentFromEnv(env);
  const sender = senderSchema.safeParse({
    fromName: env.RESEND_FROM_NAME?.trim(),
    fromAddress: env.RESEND_FROM_EMAIL?.trim(),
  });
  if (!customerEmail.providerReady || !sender.success || !env.WEBSITE_CONTACT_INBOXES) return;
  try {
    const config = inboxesSchema.safeParse(JSON.parse(env.WEBSITE_CONTACT_INBOXES));
    const address = config.success ? config.data[workspaceId] : undefined;
    if (address)
      return { address, sender: sender.data, contactHash: customerEmail.contactHash(address) };
  } catch {
    return;
  }
}

export function isWebsiteContactMessage(
  leadType: string,
  form: { payload: Record<string, unknown> } | undefined,
) {
  return leadType === 'contact_message' && form?.payload.kind === 'website_contact';
}

export function validWebsiteContactMessage(form: unknown, contact: unknown): boolean {
  return envelope.safeParse(form).success && visitorIdentity.safeParse(contact).success;
}

export async function queueWebsiteContactEmail(
  tx: TenantTransaction,
  workspaceId: string,
  leadId: string,
) {
  await tx
    .insert(outboxJobs)
    .values({
      workspaceId,
      jobType: WEBSITE_CONTACT_JOB_TYPE,
      dedupeKey: leadId,
      payload: { leadId },
    })
    .onConflictDoNothing({
      target: [outboxJobs.workspaceId, outboxJobs.jobType, outboxJobs.dedupeKey],
    });
}

function escapeText(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function readLead(workspaceId: string, actorId: string, leadId: string) {
  return withTenantTx({ workspaceId, actorId }, async (tx) => {
    const [lead] = await tx
      .select({ fullName: leads.fullName, email: leads.email, form: leads.payload })
      .from(leads)
      .where(
        and(
          eq(leads.workspaceId, workspaceId),
          eq(leads.id, leadId),
          eq(leads.leadType, 'contact_message'),
          eq(leads.status, 'submitted'),
          isNull(leads.customerDataRestrictedAt),
          isNull(leads.deletedAt),
        ),
      )
      .limit(1);
    return lead;
  });
}

export function createWebsiteContactEmailHandler(options: {
  email: EmailAdapter;
  delivery?: EmailDeliveryRecorder;
  eligibility: Pick<EmailEligibilityChecker, 'checkTransactional'>;
  env: NodeJS.ProcessEnv;
  readContact?: typeof readLead;
}): JobHandler {
  return async (job) => {
    const payload = jobPayload.safeParse(job.payload);
    const actor = z.uuid().safeParse(job.actorId);
    if (job.payloadVersion !== 1 || !payload.success || !actor.success)
      throw new JobHandlerError('invalid_job_payload', false);
    const inbox = websiteContactInbox(job.workspaceId, options.env);
    if (!inbox) throw new JobHandlerError('provider_not_configured', false);
    const lead = await (options.readContact ?? readLead)(
      job.workspaceId,
      actor.data,
      payload.data.leadId,
    );
    if (!lead) return { status: 'completed', providerId: 'skipped:contact_unavailable' };
    const contact = visitorIdentity.safeParse(lead);
    const form = envelope.safeParse(lead.form);
    if (!contact.success || !form.success) throw new JobHandlerError('invalid_job_payload', false);
    const { topic, reference, message } = form.data.payload;
    const sender: SenderIdentity = { ...inbox.sender, replyToAddress: contact.data.email };
    const text = [
      `Name: ${contact.data.fullName}`,
      `Email: ${contact.data.email}`,
      `Topic: ${websiteContactTopics[topic]}`,
      ...(reference ? [`Request reference: ${reference}`] : []),
      '',
      message,
    ].join('\n');
    const identity = {
      workspaceId: job.workspaceId,
      actorId: actor.data,
      messageId: job.messageId,
    };
    const check = await options.eligibility.checkTransactional({
      ...identity,
      contactHash: inbox.contactHash,
    });
    if (!check.eligible) throw new JobHandlerError('contact_mailbox_suppressed', false);
    await options.delivery?.prepare({
      ...identity,
      contactHash: inbox.contactHash,
      template: 'website_contact',
      messageClass: 'transactional',
    });
    const result = await options.email.send({
      workspaceId: job.workspaceId,
      messageId: job.messageId,
      template: 'website_contact',
      toAddress: inbox.address,
      sender,
      rendered: {
        subject: `Canadian Plans website message: ${websiteContactTopics[topic]}`,
        text,
        html: `<p>${escapeText(text).replace(/\r?\n/g, '<br>')}</p>`,
      },
    });
    await options.delivery?.recordResult({ ...identity, result });
    if (result.status === 'refused') throw new JobHandlerError(result.errorCode, true);
    return result.status === 'delivered'
      ? { status: 'completed', providerId: result.providerId }
      : { status: 'uncertain', errorCode: 'provider_uncertain' };
  };
}
