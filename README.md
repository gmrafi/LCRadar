<p align="center">
  <img src="./public/logo.svg" alt="LCRadar Logo" width="64" height="64" />
</p>

<h1 align="center">LCRadar</h1>

<p align="center">
  <strong>Global Trade Finance & Zero-Trust Letter of Credit Risk Engine on AWS Amplify Gen 3</strong>
</p>

<p align="center">
  <a href="https://lcradar.amplify.app"><strong>Story Home: lcradar.amplify.app</strong></a> ·
  <a href="https://lcradar.amplify.app/simulator"><strong>Live Simulator</strong></a> ·
  <a href="https://lcradar.amplify.app/deal-room/demo-dhaka-textile-upas"><strong>Live RLS Deal Room</strong></a> ·
  <a href="https://lcradar.amplify.app/portfolio"><strong>Portfolio Radar</strong></a> ·
  <a href="https://youtu.be/MURbwmt2fbw"><strong>Demo Video (2:10)</strong></a> ·
  <a href="https://builder.aws.com/content/3O6nUAv9LEJq8z0ov4E0YTzUs6f/lcradar-global-trade-finance-and-zero-trust-lc-risk-engine"><strong>Builder Center Article</strong></a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-14532d.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-111827.svg" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-14532d.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/tests-84%20passed-14532d.svg" alt="Vitest 84 passed" />
  <img src="https://img.shields.io/badge/hubs-18%20global-111827.svg" alt="18 Global Hubs" />
  <img src="https://img.shields.io/badge/Postgres%2017-RLS%20Active-14532d.svg" alt="Postgres 17 RLS Active" />
  <img src="https://img.shields.io/badge/hosted%20on-AWS%20Amplify%20Gen%203-14532d.svg" alt="AWS Amplify Gen 3" />
</p>

<p align="center">
  <a href="#live-capabilities">Capabilities</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#global-trade-hubs-18-corridors">18 Hubs</a> ·
  <a href="#live-environments--cicd">Live & CI/CD</a> ·
  <a href="#local-setup--verification">Local Setup</a> ·
  <a href="#running-cost">Cost</a>
</p>

---

## Overview

**LCRadar** helps mid-market importers, CFOs, credit officers, and trade advisors stress-test **60- to 180-day USD Letters of Credit (LCs)** against exchange-rate shocks, ocean freight surges, maritime chokepoint delays, and hidden SWIFT MT700 clauses before maturity.

Its core engineering principle is simple: **AI reads messy real-world documents; deterministic `BigInt` math decides every number; PostgreSQL 17 Row-Level Security protects commercial secrets.**

Built for the **AWS Amplify your Ideas Competition** (`#commercial-potential`), with zero login wall for judges and reviewers.

---

## Live Capabilities

1. **Calm Story Home (`/`) with Live Interactive Preview**
   * Introduces LCRadar in 5 seconds with an interactive **`Normal` | `Red Sea +14d` | `Auto-Fix Applied`** `BigInt` example card, a clear 3-step workflow (`Ingest -> Stress & Solve -> Verify & Send`), and direct links to `/simulator`, `/corridors`, `/portfolio`, and `/methodology`.
   * Legacy query links (`/?cc=DE`) redirect seamlessly (`307`) to `/simulator?cc=DE`.

2. **Focused 3-Step LC & FX Simulator (`/simulator`)**
   * **Slim 4-KPI Telemetry Strip:** `Cost Delta`, `Breakeven FX`, `DSCR + SAFE · LIQ GAP badge`, and `Cash Runway`, with expandable `CIF & Duty` breakdown and an active chokepoint detour badge.
   * **Step 1 (Ingest & Shocks):** Light cartographic **18-hub D3-geo + TopoJSON** world atlas (`Route View` vs `Risk Heat`, zoom/pan/fullscreen, clickable `SUEZ` / `PANAMA` / `MALACCA` chokepoint beacons), **18 FX-calibrated regional presets**, **`Edit My LC`** custom shipment drawer, **Side-by-Side Scenario Comparator**, **1-Click Auto-Fix Solver**, and **Welcome Role Guide (`Guide` button: `Importer / CFO`, `Banker / Credit`, `Trade Advisor`)**.
   * **Step 2 (Cash & Solve):** 4-route **Chokepoint Comparison** cards, **zero-baseline diverging cash-flow waterfall** highlighting negative liquidity dips, and a **clickable 5x5 FX x Freight DSCR matrix**.
   * **Step 3 (Verify & Send):** Interactive **Recovery Solver** (price pass-through, cash buffer, UPAS tenor extension), **SWIFT MT707 Action Desk** (`CFO Brief` | `MT707 Draft` | `Audit Ledger BigInt`), printable **A4 Executive Covenant Brief** with live FX/World Bank snapshot, and **1-click 24h Banker Deal Room** creation.

3. **Global Risk Leaderboard (`/corridors`) & Live Telemetry (`/methodology`)**
   * **`/corridors`:** Ranks all 18 global corridors dynamically by composite risk score, LC borrowing rate, customs duty, or maritime transit days with regional filters.
   * **`/methodology`:** Documents the 4-stage pipeline, core `BigInt` formulas, transparent running cost table, and a **Live System Health Strip** pinging `/api/global-intel`, Postgres 17 RLS, SHA-256 verification, and Bedrock status.

4. **SWIFT MT700 & Proforma Invoice Scanner (Slide-Over Drawer)**
   * 3-tier extraction cascade (`POST /api/lc/extract`): Tier 1 deterministic SWIFT MT700 parser (`:20:`, `:32B:` straight to `BigInt`, `:39A:` tolerance surge, `:42C:` tenor, `:44E:`/`:44F:` port detection across all 18 hubs, `:44C:`, `:47A:`, `:71D:`), Tier 2 **Amazon Bedrock Nova Lite** multimodal (`PDF/PNG/JPG`) with SHA-256 caching, Tier 3 Zod validation and deterministic fallback.

5. **Zero-Trust Importer / Banker Deal Room (`/deal-room/[token]`)**
   * Backed by **AWS Amplify Gen 3 Managed PostgreSQL 17 + Row-Level Security** (`migrations/20261226180000_create_lcradar_rls.sql`).
   * **Verified Live Proof (`2026-12-28`):** Direct unprivileged `anon` PostgREST probes to `GET /rest/lc_simulations?select=private_gross_margin_bps` return **`HTTP 401`, code `42501` (`permission denied for table lc_simulations`)**.
   * Interactive **SHA-256 Verify (`verified=True`)**, **1-Cent Tamper Test (`verified=False`)**, **Live Revoke -> 0 Rows -> Restore**, **Copy Link**, and **Banker Request Email** generator (`mailto:` + copyable draft).

6. **Multi-LC Maturity Collision Radar (`/portfolio`)**
   * Pre-seeded **4-LC portfolio** persisted in PostgreSQL 17 (`lc_portfolio_items`) per anonymous `HttpOnly` session cookie.
   * Includes **Port Delay slider (`+0` to `+30d`)**, 1-click **`Red Sea +24d`** crisis preset, **Before vs. After SVG curve**, deterministic minimum-cost UPAS rollover optimizer, **CSV export** (with recommended extension days and extra interest), and **Print** output.

7. **Extensible Multi-Language Support (`English | বাংলা | हिन्दी`)**
   * Persistent header language switcher (`src/lib/i18n.ts` + `LanguageProvider.tsx`) synced across all routes and backed by `Plus Jakarta Sans`, `Noto Sans Bengali`, and `Noto Sans Devanagari`. Additional languages plug in via a single registry entry with automatic English fallback.
   * Deterministic MT707 brief templates support `en`, `bn`, and `hi`.

8. **Live Global Macro Aggregator (`/api/global-intel`)**
   * Combines **OpenER 18-FX live spot rates** (1h cached), **Frankfurter ECB 30-day realized FX volatility** (24h cached), and **World Bank CPI inflation & tariff APIs** (24h cached with graceful fallback when upstream times out).
   * *Transparent Bedrock Status Note:* Both pinned Bedrock integrations (`bedrock_text` -> `us.amazon.nova-micro-v1:0`, `bedrock_vision` -> `us.amazon.nova-lite-v1:0`) are connected server-side with least-privilege IAM on `preview` and `production`. As of `2026-12-28`, AWS account `004792417351` still returns `ValidationException: Error 002: Access to Bedrock models is not allowed for this account` (pending AWS Support unlock). LCRadar's deterministic Tier 1 MT700 parser and MT707 generator guarantee zero HTTP 500 errors.

---

## Architecture

```mermaid
flowchart LR
    U["User / Judge (Zero Login Wall)"] --> HOME["/ Story Home"]
    HOME --> SIM["/simulator (3-Step Workbench)"]
    SIM --> INTEL["/api/global-intel (OpenER 18-FX + ECB 30d Vol + World Bank)"]
    SIM --> EXT["/api/lc/extract (MT700 Parser + Bedrock Nova Lite)"]
    SIM --> BRIEF["/api/ai/brief (BigInt + Auto-Solver + Bedrock Nova Micro + Guardrail)"]
    SIM --> PORT["/api/portfolio (BigInt Collision Optimizer + CSV)"]
    SIM --> DR["/api/deal-room/[token] (SHA-256 Seal + 1c Tamper + Revoke)"]
    EXT --> ENG["Pure TypeScript BigInt Engine (18 FX-Calibrated Hubs)"]
    BRIEF --> ENG
    ENG --> SEAL["SHA-256 Canonical Proof Seal"]
    PORT --> PG["Amplify Gen 3 Managed Postgres 17 + RLS"]
    DR --> PG
    PG --> API["PostgREST Data API (anon): /rest/lc_simulations -> 401/42501 DENIED"]
    PG --> RPC["/rest/rpc/get_banker_deal_room -> Redacted View"]
```

---

## Live Environments & CI/CD

`LCRadar` deploys automatically from GitHub (`gmrafi/LCRadar`) via **AWS Amplify Gen 3** (`us-east-1`):

| Environment | Tracked Branch | Live URL | Database & Integrations | Firewall |
| --- | --- | --- | --- | --- |
| **Production** | `main` | https://lcradar.amplify.app | Managed Postgres 17 RLS (`2 migrations applied`) + `bedrock_text` + `bedrock_vision` | Secured by default |
| **Preview** | `*, !main` | https://preview-7zyn--lcradar.amplify.app | Managed Postgres 17 RLS (`2 migrations applied`) + `bedrock_text` + `bedrock_vision` | Secured by default |

* **Verified Production Checks (`2026-12-28`, Swiss Private Bank theme, commit `636faec` / `c3b73d6`):**
  * All 7 page/API routes `HTTP 200` (`/`, `/simulator`, `/portfolio`, `/corridors`, `/methodology`, `/deal-room/demo-dhaka-textile-upas`, `/api/global-intel`), plus `/?cc=DE -> 307 /simulator?cc=DE`.
  * `/api/global-intel`: `openEr=True` (`18` FX rates), `ecb=True`, `wbCpi=True`, `wbTariff=True`.
  * Deal Room RLS: `mode=LIVE_POSTGRES_RLS`, `allowed=True`, `directProbe=401/42501`.
  * SHA-256 Proof Seal: `verified=True (POSTGRES_RECOMPUTED, bf51b08162b70442...)` and **1-cent tamper**: `verified=False (tamperSimulated=True)`.
  * 18-hub `/api/simulate`: `BD` (`0.09x`, be `146.7715`), `DE` (`0.22x`, be `1.1427`), `JP` (`0.31x`, be `191.9249`), `NG` (`-0.01x`, be `1689.6070`).
  * Portfolio persistence: `persisted=True` (`4` items).

---

## Global Trade Hubs (18 Corridors)

| Region | Hubs Included | Currencies |
| --- | --- | --- |
| **South Asia** | Bangladesh (`BD`), India (`IN`), Sri Lanka (`LK`), Pakistan (`PK`) | `BDT`, `INR`, `LKR`, `PKR` |
| **Asia-Pacific** | Singapore (`SG`), Vietnam (`VN`), Thailand (`TH`), South Korea (`KR`), Japan (`JP`) | `SGD`, `VND`, `THB`, `KRW`, `JPY` |
| **MENA & Africa** | UAE (`AE`), Egypt (`EG`), Kenya (`KE`), Nigeria (`NG`), South Africa (`ZA`) | `AED`, `EGP`, `KES`, `NGN`, `ZAR` |
| **Europe** | Germany (`DE`), Turkiye (`TR`) | `EUR`, `TRY` |
| **Americas** | Brazil (`BR`), Mexico (`MX`) | `BRL`, `MXN` |

*(The 4 original canonical presets `BD`, `IN`, `SG`, `VN` remain byte-exact for live PostgreSQL SHA-256 seed continuity; the other 14 hubs use exact `BigInt` FX-calibrated presets with healthy `SAFE` baselines between `1.58x` and `1.66x`.)*

---

## Demo Video (2:10 · Full HD 1080p) & Submission Write-Up

* **YouTube Walkthrough (`#AWSAmplifyCompetition`):** https://youtu.be/MURbwmt2fbw
* **AWS Builder Center Article (`#commercial-potential`):** https://builder.aws.com/content/3O6nUAv9LEJq8z0ov4E0YTzUs6f/lcradar-global-trade-finance-and-zero-trust-lc-risk-engine

---

## Screenshots (Live Production · Swiss Private Bank Theme)

### 1. Calm Story Home (`/`)
![LCRadar Story Home](./docs/screenshots/01-home-story.png)

### 2. Focused 18-Hub Simulator & Risk Heat Map (`/simulator`)
![LCRadar 18-Hub Maritime Risk Atlas](./docs/screenshots/02-simulator-atlas.png)

### 3. Chokepoint Impact, Diverging Cash Waterfall & 5x5 DSCR Matrix (`/simulator` Step 2)
![LCRadar Cash Waterfall and DSCR Frontier](./docs/screenshots/03-simulator-cash-frontier.png)

### 4. Multi-LC Maturity Collision Radar (`/portfolio`)
![LCRadar Multi-LC Portfolio Collision Radar](./docs/screenshots/04-portfolio-collision.png)

### 5. Zero-Trust Banker Deal Room (`LIVE POSTGRES 17 RLS` & `401 / 42501`)
![LCRadar Zero-Trust Banker Deal Room](./docs/screenshots/05-deal-room-rls.png)

---

## Automated Verification Suite (84/84 Passed)

| Test Suite | Tests | What It Proves |
| --- | ---: | --- |
| `tests/finance-engine.test.ts` | 38 | Additive `BigInt` identities across hubs, 0-dec vs 2-dec formatting, `:39A:` tolerance surge, `:47A:` clause fees, waterfall conservation, extreme shocks, MT707 |
| `tests/mt700-parser.test.ts` | 12 | Direct `BigInt` SWIFT amount parsing, all 3 fixtures, 18-port corridor detection, discharge-port priority |
| `tests/portfolio-engine.test.ts` | 10 | 180-day curves, port-delay collision windows, minimum-cost UPAS rollover optimizer |
| `tests/seal-and-guardrail.test.ts` | 10 | SHA-256 key-order determinism, 1-cent tamper detection, SWIFT date scrubbing, hallucination interception |
| `tests/rls-policy.test.ts` | 6 | Explicit RLS on all 4 tables, zero `USING (true)`, zero `anon` raw-table grants, `private_*` exclusion |
| `tests/hub-presets-and-i18n.test.ts` | 5 | Exact matching preset for all 18 hubs, `SAFE` baseline range on calibrated hubs, EN/BN/HI key completeness & MT707 generation |
| `tests/auto-solver.test.ts` | 3 | Minimum-cost covenant recovery invariants in pure `BigInt` |

---

## Project Structure

```text
migrations/
├── 20261226180000_create_lcradar_rls.sql    # Postgres 17 schema, RLS, grants, private RPC
└── 20261226180100_seed_demo_deal_rooms.sql  # 2 demo Deal Rooms with byte-exact SHA-256 seals
src/
├── app/
│   ├── api/                                 # global-intel, simulate, ai/brief, lc/extract, portfolio, deal-room, fx-rates
│   ├── corridors/page.tsx                   # 18-hub live risk leaderboard
│   ├── deal-room/[token]/page.tsx           # Zero-Trust Importer/Banker RLS inspector
│   ├── methodology/page.tsx                 # Live health strip, architecture, formulas & cost
│   ├── portfolio/page.tsx                   # Multi-LC Maturity Collision Radar + CSV/Print
│   ├── simulator/page.tsx                   # Focused 3-step LC & FX Shock Simulator
│   └── page.tsx                             # Calm Story Home (redirects legacy /?cc= to /simulator)
├── components/                              # StoryHeroSection, CountryRiskAtlas, CustomLcDrawer, ScenarioCompareModal, WelcomeOnboardingModal, etc.
├── data/                                    # 18 country baselines, 4 chokepoints, 4 crisis presets, 18 FX-calibrated hub presets
└── lib/                                     # finance-engine, auto-solver, portfolio-engine, i18n, mt700-parser, mt707-fallback, numeric-guardrail, seal, db, bedrock
tests/                                       # 84 automated Vitest invariants across 7 suites
docs/
├── agent-toolkit.md                         # Verifiable AWS Agent Toolkit & live QA log
└── screenshots/                             # UI captures
amplify.jsonc                                # AWS Amplify Gen 3 fullstack config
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

Open `http://localhost:3000` (Story Home) or `http://localhost:3000/simulator` (Workbench).

---

## Running Cost

| Component | Tier / Safeguard | Cost |
| --- | --- | ---: |
| **AWS Amplify Gen 3 Hosting & WAF** | Basic Free Plan | `$0.00 / mo` |
| **AWS Amplify Gen 3 Managed PostgreSQL 17 + RLS** | Basic Free Allowance | `$0.00 / mo` |
| **OpenER 18-FX, Frankfurter ECB & World Bank APIs** | Public unauthenticated (1h/24h cached) | `$0.00 / mo` |
| **Amazon Bedrock Nova Micro / Lite** | SHA-256 cached, rate-limited, `maxTokens` capped | `~$0.0002 to $0.0006 / uncached call` |
| **Total Expected Demo Cost** | Free Plan + deterministic fallback | **`$0.00 to $0.25 / mo`** |

---

## Author

**Md Golam Mubasshir Rafi**
* GitHub: [@gmrafi](https://github.com/gmrafi)

## License

Released under the [MIT License](./LICENSE).
