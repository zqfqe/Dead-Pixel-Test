# Signal Strip — selected design, production transfer contract
Owner selected C on 2026-12-11. This is a design/engineering handoff, not a modification of canonical pages. See approval.md and UI-V3-STUDY-20261211.md.

## Task and scope
Existing site only. Operate: start eight-color static inspection, mark and recheck, exit/export. Read: guides and limits. Preserve EN/PT-BR, all existing routes, canonical/hreflang, schema, index/noindex policy, SEO/GEO text, event/report/consent logic, browser engine and ads. No new runtime dependencies.
CI workflow current baseline verifies 54 canonical sitemap entries, not the earlier README count. Maintain actual baseline; do not change URL count for redesign.

## Selected composition
Desktop 1440x900: max 1240 shell, 940 workbench, prominent H1, horizontal launch strip with real device selector and launch CTA, exact static preview <=230px, eight swatches, report below. Mobile 390x844: 16px gutters, compact borderless setup, 48px start, 105px preview, four-column swatches, report. Original selected prototype launch button bottom 386.1/402.1px respectively. These are prototype geometry, not production evidence. No prototype direction selector in real site. Actual translation and navigation may change measured geometry; require start wholly visible before fold without hiding controls.
Semantic colors page #faf9f5, surface #ffffff, text #202d26, muted #57675d, action #254d39, on-action #fff, border #d9dfd5, palette #f0f2eb, selected #31583f, keyboard focus #397cd7, exit #952b2b. System type, 15px/1.55 body, expressive H1, small monospace label, tabular counters. 5–12px radius; minimal shadow. 150ms control feedback only, reduced motion zero; never animate test pixels. Original pixel matrix rather than stock graphics. No new logo asset deployment without brand check.
Advanced tools get task-specific layout, not a blanket clone of C or unapproved B. Metrics and article pages keep appropriate hierarchy.

## Production sequence and blockers
1. Finish frontier evidence (private permitted local captures; network DNS unavailable in chat), generate official candidate asset plan.
2. Preserve exact reviewed prototype/screenshots and finalize design/art-direction/lock. Local eight-file hash manifest is prepared but full gate remains NOT APPROVED. No fabricated approval.
3. Adapt actual shared ScreenInspection component (existing engine stays); homepage layout and responsive CSS; existing full-screen paths and result state untouched. Verify actual screenshots and mobile geometry, full-screen, keyboard, touch, restore/export, PT-BR.
4. Extend to applicable route families; run existing browser, crossbrowser, legacy, ad, static SEO tests; independent final review. No deployment until passed.
Prior draft PR #12 CI run 48739041201 failed specifically in browser checks; typecheck, build, preview noindex and production sitemap checks passed. Do not merge prior draft. Full research gate and formal lock block canonical-page changes.
