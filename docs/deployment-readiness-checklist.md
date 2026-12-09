# Deployment Readiness Checklist

A reusable checklist to run through before deploying anything (rules, Functions, hosting) to any real Firebase project, staging first, later production. This covers infrastructure readiness. It does not replace the fuller security/cost/restore/functionality verification pass that's still required before any real production deployment, not staging.

## Firestore

- [ ] `firestore.rules` deployed matches what's been tested (`npm run test:rules` clean)
- [ ] `firestore.indexes.json` deployed matches `docs/architecture.md`'s index table
- [ ] Target project's default database exists, region and settings confirmed intentional (production is `europe-west2`, Standard, Native mode, delete protection and PITR both off)

## Cloud Functions

- [ ] All Functions build cleanly (`npm --prefix functions run build`)
- [ ] `dh-functions-runtime` and `dh-account-deletion` service accounts exist in the target project; neither has a user-managed key
- [ ] Both runtime accounts have `Cloud Datastore User`; no project-wide `Editor` role is used by either account
- [ ] `dh-functions-runtime` can access `RECOVERY_CODE_HMAC_SECRET` and `IDENTITY_CODE_HMAC_SECRET`; `dh-account-deletion` can access only `IDENTITY_CODE_HMAC_SECRET`
- [ ] `dh-account-deletion` has only the custom Firebase Authentication permission `firebaseauth.users.delete`; `dh-functions-runtime` has no Firebase Authentication administration permission
- [ ] `RECOVERY_CODE_HMAC_SECRET` and `IDENTITY_CODE_HMAC_SECRET` are configured in Secret Manager for the target project, not taken from local `.secret.local` placeholders
- [ ] App Check confirmed wired in monitoring mode, deliberately not blocking requests for the target environment
- [ ] Rate limits, idempotency, and audit logging confirmed working against a real deployed callable, not only the emulator
- [ ] Every deployed Function uses the service account declared in `functions/src/index.ts`; only after that check, the old default Compute service account has its project-wide `Editor` role and both Recovery Code secret-access grants removed
- [ ] `firebase functions:list --project <alias> --json` shows the runtime limits declared in `functions/src/index.ts`: ordinary callables use a 30-second timeout, five instances and concurrency 40; bulk, deletion and repair callables use two instances and concurrency 5; only `deleteAccount` uses a 60-second timeout and only `exportChat` uses a 120-second timeout
- [ ] `purgeBinnedChatsDaily` is listed as a scheduled function in `europe-west2`, its Cloud Scheduler job exists and is enabled, and the runtime service account can invoke it (the billing guard needed a manual `run.invoker` grant for its own account, so check this one too)
- [ ] The `chats` collection group index on `clearedAt` shows as Ready before the first scheduled run
- [ ] One manual run of the purge on staging deletes only chats that have been in the bin for more than 7 days
- [ ] The `chats` collection group indexes on `campaignId` and `characterId` show as Ready before the first character or campaign deletion, because those jobs query across every account
- [ ] On staging, deleting a character that has a chat closes both people's copies and keeps their messages
- [ ] On staging, deleting an account that has a chat removes the account's own copy and closes the other person's copy

## Observability

- [ ] An enabled, verified notification channel exists in the target project and is attached to every alert policy
- [ ] Function traffic above 300 requests in 10 minutes, any Function 5xx response in 10 minutes, and Firestore reads above 1,000 in 10 minutes each have an enabled alert policy
- [ ] App Check verification log-based metrics (`appcheck-successes`, `appcheck-failures`), the failure alert policy, and the dashboard chart exist in the target project
- [ ] The `rate-limit-rejections` log-based metric filters Cloud Function warning logs whose structured message is exactly `rate-limit-rejected`, with an enabled alert for any rejection in 10 minutes
- [ ] Log-based metrics, alert policies, channels and dashboards are verified separately for each project because Cloud Monitoring configuration does not carry over between projects

## Client configuration

- [ ] Correct `.env.<environment>` file used for the build (`vite build --mode <environment>`)
- [ ] `src/firebase.ts`'s fail-fast config check confirmed to actually catch a missing value before deploying, not just assumed
- [ ] Every client `httpsCallable` integration has a matching deployed Function export and has been exercised against the Functions emulator; compare the client wrapper names with `functions/src/index.ts` before deployment

## Hosting

- [ ] `firebase.json`'s hosting predeploy runs `scripts/buildForDeploy.mjs`; confirm `GCLOUD_PROJECT` selects staging mode only for `dark-heresy-manager-staging` and that each approved production target uses the default production build
- [ ] The hosting predeploy rebuilds `dist` and runs `npm run check:build-inventory`; do not bypass the hook or deploy older local output
- [ ] `firebase.json` hosting headers, SPA rewrite, and predeploy hook still match the intended production behaviour
- [ ] The staging smoke test covers a direct SPA deep link, the service-worker update path, and the deployed Content Security Policy before production deployment

## Tests

- [ ] `tsc -b --noEmit` clean
- [ ] `npm run check:deployment:local` green (safety checks, production build, build inventory, and all four test layers)
- [ ] `npm run test:all` green (client suite, rules emulator, Functions unit, Functions real-emulator, all four layers)

## Credential hygiene

- [ ] No service-account key file present anywhere in what's being deployed, Functions get runtime credentials automatically once deployed, no key file is ever needed for that
- [ ] Confirm which Google account and which project a deploy is actually targeting before running `firebase deploy`, a real, demonstrated risk found during earlier deployment setup

## Cost protections

- [ ] Billing/budget alert live and correctly scoped for the target environment
- [ ] `billingGuard` is deployed in its isolated project with a non-empty `BILLING_GUARD_BUDGET_ID` equal to the budget notification's bare `budgetId` attribute; dry-run mode is set intentionally
- [ ] A dry-run Pub/Sub message with `budgetId` in its attributes and cost values in its JSON data is accepted as the configured budget before any live-fire drill
- [ ] `MAX_JOB_TOTAL_COUNT` and other bulk-job ceilings still appropriate for the target environment's expected usage

## Backups

- [ ] `docs/backup-policy.md` reviewed; mechanism actually enabled for the target environment if it's expected to hold real data worth protecting

## Rollback plan

- [ ] Firestore rules: redeploy the prior version directly from git history (`git show <prior-commit>:firestore.rules`)
- [ ] Functions: redeploy from the prior known-good git commit
- [ ] Hosting: roll back to the previous Firebase Hosting release or redeploy the prior known-good build from its git commit, then smoke-test deep links and the service-worker update path
- [ ] Staging specifically: disposable and isolated by design, a broken deploy there has no real-user impact
