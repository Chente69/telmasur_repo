# Implementation Plan — CV Site (Option B: Next.js + Auth.js)

**Source spec:** `C:\localws\websiteAlex\websitedesing.md` (v1.0, Option B selected)
**Content source:** `C:\localws\websiteAlex\myCV\CV-En-Java-JoseVNinoR.pdf` (3 pages, text extracted)
**Image source:** 6 PNG screenshots in `C:\localws\websiteAlex\myCV\` (5 used, 1 spare)
**Target app root:** `C:\localws\websiteAlex\myCV` (assumed — see Open Questions #1)
**Document role:** build-ready plan; no code is changed while in Plan mode.

---

## 1. What this builds

A private, single-page CV site: **exactly 5 rows × 2 cells**, every row containing
**one text cell (a career era with its roles) and one image cell**. Content is the CV
in the PDF; one screenshot per row. Layout, auth, media delivery, validation, and
tests follow `websitedesing.md` §5–§13.

```
Browser → proxy.ts (no session) → /login
        → app/page.tsx (auth() + Zod content) → 5 rows × (text | image)
        → /media/<file> (auth() required, no next/image)
```

---

## 2. Decisions carried over from the spec

| Area | Decision |
|---|---|
| Framework | Next.js 16 App Router, TypeScript strict, Tailwind + small global CSS |
| Auth | Auth.js v5 (`next-auth`), Credentials + JWT, 12 h sessions, bcryptjs |
| Content | `content/pages/home.json`, Zod-validated at build/module load |
| Images | Private `private/media/`, streamed by `/media/[...path]`, lazy, sized |
| Rows | Exactly 5; equal heights; inner scroll |
| Hosting | Vercel, env vars only |

---

## 3. Amendments to the spec (small, additive)

These keep the spec's model intact but are needed for real CV content:

1. **`heading` on text cells** (optional, ≤ 120 chars). Each row's text cell is a
   career era; the heading renders as an `<h2>` so the page has a proper outline.
   `{ "kind": "text", "heading": "...", "text": "..." }`
2. **`fit` on image cells** (optional, `"cover" | "contain"`, default `cover`).
   The screenshots are UI captures; `cover` would crop readable content, so rows
   use `contain` with a neutral backdrop.
3. **`subtitle` on the page** (optional, ≤ 160 chars) for the role/location line
   under the `<h1>`.
4. **Length guideline split:** 60 chars stays the guideline for `title` cells;
   body copy in `text` cells warns above **600** chars. The CV copy cannot fit in
   60 chars per cell, and 5 permanent warnings per build would train people to
   ignore the validator (§8.3). Expect row 5 (~1,000 chars) to warn by design.
5. **Header + footer chrome** (not grid cells): name/role/logout on top; contact,
   skills, and (optional) "Download CV" at the bottom. The grid stays 5 × 2.

Nothing else from §3.1 (F-1 … F-12) changes.

---

## 4. Content plan — the 5 rows

Chronological eras so all 9 named roles plus the 8 pre-2013 roles appear, and no
role is invented. Each text cell scrolls; the heading keeps it scannable.

| Row | Heading (h2) | Roles covered | Image |
|---|---|---|---|
| 1 | 2023 — 2025 · Security remediation & product delivery | Capgemini / MetLife – Mapfre; NearshoreTech / SMC3 | `experience-01` |
| 2 | 2021 — 2023 · Identity, architecture & team leadership | Yuxi Global / Elevate – Sabre; SOAINT / INVIMA – Procuraduría | `experience-02` |
| 3 | 2019 — 2021 · Payments & national digital services | CINTE / Claro – Claro Giros; Agencia Nacional Digital | `experience-03` |
| 4 | 2013 — 2018 · Architecture, consulting & technical strategy | Selbein Group; Experis Manpower / SuperSociedades; Indra Colombia | `experience-04` |
| 5 | 1993 — 2013 · Earlier career & education | 8 pre-2013 roles + 3 degrees | `experience-05` |

Page `<h1>`: **José Vicente Niño Ramírez**
Subtitle: **Senior Java Backend Engineer · Bogotá, Colombia · 33 years**

### 4.1 Draft `content/pages/home.json`

```json
{
  "title": "José Vicente Niño Ramírez",
  "subtitle": "Senior Java Backend Engineer · Bogotá, Colombia · 33 years",
  "rows": [
    {
      "left": {
        "kind": "text",
        "heading": "2023 — 2025 · Security remediation & product delivery",
        "text": "Senior Java Developer · Capgemini / MetLife – Mapfre · 08/2024 – 07/2025\nRemediated Veracode vulnerabilities across Spring Boot controllers, services and persistence repositories. Built JUnit and integration suites that secured validator and leadership approval. Orchestrated validated pre-production deployments.\n\nJava Developer · NearshoreTech / SMC3 · 11/2023 – 04/2024\nBuilt BidSense features with hexagonal architecture and GoF patterns. JUnit coverage cut production regressions by ~15%. Fixed SonarQube, Jenkins and Selenium pipelines; Git Flow; Kubernetes deployments."
      },
      "right": {
        "kind": "image",
        "src": "experience-01.png",
        "alt": "TODO: describe screenshot 2026-08-11 093516",
        "width": 1455,
        "height": 822,
        "fit": "contain",
        "priority": true
      }
    },
    {
      "left": {
        "kind": "text",
        "heading": "2021 — 2023 · Identity, architecture & team leadership",
        "text": "Senior Back End Java Developer · Yuxi Global / Elevate – Sabre · 04/2022 – 11/2022\nIntegrated OAuth2 third-party APIs and implemented JWT in Spring Boot authentication controllers and filters. JUnit 5 unit and integration tests kept high SonarQube scores. Delivered on GCP with Bitbucket, Jenkins and Scrum.\n\nTechnical Leader · SOAINT / INVIMA – Procuraduría · 09/2021 – 02/2022\nLed the team alongside the JEE architect on N-tier microservices with Spring Boot, OpenShift and high-volume databases. Applied PSP/TSP and TDD; 100% of components met hexagonal standards. Scaled REST services on Amazon EKS and added Redis Cache."
      },
      "right": {
        "kind": "image",
        "src": "experience-02.png",
        "alt": "TODO: describe screenshot 2026-07-09 104811",
        "width": 751,
        "height": 750,
        "fit": "contain"
      }
    },
    {
      "left": {
        "kind": "text",
        "heading": "2019 — 2021 · Payments & national digital services",
        "text": "Technical Leader · CINTE / Claro – Claro Giros · 02/2021 – 08/2021\nIntegrated payment gateway and encryption-algorithm APIs under a hexagonal framework. Added OAuth2 and JWT to Spring Boot services for mobile and web. Coordinated REST and SOA delivery with .NET architects via Azure DevOps, Inspira and 3scale.\n\nSoftware Architect / Technical Leader · Agencia Nacional Digital · 09/2019 – 12/2020\nDefined full-stack architecture: JEE8 REST microservices plus an MVC single-page frontend. Produced UML deliverables and modeled PostgreSQL systems. Integrated national OAuth2 gateways and XROAD, deployed on Amazon EKS/EC2 with Payara Micro."
      },
      "right": {
        "kind": "image",
        "src": "experience-03.png",
        "alt": "TODO: describe screenshot 2026-07-09 105914",
        "width": 919,
        "height": 927,
        "fit": "contain"
      }
    },
    {
      "left": {
        "kind": "text",
        "heading": "2013 — 2018 · Architecture, consulting & technical strategy",
        "text": "Senior Software Developer / Tech Lead · Selbein Group · 2015 – 2018 | 2009 – 2013\nDelivered mission-critical client-server and web solutions for public and private sectors, leading architecture and high-level technical development.\n\nSenior Technical Leader · Experis Manpower / SuperSociedades · 2014\nDirected technical strategy and development teams for institutional systems aligned with government IT standards.\n\nSenior JEE Consultant · Indra Colombia · 2013 – 2014\nProvided JEE consultancy for high-availability healthcare and aeronautical systems."
      },
      "right": {
        "kind": "image",
        "src": "experience-04.png",
        "alt": "TODO: describe screenshot 2026-08-09 090558",
        "width": 844,
        "height": 886,
        "fit": "contain"
      }
    },
    {
      "left": {
        "kind": "text",
        "heading": "1993 — 2013 · Earlier career & education",
        "text": "Urban Distribution (NJ, USA) · IT Advisor / Senior J2EE Lead · 2007 – 2009\nInter-American Center of Tax Administration · Senior J2EE & .NET Leader · 2004 – 2006\nEDS – Procuraduría · BI/ETL Developer · 2005 – 2006\nSoftManagement / Banco de la República · Senior Software Developer · 2004 – 2005\nInformática Siglo 21 / Grupo Aval · Senior Software Developer · 2003 – 2004\nPNUD – World Bank · Software Developer · 1997 – 2002\nSelectro · Senior Software Developer · 1995 – 1996\nAlcuadrado Ltda / Heisohn & Asociados · Junior Software Developer · 1993 – 1995\n\nEducation\nMaster of Accessible Technologies (Apps, Web & Mobile) · UNIR, Spain · 2017\nBachelor of Information Technologies Administration · Universidad EAN · 2011\nB.Sc. Computer Science Engineering · Universidad de los Andes · 1993"
      },
      "right": {
        "kind": "image",
        "src": "experience-05.png",
        "alt": "TODO: describe screenshot 2026-07-09 104316",
        "width": 561,
        "height": 655,
        "fit": "contain"
      }
    }
  ]
}
```

### 4.2 Header / footer copy (outside the grid)

- Header: `<h1>` José Vicente Niño Ramírez, subtitle, logout button.
- Footer: `vicent969@gmail.com · (+57) 350 587 5739 · Bogotá, Colombia`
  and a condensed skills line: `Java 17/21 · Spring Boot · Hexagonal architecture ·
  AWS (EKS, EC2) · GCP · Kubernetes · OpenShift · Kafka · Redis · PostgreSQL · Oracle`
- Optional protected PDF link: `/media/cv.pdf` (see §8, step 6).

---

## 5. Image inventory and mapping

All six files are PNG (RGBA), source screenshots; one stays unused as a spare.

| # | Source file | Pixels | Ratio | Used in | New name |
|---|---|---|---|---|---|
| 1 | `Screenshot 2026-08-11 093516.png` | 1455 × 822 | 1.77 landscape | Row 1 (hero, priority) | `experience-01.png` |
| 2 | `Screenshot 2026-07-09 104811.png` | 751 × 750 | 1.00 square | Row 2 | `experience-02.png` |
| 3 | `Screenshot 2026-07-09 105914.png` | 919 × 927 | 0.99 square | Row 3 | `experience-03.png` |
| 4 | `Screenshot 2026-08-09 090558.png` | 844 × 886 | 0.95 | Row 4 | `experience-04.png` |
| 5 | `Screenshot 2026-07-09 104316.png` | 561 × 655 | 0.86 portrait | Row 5 | `experience-05.png` |
| — | `Screenshot 2026-07-09 105243.png` | 553 × 640 | 0.86 portrait | unused (spare) | — |

Rules:

- Copy (do not move) originals into `private/media/` under the new names; the PDF
  and screenshots remain in place as the source of truth.
- Record the mapping above in `content/pages/home.json` comments? No — JSON has
  no comments; keep this table here and in `private/media/README.md`.
- `width`/`height` in JSON must equal the real pixel size to reserve space (F-7).
- **Alt text is a blocker for the accessibility sign-off.** I cannot see image
  contents in this session; each `alt` above is a `TODO` marker. Either send five
  one-line descriptions, or accept generic alt text (e.g. "Screenshot from a Java
  backend project") and drop the axe/manual a11y acceptance for images to
  "best effort". Meaningful alt is strongly preferred.
- Optional optimisation: re-encode to **lossless WebP** (`sharp` or
  `python -m pip install pillow` + `Image.save(..., lossless=True)`), keep the same
  pixel dimensions, and keep the `.png` fallback only if quality differs.

---

## 6. UI adjustments for CV content

The spec's layout stays; only these details change:

1. **Text cell** renders `heading` as `<h2 class="cell-heading">` followed by
   `text` with `white-space: pre-line` (`\n` becomes a line break; no HTML in JSON).
   `role="region"` + `aria-label="<row>, left column"` unchanged; `tabindex="0"`.
2. **Image cell** uses `object-fit: contain` (from `fit`), background
   `--surface-muted`, centred, `max-width/height: 100%`. Cells still reserve the
   aspect ratio from JSON.
3. **Height budget:** header 4 rem + footer 3 rem → grid height
   `calc(100dvh - 8.5rem)` on desktop (`min-height: 0` chain unchanged).
4. **Long rows 1–5** will overflow → the `ScrollHint` fade is important; verify it
   appears on rows 1–5 at 1440 × 900 and 1280 × 720.
5. **Mobile (< 768 px):** cells stack; image cells get `max-height: 32dvh`;
   text cells `max-height: 40dvh`; page scrolls between rows (spec §9.3).
6. **Contrast:** the muted image backdrop must keep ≥ 4.5:1 for any caption text;
   the focus ring stays visible over the backdrop (test both themes not needed —
   dark mode out of scope).

---

## 7. File-by-file work

New/changed relative to spec §7 (app root `C:\localws\websiteAlex\myCV`):

```
app/
  layout.tsx                  # fonts (next/font Inter), metadata, tokens
  page.tsx                    # auth() guard → loadContent() → <SiteChrome> + <ContentGrid>
  login/{page.tsx,actions.ts}
  api/auth/[...nextauth]/route.ts
  media/[...path]/route.ts    # auth(), extension allowlist, stream, private cache
  globals.css                 # grid/scroll rules from spec §9.2 + cell/cell-heading styles
components/
  ContentGrid.tsx  Row.tsx  Cell.tsx  ScrollHint.tsx  LoginForm.tsx
  LogoutButton.tsx  SiteHeader.tsx  SiteFooter.tsx
content/pages/home.json       # §4.1
private/media/experience-0{1..5}.png + README.md (source mapping)
lib/schema.ts                 # + heading, fit, subtitle; TEXT_GUIDELINE 600
lib/content.ts                # load + validate + warnings (server-only)
lib/auth-config.ts            # Auth.js options/callbacks
scripts/validate-content.ts   # warns rows[i].left: N chars (guideline: 600)
tests/unit/schema.test.ts
tests/e2e/{auth,cv-content}.spec.ts
auth.ts  proxy.ts  next.config.ts  package.json  .env.example  README.md
```

`Cell.tsx` signature:

```tsx
type CellProps = { cell: Cell; rowIndex: number; side: "left" | "right" };
// title → <h2>; text → heading + pre-line body; image → <img> + placeholder on error
```

---

## 8. Implementation sequence

| # | Step | Output | Est. |
|---|---|---|---|
| 0 | `git init` in `myCV`, commit originals (PDF + 6 PNGs + spec link), add `.gitignore` | Clean baseline | 0.25 h |
| 1 | Scaffold Next 16 + TS strict (`noUncheckedIndexedAccess`, `@/*`) + Tailwind; `create-next-app` then prune demo page | `npm run dev` boots | 0.5 h |
| 2 | `lib/schema.ts` (with §3 amendments), `content/pages/home.json` (§4.1), `lib/content.ts`, `scripts/validate-content.ts`; `npm run validate` | 5 rows × 2 cells validate | 1.5 h |
| 3 | Copy/rename images to `private/media/`, write `README.md` mapping; verify `width`/`height` match pixels | 5 images gated-ready | 0.25 h |
| 4 | `ContentGrid`/`Row`/`Cell`/`ScrollHint`, header/footer, `globals.css`; responsive + focus styles | Layout matches §9 | 3 h |
| 5 | Auth.js `auth.ts`, `/login` page + server action, `LogoutButton`, `proxy.ts` matcher, rate-limit helper, `.env.example` | Login/logout/redirect work | 3 h |
| 6 | `/media/[...path]` route: `auth()` → 401, path normalisation (reject `..`, allow `png|jpg|jpeg|webp|avif`), `Content-Type`, `Cache-Control: private, max-age=3600`, `nosniff`; `outputFileTracingIncludes` in `next.config.ts`; optional `cv.pdf` (add `pdf` to allowlist + footer link) | Images 401 anonymously, 200 with session | 1.5 h |
| 7 | Accessibility pass: heading order (h1 → 5 × h2), `role=region` labels, `tabindex`, `scrollbar-gutter`, `overscroll-behavior`, `prefers-reduced-motion`, focus ring over images | Manual keyboard pass clean | 1.5 h |
| 8 | Tests: Vitest (schema rejects 6 rows / missing alt / bad fit; 600-char warning; 5-row load) + Playwright (redirect, wrong password, correct password, 2 cols desktop, stack mobile, inner scroll, lazy images, `/media` 401, logout) + axe | CI-ready suite | 2.5 h |
| 9 | Vercel import, env vars for Production + Preview, deploy, smoke test, optional Deployment Protection | Production URL | 1 h |

**Total ≈ 15 h (2 working days)** — matches the spec's 2–2.5 day estimate.

Parallelism: step 2 (schema/content) blocks 4 and 8, not 5; auth (5) can run in
parallel with layout (4) once the schema is frozen.

---

## 9. Acceptance checklist (traceable to the spec)

- [ ] F-1/F-2: exactly 5 rows, 2 columns ≥ 768 px (Playwright counts).
- [ ] F-3: every cell is `title | text | image`; here 5 text + 5 image.
- [ ] F-4/F-5: rows 1–5 scroll internally; row height identical at 1280×720,
      1440×900, 390×844; page does not scroll on desktop.
- [ ] F-6/F-7: below-fold images not requested before intersection; no CLS
      (Lighthouse CLS < 0.01; `<img width height>` present).
- [ ] F-8/F-9/F-10/F-11: `/` → `/login`; valid login → grid; logout → `/login`;
      wrong password → generic error, §10.1 timing/delay.
- [ ] F-12: `npm run validate` exits 0 and prints one length warning for row 5.
- [ ] All 17 roles/degrees from the PDF appear in the grid (manual diff against
      `CV-En-Java-JoseVNinoR.pdf`); no invented employers or dates.
- [ ] `/media/experience-01.png` returns 401 without a session, 200 with one,
      and never appears in `/public` or the client bundle.
- [ ] axe: zero serious/critical on `/login` and `/`; keyboard can focus and
      scroll every cell; focus ring not clipped.
- [ ] Lighthouse: Perf ≥ 90, A11y ≥ 95, LCP < 2.0 s on a throttled run.
- [ ] Alt text on all 5 images is meaningful (not `TODO`).

---

## 10. Risks specific to this content

| Risk | Impact | Mitigation |
|---|---|---|
| Screenshots are cropped by `object-fit: cover` | Unreadable UI captures | `fit: "contain"` + muted backdrop; check every row at 1280×720 |
| 5 dense text cells on a laptop | Constant scrolling | Era grouping + `ScrollHint`; row 5 is the only extreme case; consider moving education to the footer if it tests badly |
| 60-char rule vs. CV copy | Noisy validator | Body guideline 600 (§3.4); keep 60 for titles only |
| PNG payload (≈ 2 MB total) | Slow first paint | Only one eager image (row 1); optional lossless WebP; `Cache-Control: private` |
| Private media tracing on Vercel | 404 in production | `outputFileTracingIncludes` + smoke test `/media/...` after deploy |
| Alt text unknown at plan time | A11y gap | Collect descriptions before step 7 |
| Content lives in git | Every CV edit needs a deploy | Accepted in spec §4.4; can move to CMS later |

---

## 11. Open questions (answer before step 2)

1. **App root** — build in `C:\localws\websiteAlex\myCV` (assets already there), or
   in `C:\localws\websiteAlex` next to `websitedesing.md`? Plan assumes `myCV`.
2. **Alt text** — five one-line descriptions of the screenshots? (I could not open
   them; anything generic will pass axe but fail real WCAG 1.1.1 intent.)
3. **Image side** — image always on the right (proposed, scannable), or alternate
   left/right per row (closer to the spec's sample JSON)?
4. **Professional summary** — kept as a subtitle + footer only, or promoted into
   row 1 (which would push one era group of roles out of the grid)?
5. **Guideline** — accept the 600-char body guideline, or keep 60 and live with
   five warnings?
6. **Download CV** — expose the PDF at `/media/cv.pdf` behind the login, or keep
   the PDF out of the site for v1?

---

## 12. Out of scope (unchanged from spec)

Public pages/SEO, registration/roles, CMS, i18n, dark mode, database, admin UI.
