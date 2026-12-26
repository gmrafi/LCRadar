# CorridorCash

> Deterministic LC & FX Shock Simulator for Emerging-Market SME Importers

Built for the **AWS Amplify your Ideas Competition** (`#commercial-potential`).

## The Problem

Small and mid-sized importers in currency-volatile emerging markets (**Bangladesh, Egypt, Sri Lanka, Kenya, Pakistan, Nigeria**) routinely open 90- to 120-day USD Letters of Credit (LCs) without institutional FX hedging desks. When local currency depreciation, maritime freight surges, or domestic policy rate hikes hit before LC maturity, customs duties compound on shocked CIF values, working capital evaporates, and **Debt Service Coverage Ratios (DSCR)** breach bank covenant limits.

## Key Capabilities

* **Deterministic `BigInt` Financial Engine:** Exact integer minor-unit arithmetic (`zero floating-point drift`) computes Landed Cost Delta, Breakeven FX Rate, Post-Shock DSCR, Cash Runway (Days), and Covenant Status (`SAFE` / `WATCHLIST` / `BREACH`).
* **LC Lifecycle Waterfall & 2D Safe Frontier:** Exposes exact milestone cash-flow timing (`Open -> Shipment -> Customs -> Maturity`) and a 5×5 FX × Freight covenant boundary matrix.
* **Interactive Recovery Solver:** Toggle domestic price pass-through, working-capital cash buffer, and UPAS tenor extension levers to watch a breached LC recover in real time.
* **Inspectable Math Proof Ledger:** Auditable step-by-step integer calculation trail—no LLM arithmetic.
* **AI CFO Action Playbook + Deterministic Fallback:** Amazon Bedrock interprets verified numbers into concise recommendations, backed by a rule-based fallback so the app remains reliable even if Bedrock is unavailable.

## Architecture (Planned Full Stack)

* **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, D3-geo + TopoJSON
* **Hosting & Backend:** AWS Amplify Gen 3 (`amplify.jsonc`, `aws amplifygen3`, **Basic Free Plan**)
* **Database:** Amplify Gen 3 Managed PostgreSQL with SQL migrations & Row Level Security (RLS)
* **AI Layer:** Amazon Bedrock (server-side only via scoped IAM integration) + deterministic fallback
* **Verification:** Vitest unit test suite covering float-drift immunity, rounding, and accounting invariants

## Local Development (Phase 1 — Core Engine)

```bash
npm install
npm run typecheck
npm test
```

## AWS Agent Toolkit Usage

See [docs/agent-toolkit.md](./docs/agent-toolkit.md) for the exact log of installed AWS Agent Toolkit skills (`aws-amplify` v3 and `amazon-bedrock` v11) and architectural decisions.

## Estimated Running Cost

* **Target:** `$0.00/mo` on the **AWS Amplify Gen 3 Basic Free Plan** (hosting + managed Postgres within free tier allowances; Amazon Bedrock usage only on explicit playbook generation with deterministic fallback).

## License

[MIT](./LICENSE)
