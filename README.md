<p align="center">
  <img src="./public/logo.svg" alt="LCRadar Logo" width="64" height="64" />
</p>

<h1 align="center">LCRadar</h1>

<p align="center">
  <strong>Deterministic Letter of Credit, FX, and Freight Risk Simulator for Regional Trade Corridors</strong>
</p>

<p align="center">
  <a href="https://lcradar.amplify.app"><strong>Live App: https://lcradar.amplify.app</strong></a>
</p>

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-1f7a5c.svg" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Next.js-16-151f28.svg" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/TypeScript-5-2273c3.svg" alt="TypeScript" />
  <img src="https://img.shields.io/badge/tests-12%20passed-1f7a5c.svg" alt="Vitest 12 passed" />
  <img src="https://img.shields.io/badge/FX%20Feed-ECB%20Live-2273c3.svg" alt="ECB Live FX" />
  <img src="https://img.shields.io/badge/hosted%20on-AWS%20Amplify%20Gen%203-1f7a5c.svg" alt="AWS Amplify Gen 3" />
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#demo-video">Demo Video</a> ·
  <a href="#live-environments--cicd">Live & CI/CD</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#local-setup--verification">Local Setup</a>
</p>

---

## Overview

**LCRadar** helps mid-market importers, finance managers, and trade-finance teams stress-test **60- to 180-day USD Letters of Credit (LCs)** against exchange-rate swings, ocean freight surges, and local borrowing-rate shifts before maturity.

Every financial figure is computed in **pure TypeScript `BigInt` integer minor units** (zero floating-point drift). Natural-language recommendations remain strictly decoupled from arithmetic: verified numbers come first, and narrative guidance explains those verified numbers.

Built for the **AWS Amplify your Ideas Competition** (`#commercial-potential`).

---

## Screenshots

### Step 3: Recovery Solver & Action Plan
Interactive levers (price pass-through, cash buffer reserve, LC tenor extension) recalculate DSCR, landed cost, and cash runway live in `BigInt` minor units.

![LCRadar Recovery Solver and Action Plan](./docs/screenshots/recovery-and-brief.png)

### Printable Executive Covenant Brief Report
Side-by-side `Baseline`, `Post-Shock`, and `Mitigated` comparison ready for bank credit committees (`Copy Summary` and `Print / Save PDF`).

![LCRadar Executive Covenant Brief Report](./docs/screenshots/covenant-brief-report.png)

*(Additional Step 1 Corridor Atlas and Step 2 Cash Flow & Frontier screenshots can be added after the next live capture pass.)*

---

## Demo Video

* **Status:** Recording pending (will be published on YouTube before submission, under 3 minutes).
* **Planned Walkthrough:**
  1. Live FX ticker, 9-hub Trade Corridor Atlas, and 1-click **Crisis Replay** (`Red Sea Shock`).
  2. Deterministic `BigInt` cash waterfall, 5x5 DSCR Safe Operating Frontier, and auditable 8-step Proof Ledger.
  3. Live **Recovery Solver**, printable **Executive Covenant Brief**, and AWS Amplify Gen 3 GitHub CI/CD.

---

## Live Environments & CI/CD

`LCRadar` is connected directly to AWS Amplify Gen 3 (`us-east-1`) with automatic Git deployments on every push to `gmrafi/LCRadar`:

| Environment | Tracked Branch | Live URL | Firewall |
| --- | --- | --- | --- |
| **Production** | `main` | https://lcradar.amplify.app | Secured by default |
| **Preview** | `*, !main` | https://preview-7zyn--lcradar.amplify.app | Secured by default |

* **Install Command:** `npm ci`
* **Build Command:** `npx @aws-amplifygen3/adapter-nextjs`
* **Output Directory:** `.amplify`
* **Access:** Public URL with zero login wall for judges and reviewers.

---

## Key Features

* **3-Step Guided Workspace (`/`):**
  1. **Corridor & Shocks:** Interactive **D3-geo + TopoJSON** map (Natural Earth 110m, offline), 1-click shipment presets, 1-click **Crisis Replay** scenarios (`Baseline`, `Mild Stress`, `Red Sea Shock`, `USD Squeeze`), live FX/freight/rate sliders, and a real-time **DSCR Health Meter**.
  2. **Cash Flow & Frontier:** Milestone cash-balance waterfall (`Open -> Shipment -> Customs -> Maturity`) and a **5×5 FX × Freight Safe Operating Frontier** DSCR matrix.
  3. **Recovery & Brief:** Interactive **Recovery Solver** (price pass-through, cash buffer reserve, UPAS/LC tenor extension) paired with a structured action plan and printable **Covenant Brief Report**.
* **Live Market Rates Ticker:** Cached European Central Bank reference rates via the free [Frankfurter API](https://www.frankfurter.app/) (`/api/fx-rates`, 1-hour revalidation) with deterministic fallback for non-ECB currencies.
* **Multi-Page Institutional Layout:** Dedicated [`/corridors`](./src/app/corridors/page.tsx) comparison matrix and [`/methodology`](./src/app/methodology/page.tsx) formula reference.
* **Bilingual UI (`EN | বাংলা`):** Instant language toggle in the sticky header alongside a quick country/currency switcher.
* **Calculation Audit Ledger:** Expandable 8-step `BigInt` proof drawer showing exact integer formulas and rounded outputs.
* **Shareable Scenario URLs & Printable Report:** URL query parameters hydrate exact corridor, shock, and recovery state across sessions, and the executive **Covenant Brief** prints cleanly to PDF.

---

## Trade Corridors Covered (9 Hubs)

| Hub | Currency | Primary Port | Volatility Band | LC Rate | Duty & VAT |
| --- | --- | --- | --- | ---: | ---: |
| **Bangladesh (`BD`)** | `BDT` | Chattogram Port | Medium-High (8% to 14%) | 13.50% | 25.00% |
| **India (`IN`)** | `INR` | Nhava Sheva / Mundra | Low-Medium (3% to 6%) | 9.80% | 18.00% |
| **Singapore (`SG`)** | `SGD` | Port of Singapore | Low (2% to 4%) | 4.60% | 9.00% |
| **Vietnam (`VN`)** | `VND` | Cat Lai (HCMC) | Low-Medium (3% to 6%) | 8.20% | 10.00% |
| **Thailand (`TH`)** | `THB` | Laem Chabang | Medium (4% to 8%) | 6.50% | 12.00% |
| **South Korea (`KR`)** | `KRW` | Busan Port | Medium (5% to 9%) | 5.10% | 10.00% |
| **UAE (`AE`)** | `AED` | Jebel Ali Port | Pegged (<0.5%) | 6.20% | 10.00% |
| **Japan (`JP`)** | `JPY` | Yokohama / Tokyo | Medium (6% to 10%) | 1.80% | 10.00% |
| **Germany (`DE`)** | `EUR` | Port of Hamburg | Low-Medium (4% to 7%) | 4.20% | 19.00% |

---

## Architecture

```mermaid
flowchart LR
    U[User / Finance Manager] --> UI[Next.js 16 App Router + shadcn/ui]
    UI --> ENG[Deterministic BigInt Engine]
    UI --> FX["/api/fx-rates (ECB Frankfurter + Fallback)"]
    UI --> SIM["/api/simulate"]
    SIM --> ENG
    ENG --> FB[Rule-Based CFO Playbook Fallback]
    SIM -.-> BR[Amazon Bedrock Integration - Planned]
    UI -.-> PG[Amplify Gen 3 Managed Postgres + RLS - Planned]
```

* **Frontend:** Next.js 16 (App Router, Turbopack), React, TypeScript, Tailwind CSS v4, Radix UI (`shadcn/ui` primitives), D3-geo + TopoJSON (`world-atlas`), Lucide icons.
* **Math Core:** Pure TypeScript `BigInt` fixed-point arithmetic (`src/lib/finance-engine.ts`) with half-away-from-zero rounding and automated Vitest invariants.
* **Cloud Target:** AWS Amplify Gen 3 (`amplify.jsonc`, `aws amplifygen3`, Basic Free Plan `$0.00/mo`) with server-side Amazon Bedrock playbook integration and PostgreSQL Row Level Security.

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── fx-rates/route.ts       # Cached ECB FX rates + deterministic fallback
│   │   └── simulate/route.ts       # Server-side deterministic simulation API
│   ├── corridors/page.tsx          # 9-hub comparative table & risk archetypes
│   ├── methodology/page.tsx        # Formulas, pipeline & system architecture
│   ├── globals.css                 # Flat 4-color palette & ticker keyframes
│   ├── layout.tsx                  # Fonts & metadata
│   └── page.tsx                    # Simulator entry route
├── components/
│   ├── ui/                         # shadcn/ui primitives (Button, Card, Badge, Slider)
│   ├── BankerMemoModal.tsx         # Printable executive Covenant Brief report
│   ├── CorridorCashWorkbench.tsx   # Main 3-step tabbed simulator workbench
│   ├── CountryRiskAtlas.tsx        # Interactive D3-geo corridor map
│   ├── LCRadarLogo.tsx             # Custom geometric radar SVG logo
│   ├── MetricsPanel.tsx            # Compact 6-card KPI terminal strip
│   ├── ProofLedgerDrawer.tsx       # Auditable 8-step BigInt proof drawer
│   ├── SiteChrome.tsx              # Sticky underline navbar, live ticker & footer
│   └── WaterfallAndFrontier.tsx    # Cash waterfall & 5x5 DSCR frontier matrix
├── data/
│   ├── country-baselines.ts        # 9 fixed-point trade corridor benchmarks
│   ├── crisis-scenarios.ts         # 4 one-click Crisis Replay shock presets
│   └── sme-presets.ts              # 4 mid-market import shipment presets
└── lib/
    ├── finance-engine.ts           # Deterministic BigInt LC/FX/DSCR/Runway engine
    ├── playbook-fallback.ts        # Grounded rule-based CFO playbook generator
    ├── types.ts                    # Shared domain contracts
    └── utils.ts                    # Classname helper
tests/
└── finance-engine.test.ts          # 12 Vitest accounting & rounding invariants
docs/
├── agent-toolkit.md                # AWS Agent Toolkit installation & usage log
└── screenshots/                    # Verified live UI captures for README
amplify.jsonc                       # AWS Amplify Gen 3 configuration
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

Open `http://localhost:3000` in your browser.

---

## AWS Agent Toolkit Log

See [docs/agent-toolkit.md](./docs/agent-toolkit.md) for the exact log of installed AWS Agent Toolkit skills (`aws-amplify` v3, `amazon-bedrock` v11, AWS CLI `v2.44.8`) and architectural decisions.

---

## Estimated Running Cost

* **Hosting & CI/CD:** `$0.00/month` currently deployed on the **AWS Amplify Gen 3 Basic Free Plan** (including global CDN hosting and automatic GitHub branch deployments).
* **FX Data:** `$0.00/month` via the public unauthenticated Frankfurter ECB API.
* **AI Playbook (Planned):** Pay-per-request Amazon Bedrock usage only on explicit playbook calls, with a deterministic zero-cost fallback.

---

## Author

**Md Golam Mubasshir Rafi**
* GitHub: [@gmrafi](https://github.com/gmrafi)

## License

Released under the [MIT License](./LICENSE).
