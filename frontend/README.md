# React + TypeScript + Vite

## Visual foundation

Authentication uses the public layout; authenticated family and member flows use the application layout. Navigation is persistent on desktop and collapsible on mobile.

Shared visual components are in `src/components/Visual.tsx`, layouts in `src/layout/Layouts.tsx`, and color, surface and spacing foundations in `src/styles/tokens.css` and `src/App.css`. Use the shared button, field, panel, message, empty-state, list and binary-control patterns for existing flows. Messages include text and an appropriate status or alert role.

This template provides a minimal setup to get React working in Vite with HMR.

The development proxy defaults to `http://backend:8080` for Compose. Set
`ORACULUM_BACKEND_URL` before starting Vite to use a different backend. Run
`node --test tests/proxy-check.mjs` to verify both proxy configurations.
Run `npm run lint:eslint` for ESLint.
Run `npm run build` for the frontend build and `npm run test:e2e` for
Playwright. The integrated member scenario requires a healthy backend and an
isolated PostgreSQL database. Set `PLAYWRIGHT_PORT` to use a different local
frontend port; CI starts its own server and does not reuse an existing one.
CI job logs identify the tested revision and failed validation.
CI publishes sanitized test-count summaries and a validation report, including
after failures. Detailed diagnostics remain in the job logs; raw browser traces
and test reports are not uploaded.
CI runs only the gates for the areas changed by a PR or `develop` push:
documentation only runs a diff check; `frontend/**` runs the frontend build and
Playwright; `backend/**` runs the backend build, unit, integration and
Playwright. Frontend and backend together, CI, infrastructure or unrecognized
paths run all gates (see Quality Gates in `docs/ai-handbook.md`).
The frontend build job also runs ESLint and `npm audit` (high or critical
runtime vulnerabilities fail it); the backend build job also runs Checkstyle
and Spotless.

Dependabot version and security updates are configured in
`.github/dependabot.yml` and run independently of the CI workflow.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).
