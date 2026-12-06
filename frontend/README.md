# React + TypeScript + Vite

## Visual foundation

Authentication uses the public layout; authenticated family and member flows use the application layout. Navigation is persistent on desktop and collapsible on mobile.

Shared visual components are in `src/components/Visual.tsx`, layouts in `src/layout/Layouts.tsx`, and color, surface and spacing foundations in `src/styles/tokens.css` and `src/App.css`. Use the shared button, field, panel, message, empty-state, list and binary-control patterns for existing flows. Messages include text and an appropriate status or alert role.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

The development proxy defaults to `http://backend:8080` for Compose. Set
`ORACULUM_BACKEND_URL` before starting Vite to use a different backend. Run
`node --test tests/proxy-check.mjs` to verify both proxy configurations.
Run `npm run lint:eslint` for ESLint and `npm run lint` for Oxlint.
Run `npm run build` for the frontend build and `npm run test:e2e` for
Playwright. The integrated member scenario requires a healthy backend and an
isolated PostgreSQL database. Set `PLAYWRIGHT_PORT` to use a different local
frontend port; CI starts its own server and does not reuse an existing one.
CI job logs identify the tested revision and failed validation.
CI publishes sanitized test-count summaries and a validation report, including
after failures. Detailed diagnostics remain in the job logs; raw browser traces
and test reports are not uploaded.
PRs containing only recognized documentation run a diff check instead of the
full CI gates. Mixed or unrecognized changes run all PR gates; classification
errors fail the workflow rather than approving a reduced run.

Dependabot runs independently of the CI workflow; its repository settings must
be confirmed by an administrator.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
