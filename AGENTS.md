# idotbig - Agent Guidelines

## Project Purpose
idotbig is a free educational/digital learning platform (Richa Enterprises digital initiative). Pure static HTML5/CSS3/ES6 JavaScript, deployed as static files to Cloudflare Pages. No frameworks, no build step.

## Core Rules (mirrors .clinerules - keep both in sync)
- Zero frameworks / zero build step (no package.json, node_modules, React, Vue, Tailwind, Bootstrap, jQuery, Vite, Webpack)
- Zero paid backend APIs - all widgets run 100% client-side (speechSynthesis, localStorage, DOM)
- Mobile-first at 360px, then >= 768px
- Design tokens in assets/tokens.css (do not modify unless explicitly requested)
- Relative paths only: assets/... at root, ../assets/... in subfolders. Never leading slashes.
- Daily tile additions: ONLY edit data/*.json (and sitemap.xml if a new standalone HTML page was added)
- All interactive elements >= 44px tap target (--tap)

## Files Excluded from Cloudflare Pages Deploy
The following dev artifacts are kept locally but must NOT be included in the static publish output:
- tools/publish_server.py
- tools/post-helper.html
- _replace32.js

These are excluded via the Git provider ignore mechanism / Cloudflare Pages build configuration (e.g., a clean export step or deploy filter) so they never reach the live deployment. Do NOT delete them blindly - they may be needed locally.

## NEVER Commit Paid Product Sources
Paid .zip product sources, build artifacts, and release archives must NEVER be committed to this public repo. They belong in the separate private idotbig-products repo. This repo is public and must contain only: site pages, assets, data JSON, sitemap, robots.

## Data Model: access field
Every tile in data/*.json includes (alongside existing badge/badgeType for backward compatibility):
- "access": "free" | "paid"

Free items = interactive/preview widgets and open content. Paid items = Superprofile .zip product kits (Rs200 / Rs500 badges: badgeType "200" or "500").

## Unified Checkout CTAs
- Free cards: stay on interactive/preview routes (url: "#section" or niche page anchor)
- Paid cards: navigate directly to their Superprofile checkout URL (superProfileUrl field)
- assets/app.js renders a Free/Paid pill on each tile based on the access field
- assets/style.css defines the pill styles (.pill-access / .access-free / .access-paid)

## Trust & AdSense Pages
Lightweight static routes (subfolders with index.html, following existing niche pattern):
- about/index.html
- contact/index.html
- privacy/index.html
- terms/index.html

All linked in the shared footer of every page. sitemap.xml and robots.txt kept in alignment.

## Motion & Performance Guardrails
- Animate ONLY transform and opacity properties
- Respect prefers-reduced-motion: reduce (disable animations when active)
- Keep bundles lean: no external dependencies, total page weight well under 100 KB gzipped
- Reference these repos for UI/micro-interaction PATTERNS ONLY (do not import heavy dependencies):
  - https://github.com/shifulegend/awesome-ui-interactions
  - https://github.com/silvvrodriguez/micro-interactions-library
  - https://github.com/sergey-pimenov/awesome-web-animation
  - https://github.com/awesomelistsio/awesome-ui-components
  - https://github.com/motiondivision/motion
  - https://github.com/iurvish/uselayouts

## Sitemap & robots.txt
- sitemap.xml must list every index.html route (including about/contact/privacy/terms)
- robots.txt disallows /data/*.json, /assets/*.css, /assets/*.js

## Commit / Deploy Workflow
1. Sanity-check: validate all data/*.json parse, check new page links resolve
2. git add <files>, git commit -m "clear message", git push to origin/master
3. Push to GitHub triggers Cloudflare Pages static deploy
