import type { EmailAdapter } from '@canadian-plans/adapters';
import type { ClaimedJob } from '@canadian-plans/jobs';
import { describe, expect, it, vi } from 'vitest';
import { createWebsiteContactEmailHandler, validWebsiteContactMessage } from './website-contact.js';

const workspaceId = '10000000-0000-4000-8000-000000000001';
const leadId = '20000000-0000-4000-8000-000000000001';
const actorId = '30000000-0000-4000-8000-000000000001';
const contact = { fullName: 'Example Visitor', email: 'visitor@example.test' };
const form = {
  schemaVersion: 1,
  payload: {
    kind: 'website_contact',
    topic: 'sim',
    reference: 'CP-123',
    message: 'Can I use <my phone>?',
  },
};
const job: ClaimedJob = {
  id: leadId,
  workspaceId,
  jobType: 'website_contact_email',
  messageId: leadId,
  payloadVersion: 1,
  payload: { leadId },
  attempts: 1,
  leaseOwnerId: 'test',
  actorId,
};
const env = {
  EMAIL_PROVIDER: 'fake',
  NODE_ENV: 'test',
  EMAIL_CONTACT_HASH_SECRET: 'test-secret-at-least-16',
  RESEND_FROM_EMAIL: 'support@example.test',
  RESEND_FROM_NAME: 'Canadian Plans',
  WEBSITE_CONTACT_INBOXES: JSON.stringify({ [workspaceId]: 'inbox@example.test' }),
};

function handler() {
  const send = vi
    .fn<EmailAdapter['send']>()
    .mockResolvedValue({ status: 'delivered', providerId: 'test-id' });
  const readContact = vi.fn().mockResolvedValue({ ...contact, form });
  const run = createWebsiteContactEmailHandler({
    email: { send },
    readContact,
    env,
    eligibility: { checkTransactional: async () => ({ eligible: true }) },
  });
  return { run, send, readContact };
}

describe('website contact inbox', () => {
  it('uses the configured inbox, includes the enquiry and sets Reply-To to the visitor', async () => {
    const { run, send, readContact } = handler();
    await expect(run(job)).resolves.toEqual({ status: 'completed', providerId: 'test-id' });
    expect(readContact).toHaveBeenCalledWith(workspaceId, actorId, leadId);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        toAddress: 'inbox@example.test',
        messageId: job.messageId,
        sender: {
          fromName: 'Canadian Plans',
          fromAddress: 'support@example.test',
          replyToAddress: contact.email,
        },
        rendered: expect.objectContaining({
          text: expect.stringContaining('Request reference: CP-123\n\nCan I use <my phone>?'),
          html: expect.stringContaining('Can I use &lt;my phone&gt;?'),
        }),
      }),
    );
  });

  it('fails closed for another workspace and skips an erased enquiry', async () => {
    const { run, send, readContact } = handler();
    await expect(run({ ...job, workspaceId: leadId })).rejects.toThrow('provider_not_configured');
    expect(readContact).not.toHaveBeenCalled();
    readContact.mockResolvedValueOnce(undefined);
    await expect(run(job)).resolves.toEqual({
      status: 'completed',
      providerId: 'skipped:contact_unavailable',
    });
    expect(send).not.toHaveBeenCalled();
  });

  it('refuses unrecognised topics and browser-selected recipients', () => {
    expect(validWebsiteContactMessage(form, contact)).toBe(true);
    expect(
      validWebsiteContactMessage(
        { ...form, payload: { ...form.payload, to: 'other@example.test' } },
        contact,
      ),
    ).toBe(false);
    expect(
      validWebsiteContactMessage(
        { ...form, payload: { ...form.payload, topic: 'unknown' } },
        contact,
      ),
    ).toBe(false);
  });
});
