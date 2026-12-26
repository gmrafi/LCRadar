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

## Pending Milestones (To Be Recorded Honestly as Completed)

* [x] Initialize `amplify.jsonc` and cloud app `lcradar` via `aws amplifygen3 create`.
* [x] Complete and verify first `preview` deployment URL via `aws amplifygen3 deploy`.
* [x] Complete and verify live `production` URL (`https://lcradar.amplify.app`) after explicit user approval.
* [x] Connect GitHub repository (`gmrafi/LCRadar`) for automatic branch deployments on push.
* [ ] Add PostgreSQL migration for `saved_scenarios` with explicit grants and RLS.
* [ ] Attach Amazon Bedrock integration server-side (no hardcoded credentials).
