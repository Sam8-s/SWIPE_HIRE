# Contributing to SwipeHire

Thanks for contributing to SwipeHire!

## Development Workflow

1. **Fork and clone** the repository, then install dependencies:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   - Copy `.env.example` to `.env.local`.
   - For offline/demo work without external accounts, set `NEXT_PUBLIC_DATA_MODE=mock`.
3. **Create a feature branch**:
   ```bash
   git checkout -b feat/your-feature-name
   ```
4. **Follow project conventions**:
   - All domain entities belong in `types/index.ts`.
   - UI components and pages read/write data strictly through `lib/data/` (`DataService`) or `useAppState()`, never calling job APIs or Supabase directly from UI components.
   - Use shared UI primitives from `components/ui/`.
   - Never use `any`, never hardcode API keys or model names, and never commit `.env.local`.

## Quality Checks Before Opening a PR

Run all checks locally before pushing:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

For end-to-end verification (first-time setup requires `npx playwright install chromium`):

```bash
npm run test:e2e
```
