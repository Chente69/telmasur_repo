# Website Design & Implementation Specification

**Project:** websiteAlex
**Document version:** 1.0
**Date:** 2026-11-30
**Status:** Approved direction — Option B (Next.js + Auth.js)

---

## 1. Summary

A small, authentication-protected website that displays static content in a
two-column grid of **5 rows**. Each cell can be a **title**, a **text**, or an
**image**. Text is expected to stay within **60 characters**; longer text is
allowed and the cell scrolls instead of breaking the layout. Images load
lazily/on demand. The only dynamic feature is authentication.

---

## 2. Goals and non-goals

### Goals

- Present a fixed set of 5 rows × 2 cells with a clean, predictable layout.
- Keep every cell usable when its content is longer than expected (internal scroll).
- Protect **all** content and images behind a login.
- Load images only when needed, without layout shift.
- Keep the content workflow simple: edit files in git, deploy.
- Ship fast and cheap, with a path to grow later.

### Non-goals (for v1)

- Public pages, SEO indexing, or marketing content.
- User registration, roles, permissions, or multi-tenant data.
- In-browser content editing or an admin panel.
- Internationalization.
- A database or headless CMS.

---

## 3. Requirements specification

### 3.1 Functional requirements

| ID | Requirement |
|----|-------------|
| F-1 | The site shows a grid of exactly 5 rows. |
| F-2 | Each row has 2 columns (left, right) on desktop. |
| F-3 | Each cell renders exactly one content type: title, text, or image. |
| F-4 | A cell with overflowing content scrolls vertically inside its own box. |
| F-5 | Row heights stay equal; overflowing content must not stretch the page. |
| F-6 | Images are requested only when they are needed (lazy/on demand). |
| F-7 | Images reserve their space before loading (no layout shift). |
| F-8 | Unauthenticated visitors are redirected to the login page. |
| F-9 | Valid credentials create a session; the user lands on the content page. |
| F-10 | Logout destroys the session and returns the user to the login page. |
| F-11 | Invalid credentials show a generic error (no user enumeration). |
| F-12 | A validator reports cells longer than 60 characters (warning, not failure). |

### 3.2 Content rules

| Rule | Behaviour |
|------|-----------|
| Text guideline | 60 characters is a **soft** guideline. Longer text is published and scrolls. |
| Hard sanity cap | 2,000 characters for text, 400 for titles (prevents abuse and absurd cells). |
| Row count | Exactly 5. Configurable to "up to 5" by changing `.length(5)` to `.max(5)`. |
| Cell type | Exactly one of `title`, `text`, `image`. |
| Image metadata | `src`, `alt`, `width`, `height` are mandatory. |
| Validation failure | Missing/invalid required fields fail the build. Length > 60 only warns. |

### 3.3 Non-functional requirements

| Area | Target |
|------|--------|
| Initial HTML | Server-rendered after the auth check; content never in a public JS bundle. |
| Performance | LCP < 2.0 s on a typical connection; CLS ≈ 0. |
| Accessibility | WCAG 2.1 AA, axe with zero serious violations, keyboard-scrollable cells. |
| Browser support | Current Chrome, Edge, Firefox, Safari; mobile Safari/Chrome. |
| Security | Session cookie `httpOnly` + `secure` + `sameSite=lax`; server-side check on every protected request. |
| Cost | $0 on free tiers for normal use. |
| Maintainability | TypeScript strict; schema-validated content; automated tests for critical flows. |

### 3.4 Assumptions

1. Exactly **5 rows**, each with 2 cells.
2. **One user** account: email + password. Google OAuth is a small later change.
3. Content and images are **private** (served only to authenticated users).
4. Single page (`/`) plus `/login`. No other routes in v1.
5. English-only UI.

---

## 4. Options evaluated

### 4.1 Option A — Astro static site + edge authentication

| | |
|---|---|
| Language | TypeScript |
| Framework | Astro (static output), Tailwind or plain CSS |
| Auth | Cloudflare Access (Zero Trust) in front of Cloudflare Pages — email OTP or Google policy |
| Content | `src/data/content.json`, validated by an Astro content collection (`file()` loader + Zod) |
| Images | Files in `/public`, native lazy loading + `srcset` |
| Hosting | Cloudflare Pages + Access (free up to 50 users) |
| Effort | ~0.5–1 day |
| Cost | $0 |

**Architecture**

```
Browser → Cloudflare Access (login) → static HTML/CSS/JS from CDN
```

**Pros:** almost no code; excellent performance; assets themselves are protected
at the edge; no auth code to maintain.

**Cons:** the login screen belongs to Cloudflare, not the product; content changes
require a rebuild; authentication is tied to Cloudflare. Equivalent options on
other hosts (Netlify password protection, Vercel Deployment Protection) are paid.

**Best for:** a genuinely single-page private site that must be live immediately.

---

### 4.2 Option B — Next.js + Auth.js  ★ SELECTED

| | |
|---|---|
| Language | TypeScript |
| Framework | Next.js (App Router) + Tailwind CSS |
| Auth | Auth.js v5 (`next-auth`), Credentials provider, JWT sessions |
| Content | `content/pages/home.json`, validated with Zod at build/module load |
| Images | Private route `/media/[...path]` with lazy loading (or `next/image` if public) |
| Hosting | Vercel |
| Effort | ~2–2.5 days |
| Cost | $0 (Hobby, non-commercial) to $20/mo (Pro) |

**Architecture**

```
Browser
  │ GET /
  ▼
proxy.ts ──(no session)──► redirect /login
  │ (session cookie)
  ▼
app/page.tsx (Server Component, checks auth() again)
  │ reads + validates content/pages/home.json
  ▼
HTML with 5 rows × 2 cells
  │
  ├─ /media/[...path] ── auth() check ──► stream from /private/media
  └─ /api/auth/[...nextauth] ── login / logout / session
```

**Pros:** full control of the login experience; real sessions; content rendered
server-side only after the check; easy to add roles, more users, or a CMS later.

**Cons:** more code and dependencies than Option A; one framework to keep updated;
Vercel Hobby is non-commercial.

**Best for:** a private content page you intend to grow or brand.

---

### 4.3 Option C — React SPA + Supabase

| | |
|---|---|
| Language | TypeScript |
| Framework | React + Vite + Tailwind (React Router; routes `/login`, `/`) |
| Auth | Supabase Auth (email/password, magic link). Security enforced by Row Level Security |
| Content | Postgres tables with `char_length` checks and a 5-row constraint; edited in Supabase Studio |
| Images | Supabase Storage with short-lived signed URLs, requested on intersection |
| Hosting | Netlify / Vercel / Cloudflare Pages + Supabase |
| Effort | ~2–4 days |
| Cost | $0 on free tiers |

**Architecture**

```
Browser → Supabase Auth (JWT) → PostgREST under RLS → rows
                              → Storage signed URLs → images
```

**Pros:** content editable without redeploy; database enforces the 60-char and
5-row rules; scales to more pages.

**Cons:** the client bundle is public, so security depends entirely on correct
RLS policies; more setup; vendor dependency.

**Best for:** content updated often by a non-developer.

---

### 4.4 Comparison

| | Option A | Option B (selected) | Option C |
|---|---|---|---|
| Auth code you own | none | yes | yes |
| Own login page | no | yes | yes |
| Change content without deploy | no | no | yes |
| Protected images | edge | app | signed URLs |
| Complexity | low | medium | medium-high |
| Effort | 0.5–1 day | 2–2.5 days | 2–4 days |
| Best for | fastest private page | product you'll grow | frequently edited content |

**Decision:** Option B, because it gives a first-party login, keeps content out of
public bundles, and leaves room to add users, roles, or a CMS without a rewrite.
Content stays in git (no database), per the owner's preference.

---

## 5. Detailed architecture (selected option)

```
┌──────────────────────────────────────────────────────────────┐
│ Browser                                                      │
│  /            /login          /media/<file>                  │
└────┬─────────────┬──────────────────┬────────────────────────┘
     │             │                  │
     ▼             ▼                  ▼
┌──────────────────────────────────────────────────────────────┐
│ Next.js on Vercel                                            │
│                                                              │
│  proxy.ts ── optimistic session check ── redirect /login     │
│                                                              │
│  app/page.tsx (RSC)                                          │
│    ├─ auth() server check                                    │
│    ├─ lib/content.ts → Zod validation (build time)           │
│    └─ <ContentGrid> → 5 × <Row> → 2 × <Cell>                 │
│                                                              │
│  app/media/[...path]/route.ts                                │
│    ├─ auth() server check → 401                              │
│    └─ stream /private/media/<file>                           │
│                                                              │
│  Auth.js: /api/auth/* (login, logout, session)               │
└──────────────────────────────────────────────────────────────┘
     │
     ▼
Vercel build reads content/pages/home.json and private/media/
```

**Security boundary:** the Auth.js session cookie plus a server-side `auth()`
check on every protected page and media request. `proxy.ts` is a fast redirect
filter, not the boundary.

---

## 6. Stack

| Piece | Choice | Notes |
|---|---|---|
| Language | TypeScript (strict) | `noUncheckedIndexedAccess`, path alias `@/*` |
| Framework | Next.js App Router | Next 16 uses `proxy.ts`; older versions use `middleware.ts` |
| Styling | Tailwind CSS + small global CSS | Grid/scroll rules are hand-written |
| Auth | Auth.js v5 (`next-auth`) | Credentials + JWT, 12-hour sessions |
| Password hashing | `bcryptjs` | Hash stored in an env var |
| Validation | Zod | One schema shared by build validation and tests |
| Icons (optional) | `lucide-react` | Logout icon |
| Tests | Vitest, Playwright, `@axe-core/playwright` | Unit, E2E, accessibility |
| Hosting | Vercel | App-level auth also protects preview URLs |

---

## 7. Project structure

```
websiteAlex/
├─ app/
│  ├─ layout.tsx                     # fonts, metadata, base styles
│  ├─ page.tsx                       # protected content page (RSC)
│  ├─ login/
│  │  ├─ page.tsx                    # login form (client component)
│  │  └─ actions.ts                  # server action → signIn()
│  ├─ api/auth/[...nextauth]/route.ts
│  └─ media/[...path]/route.ts       # authenticated image streaming
├─ components/
│  ├─ ContentGrid.tsx
│  ├─ Row.tsx
│  ├─ Cell.tsx                       # title | text | image, scrollable
│  ├─ ScrollHint.tsx                 # client: fade when a cell overflows
│  ├─ LoginForm.tsx
│  └─ LogoutButton.tsx
├─ content/
│  └─ pages/home.json
├─ private/
│  └─ media/*.webp                   # NOT under /public
├─ lib/
│  ├─ schema.ts                      # Zod cell/page schema
│  ├─ content.ts                     # load + validate + warnings
│  └─ auth-config.ts                 # shared Auth.js callbacks/options
├─ scripts/
│  └─ validate-content.ts            # >60-char warnings; exit 0
├─ tests/
│  ├─ unit/schema.test.ts
│  └─ e2e/content.spec.ts
├─ auth.ts
├─ proxy.ts
├─ next.config.ts                    # outputFileTracingIncludes for /media
└─ package.json
```

---

## 8. Content model

### 8.1 Example — `content/pages/home.json`

```json
{
  "title": "Welcome",
  "rows": [
    {
      "left":  { "kind": "title", "text": "Our project" },
      "right": { "kind": "image", "src": "team.webp", "alt": "The team at work",
                 "width": 1200, "height": 800, "priority": true }
    },
    {
      "left":  { "kind": "text", "text": "A short description of what we do." },
      "right": { "kind": "text", "text": "Another short piece of copy." }
    },
    {
      "left":  { "kind": "image", "src": "office.webp", "alt": "Our office",
                 "width": 1600, "height": 1000 },
      "right": { "kind": "title", "text": "Where to find us" }
    },
    {
      "left":  { "kind": "text", "text": "Monday to Friday, 9:00–18:00." },
      "right": { "kind": "text", "text": "hello@example.com" }
    },
    {
      "left":  { "kind": "title", "text": "Thank you" },
      "right": { "kind": "text", "text": "See you soon." }
    }
  ]
}
```

### 8.2 Schema — `lib/schema.ts`

```ts
import { z } from "zod";

export const CellSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("title"), text: z.string().min(1).max(400) }),
  z.object({ kind: z.literal("text"),  text: z.string().min(1).max(2000) }),
  z.object({
    kind: z.literal("image"),
    src: z.string().min(1),
    alt: z.string().min(1),
    width: z.number().positive(),
    height: z.number().positive(),
    priority: z.boolean().optional(),
  }),
]);

export const RowSchema = z.object({ left: CellSchema, right: CellSchema });

export const PageSchema = z.object({
  title: z.string().min(1).max(120),
  rows: z.array(RowSchema).length(5),
});

export type Cell = z.infer<typeof CellSchema>;
export type Page = z.infer<typeof PageSchema>;

export const TEXT_GUIDELINE = 60;
```

### 8.3 Validation behaviour

- `lib/content.ts` parses JSON with `PageSchema` **at build time**. Invalid data
  fails `next build` with a readable path (e.g. `rows[2].left.alt: Required`).
- `scripts/validate-content.ts` walks every title/text cell and prints:

  ```
  ⚠ rows[1].left is 74 chars (guideline: 60)
  ✓ content valid: 5 rows, 10 cells
  ```

  It exits `0`, so warnings never block a deploy.
- `npm run validate` is available locally and as an optional CI step.
- The 60-character guideline is a **writing/design rule**, enforced socially and
  by the warning, not by the runtime.

### 8.4 Authoring workflow

1. Edit `content/pages/home.json` (and add images to `private/media/`).
2. Run `npm run validate` and fix any schema errors; review length warnings.
3. Commit, push, deploy. Content changes go through git history.

---

## 9. UI specification

### 9.1 Desktop layout (≥ 768 px)

```
┌──────────────────────────────┬──────────────────────────────┐
│ Row 1 · left                 │ Row 1 · right                │
│  (scrolls internally)        │  (scrolls internally)        │
├──────────────────────────────┼──────────────────────────────┤
│ Row 2 · left                 │ Row 2 · right                │
├──────────────────────────────┼──────────────────────────────┤
│ Row 3 · left                 │ Row 3 · right                │
├──────────────────────────────┼──────────────────────────────┤
│ Row 4 · left                 │ Row 4 · right                │
├──────────────────────────────┼──────────────────────────────┤
│ Row 5 · left                 │ Row 5 · right                │
└──────────────────────────────┴──────────────────────────────┘
```

- Header (page title + logout) ≈ 4 rem; grid fills the rest of `100dvh`.
- Page itself does **not** scroll on desktop.
- Rows share the available height equally.
- Gaps: 1 rem; page padding: 1.5–2 rem.

### 9.2 CSS contract

```css
.grid {
  display: grid;
  gap: 1rem;
  grid-template-rows: repeat(5, minmax(0, 1fr));
  height: calc(100dvh - 7rem);
  min-height: 0;
}

.row {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  min-height: 0;
}

@media (min-width: 768px) {
  .row { grid-template-columns: 1fr 1fr; }
}

.cell {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
  overflow-wrap: anywhere;
  border-radius: 0.75rem;
  padding: 1rem;
}
```

Why each rule matters:

- `minmax(0, 1fr)` + `min-height: 0` allow a grid child to be smaller than its
  content, which is what makes inner scrolling possible.
- `overscroll-behavior: contain` stops a cell scroll from scrolling the page.
- `scrollbar-gutter: stable` prevents layout jump when a scrollbar appears.
- `overflow-wrap: anywhere` stops long unbroken words from widening a cell.

### 9.3 Mobile layout (< 768 px)

- Columns stack: each row becomes two stacked cells.
- Each cell gets `max-height: 40dvh` and scrolls internally; the page scrolls
  normally between rows.
- Header stays at the top (not sticky in v1).

### 9.4 Cell states

| State | Appearance |
|---|---|
| Title | `text-2xl font-semibold`, balanced wrapping, no scrollbar unless needed |
| Text | `text-base leading-relaxed`, scrollable |
| Image | Fills the cell, `object-fit: cover`, rounded corners; `alt` always set |
| Overflow | Subtle shadow/fade at the bottom edge + visible scrollbar |
| Focus | 2 px visible focus ring, offset inward so it isn't clipped |
| Empty | Not possible — schema requires a cell; omit a row only by editing the page |
| Error (image 404/401) | Placeholder box with the alt text; no broken-image icon |

### 9.5 Scroll affordance

`ScrollHint.tsx` (client component):

1. Observes each cell with `ResizeObserver` + `scroll` events.
2. Adds `data-overflow="true"` when `scrollHeight > clientHeight + 1`.
3. Toggles a bottom gradient and keeps it hidden once the user reaches the end.
4. Does not run during SSR; no layout effect on first paint.

### 9.6 Accessibility

- `role="region"` and `aria-label="Row 2, left column"` on scrollable cells.
- `tabindex="0"` on cells so keyboard users can focus and use arrows/Page Down.
- Headings: page `<h1>`; title cells render `<h2>`.
- Text contrast ≥ 4.5:1; focus indicator ≥ 3:1.
- `prefers-reduced-motion` disables fades/animations.
- Login errors announced with `role="alert"` and linked via `aria-describedby`.

### 9.7 Colour and typography

- Neutral background, white/near-white cards, one accent colour for links and focus.
- System font stack or Inter (self-hosted via `next/font`).
- Dark mode is **out of scope for v1**, but tokens are defined in CSS variables so
  it can be added later.

---

## 10. Authentication

### 10.1 Flows

| Flow | Behaviour |
|---|---|
| Visit `/` without session | `proxy.ts` redirects to `/login?from=/` |
| Submit valid credentials | Server action calls `signIn("credentials")`; redirect to `/` |
| Submit invalid credentials | Generic "Invalid email or password"; 500 ms delay; attempt counted |
| Visit `/login` with session | Redirect to `/` |
| Logout | `signOut({ redirectTo: "/login" })`; cookie cleared |
| Session expiry | 12 hours; next request redirects to `/login` |

### 10.2 Configuration

```ts
// auth.ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (credentials) => {
        if (credentials?.email !== process.env.AUTH_USER_EMAIL) return null;
        const ok = await bcrypt.compare(
          String(credentials?.password),
          process.env.AUTH_PASSWORD_HASH!,
        );
        return ok ? { id: "owner", email: process.env.AUTH_USER_EMAIL } : null;
      },
    }),
  ],
});
```

Environment variables:

| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | Session encryption key, 32+ random bytes (`npx auth secret`) |
| `AUTH_USER_EMAIL` | The single allowed account |
| `AUTH_PASSWORD_HASH` | bcrypt hash of the password (`npx bcrypt-cli` or a one-liner) |

### 10.3 Route protection

- `proxy.ts` matcher protects everything except `/login`, `/api/auth/*`,
  `/_next/static/*`, `/_next/image/*`, and `favicon.ico`.
- The `authorized` callback redirects unauthenticated requests to `/login` and
  authenticated requests away from `/login`.
- `app/page.tsx` calls `await auth()` and redirects if there is no session.
- `app/media/[...path]/route.ts` calls `await auth()` and returns `401` if absent.
- Middleware/proxy alone is never trusted for authorization.

### 10.4 Hardening

- Cookies: `httpOnly`, `secure`, `sameSite=lax`.
- Passwords: bcrypt cost 12; plaintext never stored or logged.
- Rate limiting: per-IP counter with a 5-attempt / 15-minute window and a 500 ms
  minimum response time. In-memory is acceptable for one user; use Upstash Redis
  or Vercel Firewall if traffic grows.
- No signup endpoint; no password-reset flow in v1 (rotate the env var instead).
- `AUTH_SECRET` and hashes live only in Vercel env vars, never in git.
- Auth applies on preview deployments as well, so preview URLs are not public.

---

## 11. Image handling

### 11.1 Delivery

- Images live in `private/media/` (outside `public/`), e.g. `team.webp`.
- `/media/[...path]` validates the path (no `..`, allowed extensions only), checks
  the session, then streams the file with:
  - `Content-Type` from the extension,
  - `Cache-Control: private, max-age=3600`,
  - `Content-Length`,
  - `X-Content-Type-Options: nosniff`.
- `next.config.ts` adds `outputFileTracingIncludes` for `/media/**` so the folder
  is bundled on Vercel.
- If image privacy is unnecessary later, move files to `public/images/` and switch
  to `next/image` for automatic `srcset` and blur placeholders.

### 11.2 Loading behaviour

- Plain `<img>` (not `next/image`) because the optimizer would fetch the protected
  URL server-side and bypass the session check.
- `loading="lazy"` + `decoding="async"` on every image except the first row when
  marked `priority` (`loading="eager"`, `fetchpriority="high"`).
- `width`/`height` from JSON set the aspect ratio; the cell reserves space, so CLS
  stays near zero.
- `object-fit: cover` crops rather than distorts.
- On error, render a neutral placeholder with the alt text.
- Optional later: generate 20 px LQIP data URLs at build time and fade in.

---

## 12. Testing

### Unit (Vitest)

- Schema rejects 6 rows, a missing `alt`, negative dimensions, and empty text.
- Validator warns for 61+ characters and exits successfully.
- Content loader produces exactly 5 rows for the sample file.

### E2E (Playwright)

| Test | Assertion |
|---|---|
| Anonymous visit to `/` | Redirected to `/login` |
| Wrong password | Stays on `/login`, sees generic error |
| Correct password | Lands on `/`, sees 5 rows |
| Desktop viewport | 2 columns per row |
| Mobile viewport | Stacked cells; page scrolls |
| Long text | Inner cell scrolls; row height unchanged |
| Images | Not requested before entering the viewport |
| `/media/...` without session | `401` |
| Logout | Back on `/login`; `/` redirects again |

### Accessibility

- `@axe-core/playwright` on `/login` and `/`: zero serious/critical violations.
- Manual keyboard pass: Tab reaches cells, arrow keys scroll them, focus is visible.

---

## 13. Deployment

1. Push the repository to GitHub.
2. Import into Vercel; framework preset Next.js; no build overrides needed.
3. Add env vars for Production and Preview: `AUTH_SECRET`, `AUTH_USER_EMAIL`,
   `AUTH_PASSWORD_HASH`.
4. Deploy; run the smoke test: redirect → login → grid → logout.
5. Optional: enable Vercel Deployment Protection as a second layer.
6. Custom domain: add in Vercel, update DNS, verify HTTPS.

Rollback is a git revert; content and code deploy together.

---

## 14. Performance budget

| Metric | Target |
|---|---|
| LCP | < 2.0 s |
| CLS | < 0.01 |
| INP | < 200 ms |
| JS shipped to `/` | < 100 KB gzipped (grid is server-rendered; only the scroll hint is client-side) |
| Image payload above the fold | ≤ 1 image |
| Lighthouse Performance | ≥ 90 |
| Lighthouse Accessibility | ≥ 95 |

---

## 15. Work plan

| # | Task | Deliverable | Estimate |
|---|------|-------------|----------|
| 1 | Scaffold Next.js + Tailwind + TS, base layout | App runs, folders created | 0.5 h |
| 2 | Zod schema, sample `home.json`, validator script | `npm run validate` works | 1.5 h |
| 3 | `ContentGrid` / `Row` / `Cell`, scroll behaviour, ScrollHint, mobile stacking | Layout matches spec | 4 h |
| 4 | Auth.js config, login page + action, `proxy.ts`, logout, rate limiting | Login/logout work | 4 h |
| 5 | `/media` route and private image handling | Images gated and lazy | 2 h |
| 6 | Accessibility pass: focus, labels, reduced motion, contrast | axe clean | 2 h |
| 7 | Playwright + axe + unit tests | CI-ready suite | 3 h |
| 8 | Vercel deploy, env vars, smoke test | Production URL | 1 h |

**Total ≈ 2–2.5 days.** Order matters: layout (3) can proceed in parallel with
auth (4) once the schema (2) is stable.

---

## 16. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Private-image file tracing on Vercel | Images 404 in production | `outputFileTracingIncludes`; smoke test; move to Vercel Blob if many images |
| Credentials auth has no built-in rate limiting | Brute force | Attempt counter, delay, strong password, Vercel Firewall |
| Soft 60-char rule makes rows uneven | Visual imbalance | Equal row heights + internal scroll + validator warnings |
| Content accidentally shipped publicly | Privacy breach | Server-only imports; no client fetch; media route; test `/media` without session |
| Auth.js API changes | Maintenance | Pin versions; keep auth config isolated in `auth.ts` / `lib/auth-config.ts` |
| Serverless cold starts | Slow first request | Minimal server dependencies; static assets on CDN |

---

## 17. Future extensions

- Google/Microsoft OAuth via an additional Auth.js provider.
- Multiple users, roles, or per-user content (introduce a database only then).
- Admin editor or headless CMS (Sanity/Contentful) with webhook revalidation.
- More pages with a slug route and per-page JSON files.
- Dark mode via CSS variables.
- Signed URLs or Blob storage if images outgrow the repository.

---

## Appendix A — Decision log

| Date | Decision | Rationale |
|---|---|---|
| 2026-11-30 | Option B (Next.js + Auth.js) | First-party login, server-rendered protected content, room to grow |
| 2026-11-30 | Content in git, not a database | Simple, versioned, no runtime datastore needed |
| 2026-11-30 | 60 characters is a soft guideline | Owner wants overflow to scroll rather than block publishing |
| 2026-11-30 | Exactly 5 rows | Matches the requested fixed layout |

## Appendix B — Content author checklist

- [ ] Exactly 5 rows, each with `left` and `right`.
- [ ] Every cell has a valid `kind`.
- [ ] Text is ideally ≤ 60 characters; longer is allowed but will scroll.
- [ ] Every image has a meaningful `alt`, plus `width` and `height`.
- [ ] Image files exist in `private/media/` and match the `src` value.
- [ ] `npm run validate` passes and warnings are reviewed.
