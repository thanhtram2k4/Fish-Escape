# Vercel Preview Skill

## When to Use
When deploying a preview build to Vercel (Phase 08 or when explicitly approved).

## Prerequisites
- `npm run build` passes.
- `npm run quality` passes.
- `npm run test:browser` passes.
- Human approval for preview deployment.

## Steps
1. Run `npm run build`.
2. Verify `dist/` output exists and contains index.html.
3. Run `vercel` (preview deployment, NOT production).
4. Record the preview URL.
5. Open the preview URL in a browser.
6. Verify: page loads, canvas renders, menu works, no JS errors.
7. Document results in evidence file.

## Blocked
- `vercel --prod` — ALWAYS requires human approval.
- `vercel deploy --prod` — ALWAYS requires human approval.
- DNS or domain changes — ALWAYS requires human approval.

## Local Preview Alternative
```bash
npm run build && npm run preview
```
Opens a local preview of the production build at http://localhost:4173.
