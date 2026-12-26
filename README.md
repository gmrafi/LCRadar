<p align="center">
  <img src="./public/logo.svg" alt="LCRadar Logo" width="64" height="64" />
</p>

<h1 align="center">LCRadar</h1>

<p align="center">
  <strong>Zero-Trust Letter of Credit, FX, and Freight Risk Engine on AWS Amplify Gen 3</strong>
</p>

<p align="center">
  <a href="https://lcradar.amplify.app"><strong>Live App: https://lcradar.amplify.app</strong></a> ·
  <a href="https://lcradar.amplify.app/deal-room/demo-dhaka-textile-upas"><strong>Live RLS Deal Room</strong></a> ·
  <a href="https://lcradar.amplify.app/portfolio"><strong>Portfolio Collision Radar</strong></a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-0f766e.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-0f172a.svg" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-0f766e.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/tests-67%20passed-0f766e.svg" alt="Vitest 67 passed" />
  <img src="https://img.shields.io/badge/Postgres%2017-RLS%20Active-0f766e.svg" alt="Postgres 17 RLS Active" />
  <img src="https://img.shields.io/badge/FX%20Feed-ECB%20Live-0f172a.svg" alt="ECB Live FX" />
  <img src="https://img.shields.io/badge/hosted%20on-AWS%20Amplify%20Gen%203-0f766e.svg" alt="AWS Amplify Gen 3" />
</p>

<p align="center">
  <a href="#live-capabilities">Capabilities</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#live-environments--cicd">Live & CI/CD</a> ·
  <a href="#local-setup--verification">Local Setup</a> ·
  <a href="#running-cost">Cost</a>
</p>

---

## Overview

**LCRadar** helps mid-market importers, finance managers, and trade-finance teams stress-test **60- to 180-day USD Letters of Credit (LCs)** against exchange-rate shocks, ocean freight surges, port congestion delays, and hidden SWIFT MT700 clauses before maturity.

Its core engineering thesis is simple: **AI reads messy real-world documents; deterministic `BigInt` math decides every number; PostgreSQL 17 Row-Level Security protects commercial secrets.**

Built for the **AWS Amplify your Ideas Competition** (`#commercial-potential`), with zero login wall for judges and reviewers.

---

## Live Capabilities

1. **Unified 3-Step Simulator (`/`)**
   * Slim **sticky 4-KPI telemetry strip** (`Cost Delta`, `Breakeven FX`, `DSCR + smart SAFE · LIQ GAP badge`, `Cash Runway`) that stays visible while dragging controls.
   * **Step 1 (Corridor & Shocks):** Side-by-side interactive **D3-geo + TopoJSON** map (9 trade hubs, offline Natural Earth 110m), 1-click shipment presets, 1-click **Crisis Replay** scenarios (`Baseline`, `Mild Stress`, `Red Sea Shock`, `USD Squeeze`), live sliders, and DSCR Health Meter.
   * **Step 2 (Cash Flow & Frontier):** True **zero-baseline diverging waterfall** (`Day 0 Open -> Shipment -> Customs -> Maturity`) clearly highlighting negative liquidity dips, plus a **clickable 5×5 FX × Freight DSCR matrix**.
   * **Step 3 (Recovery & Brief):** Interactive **Recovery Solver** (price pass-through, cash buffer presets, UPAS tenor extension), **segmented Action Desk** (`CFO Brief EN/বাংলা` | `SWIFT MT707 Draft` | `Audit Ledger BigInt`), printable **Executive Covenant Brief**, and **1-click 24h Banker Deal Room** creation.

2. **SWIFT MT700 & Proforma Invoice Scanner (Slide-Over Drawer)**
   * 3-tier extraction cascade (`POST /api/lc/extract`): Tier 1 deterministic SWIFT MT700 parser (`:20:`, `:32B:` straight to `BigInt`, `:39A:` tolerance surge, `:42C:` tenor, `:44E:`/`:44F:` port detection, `:44C:`, `:47A:`, `:71D:`), Tier 2 **Amazon Bedrock Nova Lite** multimodal (`PDF/PNG/JPG` + unstructured clauses) with SHA-256 caching, Tier 3 Zod validation and deterministic fallback.
   * Includes **3 one-click authentic LC/Invoice fixtures** and injects `:39A:` tolerance exposure and `:47A:` discrepancy/demurrage costs directly into the `BigInt` engine.

3. **Zero-Trust Importer ↔ Banker Deal Room (`/deal-room/[token]`)**
   * Backed by **AWS Amplify Gen 3 Managed PostgreSQL 17 + Row-Level Security** (`migrations/20261226180000_create_lcradar_rls.sql`).
   * **Verified Live Proof:** Direct unprivileged `anon` PostgREST probes to `GET /rest/lc_simulations?select=private_gross_margin_bps` return **`HTTP 401`, code `42501` (`permission denied for table lc_simulations`)**.
   * Banker access routes strictly through `public.get_banker_deal_room(token)` -> `private.fetch_redacted_deal_room(token)` (non-exposed schema, `SECURITY DEFINER`, `search_path = ''`), physically omitting `private_gross_margin_bps`, `private_cash_reserve_minor`, `private_supplier_unit_cost_minor`, and `private_internal_notes` (`0` leaks verified live).
   * Interactive **Live Revoke -> 0 Rows -> Restore**, **SHA-256 Proof Seal verification** (`POSTGRES_RECOMPUTED`), and **breach auto-escalation** (`auto_escalate_on_breach = true` when `BREACH`).

4. **Multi-LC Maturity Collision Radar (`/portfolio`)**
   * Pre-seeded **4-LC portfolio** persisted in PostgreSQL 17 (`lc_portfolio_items`) per anonymous `HttpOnly` session cookie (`lcradar_sid`).
   * **Port Congestion / Maritime Delay slider (`+0` to `+30d`)** reveals overlapping LC cash crunches on a **180-day Before vs. After SVG curve**.
   * **Deterministic Minimum-Cost UPAS Rollover Optimizer** (`src/lib/portfolio-engine.ts`) evaluates extension combos in pure `BigInt` and picks the lowest-interest plan to clear negative cash troughs.

5. **SWIFT MT707 Action Desk & Numeric Hallucination Guardrail (`POST /api/ai/brief`)**
   * Generates a formal bank-ready **SWIFT MT707 amendment request** and bilingual **EN/বাংলা CFO brief**, wired server-side to **Amazon Bedrock (`us.amazon.nova-micro-v1:0`)** with SHA-256 response caching in PostgreSQL `ai_audit_cache`, rate limiting, and explicit `maxTokens`.
   * **Post-Generation Numeric Guardrail (`src/lib/numeric-guardrail.ts`):** Audits every numeric literal emitted by AI against the canonical `BigInt` allowlist, catching ungrounded hallucinations automatically.
   * *Transparent Status Note:* Both pinned Bedrock integrations (`bedrock_text`, `bedrock_vision`) are connected server-side with least-privilege IAM on `preview` and `production`. At the time of testing, AWS account `004792417351` returned `ValidationException: Error 002: Access to Bedrock models is not allowed for this account` (pending AWS Support unlock). LCRadar's deterministic Tier 1 MT700 parser and MT707 generator handle this gracefully with zero HTTP 500 errors.

6. **Live ECB Market Rates & Bilingual UI (`EN | বাংলা`)**
   * Cached European Central Bank reference rates via [Frankfurter API](https://www.frankfurter.app/) (`/api/fx-rates`, 1h revalidation) with deterministic fallback across **9 regional trade hubs** (`BD, IN, SG, VN, TH, KR, AE, JP, DE`).

---

## Architecture

```mermaid
flowchart LR
    U["User / Judge (Zero Login Wall)"] --> APP["Next.js 16 on AWS Amplify Gen 3"]
    APP --> FX["/api/fx-rates (ECB Frankfurter + Fallback)"]
    APP --> EXT["/api/lc/extract (MT700 Parser + Bedrock Nova Lite)"]
    APP --> BRIEF["/api/ai/brief (BigInt + Bedrock Nova Micro + Guardrail)"]
    APP --> PORT["/api/portfolio (BigInt Collision Optimizer)"]
    APP --> DR["/api/deal-room/[token] (SHA-256 Seal + Verify + Revoke)"]
    EXT --> ENG["Pure TypeScript BigInt Engine"]
    BRIEF --> ENG
    ENG --> SEAL["SHA-256 Canonical Proof Seal"]
    PORT --> PG["Amplify Gen 3 Managed Postgres 17 + RLS"]
    DR --> PG
    PG --> API["PostgREST Data API (anon): /rest/lc_simulations -> 401/42501 DENIED"]
    PG --> RPC["/rest/rpc/get_banker_deal_room -> Redacted View (0 private leaks)"]
```

---

## Live Environments & CI/CD

`LCRadar` deploys automatically from GitHub (`gmrafi/LCRadar`) via **AWS Amplify Gen 3** (`us-east-1`):

| Environment | Tracked Branch | Live URL | Database & Integrations | Firewall |
| --- | --- | --- | --- | --- |
| **Production** | `main` | https://lcradar.amplify.app | Managed Postgres 17 RLS (`2 migrations applied`) + `bedrock_text` + `bedrock_vision` | Secured by default |
| **Preview** | `*, !main` | https://preview-7zyn--lcradar.amplify.app | Managed Postgres 17 RLS (`2 migrations applied`) + `bedrock_text` + `bedrock_vision` | Secured by default |

* **Verified Production Checks (`2026-12-26`):** All 6 routes `HTTP 200`, `mode=LIVE_POSTGRES_RLS`, `probe=401/42501`, `leaks=0`, `SHA256_VERIFY: verified=True (POSTGRES_RECOMPUTED)`, `PORTFOLIO: persisted=True (4 items)`, `FX: ecb-live`.

---

## Trade Corridors Covered (9 Hubs)

| Hub | Currency | Precision | Primary Port | Volatility Band | LC Rate | Duty & VAT |
| --- | --- | --- | --- | --- | ---: | ---: |
| **Bangladesh (`BD`)** | `BDT` | 2-dec | Chattogram Port | Medium-High (8% to 14%) | 13.50% | 25.00% |
| **India (`IN`)** | `INR` | 2-dec | Nhava Sheva / Mundra | Low-Medium (3% to 6%) | 9.80% | 18.00% |
| **Singapore (`SG`)** | `SGD` | 2-dec | Port of Singapore | Low (2% to 4%) | 4.60% | 9.00% |
| **Vietnam (`VN`)** | `VND` | 0-dec | Cat Lai (HCMC) | Low-Medium (3% to 6%) | 8.20% | 10.00% |
| **Thailand (`TH`)** | `THB` | 2-dec | Laem Chabang | Medium (4% to 8%) | 6.50% | 12.00% |
| **South Korea (`KR`)** | `KRW` | 0-dec | Busan Port | Medium (5% to 9%) | 5.10% | 10.00% |
| **UAE (`AE`)** | `AED` | 2-dec | Jebel Ali Port | Pegged (<0.5%) | 6.20% | 10.00% |
| **Japan (`JP`)** | `JPY` | 0-dec | Yokohama / Tokyo | Medium (6% to 10%) | 1.80% | 10.00% |
| **Germany (`DE`)** | `EUR` | 2-dec | Port of Hamburg | Low-Medium (4% to 7%) | 4.20% | 19.00% |

---

## Screenshots

### Recovery Solver & Action Plan
![LCRadar Recovery Solver and Action Plan](./docs/screenshots/recovery-and-brief.png)

### Printable Executive Covenant Brief Report
![LCRadar Executive Covenant Brief Report](./docs/screenshots/covenant-brief-report.png)

---

## Demo Video

* **Status:** Script & shot list ready; YouTube video (`< 2:45`) will be published before submission with `#AWSAmplifyCompetition` at the start of the description.

---

## Automated Verification Suite (67/67 Passed)

| Test Suite | Tests | What It Proves |
| --- | ---: | --- |
| `tests/finance-engine.test.ts` | 29 | Additive `BigInt` identities across all 9 hubs, 0-dec vs 2-dec formatting, `:39A:` tolerance surge, `:47A:` clause fees, waterfall conservation, extreme shocks, MT707 EN/BN |
| `tests/mt700-parser.test.ts` | 12 | Direct `BigInt` SWIFT amount parsing (`185000,00` -> `18500000n`), all 3 fixtures, 9-port corridor detection, discharge-port priority |
| `tests/portfolio-engine.test.ts` | 10 | 180-day 37-milestone curves, port-delay collision windows, minimum-cost UPAS rollover optimizer |
| `tests/seal-and-guardrail.test.ts` | 10 | SHA-256 key-order determinism, 1-cent tamper detection, SWIFT `:30:`/`SHA256-` scrubbing, hallucination interception (`3.97x`, `$999,999`) |
| `tests/rls-policy.test.ts` | 6 | Explicit RLS on all 4 tables, zero `USING (true)`, zero `anon` raw-table grants, `private_*` exclusion from view & RPC, `(select auth.uid())` |

---

## Project Structure

```text
migrations/
├── 20261226180000_create_lcradar_rls.sql   # Postgres 17 schema, RLS, grants, private RPC
└── 20261226180100_seed_demo_deal_rooms.sql # 2 demo Deal Rooms with byte-exact SHA-256 seals
src/
├── app/
│   ├── api/
│   │   ├── ai/brief/route.ts       # Bedrock Nova Micro + numeric guardrail + cache
│   │   ├── deal-room/              # Create, inspect (Data API RLS), verify, revoke
│   │   ├── fx-rates/route.ts       # Cached ECB FX rates + baseline fallback
│   │   ├── lc/extract/route.ts     # 3-tier MT700 / PDF extractor (Bedrock Nova Lite)
│   │   ├── portfolio/route.ts      # Multi-LC Postgres persistence API
│   │   └── simulate/route.ts       # Deterministic simulation endpoint
│   ├── corridors/page.tsx          # 9-hub comparative table & archetypes
│   ├── deal-room/[token]/page.tsx  # Zero-Trust Importer/Banker RLS Inspector
│   ├── methodology/page.tsx        # Architecture, formulas & cost breakdown
│   ├── portfolio/page.tsx          # Multi-LC Maturity Collision Radar
│   └── page.tsx                    # Main 3-step LC & FX Simulator
├── components/                     # Sticky KPI strip, D3 map, Diverging Waterfall, MT700 Drawer, Deal Room, Portfolio
├── data/                           # 9 baselines, 4 crisis scenarios, 4 SME presets
└── lib/                            # finance-engine, portfolio-engine, mt700-parser, mt707-fallback, numeric-guardrail, seal, db, bedrock
tests/                              # 67 automated Vitest invariants
docs/
├── agent-toolkit.md                # Verifiable AWS Agent Toolkit & live QA log
└── screenshots/                    # Verified UI captures
amplify.jsonc                       # AWS Amplify Gen 3 fullstack config
```

---

## Local Setup & Verification

```bash
git clone https://github.com/gmrafi/LCRadar.git
cd LCRadar
npm install
npm run typecheck
npm test
npm run build
npm run dev
```

Open `http://localhost:3000`. Without `.env.local` Postgres variables, the app runs seamlessly with deterministic local previews; deployed Amplify Gen 3 environments automatically inject `AMPLIFY_BACKEND_URL`, `AMPLIFY_BACKEND_PUBLISHABLE_KEY`, and Postgres relay variables.

---

## Running Cost

| Component | Tier / Safeguard | Cost |
| --- | --- | ---: |
| **AWS Amplify Gen 3 Hosting & WAF** | Basic Free Plan | `$0.00 / mo` |
| **AWS Amplify Gen 3 Managed PostgreSQL 17 + RLS** | Basic Free Allowance (`0.0` BCU-h used during QA) | `$0.00 / mo` |
| **Frankfurter ECB FX API** | Public unauthenticated (1h cached) | `$0.00 / mo` |
| **Amazon Bedrock Nova Micro / Lite** | SHA-256 cached, rate-limited, `maxTokens` capped | `~$0.0002 to $0.0006 / uncached call` |
| **Total Expected Demo Cost** | Free Plan + deterministic fallback | **`$0.00 to $0.25 / mo`** |

---

## Author

**Md Golam Mubasshir Rafi**
* GitHub: [@gmrafi](https://github.com/gmrafi)

## License

Released under the [MIT License](./LICENSE).
