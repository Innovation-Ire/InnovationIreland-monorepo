# Innovation Ireland portal

The [account portal](../portal/) runs separately from the public site, start-a-community form and gallery. **Turas is the only seeded event.** Support us and Join us remain in the public navigation. Donations stay public. With `PUBLIC_PORTAL_ENABLED=true`, the main site shows My account and Open Turas, and Join us takes visitors to the portal. Keep this flag off until the portal is deployed and tested. The public Join page then explains that registration will open later and rejects anonymous submissions. Keep private details out of the public events JSON.

The shared sign-in, email, account and privacy screens use the [Innovation Ireland design](https://app.paper.design/file/01MA9ZWVAZ9HVGSRJR50DNWYKG/Pf7) and [public site styles](../src/app.css). The Turas application and event pages use the [Turas New kit in Paper](https://app.paper.design/file/01M9VCVEG8VBG5ZC936W6NHCGS/Pd7), including the wordmark, screen prints, diskette and track photography. Fonts and artwork are served locally. The planned Easter 2027 details and three proposed tracks come from that design and need confirmation before launch.

## One account, separate applications

| Route on `portal.innovationireland.org` | Access |
| --- | --- |
| `/` | Shared sign-in and account dashboard with community registration, event applications, sign-in methods and account ID. |
| `/join` | A verified member registers interest, edits their details or withdraws. A valid community chosen on the public site survives sign-in. |
| `/events/turas/apply` | Verified members submit their name and account email. Extra questions are optional for organisers and initially empty. |
| `/events/turas` | Pending and accepted applicants see the details. Only accepted participants can submit a project while submissions are open on the configured day. |
| `/admin` | Owners and admins use an authenticator to access events, applications, projects, community interest, accounts and staff activity. |

Direct links return to the requested event after GitHub, Google or email sign-in. A signed-in visitor without an application goes to the form. Declined applicants see the decision on My account and lose access to the event. [The database queries](../portal/src/lib/server/submissions.ts) join the session user to the exact event slug. Each new event requires its own application and uses the Innovation Ireland theme by default.

### Future Turas domain

`hackturas.ie` is planned. The default Terraform plan creates no zone, certificate or mapping for it and does not register a domain. Both sites will use the same portal account. A future visit to `https://hackturas.ie/` will redirect to `https://portal.innovationireland.org/events/turas`. [API Gateway](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-custom-domain-names.html) supplies the domain name and the web Lambda returns a fixed redirect for GET or HEAD. It drops the query string and rejects other routes and methods. [Better Auth cookies](https://www.better-auth.com/docs/concepts/cookies) and provider callbacks stay on the portal hostname.

After registration, set `enable_turas_domain = true`. If an authoritative Route 53 zone exists in the same AWS account, supply `turas_zone_id`. Otherwise bootstrap the new zone with `terraform -chdir=infra apply -target=aws_route53_zone.turas`, read `terraform -chdir=infra output turas_name_servers` and delegate at the registrar. Confirm the nameservers before applying the full plan. A new [Route 53 zone](https://aws.amazon.com/route53/pricing/) adds $0.50 per month plus traffic and separate domain registration. The second entry point uses the same API, function and database.

## What works

- Participants sign in with GitHub, Google or a six-digit email code. Codes expire in five minutes. A participant signs in with their existing method and explicitly connects another provider within 15 minutes. Matching emails alone never merge accounts.
- Each member has one current community request. The form collects first name, age (10–25), county and community, including an option for people with no group nearby. Under-16s must confirm a parent or guardian knows. Changing the group returns the request to pending. Withdrawing leaves the account and event applications intact.
- One verified member can apply once per event. Staff can set up to five questions, each with a required answer of up to 500 characters. The application stores a copy of the questions with the answers. Applicants see decisions when they next open their account.
- Accepted applicants submit a title, description and GitHub URL. [PostgreSQL](../portal/migrations/005-event-controls.sql) checks the participant, acceptance, event day, manual switch and cutoff when it writes the record. The receipt links to GitHub. Organisers need separate GitHub access for private repositories. A URL points to a live repository and does not freeze its contents at the deadline.
- The portal sends sign-in codes through SES. Community follow-up and decision emails are manual. Team memberships, judging and public project publication are outside the current portal.

## Admin panel

1. Deploy with `owner_user_ids` empty. Sign in at `https://portal.innovationireland.org` and expand **Account ID** under **Sign-in methods**. Verify the account belongs to the intended owner. Put the exact ID in `owner_user_ids = ["YOUR_ACCOUNT_ID"]` in the ignored `infra/terraform.tfvars` and run the Terraform plan and apply again. For local development, set `PORTAL_OWNER_IDS` to comma-separated IDs and restart. An email address cannot grant access.
2. Open **My account → Admin panel** within 15 minutes of signing in. Scan the locally generated QR code in an authenticator app and enter the six-digit code. Setup expires in ten minutes. Each code works once. **Lock panel** returns to the member dashboard. The panel locks automatically after 30 minutes. Signing out ends the whole session.
3. Use **Accounts** to search for a verified member. An owner confirms the email address to grant admin access. The new admin signs in again and sets up an authenticator. Owners can remove staff access, reset another organiser’s authenticator after checking their identity, and permanently delete a member account. Deletion also removes that member’s event applications, projects and community request. Staff cannot review their own applications or change their own access.
4. Configure a second trusted owner for recovery. If all authenticators are lost, add a verified recovery account ID through Terraform. Sign in with that account, enrol an authenticator and reset the affected owner from **Accounts**. Remove the temporary owner from Terraform afterwards. Owner access is configured in Terraform and delegated admin access is managed in the panel.

All admins can access all events and community registrations. Grant this role only to trusted organisers. They can revoke member sessions, suspend and restore members, and review linked sign-in providers. **Activity** records staff actions with account IDs, times and applicable event slugs. Staff never need access to the Better Auth dashboard, Terraform state or AWS console.

Use **Community interest** to filter pending requests, contact the member through the email link and mark the request contacted, joined or closed. The status appears on the member’s dashboard. Changing a status does not send an email.

## AWS Ireland

[Terraform](../infra/) runs the portal in `eu-west-1`. Route 53 and ACM serve the portal hostname through an API Gateway HTTP API. The web Lambda runs SvelteKit and Better Auth on Node 24 Arm. It sends sign-in messages through SES. The database is encrypted Aurora PostgreSQL Serverless v2 with seven days of backups and deletion protection. There is one writer and no standby reader.

[Neon's open-source services](https://github.com/neondatabase/neon/blob/main/docs/docker.md) can run on EC2 or ECS. That would make the team responsible for operating the compute, pageserver, replicated log storage and recovery. Aurora keeps the managed database in the AWS account that owns the credits. The [RDS Data API](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/data-api.html) gives the Lambda functions an IAM-authorised HTTPS connection. No public database port, NAT gateway, connection proxy or upload bucket is needed.

The public Lambda uses the member database login. API Gateway routes `/admin` and its subpaths to a separate Lambda with its own IAM role and database login. The staff function shares the session signing secret but has no access to OAuth secrets, SES or the migration credentials. The [server hook](../portal/src/hooks.server.ts) checks the verified account, role, active session and authenticator status on staff requests. Only the private migration Lambda handles schema changes, seed data and database roles. The five stored secrets cover the primary database login, two application logins, signing key and OAuth configuration.

## Capacity

The target is 50 concurrent participants on ordinary days and 700 already signed in at a hackathon. There is no background polling. Reading a page or writing code on GitHub produces no portal requests until someone interacts with the portal.

- The writer stays online at **0.5–8 Aurora capacity units (ACUs)**. Aurora scales with database load. Set `event_mode = true` to start at 2 ACUs before a planned rush. The ceiling stays at 8 in either mode. A higher starting capacity can [improve scaling speed](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/aurora-serverless-v2.setting-capacity.html).
- [Lambda scales on demand](https://docs.aws.amazon.com/lambda/latest/dg/scaling-behavior.html). There are no paid idle web workers. Individual requests can still start a new Lambda environment. Each environment caches the signing and OAuth settings it fetches from Secrets Manager.
- [API Gateway throttles](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api-throttling.html) target 200 dynamic requests per second with a burst of 2,100. Static assets have a separate 1,000 per second and 4,000 burst target. These controls sit below the shared AWS account limits.
- At one action per person every 30 seconds, 700 people generate about 23 actions per second. Clicking Submit generates a POST followed by a GET. A simultaneous rush of 700 submissions and their receipts produces 1,400 requests. The local test counted five Data API calls per account visit, three per event page and four per submission, or about 4,900 calls for 700 submissions and their receipts. Session refreshes and sign-in add work.

Production capacity depends on AWS quotas, database workload, other functions in the account and cold starts. No ACU value guarantees a participant count. The single writer saves money but leaves an interruption while AWS recovers a failed instance.

## Monthly estimate

Budget **€53 for a normal month and €64–77 for a month with a two-day event** before credits and tax. These are models for a 30-day month with 50 people able to use the portal at once and staggered logins. The [ECB reference rate](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html) on 22 December 2026 was $1.0690 per euro. AWS billing rates can differ. The estimate uses Ireland prices and assumes no free allowances.

| Service | Monthly assumption | USD |
| --- | --- | ---: |
| [Aurora compute](https://aws.amazon.com/rds/aurora/pricing/) | 720 hours × 0.5 ACU × $0.14 | 50.40 |
| [Aurora storage, I/O and Data API](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/eu-west-1/index.json) | 10 GB × $0.11, 1 million I/Os × $0.22 per million, 300,000 metered Data API units × $0.373 per million | 1.43 |
| [Secrets Manager](https://aws.amazon.com/secrets-manager/pricing/) | Five secrets × $0.40 and an allowance of 310,000 reads at $0.05 per 10,000, including Data API lookups | 3.55 |
| [Route 53](https://aws.amazon.com/route53/pricing/) | One delegated public zone | 0.50 |
| [Lambda](https://aws.amazon.com/lambda/pricing/) and [HTTP API](https://aws.amazon.com/api-gateway/pricing/) | 100,000 requests, 512 MB Arm, 250 ms average | 0.30 |
| [SES](https://aws.amazon.com/ses/pricing/) | 2,000 one-recipient messages | 0.20 |
| [CloudWatch](https://aws.amazon.com/cloudwatch/pricing/) | 0.1 GB log ingestion | 0.06 |
| **Normal month** | **Total before credits** | **56.44** |

The normal month assumes Aurora stays near its minimum and handles 100,000 web requests including assets. The event month doubles web requests, email, log volume, I/O and Data API units and allows 610,000 secret reads. It uses 28 days at 0.5 ACU and 48 hours averaging 2–4 ACUs. That gives **$68.90–82.34**. If the event sustains 8 ACUs for all 48 hours the same model gives **$109.22**. If ordinary traffic keeps the writer at 1 ACU for the entire month the normal estimate rises to **$106.84**. Each extra ACU-hour adds $0.14.

Eleven normal months, one month with a two-day Turas event and five extra days of baseline compute come to approximately **€653–666 per year**. This assumes one hackathon and no second domain. Additional transfer, DNS lookups, backup overages, log storage, extra secret lookups and existing public hosting can change the total. Check [credit eligibility and expiry](https://aws.amazon.com/awscredits/) in the intended account. The €1,000 could cover that first year if available for these charges throughout the year.

Set `TF_VAR_budget_email` to enable [AWS Budgets notifications](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/). The optional [budget](../infra/budget.tf) covers the **whole account** before credits and refunds. The default $100 monthly budget alerts above $80 actual or $100 forecast. Set `monthly_budget_usd` to adjust it for other workloads. It does not cap spending. A writer held at 8 ACUs for 30 days would cost $806.40 in compute alone.

## Verify locally

Use Node 24, npm, PostgreSQL server tools on PATH and Terraform 1.11 or newer. From the repository root run

```sh
npm --prefix portal ci
npm --prefix portal run check
npm --prefix portal test
PORTAL_EVENT_TEST=1 npm --prefix portal test
terraform -chdir=infra init
terraform -chdir=infra fmt -check -recursive
terraform -chdir=infra validate
terraform -chdir=infra test
```

The test builds both Lambda packages and runs migrations repeatedly against temporary PostgreSQL with local AWS and OAuth test doubles. It checks return links, the planned domain, community registration, guardian confirmation, per-user and per-event access, cookies, CSRF, authenticator replay, locked sessions, account controls, explicit linking, SQL permissions, application questions, review, the manual switch, cutoffs, corrections and simultaneous duplicates. After staggered sign-ins, 50 participants by default or 700 in the event test use one simulated venue IP for account and event reads, submissions and personalised receipts. Terraform tests use mocked AWS plans and local zip archives. Live AWS capacity still needs a staging rehearsal.

For interactive development, copy [portal/.env.example](../portal/.env.example) to `portal/.env`. Use a dedicated local database, generate an independent signing secret with `openssl rand -hex 32`, and set the exact localhost origin. Run `npm --prefix portal run migrate` then `npm --prefix portal run dev`. Interactive email sign-in uses real SES with your local AWS profile. The automated test sends no real mail.

## First deployment

1. Confirm the AWS account that holds the credits. Set `AWS_PROFILE` and `AWS_REGION=eu-west-1`. Verify with `aws sts get-caller-identity`. Set `TF_VAR_account_id` to the intended 12-digit ID independently. Terraform rejects other accounts. Protect the local state and back it up, or configure a private encrypted remote backend with locking before sharing deployment duties.
2. Run `npm --prefix portal run build` before planning each release. Terraform archives the two build directories. Run `terraform -chdir=infra init`.
3. If the parent DNS is external, bootstrap just the delegated subdomain with `terraform -chdir=infra apply -target=aws_route53_zone.portal`. Read `terraform -chdir=infra output name_servers`. Add those NS values for **portal only** at the parent DNS provider. Check `dig +short NS portal.innovationireland.org` before the full deployment. Keep the parent nameservers and public site untouched. If an authoritative Route 53 zone already exists in this account, set `zone_id` in the ignored `infra/terraform.tfvars` instead and skip delegation.
4. Register the sign-in apps using the callbacks below. Supply the four fields of [var.oauth](../infra/variables.tf) as a JSON object in `TF_VAR_oauth` from your secret manager. Keep them out of source, shell history, saved plans and tfvars files. Terraform passes the ephemeral input to a write-only Secrets Manager field. Increase `oauth_revision` when changing credentials and provide both providers again. Without credentials the first deployment only shows email sign-in.
5. Run `terraform -chdir=infra plan`, review the account and changes, then `terraform -chdir=infra apply`. The migration creates Turas with applications open, no questions or cutoff, no event day and project submissions disabled. The main site flag controls links only. It does not prevent visitors who know the portal URL from accessing it.
6. Verify SES DKIM and request [production access](https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html) for Ireland. The sandbox restricts recipients and permits 200 messages per 24 hours. Test the actual quota and delivery to school addresses before opening applications.
7. [Set up the first owner](#admin-panel) and use **Events** to check application availability, confirm the event details and set the real hackathon day. Test all three login methods, community registration and a project receipt using authorised test accounts on a pilot event. Rehearse restoring a backup. Before inviting minors, complete the [Irish DPC child-centred assessment](https://www.dataprotection.ie/en/dpc-guidance/blogs/the-children-fundamentals), confirm lawful basis, guardian handling, retention and deletion, and review the [portal notice](../portal/src/routes/privacy/+page.svelte).
8. Check `terraform -chdir=infra output turas_url`, `terraform -chdir=infra output admin_url` and the public site's [portal URL](../src/lib/data/site.ts). Set `PUBLIC_PORTAL_ENABLED=true` on the main site and redeploy it. This step does not depend on the future Turas domain.

| Provider | Callback URL |
| --- | --- |
| [GitHub](https://better-auth.com/docs/authentication/github) | `https://portal.innovationireland.org/api/auth/callback/github` |
| [Google](https://better-auth.com/docs/authentication/google) | `https://portal.innovationireland.org/api/auth/callback/google` |

For development, register separate apps with the same paths under `http://localhost:5173`. Use identity and email scopes only. The OAuth credentials use `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

You can leave Terraform’s `events` empty. Optional event seeds support a name, applicant information and two RFC 3339 deadlines. Saving the event in the panel gives the panel control of its settings on future deployments. Removing a seed preserves the record. Never reuse a slug for another event.

## Operating a hackathon

1. In **Admin panel → Events**, choose Turas, set its day and optional cutoff, edit the information and application questions, then save. All panel times use **Europe/Dublin**. Accept applications controls only the application form. Close applications with the checkbox or a deadline.
2. In **Applications**, accept or decline pending applications. Reopen an application to reconsider it. A pending applicant sees the private event page. Declining removes access. Only accepted participants can submit.
3. On the configured day, click **Open submissions**. The switch is unavailable before that day and after the cutoff. Changing the event day or project cutoff resets it. **Close submissions** takes effect immediately, including for previously opened forms. Access ends at the earlier of the cutoff or Irish midnight. Terraform’s `event_mode` only raises the database capacity floor.
4. In **Projects**, open the submitted GitHub links. During the window, **Allow one replacement** lets a participant correct a submission. The original stays on record until the replacement succeeds. **Cancel replacement** locks the original again. Participants can still view their receipt after submissions close.

Before opening applications, check the target account's [Lambda concurrency](https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html), [shared API Gateway quota](https://docs.aws.amazon.com/apigateway/latest/developerguide/limits.html) and [SES limits](https://docs.aws.amazon.com/ses/latest/dg/manage-sending-quotas.html) in Ireland.

```sh
aws lambda get-account-settings --region eu-west-1 --query AccountLimit
aws apigateway get-account --region eu-west-1 --query throttleSettings
aws sesv2 get-account --region eu-west-1 --query '[ProductionAccessEnabled,SendingEnabled,SendQuota]'
```

Allow headroom above 700 unreserved Lambda executions for a simultaneous submission burst and confirm other workloads leave it available. A new account can start below the standard regional quota. Stage sign-ins over time. One IP can request 300 email codes per five minutes and any address is limited to three. Every email sign-in still depends on SES capacity.

Rehearse on an isolated pilot event with authorised test accounts. Start with 50 signed-in participants, then increase to 700, checking that every successful submission has exactly one matching receipt. Watch API Gateway 4xx and 5xx responses, p95 latency, Lambda throttles and concurrency, and Aurora `ServerlessDatabaseCapacity`, `ACUUtilization` and `DatabaseConnections`. If delays occur during the ramp, set `event_mode = true` and apply ahead of the event. Set it back to `false` and apply afterwards. Review any pending engine upgrades before applying. Compare actual ACU-hours and request counts with the estimate.
