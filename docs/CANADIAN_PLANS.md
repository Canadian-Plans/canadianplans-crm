# Canadian Plans CRM: state of this repository

Written 2026-11-12, when the repository was created, and updated
2026-11-19, 2026-12-13 and 2026-12-26, when it was brought up to date with the GT Sales
CRM. Keep it current.

## Where this came from

This is a copy of the GT Sales CRM (`GT-Sales/crm`, `main` at `fadda10`, PR 52),
made on 2026-11-12 at the owner's request, with a fresh git history. The GT
Sales CRM was itself copied from the Canadian Plans platform
(`Canadian-Plans/canadianplans-web-app`) on 2026-10-25 and then grew the CRM
features: leads inbox and board, properties, saved views, plans, order tools,
customer email, order tracking, automations, reports, the AI assistant and
backups.

The two repositories are now separate. A fix made in one does not reach the
other unless someone carries it across.

## What was changed in the copy

| Change                                                                                                 | Where                                                                                           |
| ------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Package scope `@gt-sales/*` became `@canadian-plans/*`; the root package is `canadian-plans-crm`.      | Every `package.json`, import and the lockfile                                                   |
| The product name "GT Sales CRM" became "Canadian Plans CRM".                                           | Admin title, sidebar, sign-in pages, owner alert subjects, the OpenAPI title                    |
| Site keys start with `cpsk_` and draft grants with `cpdg_` (were `gtsk_`, `gtdg_`).                    | `apps/backend/src/website/credential.ts`, `apps/backend/src/leads/token.ts`                     |
| Internal labels that carried `gt-sales` (key-derivation labels, the theme's storage key, temp folders) | `apps/backend/src/crypto/cipher.ts`, `src/tracking/secrets.ts`, `src/ai/`, `jobs/`, the admin   |
| Test database names are `canadian_plans_crm_*`.                                                        | `.github/workflows/ci.yml`, `apps/admin/playwright.leads.config.ts`, the backup rehearsal test  |
| The backup workflows' deployment is `canadian-plans`.                                                  | `.github/workflows/backup*.yml`                                                                 |
| The SIM order's delivery letter link (it opened a page on getcanadasim.com) was removed.               | `packages/contracts/src/lead-types.ts`; the admin button hides itself when a type has no letter |

The key-derivation labels changed, so nothing sealed or signed by a GT Sales
deployment can be read here. That is intended: this deployment starts with an
empty database.

## What was removed

GT Sales' own data moves, which have no use on an empty database:

- `packages/db/sql/` (the CanadaWide and Get Canada Sim import scripts; only
  `website-plan-fields.sql` was brought later) and
  their three integration tests;
- `docs/RUNBOOKS/legacy-import.md`, `docs/RUNBOOKS/intake-fallback.md`, and the
  paste files `gcs-switch-day.sql`, `gcs-nightly-sync.sql`,
  `canadawide-intake-fallback.sql` and `close-canadawide-lead-inserts.sql`;
- `docs/GCS_ADMIN_INVENTORY.md`.

Inherited documents still link to some of these; those links are dead.

## What was kept as it is

- **Every migration** (`packages/db/drizzle/0000` onwards), unedited. The
  steps written for GT Sales check for its site slugs or legacy tables and do
  nothing on a fresh database. Apply them all with the migrator
  (`pnpm --filter @canadian-plans/db db:migrate`).
- **The lead types** (`sim_order`, `internet`, `mobility`,
  `partner_application`, `contact_message`) with their fields and stages,
  first modelled on Get Canada Sim's and CanadaWide's forms.
- **The synthetic seed** (`packages/db/src/seed.ts`) and test fixtures, which
  still use the made-up sites `getcanadasim` and `canadawide`. They are test
  data only; the seed refuses hosted databases.
- **docs/HANDOFF.md and docs/PLAN.md**: the design record. Their live
  systems, ids, owner steps and dates are GT Sales'.

## Brought up to date with GT Sales (2026-11-19)

Everything GT Sales merged after `fadda10`, up to `b1d59bb` (PRs 53 to 70),
was carried across with the same renaming as the copy: GT Sales at `fadda10`
and at `b1d59bb` were renamed, and the difference between the two applied to
this repository as a three-way merge, so the changes made here since the copy
were kept. What came across:

- **Admin and leads:** plain-language error messages, the top loading bar, one
  loading screen per page, the leads toolbar with stage and assignee changed
  in place and bulk archive, the lead page and side panel redesign, a shorter
  dashboard, the source report opened from the dashboard (the Reports page is
  gone), board columns that fill the window.
- **Mail:** the lead's Mail tab (every mail sent to the customer, and writing
  one), the site's Mail page as conversations with Ask AI drafts, messages
  written in the CRM sent as a plain letter, and customer replies landing on
  the lead (`EMAIL_INBOUND_*`, docs/ENV.md).
- **Analytics:** a site's website traffic read from Umami (`UMAMI_API_URL`,
  `UMAMI_API_KEY`, `UMAMI_WORKSPACE_WEBSITES`).
- **Ask AI:** the Gateway host pinning (`AI_GATEWAY_PROVIDERS`), the CRM
  how-to guide, and the saved chat: a full page at `/w/<site>/chat` with
  stored, private conversations, file attachments, Normal and High effort, and
  Settings → AI usage for the owner (docs/design/ai-chat.md).
- **Reliability and security:** a dead database connection no longer freezes
  the CRM, the backup retries Backblaze errors, a failed query no longer sends
  customer values to the error tracker, a rate-limited mail is retried, a
  closed draft the customer finishes becomes a new order, and Next.js 16.4.6.
- **Clean-up:** code nothing used was removed, including the Amazon SES email
  adapter and its AWS SDK dependency, and the finished plans, specs and
  reviews under `docs/` (except the cutover page below and the two pages it
  rests on).

Brought across the same way on 2026-11-19, from GT Sales PR 71: plain tasks
(a task with no lead, made from the Tasks page) and Ask AI creating a plain
task and moving any task between stages.

Brought across the same way on 2026-11-19, from GT Sales `cdf8288` (five
commits after PR 71, branch `ccr-5ef11664-t12jb7`): the wider Ask AI. New
confirmation cards and wider read tools (what a member sees in the admin, one
money rule, cleaned record text), the safeguards against misuse (a customer's
erasure reaches saved chats, file and chat limits, bounded choices) and the
browser journeys that test them. It brings **migration `0039_ai_chat_erasure`**,
applied on 2026-11-19 (item 7 below). Ask AI as a whole is still switched
off here (item 6), so none of this shows until it is switched on.

Brought across the same way on 2026-11-19, from GT Sales `10c3c66` (branch
`ccr-5ef11664-t12jb7`, after `8889ba5`): the Ask AI chat redesign, the
regrouped sidebar and Settings menus with Settings → Properties renamed
Fields and layouts, the Documents page removed (documents are reviewed on each
lead's page; the admin page, the dashboard tile, the review-queue route and
its client method are gone) and the new task composer (name, due date,
assignee and lead chips) in My tasks, the board columns and the lead page. No
migration.

Kept as they are here: this repository's browser-tab and home-screen icons
(GT Sales' own icons were not brought), the SIM order's removed delivery
letter link, the `sim_order` form's `currentCountry`, and this page.

## Brought up to date with GT Sales (2026-12-13)

Everything GT Sales merged after `cbca61c` (the last change carried across on
2026-11-20, PR 80), up to `357ad59` (PR 147), came across the same way: GT
Sales at both commits renamed, and the difference applied here as a
three-way merge, so the changes made here since (the order's IP address and
country, the website contact inbox, the storefront landing paths) were kept.
What came across:

- **Audit fixes (GT Sales PRs 81 to 116):** one current document per lead and
  type, every storage copy of a deleted document tracked until gone, site keys
  limited to the lead types they may send (Settings → Integrations), an
  order dated by its submission, older restricted drafts erased like new
  ones, safer contact saves, the leads search kept out of URLs, more than 200
  active tasks, Ask AI turn and history fixes, Toronto calendar days in web
  traffic, the split lead and staff modules, and docs/ARCHITECTURE.md.
- **Documents and change requests (PRs 118 to 120):** customers' uploads on
  the lead's Files tab for approval, and a change request's documents
  approved in the same step.
- **Admin (PRs 121, 122, 140, 141):** Sonner toasts, a shorter Ask AI
  composer, Ask AI answer blocks (lead lists, figures, rankings) and lead
  counts by date range, and leads, dashboard and layout improvements.
- **Tracking (PRs 129 to 131):** tourist passports required, one-click
  tracking scoped to one order through an order link, a clear answer when an
  email has no orders, and changes requested from a confirmation link.
- **Hiring (PRs 132 to 138, 145, 146):** job posts and careers applications,
  the application in the record panel and as a full page, a CV preview, the
  rejection email, hiring emails on the Automations page, M4A voice notes, and
  a `hiring` role that opens the Hiring page.
- **Team (PRs 144, 145, 147):** staff invitations by email with a `/join`
  page and a one-time code, owners editing members' roles, and each member
  seeing only the pages their roles can use.
- **Reliability (PR 139):** the backend restarts itself when its database
  link stays frozen (`DB_WATCHDOG`, docs/ENV.md).

Not brought: GT Sales' move of its admin from Vercel to Coolify (PRs 142,
143 and `357ad59`). This admin stays on Vercel.

GT Sales' migrations `0042` to `0056` are **`0044` to `0058` here**, renumbered
after this repository's own `0042` and `0043`: `0044` also keeps `0043`'s
guard on the order's IP address and country, and `0050` (GT Sales' `0048`,
the Get Canada Sim mirror) creates its trigger only where `0041` is applied,
so it does nothing here. All of them are applied (item 7).

## Brought up to date with GT Sales (2026-12-26)

Everything GT Sales merged after `357ad59`, up to `508cfc7` (PRs 162 to 246),
came across the same way. What came across:

- **New look:** the redesigned staff workspace, sign-in, dashboard, Leads and
  Tasks, a darker dark theme, a full-height lead panel with Previous and Next,
  filters by source and received date, and task stages Backlog and In review.
- **Roles:** three roles in use, Owner, Manager and Agent (`leads`). The
  others, Hiring included, are retired: nobody new can be given one, and
  exporting leads is for owners only.
- **Automations:** one readable list of steps instead of the canvas, emails
  written inside the automation, real status changes as a start, the full lead
  in a staff notification, and sending a lead to another app.
- **Central admin** (`/central`): every site's leads, people, email, plans,
  branding, activity and connected apps in one place. Closed to everyone until
  a person is granted access (docs/RUNBOOKS/database.md, "central admin
  authorization").
- **Connected apps:** `/api/v1/apps`, with a revocable `cpak_` key (`gtak_` in
  GT Sales).
- **Site branding**, staff names and photos, sign-in history, optional Google
  sign-in (`NEXT_PUBLIC_GOOGLE_SIGN_IN`) and authenticator codes
  (`STAFF_MFA_REQUIRED`), both off.
- **Plans** in US dollars, US addresses on internet orders, and the shared plan
  reader for websites (docs/RUNBOOKS/website-plans.md).
- **Hidden, by GT Sales' decision:** partner filters, commission figures and a
  plan's commission field.
- **Hiring stages** "Called for interview" and "No show".
- **Reliability and speed:** never sending a database statement before the
  previous one is answered (a patch to `postgres`, `patches/`), idle
  connections kept for 10 minutes, faster lead saves and pages, dependency
  updates, and the restore drill.
- **Backups** copy whole storage buckets and download only new or changed
  files. Here the files are in Cloudflare R2, so only the documents bucket and
  `BACKUP_REQUIRED_BUCKETS` are copied: listing buckets would return the whole
  Cloudflare account's.

Kept as they are here: where an order was placed from (shown in the redesigned
lead page, and left out of the ID that recognises a repeated submission), the
website contact inbox and the backup's project check.

Not brought: the admin's Docker image and disk check, CI's Blacksmith runners
and its `live` release branch, Railway's admin preview, and the scripts and
tests of CanadaWide's move out of its old admin. This admin stays on Vercel and
`main` is still the release.

GT Sales' migrations `0057` to `0077` are **`0059` to `0079` here**. None is
applied yet (item 7).

## The deployment (set up 2026-11-12)

| Part     | Where                                                                                                                                                                                                                                                       |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database | Supabase project `canadianplans` (`ixbhodlvfyxjctpsjibj`, `us-west-2`, org "Canadian Plan", free plan). The old platform's `app` and `drizzle` schemas were dropped first.                                                                                  |
| Backend  | Railway project `canadian-plans-backend`, service `backend` (`39140e07-670e-4529-945d-37764ccfd0c8`), region `sfo`, built from this repository's `main`. Health: `/api/v1/health` on `backend-production-ebbb6.up.railway.app`.                             |
| Admin    | Vercel team `canadian-plans`, project `canadianplans-web-app-admin` (the old admin's project, reconnected to this repository on 2026-11-12; root `apps/admin`, region `sfo1`), at `apex.canadianplans.com`. Its variables were already right and were kept. |
| Email    | Resend domain `canadianplans.com` (verified). The service keeps the Resend variables it already had.                                                                                                                                                        |
| Site     | `canadianplans` (`60942550-3167-41dd-9256-c712cd8a7bc5`), with the seven roles, six permissions and a pending owner invitation.                                                                                                                             |

How it was done, for the next time:

- **Migrations** `0000` to `0033` were applied on 2026-11-12, each file in one
  transaction as `postgres`, with its Drizzle tracker row (`sha256` of the file
  and the journal's `when`), so `db:migrate` continues from here. The session
  could not reach the database port and Supabase does not let `postgres`
  change its own password over SQL, so the files were posted to a temporary,
  key-checked Edge Function (`crm-migrate-once`) that ran them through
  `SUPABASE_DB_URL`. That function now answers 410; delete it in the dashboard.
- **The Railway service was reused**, so the secrets it already held stayed in
  place and were never read: `DATABASE_URL` (the `app_runtime` role, which
  survived the wipe with its password), `CRON_SECRET`, the Resend, storage
  (`R2_*`, still Cloudflare R2), tracking, Turnstile and Sentry variables. Set
  new: `MACHINE_REGISTRY_JSON` (one scheduler, `railway-scheduler`, for the
  site above, its secret a reference to `CRON_SECRET`; no webhooks),
  `JOB_RUNNER_SELECTOR`, `SENSITIVE_FIELDS_KEY`, `SUPABASE_URL`,
  `SUPABASE_ANON_KEY` (the publishable key), `DEPLOYMENT_ENV`.
- Variables of the old platform that this backend does not read are still on
  the service (`SANITY_*`, `CATALOGUE_SYNC_SELECTOR`, `SYNTHETIC_*`,
  `QUOTE_WITHDRAWAL_POLICY`, `ORDER_OPERATIONAL_TRANSITIONS`,
  `SITE_1_STATIC_CATALOGUE_WORKSPACE_ID`, `UMAMI_*`); remove them when
  convenient.

## Plans (loaded 2026-11-12)

The 23 launch plans of the old platform's repository catalogue
(`docs/LAUNCH_PLANS.md` there, confirmed by the owner on 20 October 2026) were
inserted into `app.plans` for the site: 14 internet (one per offer and
province, the province in the name), 3 mobility and 6 `sim_order`, all active,
no payment required, no required documents. Internet and mobile plans that had
no billing period there are `month` here. Review them under Settings → Plans.

Six custom plan properties were added with "Show on website" on, because the
storefront reads them (`canadianplans-web-app`, `apps/site-1/src/lib/offers.ts`):
`custom_product_key`, `custom_regions`, `custom_product_title`,
`custom_best_for`, `custom_features` and `custom_promotion`. Keep the keys;
labels and values can change.

The `sim_order` form also takes `currentCountry` (optional), which the
storefront's pre-arrival form sends.

## Not done yet

1. **Owner's first sign-in**, to confirm the invitation is claimed.
2. **Auth settings** in Supabase (Site URL and redirect URL = the admin's
   address; custom SMTP through Resend for invitations).
3. **The Resend webhook** entry in `MACHINE_REGISTRY_JSON` (none now, so
   delivery and bounce events are not ingested).
4. **Backups**: a Backblaze B2 bucket and key, an `age` recovery key pair, the
   `backup_reader` password and the GitHub Environment `backup-canadian-plans`
   (`docs/RUNBOOKS/backup.md`). **Until then the three scheduled backup
   workflows fail every run**; disable them in the Actions tab if the failure
   mails are unwanted.
5. **A site key** for the storefront (Settings in the admin; scopes
   `leads:write`, `uploads:customer`, `tracking`) and the email settings
   (Settings → Email).
6. **The intake check** (`INTAKE_CHECK_WORKSPACE_ID`) and the AI assistant are
   off.
7. **Migrations `0059` to `0079` (the 2026-12-26 update) are not applied yet.**
   Apply `0059` to `0074` and `0076` to `0079` before this update is merged:
   the new backend saves hiring stages, task stages, the Manager role and US
   dollar plans that the older constraints refuse. Apply `0075` (members with
   the retired Hiring role become Agents) once that backend is live, because
   the older one does not let an Agent open Hiring. Each file goes in with its
   tracker row, in one transaction. `0066` and `0067` serve CanadaWide's old
   admin and change nothing here.
   **Migrations `0044` to `0058` (the 2026-12-13 update) were applied on
   2026-12-13**, `0049` after the deploy, each with its tracker row (58 rows).
   `0000` to `0040`, `0042` and `0043` were applied before that; `0041` is
   skipped. `0034` to `0037` (Ask AI's saved chat,
   its sweep and its effort level), `0038` (plain tasks: a task's lead may be
   empty) and `0039` (`0039_ai_chat_erasure`: a customer's erasure reaches Ask
   AI's saved chats, and the chats of people gone from a site are deleted)
   were applied on 2026-11-19 through the Supabase SQL connection, each with
   its tracker row and checked against the runbook's verify queries. The
   tracker holds 40 rows. `0040_ai_model_settings` (Ask AI's model choice in
   Settings → AI models and the chat) was applied on 2026-11-20 by the owner
   in the SQL editor (41 tracker rows). `0041_getcanadasim_legacy_mirror`
   (GT Sales' copy of Get Canada Sim orders into its old admin) is prepared,
   not applied; here it does nothing, as this database has no Get Canada Sim
   site, and is applied only to keep the migration history aligned.
   `0042_order_submitted_from` (the IP address and country an order was
   placed from, shown on the lead page to staff who see contact details) and
   `0043_restricted_lead_submitted_from` (a restricted lead cannot get them
   back) were applied on 2026-11-30 through the Supabase SQL connection, in one
   transaction with their tracker rows (43 rows), before the backend that
   reads them was deployed. `0041` was left out on purpose: it adds a trigger
   on every lead write for a Get Canada Sim site this database does not have.
   Because the tracker now holds later migrations, `db:migrate` will never
   apply `0041`; apply it by hand if it is ever wanted.
8. **Features that need configuration before they show** (docs/ENV.md): the
   Analytics page (`UMAMI_API_URL`, `UMAMI_API_KEY`, `UMAMI_WORKSPACE_WEBSITES`;
   check the old platform's `UMAMI_*` variables on the Railway service against
   these names before removing them), customer replies (`EMAIL_INBOUND_DOMAIN`,
   `EMAIL_INBOUND_SITES`, `RESEND_INBOUND_WEBHOOK_SECRET`), Ask AI attachments
   (`AI_ATTACHMENT_KINDS`) and High effort (`AI_HIGH_EFFORT_ENABLED`).

## What comes next

1. Finish the list above.
2. Connect the storefront. It stays in `Canadian-Plans/canadianplans-web-app`,
   which becomes a website-only repository. Its forms must be mapped onto this
   product's website API (`docs/HANDOFF.md` §2.6): `POST /website/leads` with a
   lead type, `GET /website/plans`, orders as `order: { planId, quantity }`,
   document uploads and the tracking routes. This product has **no quotes and
   no offer versions**: the storefront sends a plan id and a quantity, never a
   price, and the plan is frozen on the lead at submission.
3. Enter the plans in the admin (Settings → Plans): one plan per offer and
   province, since a plan has one price.
4. Decide whether the lead types fit Canadian Plans' forms as they are or need
   their own fields (`packages/contracts/src/lead-types.ts`,
   `lead-properties.ts`, `apps/backend/src/leads/types.ts`).
5. Send a test order through the storefront and work it in the admin.

`docs/superpowers/phases/phase-7-canadian-plans-cutover.md` was written for the
same move when it was planned as a second deployment of the GT Sales
repository; its decisions list and task breakdown still apply, read with this
page. It is kept here, with the phase README and the merge design it rests on,
though GT Sales removed them; the other pages it names are no longer in the
repository.
