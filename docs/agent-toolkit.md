# AWS Agent Toolkit Usage Log

This file records the exact, honest record of installing and using the **AWS Agent Toolkit** skills for **LCRadar** (Amplify Your Ideas Competition, `#commercial-potential`).

## Environment & Installation (2026-12-26)

* **AWS CLI:** `aws-cli/2.44.8 Python/3.14.10 Windows/11 exe/AMD64` (installed via `winget install --id Amazon.AWSCLI --exact`).
* **AWS Account Verified:** `004792417351` (via `aws login --region us-east-1`; `aws amplifygen3 app list --region us-east-1` succeeded with `{"apps": []}`).
* **Initial Targeted Skills Installed via `aws agent-toolkit add-skill --region us-east-1`:**
  * `aws-amplify` (**v3**) -> `C:\Users\Lenovo\.agents\skills\aws-amplify\SKILL.md` (also `.claude/skills` and `.cursor/skills`).
  * `amazon-bedrock` (**v11**) -> `C:\Users\Lenovo\.agents\skills\amazon-bedrock\SKILL.md` (also `.claude/skills` and `.cursor/skills`).
* **Full Agent Toolkit Setup (`aws configure agent-toolkit --yes`):**
  * Installed **26 default AWS skills** across Claude Code, Cursor, and Gemini CLI / Universal (`~/.agents/skills`).
  * Configured the **AWS MCP Server (`us-east-1`)** for Claude Code, Cursor, Gemini CLI, and OpenCode with automatic skill updates enabled.

## Architectural Decisions Guided by `aws-amplify` (v3) `SKILL.md`

Reading the installed `aws-amplify` v3 skill directly shaped the following decisions before writing backend code:

1. **Selected Amplify Gen 3 (`amplify.jsonc`, `aws amplifygen3`) over Gen 2:** The skill explicitly recommends Gen 3 as the default for new web apps on the **Basic Free Plan ($0/mo)**, and warns never to mix Gen 2 (`npx ampx`) and Gen 3 (`aws amplifygen3`) CLIs.
2. **Server-Side-Only Integrations:** The skill requires integrations (including Amazon Bedrock) to remain strictly server-side with scoped IAM access rather than exposing keys in `NEXT_PUBLIC_*`.
3. **Database & RLS Discipline (Planned for Phase 2):** When adding shared scenario persistence via Amplify Gen 3 managed PostgreSQL, all tables will live in `public`, be created via new files in `migrations/`, and include explicit grants, Row Level Security (RLS), and policies.
4. **Local-First Before Cloud Deploy:** Core deterministic finance engine and UI are developed and verified locally before cloud account activation and `preview` -> `production` deployment.

## Amplify Gen 3 Cloud Setup (2026-12-26)

* Executed `aws amplifygen3 create --name lcradar --region us-east-1` (generated `amplify.jsonc` with `npx @aws-amplifygen3/adapter-nextjs` and `.amplify` output directory).
* Environments created: `preview` (default) and `production`.
* First `preview` deployment (`aws amplifygen3 deploy --region us-east-1`):
  * **Deployment ID:** `xyf71rkz3a`
  * **Build Status:** `SUCCEEDED` (`15:42:18` to `15:42:37`)
  * **Deploy Status:** `SUCCEEDED` (`15:42:37` to `15:42:46`)
  * **Live Preview URL:** `https://preview-7zyn--lcradar.amplify.app`
  * **Monitor:** `https://us-east-1.console.aws.amazon.com/amplifygen3/apps/lcradar/deployments/preview/xyf71rkz3a`

* Production deployment (`aws amplifygen3 deploy -e production --region us-east-1`):
  * **Deployment ID:** `o45e7v2k89`
  * **Build Status:** `SUCCEEDED` (`18s`)
  * **Deploy Status:** `SUCCEEDED` (`9.5s`)
  * **Live Production URL:** `https://lcradar.amplify.app` (`HTTP 200`, verified live in browser with zero console errors and zero login wall)
  * **Monitor:** `https://us-east-1.console.aws.amazon.com/amplifygen3/apps/lcradar/deployments/production/o45e7v2k89`

* GitHub CI/CD connection (verified via `aws amplifygen3 app get --app lcradar --region us-east-1`):
  * **Repository:** `https://github.com/gmrafi/LCRadar`
  * **Production Branch:** `main` -> `https://lcradar.amplify.app`
  * **Preview Branches:** `*, !main` -> `https://preview-7zyn--lcradar.amplify.app`
  * **Build Command:** `npx @aws-amplifygen3/adapter-nextjs` (`npm ci`, output `.amplify`)
  * **Firewall:** `Secured by default`

## Amplify Gen 3 Managed Postgres 17, RLS & Bedrock Connections (2026-12-26)

* Disabled fork PR deployments on `preview` (`aws amplifygen3 env edit --app lcradar --env preview --deploy-on-fork-pull-request disable --region us-east-1`) as required before attaching a backend.
* Added Amplify Gen 3 fullstack backend via `aws amplifygen3 local backend add` (`amplify.jsonc` updated; installed `@aws-amplifygen3/backend-client-js`, `@aws-amplifygen3/auth-js`, `@aws-amplifygen3/postgrest-js`, `@aws-amplifygen3/db-js`, and `@aws-amplifygen3/adapter-nextjs@^1.1.1`).
* Connected **two least-privilege pinned Amazon Bedrock integrations** to `preview`:
  * `bedrock_text` -> `arn:aws:bedrock:us-east-1:004792417351:inference-profile/us.amazon.nova-micro-v1:0` (`TEXT_BEDROCK_REGION`, `TEXT_BEDROCK_MODEL_ID`).
  * `bedrock_vision` -> `arn:aws:bedrock:us-east-1:004792417351:inference-profile/us.amazon.nova-lite-v1:0` (`VISION_BEDROCK_REGION`, `VISION_BEDROCK_MODEL_ID`).
* First fullstack `preview` deployment (`aws amplifygen3 deploy --env preview --region us-east-1`):
  * **Deployment ID:** `2bdf8vrc1b`
  * **Migrations Applied:** `2 applied` (`20261226180000_create_lcradar_rls.sql`, `20261226180100_seed_demo_deal_rooms.sql`) in `23s`
  * **Backend Status:** `READY` (`/health` HTTP `200`, `MonthlyBackendCapacityUnitHours: 0.0`)
  * **Live Preview URL:** `https://preview-7zyn--lcradar.amplify.app` (all 6 routes HTTP `200`)
* **Verified Live Security & Integrity Checks on `preview`:**
  * Deal Room mode: `LIVE_POSTGRES_RLS` (`bankerAllowed: true`, `rows: 1`, `private_column_leak_count: 0`).
  * Direct unprivileged `anon` table probe (`GET /rest/lc_simulations?select=private_gross_margin_bps`): **`HTTP 401`, code `42501` (`permission denied for table lc_simulations`)**.
  * SHA-256 Proof Seal verification (`POST /api/deal-room/demo-dhaka-textile-upas/verify`): **`verified: true`, `source: POSTGRES_RECOMPUTED`** (`bf51b08162b704423db2878969b1a8cd62dafecf407294d172b5c0886284cfb9`).
  * Live revocation test (`demo-mumbai-api-breach`): `revoked: true` -> **`afterRevokeAllowed: false`, `afterRevokeRows: 0`** -> `restored: true`.
  * Portfolio persistence (`GET /api/portfolio`): **`persisted: true`, `itemCount: 4`**.
  * Live FX feed (`GET /api/fx-rates`): **`ecb-live` (`2026-12-24`)**.
* **Honest Account Finding (Amazon Bedrock):**
  * Both live runtime calls and direct AWS CLI `aws bedrock-runtime converse` tests for `us.amazon.nova-micro-v1:0` and `us.amazon.nova-lite-v1:0` returned `ValidationException: Error 002: Access to Bedrock models is not allowed for this account`.
  * Deterministic Tier 1 SWIFT MT700 parser and SWIFT MT707 fallback handled the restriction gracefully with zero HTTP 500 errors. Next action: request AWS Support account unlock for Bedrock model access on account `004792417351`.
* **Verified Live Production Checks (`https://lcradar.amplify.app`, Deployment `iaub8ql177`):**
  * Migrations applied automatically on `production`: `20261226180000_create_lcradar_rls`, `20261226180100_seed_demo_deal_rooms`.
  * All 6 routes HTTP `200`.
  * Deal Room mode: `LIVE_POSTGRES_RLS` (`allowed: true`, `probe: 401/42501`, `leaks: 0`).
  * SHA-256 Proof Seal verification: `verified: true` (`POSTGRES_RECOMPUTED`).
  * Portfolio persistence: `persisted: true` (`4` seeded items).
  * FX feed: `ecb-live` (`2026-12-24`).
  * Numeric guardrail fix (`9cf4abe`): strips SWIFT `:30:YYMMDD` dates and `SHA256-...` prefixes before extraction.
* **Verified Live Production Checks (`2026-12-28`, commit `4f96d91`):**
  * All 7 routes HTTP `200`: `/`, `/simulator`, `/portfolio`, `/corridors`, `/methodology`, `/deal-room/demo-dhaka-textile-upas`, `/api/global-intel`.
  * `/api/global-intel`: `openErLive=True` (`18` FX rates), `ecbLive=True`, `wbCpi=False`, `wbTariff=False` (fallback used cleanly during that earlier probe).
  * Deal Room RLS: `mode=LIVE_POSTGRES_RLS`, `allowed=True`, `rows=1`, `directProbe=401/42501`.
  * SHA-256 Verify & 1-Cent Tamper: `verified=True` (`POSTGRES_RECOMPUTED`, `bf51b08162b70442...`) and `?tamper=1` -> `verified=False` (`tamperSimulated=True`).
  * 18-Hub `/api/simulate`: `BD` (`0.09x`, be `146.7715`), `DE` (`0.22x`, be `1.1427`), `JP` (`0.31x`, be `191.9249`), `NG` (`-0.01x`, be `1689.6070`).
  * Portfolio persistence: `persisted=True` (`4` items).
  * Bedrock status (`/api/ai/brief`): `DETERMINISTIC_FALLBACK` (`Error 002: Access to Bedrock models is not allowed for this account`).
  * Automated tests: `84 / 84` Vitest invariants passed across `7` test files.
* **Final Live Verification & Public Submission (`2026-12-28`, commits `636faec` / `44a0e48` / `c3b73d6`):**
  * Swiss Private Bank palette confirmed live (`hasSwissPine=True`, `AI_COLOR_HITS=0`, `AMBER_ORANGE_HITS=0`, `TEXT_EM_DASH_HITS=0`) across all 7 routes (`HTTP 200`).
  * Legacy redirect verified: `GET /?cc=DE` -> `307 Location: /simulator?cc=DE`.
  * `/api/global-intel` live probe: `openEr=True` (`18` FX rates), `ecb=True`, `wbCpi=True`, `wbTariff=True`.
  * `/api/lc/extract` live probe: parsed MT700 fields straight into `BigInt` (`LCBD2027-AUDIT`, `18500000`, `BD`, tol `1000`, `2` clauses).
  * `/api/ai/brief` (`en`, `bn`, `hi`): all 3 `source=DETERMINISTIC_FALLBACK`, `status=VERIFIED_ZERO_DRIFT` (`14` verified, `0` caught).
  * Both Deal Rooms (`demo-dhaka-textile-upas`, `demo-mumbai-api-breach`): `mode=LIVE_POSTGRES_RLS`, `allowed=True`, `probe=401/42501`, `verify=True`, `tamper=False`.
  * Public repository live: [https://github.com/gmrafi/LCRadar](https://github.com/gmrafi/LCRadar) (`PUBLIC`, **MIT License**, `HTTP 200`).
  * Public YouTube demo video live: [https://youtu.be/MURbwmt2fbw](https://youtu.be/MURbwmt2fbw) (`2:10` Full HD `1080p`, verbal mention in intro, line 1 `#AWSAmplifyCompetition #CommercialPotential #AWSAmplify`).
  * Public AWS Builder Center article live: [https://builder.aws.com/content/3O6nUAv9LEJq8z0ov4E0YTzUs6f/lcradar-global-trade-finance-and-zero-trust-lc-risk-engine](https://builder.aws.com/content/3O6nUAv9LEJq8z0ov4E0YTzUs6f/lcradar-global-trade-finance-and-zero-trust-lc-risk-engine) (`1,252` body words, `19` clickable links, `#commercial-potential`, `HTTP 200` without login).
* **Local Environment Note:** Docker and `psql` are not installed on the local workstation, so `aws amplifygen3 db lint --env preview` can be run later from AWS CloudShell or a workstation with `psql 16+`.

## Completed Milestones & Optional Post-Submission Items

* [x] Initialize `amplify.jsonc` and cloud app `lcradar` via `aws amplifygen3 create`.
* [x] Complete and verify first `preview` deployment URL via `aws amplifygen3 deploy`.
* [x] Complete and verify live `production` URL (`https://lcradar.amplify.app`) after explicit user approval.
* [x] Connect GitHub repository (`gmrafi/LCRadar`) for automatic branch deployments on push.
* [x] Add PostgreSQL 17 migrations with explicit grants, RLS, `private` SECURITY DEFINER RPC, and SHA-256 demo seals (`preview` and `production` live & verified).
* [x] Attach two least-privilege pinned Amazon Bedrock integrations (`bedrock_text`, `bedrock_vision`) server-side to both `preview` and `production`.
* [x] Flip `gmrafi/LCRadar` to `PUBLIC` (`MIT` license) and publish AWS Builder Center article (`#commercial-potential`) + public YouTube demo video (`#AWSAmplifyCompetition`).

### Optional Follow-Ups (Not Blocking Ship Gate)

* [ ] Unlock account-level Bedrock model access (`Error 002`) via AWS Support ticket (`004792417351`, `us-east-1`) and verify live `BEDROCK_LIVE` + `BEDROCK_CACHED` calls.
* [ ] Run `aws amplifygen3 db lint --env preview` from AWS CloudShell (or any environment with `psql 16+`).
