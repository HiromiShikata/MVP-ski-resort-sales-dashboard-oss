# Ski Resort Sales Dashboard

A prototype dashboard that forecasts and analyzes ski resort sales. It is built with React, shadcn/ui, Cloudflare Workers, and D1.

Status: under development (prototype). Not production-ready, and the forecast logic and screens may change.

## Configuration

No credentials or deployment identifiers are included in this repository. Provide your own values for database and storage bindings, and supply secrets through environment variables or your platform's secret store.

## Local commands

- `npm ci`
- `npm run dev`
- `npm run lint`
- `npm run typecheck`
- `npm test`
- `npm run build`
- `npm run e2e`

The pre-push hook runs `npm run lint`, `npm run typecheck`, and the vitest tests affected by the commits being pushed. CI runs the tests affected by the change against the base branch in four parallel shards on every pull request and on pushes to `main`, and fails unless every shard succeeds. When the change touches a vitest or vite config, `package.json`, `package-lock.json`, or a `tsconfig*.json` file, the shards run the whole suite instead (`scripts/ci-test-scope.sh` decides).

The app is served only under the path in `src/shared/app-path.ts`. Requests outside that path return 404. E2E tests use a local Worker and local D1.

## Deployment

Deployment is manual and runs only from the `main` branch: run the `workflow_dispatch` action on `main` and enter `production` for `target_environment`. The workflow checks the branch and input before changing deployment files.

The `production` environment must have required reviewers and a deployment branch restriction to `main`; the deploy fails without either approval gate. Store the five secrets `APP_PATH_ID`, `D1_DATABASE_ID`, `SUPER_ADMIN_LOGIN_ID`, `CLOUDFLARE_API_TOKEN`, and `CLOUDFLARE_ACCOUNT_ID` as secrets of the `production` environment, not as repository secrets. Do not commit their values.

## License

MIT. See [LICENSE](LICENSE).
