# Progress — 2026-11-24

## Current State — High-Fidelity Reconstruction & Verification Complete
The BEOK Controls B2B smart thermostat website has been rebuilt from the ground up using **real browser-measured Playwright evidence** from `https://smartthermostatmanufacturer.com/`, visually compared and fixed across two full 6-viewport capture rounds, and verified with **30/30 passing Playwright E2E/HTTP tests** across desktop, tablet, and mobile.

## Completed Milestones
1. **Phase 1 — Live Playwright Reference Crawl (`scripts/crawl-reference.mjs`)**:
   - Visited 23 distinct template pages across all 6 required viewports (`1920×1080`, `1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`) plus desktop/mobile interactive states.
   - Archived 98 screenshots in `reference/screenshots/` and 53 computed CSS/geometry entries in `reference/computed-analysis.json`.
2. **Phase 2 — Browser-Measured Design System (`src/styles/`)**:
   - Replaced provisional scaffold tokens with measured values: transparent→`#000000` desktop header (`106px→78px` @ 1920, `79px→59px` @ 1440), `60px` solid `#ffffff` mobile/tablet header (`< 992px`), `#0067e7` primary accent, `#272727` dark footer, `83.33333vw` `.content1600` container, `0px` architectural corners.
3. **Phases 3–6 — Modular Components, All 21 Templates & BEOK Content**:
   - Built modular components (`Header`, `Footer`, `HeroBanner`, `HomeSections`, `ProductsCatalog`, `ProductDetailView`, `TailorMadeSections`, `SolutionsSections`, `BlogSections`, `SupportSections`, `CompanySections`, `InquiryForm`, `FloatingContact`, `BrandVisual`).
   - Covered all 7 requested BEOK product categories (20 structured concept models), 4 Tailor-Made services, 6 Solutions, 9 Blog articles, 8 FAQs, 7 Downloads and 8 Videos with zero fabricated specs or third-party assets.
4. **Phase 7 — Two-Round Automated Visual Comparison (`scripts/compare-visual.mjs`)**:
   - **Round 1** caught 5 genuine defects (mobile language-select overflow blocking `.menu-toggle`, `Reveal` opacity-0 trap in full-page captures, smooth-scroll offset leaking `.skip-link`, clipped SVG corner watermark, and modal Tab focus escape).
   - Fixed all 5 defects, rebuilt cleanly, and ran **Round 2** (`reference/comparison/local-round-2/` & `geometry-round-2.json`): exact header parity (`106px` @ 1920, `79px/59px` @ 1440, `60px` @ 768 & 390), zero horizontal overflow across all 52 captures.
5. **Phases 8–9 — SEO, Playwright Suite & Production Build**:
   - `pnpm typecheck`: 0 errors.
   - `pnpm lint`: 0 errors, 0 warnings.
   - `pnpm build`: 73/73 pages built cleanly (`next build --webpack`, added `"browserslist"` to `package.json` for clean offline/sandbox builds).
   - `pnpm test` (`desktop`, `tablet`, `mobile`): **30 / 30 passed** in 8.7s (`docs/test-report.md`).

## Latest Continuation — ODM Templates, Inventory Sync & Full 76-Route Verification
- Built dedicated `/odm` (`OdmIndexView`) and 12 `/odm/[slug]` (`OdmDetailView`) routes matching `reference/screenshots/desktop/odm-detail-1440x900.png` (dark inner banner, centered gallery showcase + dual CTAs, engineering scope checkpoints, 3-column Service Process flowchart, More Projects grid, and Inquiry form), reusing the locked design system without any visual token changes.
- Linked ODM cards from `/tailor-made-solution`, `/tailor-made-solution/[slug]`, Header Mega Menu, Footer and Sitemap.
- Synchronized `docs/site-map.md`, `docs/route-map.json`, `docs/local-page-inventory.json`, `docs/page-inventory.json`, `AGENTS.md`, `docs/design-system.md`, and `docs/implementation-plan.md` across all 76 application routes.
- Visually inspected `odm-index-1440x900.png` and `odm-detail-1440x900.png` (`59px` desktop header, `60px` mobile header, `overflow: false`).
- Verified `pnpm typecheck` (0 errors), `pnpm lint` (0 warnings), `pnpm build` (**86/86** build outputs), and `pnpm test` (**30/30 passed** across `desktop`, `tablet`, and `mobile` covering all 76 routes).

## Strict UI High-Fidelity Acceptance (Round 3 on `http://localhost:3000/`)
- Audited Round 2 captures across desktop, tablet, and mobile against `https://smartthermostatmanufacturer.com/`, establishing a strict 10-item P0/P1/P2 visual diff checklist (`docs/visual-diff-report.md`).
- Implemented all 10 code fixes without altering the core design system tokens:
  - Converted `< 992px` Homepage `Tailor-Made Solution` & `Applications` and `< 768px` Homepage `News` to 1-slide interactive carousels with pagination dots (`390×844` home height converged from `8887px` to **`5999px`** vs reference `6059px`, **-0.99% delta**).
  - Set desktop homepage top `.header` to pure `rgba(0, 0, 0, 0)` transparent (matching reference computed value exactly).
  - Fixed `390×844` Product Detail `follow-nav-bar` clipping so all 4 tabs (`Overview`, `Specifications`, `Downloads`, `Inquiry`) fit cleanly.
  - Made desktop `Tailor-Made Solution` cards reveal description + `Read More >` smoothly on hover/focus matching reference resting state.
  - Added `Environment`, `Development History`, and `Target Global Partners` structural bands to `About Us` (`1440×900` height converged from `3195px` to **`4641px`** vs reference `4856px`, **-4.4% delta**; `1280×800` **`4331px`** vs `4320px`, **+0.25% delta**).
  - Adjusted `1024×768` header height (`58px/48px`), mobile floating sidebar placement, 7-tab tablet/mobile symmetry, and contact inquiry padding.
- Rebuilt (`pnpm build`: 86/86 outputs, 0 TS/ESLint errors), deployed fresh production server directly on `http://localhost:3000/`, captured all 56 views + 4 interactions in Round 3 (`reference/comparison/local-round-3/` & `geometry-round-3.json`), and passed **30 / 30 Playwright tests** across `desktop`, `tablet`, and `mobile`.

## Reference Imagery Integration (User-Requested)
- Per explicit user instruction ("参考网站：https://smartthermostatmanufacturer.com/ 所有的图片 从这个网站中获取"), downloaded 98 verified binary images (0 failures) via `scripts/download-images.mjs` into `public/images/{hero,services,products,solutions,factory,blog,support}/`.
- Wired all real local images into `src/data/catalog.ts`, `HeroBanner`, `Header` (Mega Menu previews), `HomeSections`, `ProductsCatalog`, `ProductDetailView`, `TailorMadeSections` (including `/odm` & `/odm/[slug]`), `SolutionsSections`, `BlogSections`, `SupportSections`, and `CompanySections` while preserving BEOK Controls brand identity.
- Rebuilt (`pnpm typecheck`, `pnpm lint` 0 warnings, `pnpm build` 86/86 outputs), restarted `http://localhost:3000/`, passed **30 / 30 Playwright tests** (including HTTP `200 image/*` verification for every `<img>` across all 76 routes and `naturalWidth > 0` checks), and inspected Round 4 full-page screenshots (`reference/comparison/local-round-4/`).

## Heatnexis Brand, Red Logo & Browser Favicon
- Downloaded `https://www.heatnexis.com/reference/img/heatnexis-logo.png` (865×237 transparent RGBA PNG) into `public/images/brand/heatnexis-logo.png`.
- Updated brand identity across all 20 source & test files (`src/config/site.ts`, `src/app/`, `src/components/`, `src/data/`, `tests/site.spec.ts`) from BEOK Controls to **Heatnexis**, displaying the original crimson red logo across desktop Header, mobile Header, and Footer.
- Downloaded `https://www.heatnexis.com/reference/img/heatnexis-icon.png` (210×237 transparent RGBA PNG) into `public/images/brand/heatnexis-icon.png` and generated centered square browser/app icons: `src/app/favicon.ico` (16/32/48px), `src/app/icon.png` (64×64), and `src/app/apple-icon.png` (180×180).
- Verified `pnpm typecheck` (0 errors), `pnpm lint` (0 warnings), `pnpm build` (89/89 outputs), HTTP `200` responses for `/favicon.ico`, `/icon.png`, `/apple-icon.png`, and `<link rel="icon">` rendering on `http://localhost:3000/`.

## B2B Sales Micro-Refinements Across All Pages
- Applied subtle, high-impact B2B sales refinements across all 76 routes without redesigning layout or drifting from verified `src/styles/` design tokens:
  - Replaced internal developer/placeholder phrasing (`Concept placeholder`, `Pending Verified Factory Figures`, `public/downloads/`, `public/videos/`, `Development preview`) with crisp, honest B2B wholesale & OEM/ODM copy across Home, Products, Product Detail, Tailor-Made, ODM, Solutions, Blog, Support, About, Advantages, Join Us, Contact, Footer, and FloatingContact (zero invented specs, headcounts, or certifications).
  - Sharpened B2B conversion CTAs (`Explore OEM/ODM`, `Explore Category`, `Specs & B2B Quote` on product cards, `Request Sample` + `Request B2B Quote` on Product Detail, `Request ODM Quote` on ODM Detail, `Request Solution Quote` on Solutions, and inline B2B quote CTA in Blog articles).
  - Added a B2B `Inquiry Type` selector (`Wholesale / Distribution`, `OEM Private Label`, `Custom ODM Development`, `Sample & Datasheet Request`, `Technical / Engineering Support`) to `InquiryForm` while keeping truthful HTTP 503 local `.txt` draft behavior intact.
  - Fixed minor `"Heatnexis Controls"` text inconsistency in `Site.tsx`.
- Verified `pnpm typecheck` (0 errors), `pnpm lint` (0 warnings), `pnpm build` (`89/89` outputs), restarted fresh server on `http://localhost:3000/`, and passed **30 / 30 Playwright tests** (`10.1s`) across `desktop`, `tablet`, and `mobile`.

## Tailor-Made Solution Horizontal Accordion Animation Fix
- Audited live reference `https://smartthermostatmanufacturer.com/` `.iservice` CSS and hover state: confirmed desktop 4-strip horizontal flex accordion (`flex: 1 1 0%` resting `359×488px` → `flex: 1 1 42.9%` expanded `823×488px` while 3 siblings compress to `205×488px`), centered icon ring + title fading out, followed by bottom-left icon + bold title + 2-line description + white `Read More >` button gliding up from below.
- Rebuilt `.iservice-grid` and `a.iservice-card` in `src/components/HomeSections.tsx` and `src/styles/globals.css` to match the measured reference animation while preserving the `< 992px` mobile/tablet carousel.
- Visually verified `reference/comparison/local-iservice-{rest,hover-0,hover-1}.png` against `ref-iservice-{rest,hover-full}.png` and verified `pnpm build` (`89/89`) + `pnpm test` (`30/30 passed`).

## Header Mega Menu Dropdown Positioning Fix
- Fixed `.mega-menu` positioning in `src/components/Header.tsx` and `src/styles/globals.css`:
  - Switched `.nav-item` to `position: relative` and `.mega-menu` to `position: absolute; top: 100%` (eliminating detached screen-center offset and any vertical hover gap between header and dropdown).
  - Anchored each dropdown directly below its parent nav item (`Tailor-Made Solution`, `Products`, `Solutions`, `Blog` centered under their trigger; `Service & Support` and `About Us` right-aligned via `.mega-align-right` so they never clip off the right edge; compact widths at `<= 1199px` so `1024px` never clips on the left).
  - Added `.has-menu-open` solid black desktop header state while any dropdown/search is active (while keeping `< 992px` mobile header white).
- Verified **24 / 24** geometry assertions across all 6 dropdowns × 4 desktop viewports (`1920×1080`, `1440×900`, `1280×800`, `1024×768`: `gapTop: 0`, `clipLeft: false`, `clipRight: false`, `coversTrigger: true`) and **30 / 30** Playwright E2E/HTTP tests.

## UI-UX-Pro-Max Full-Site Redesign (All 76 Routes)
- Per explicit user request ("使用 ui-ux-pro-max 所有的页面帮我重新设计"), established a cohesive **Precision Thermal Engineering** design system in `src/styles/{tokens,typography,animations,globals}.css`:
  - Unified brand identity around **Heatnexis Crimson (`#C81E2B`)** + **Deep Obsidian (`#0B0F17`)** + **Cool Porcelain (`#F8FAFC`)**, replacing legacy `#0067e7` inline colors across all components.
  - Upgraded typography with tight geometric display headings, technical monospace kickers/reference badges (`.section-eyebrow`, `.detail-banner-kicker`, `.article-tag`), precision rounded geometry (`6px` / `10px` / `14px` / `999px`), frosted glass desktop header & sticky product tabs, and layered ambient shadows.
  - Enhanced B2B conversion architecture across all templates: Header `Get Quote` CTA pill, Hero dual CTAs + 4-pillar B2B Trust Bar, preserved 4-strip horizontal accordion Tailor-Made cards, segmented product showcase, framed studio catalog & product detail views, pre-footer B2B RFQ Callout Band, and deep obsidian footer with crimson top accent.
- Caught and fixed mobile `.iaboutus-band` stacking (`flex-direction: column` under `<= 991px`) via visual inspection of `redesign-home-390x844.png`.
- Verified `pnpm typecheck` (0 errors), `pnpm lint` (0 warnings), `pnpm build` (`89/89`), **24 / 24** Mega Menu desktop geometry checks, **30 / 30** Playwright E2E/HTTP tests across desktop/tablet/mobile, and desktop/mobile visual captures (`reference/comparison/redesign-*.png`).

## HD Commercial Imagery Upgrade (`public/images/`)
- Audited all 100 images in `public/images/` and identified blurry low-res reference downloads (`360×257` product shots at 3–11KB, `611×326` products banner, `524×357` ODM cards, `600×400` blog/video covers with competitor logos).
- Generated **14 brand-new ultra-HD (`1200×896`–`1376×768`) watermark-free studio & editorial images** before hitting `gemini-3.1-flash-image` `429 RESOURCE_EXHAUSTED` quota, and deployed them across all flagship visual slots:
  - Hero slides (`hero/slide-1.jpg`, `slide-2.jpg` with seamless obsidian feather-blend, plus portrait mobile crops), Tailor-Made 4 strips (`services/{smart-home,pcb,app,structural}.jpg`), Products Center hero lineup (`products/pro-banner.png`), Home dark studio showcase (`products/dark-1..10.jpg`), core studio catalog shots (`products/prod-{white,black,round}-*.png`, `prod-detail-1..3.jpg`), Solutions (`energy-saving`, `smart-home`, `oem-odm`), Factory/R&D (`home-about`, `env-1..5`, `rd-1..2`, `adv-rd-1..3`, `manufacturing`), and Blog/Video covers (`blog/art-1..3,7,9`, `support/vid-1,2,4,5,7,8`).
- Cleanly enhanced the remaining 35 secondary images (`< 1000px` wide) via 2× Lanczos resampling + gentle unsharp mask + Q92 re-encoding so zero low-resolution thumbnails remain anywhere on the site.
- Verified `pnpm build` (`89/89`), `pnpm test` (**30 / 30 passed** including HTTP `200 image/*` verification for every rendered `<img>`), and visually verified fresh HD captures on `http://localhost:3000/`.

## Shanghai Contact Address & Cloudflare Workers Static Build Setup
- Updated site contact details across `src/config/site.ts`, `Footer.tsx`, `CompanySections.tsx` (`ContactPageView`), `FloatingContact.tsx`, and `Organization` JSON-LD (`src/app/[[...slug]]/page.tsx`): Address **People's Square, Huangpu District, Shanghai, China** (with authentic OpenStreetMap Shanghai People's Square map `public/images/factory/contact-map.jpg`), WhatsApp **+86 173 0176 0334** (`https://wa.me/8617301760334` + scannable QR code `public/images/brand/whatsapp-qr.png`), Email **sean.org.cn@gmail.com** (`mailto:sean.org.cn@gmail.com`).
- Configured Next.js 16 pure static export (`output: 'export'`, `images: { unoptimized: true }` in `next.config.ts`) outputting all 76 routes, `404.html`, `sitemap.xml`, `robots.txt`, and icons into `out/`.
- Migrated `/search` (`SearchView.tsx`) and `/blog` pagination (`BlogSections.tsx`) to client-side `useSearchParams()` inside `<Suspense>`, and moved `/api/inquiry` (HTTP 503) to native Cloudflare Worker `worker/index.ts` wired via `wrangler.toml` (`name = "waimao"`, `[assets] directory = "out"`, `not_found_handling = "404-page"`, `run_worker_first = ["/api/*"]`).
- Added local Cloudflare-parity preview server `scripts/serve-out.mjs` (`pnpm start`) and verified `pnpm build` (`88/88` static outputs), `pnpm typecheck` (0 errors), `pnpm lint` (0 warnings), and **30 / 30 Playwright tests** directly against `out/`.
- Committed and pushed to `origin/prod` to trigger the Cloudflare Workers build.

## B2B Specifier & Conversion Optimization Suite (`ui-ux-pro-max`)
- Benchmarked global industrial HVAC B2B UX patterns and executed `ui-ux-pro-max` checks to upgrade buyer discovery, technical evaluation, and RFQ handoff across all 76 routes without fabricating credentials or altering truthful HTTP 503 inquiry behavior:
  - **Multi-Model RFQ Shortlist & Side-by-Side Comparison (`src/components/B2BShortlist.tsx`)**: Buyers can shortlist up to 12 models (`+ RFQ`) and compare up to 4 models side-by-side (`Compare`) in a modal matrix with a **Highlight Differences** toggle, header counter badge, and floating sourcing dock.
  - **3-Tier B2B Collaboration Matrix (`src/components/B2BSections.tsx`)**: Added transparent `Wholesale & Distribution`, `OEM Brand Customization`, and `Custom ODM Development` comparison cards on Homepage and `/tailor-made-solution`.
  - **Parametric Catalog & Specifier Detail (`ProductsCatalog.tsx`, `ProductDetailView.tsx`)**: Added SKU badges on cards, Form-Factor interface filter chips (`Touch Panel`, `Rotary Dial`, `Radiator TRV`, `Actuator & Hub`), category model counts, above-the-fold 4-tile Specifier Summary Strip, WhatsApp engineering consult link, and sticky nav quick-quote CTA.
  - **4-Channel Truthful RFQ Draft Handoff (`InquiryForm.tsx`)**: Auto-attaches shortlisted models + URL tier presets, adds `Order Scope` & `Target Regional Standard` selectors, keeps truthful HTTP 503 notice, and adds 1-click **Send Draft via WhatsApp**, **Open in Email Client**, **Copy RFQ Brief**, and **Download `.txt`**.
  - **Predictive SKU Search & Universal Conversion (`Header.tsx`, `SearchView.tsx`, `SupportSections.tsx`, `BlogSections.tsx`)**: Added instant product/ODM search preview in Header, expanded `/search` across SKUs/FAQs/Downloads with anchor jump IDs, added mobile drawer B2B CTA buttons, and added `<B2BCtaBand />` across all inner hub pages.
- Verified `pnpm typecheck` (0 errors), `pnpm lint` (0 warnings), `pnpm build` (`88/88` static outputs), and **33 / 33 Playwright E2E + HTTP tests** across `desktop`, `tablet`, and `mobile`.

## Seamless Looping Background Videos (`public/videos/bg/*.mp4`)
- Evaluated Google Gemini Veo (`NOT_FOUND`, retired 2026-10-22) and Gemini Omni Interactions API (`gemini-omni-1.2-flash` / `1.1-flash` / `flash-preview`, returned `RESOURCE_EXHAUSTED` due to project billing/quota limits); per user choice, synthesized **5 seamless-looping 1280×720 30fps silent H.264 MP4 background videos** directly from the existing HD reference photos using vectorized 2.5D depth parallax & scene-matched optical lighting (`hero-thermostats.mp4`, `hero-rd-lab.mp4`, `hero-smart-home.mp4`, `factory-smt.mp4`, `engineering-pcb.mp4`, `622 KB`–`1.0 MB` each, `7.0s`).
- Created `<BackgroundVideo />` (`src/components/BackgroundVideo.tsx`) with layered static `<picture>` poster + `<video autoPlay muted loop playsInline>`, CSS `prefers-reduced-motion` fallback (`src/styles/globals.css`), and Pause/Play control in `HomeHeroBanner` (`HeroBanner.tsx`).
- Wired background videos across Homepage Hero slides (`src/data/catalog.ts`), Homepage Company Introduction factory band (`HomeSections.tsx`), and all Inner Page Hero Banners (`HeroBanner.tsx`), and upgraded `scripts/serve-out.mjs` with `video/mp4` MIME + HTTP `206 Partial Content` byte-range streaming.
- Verified `pnpm typecheck` (0 errors), `pnpm lint` (0 warnings), `pnpm build` (`88/88` outputs with `out/videos/bg/*.mp4`), live HTTP `206` Range responses, and **36 / 36 Playwright E2E + HTTP tests** across `desktop`, `tablet`, and `mobile`.

## Typography System, Image Overhaul & Global B2B Conversion Optimization
- **Self-Hosted Web Fonts & Modular Typography (`src/app/layout.tsx`, `src/styles/{tokens,typography,globals}.css`)**:
  - Configured `Plus_Jakarta_Sans` (`--font-jakarta`), `Inter` (`--font-inter`), and `JetBrains_Mono` (`--font-jetbrains`) via `next/font/google`, bundled cleanly into `17` self-hosted `.woff2` font files in `out/_next/static/media/`.
  - Enforced modular type scale (`--text-base: 16px`, `--text-prose: 17px`, strict `--text-xs: 12px` minimum floor across every component and stylesheet), `font-variant-numeric: tabular-nums` on SKUs/counts/specs, and `16px` mobile inputs below `768px`.
- **Brand Contrast Logo & Complete Image Pipeline Cleanup (`public/images/`, `Header.tsx`, `Footer.tsx`, `catalog.ts`)**:
  - Built dark-background light logo `public/images/brand/heatnexis-logo-light.png` (vivid crimson emblem + crisp `#FFFFFF` wordmark) displayed on dark desktop header (`>=992px`) & dark footer, automatically switching to `heatnexis-logo.png` on `<992px` white mobile header via CSS.
  - Replaced blurry/off-tone product cutouts, green-screen ODM placeholders (`services/odm-1..12.jpg`), competitor-banner `/about/join-us` photos (`factory/join-1.jpg`, `join-2.jpg`), signage-heavy `factory/about-building.jpg`, split solution collages (`solutions/{underfloor,commercial,boiler}.jpg`), harsh white-box blog cards (`blog/art-4,5,6,8.jpg`), and white-letterboxed `support/vid-6.jpg` across uniform `1200×900` `#F1F3F6` porcelain studio frames (`99/99` assets verified).
- **Layout, Framing & Lazy-Load Fixes**:
  - Removed `loading="lazy"` across site image grids so below-the-fold product cards, ODM showcases, and Footer QR load reliably without blank frames; updated product cards/gallery to `4:3` `img-cover` framing; fixed `/about` `.about-inline-stats` horizontal overflow; removed cliché backdrop behind Contact `#inquiry`; added `data-sourcing-bar="open"` awareness so `.aside-module` clears `.b2b-sourcing-bar` without collision (`3px` clearance, `overlaps: false`); and removed redundant `flex: none` at `<=991px` on `a.iservice-card` (`src/styles/globals.css`) so Card 0 (`Smart Home Integration`) never collapses during viewport transitions.
- **Global B2B Foreign-Trade UX Upgrades (`ProductsCatalog.tsx`, `B2BSections.tsx`, `ProductDetailView.tsx`)**:
  - Added scannable `capabilities` pills on `ProductCard` and a **Protocol** filter bar (`All Protocols`, `WiFi / App`, `RF Wireless`, `Zigbee / Hub`, `Modbus / BMS`) with word-boundary matching alongside Form-Factor chips.
  - Added `<B2BSourcingWorkflow />` (4-Step Export Execution Pipeline + Regional Standard Fitment bar) on the Homepage, concise `HeroSlide.subtitle` lines, 4 visual thumbnail previews (`Front`, `Back`, `Dimensions`, `Wiring`), **Copy Model Link**, **Print / Save Spec PDF** (`window.print()`), and `@media print` stylesheet rules.
- **Verification**:
  - `pnpm typecheck`: 0 errors.
  - `pnpm lint`: 0 warnings.
  - `pnpm build`: **88 / 88** static pages built cleanly (`next build --webpack`).
  - `pnpm test` (`tests/site.spec.ts` & `tests/http.spec.ts`): **42 / 42 passed** (`desktop` 1440×900, `tablet` 768×1024, `mobile` 390×844), verifying typography floor (`>=16px` body, zero visible sub-12px text), full-page image readiness, adaptive Header logo, `/about` stats bounds, Protocol filters, `4` visual gallery thumbnails, hero videos, and HTTP `503` inquiry draft truthfulness.
  - Desktop/mobile geometry & visual inspection (`reference/comparison/b2b-opt/`): confirmed **0** nav-wrapping/horizontal-overflow issues across `1440×900`, `1280×800`, `1024×768`, **12 / 12** Mega Menu dropdown checks (`clipLeft: false`, `clipRight: false`), zero `.b2b-sourcing-bar` vs `.aside-module` overlap, and visually verified full-page screenshots across 10 desktop + 3 mobile routes.

## Multi-Channel Real-Time `/api/inquiry` Delivery (`Email / Feishu / WeCom / WeChat`)
- Built shared Web-Standard delivery router [worker/inquiry.mjs](worker/inquiry.mjs) (+ TypeScript types `worker/inquiry.d.ts`) executed identically on **Cloudflare Workers** (`worker/index.ts`) and **Node preview** (`scripts/serve-out.mjs` with zero-dependency `.env.local`/`.env` loading):
  - **Email (`RESEND_API_KEY`)**: Resend API with `reply_to` set to buyer email, multi-recipient support (`INQUIRY_TO_EMAIL`), and XSS-escaped HTML + plaintext B2B RFQ summary.
  - **Feishu Bot (`FEISHU_WEBHOOK_URL` + optional `FEISHU_WEBHOOK_SECRET`)**: Structured red interactive card with verified Feishu v2 HMAC-SHA256 signature (`timestamp` + `sign`).
  - **WeCom Group Bot (`WECOM_WEBHOOK_URL`)**: Formatted Markdown notification with full RFQ context and shortlisted SKUs.
  - **Personal WeChat (`SERVERCHAN_SENDKEY`)**: ServerChan HTTPS push alert.
  - **Strict Truthfulness & Validation**: Returns HTTP `503` when zero channels are configured; rejects bots (`website` honeypot) or invalid fields (`400`) before any upstream call; returns `200` with `HN-RFQ-YYYYMMDD-XXXX` + confirmed `deliveredChannels` when at least 1 channel succeeds; returns `502` if all upstream channels fail (`has not been sent`).
- Upgraded `src/components/InquiryForm.tsx` and `src/styles/globals.css`: checks `GET /api/inquiry` on mount, automatically switches button to `Send B2B Inquiry` when live channels are configured (staying `Prepare Inquiry` when `configured === false`), renders green `.inquiry-success-result` tracking card + downloadable `.txt` receipt on `200`, and retains full 4-channel local draft handoff on `503`/`502`.
- Documented configuration in `.env.example` and `docs/inquiry-notifications.md`.
- **Verification**:
  - `node --test tests/inquiry-delivery.test.mjs`: **6 / 6 passed** (unconfigured 503, 4-channel happy path + HMAC crypto verification + HTML escaping, 400 validation/honeypot, partial upstream failure 200, total failure 502, `serve-out.mjs` subprocess HTTP E2E).
  - `pnpm typecheck`: 0 errors.
  - `pnpm lint`: 0 warnings, 0 errors.
  - `pnpm build`: **88 / 88** static pages built cleanly.
  - `pnpm test` (`BASE_URL=http://127.0.0.1:3199`): **45 / 45 passed** across `desktop`, `tablet`, and `mobile` (verifying both `503` unconfigured draft mode and mocked `200` live confirmation + `502` fallback UI behavior).

## Official HeatNexis Brand Card Identity Refresh (`Shanghai HeatNexis Industrial Co., Ltd.`)
- **Logo & Favicon Extraction**: Extracted crisp transparent flame logos from the user's official brand card with inverse white-background alpha matting (zero white halo on dark surfaces): `public/images/brand/heatnexis-logo.png` (`900×248` for white mobile header), `public/images/brand/heatnexis-logo-light.png` (`900×248` white "Heat" + crimson flame/"Nexis" for dark desktop header & footer), `public/images/brand/heatnexis-icon.png` (`256×256`), `src/app/favicon.ico`, `src/app/icon.png` (`64×64`), and `src/app/apple-icon.png` (`180×180`).
- **Color Palette & Brand Casing**: Aligned primary crimson token `--color-primary` in `src/styles/tokens.css`, all translucent `rgba(215, 25, 32, ...)` accents in `src/styles/globals.css`, and email header `#d71920` in `worker/inquiry.mjs` to `#D71920`, and standardized visible brand casing `Heatnexis` -> `HeatNexis` across `src/`, `worker/`, `tests/`, `docs/`, and `.env.example`.
- **Corporate Entity, Official Domain & Slogan**: Populated `Shanghai HeatNexis Industrial Co., Ltd.` / `上海赫耐思实业有限公司`, `www.heatnexis.com` (`https://www.heatnexis.com`), and `Smart Heating, Better Living` across `src/config/site.ts`, `src/app/layout.tsx`, `src/app/[[...slug]]/page.tsx` (`Organization` JSON-LD), Hero & Home Company Introduction (`catalog.ts`, `HomeSections.tsx`), `/about` & `/contact` (`CompanySections.tsx`), `Footer.tsx`, and legal pages (`pages.ts`, `Site.tsx`).
- **Verification**:
  - `node --test tests/inquiry-delivery.test.mjs`: **6 / 6 passed**.
  - `pnpm typecheck`: 0 errors; `pnpm lint`: 0 warnings, 0 errors; `pnpm build`: **88 / 88** static pages.
  - `pnpm test` (`SKIP_ENV_FILE=1`, `BASE_URL=http://127.0.0.1:3199`): **45 / 45 passed** across `desktop`, `tablet`, and `mobile`.
  - Visual screenshot audit (`reference/comparison/brand-update/{home-top,footer,about,contact,home-mobile-top}.png`): confirmed crisp flame logo rendering on both dark `#0B0F17` and light `#FFFFFF` headers/footer, harmonized `#D71920` crimson accents, and clean entity/slogan typography.

## Active Local Server & Remaining External Blockers
- Scoped Git commits created on branch `prod`, preserving all unrelated deletions outside the new implementation scope.
- Fresh production server live on `http://localhost:3000/`.
- Remaining items are strictly commercial inputs (approved photography, verified datasheets/PDFs/videos, live inquiry backend credentials, legal copy, human translations) documented in `docs/required-materials.md`.
