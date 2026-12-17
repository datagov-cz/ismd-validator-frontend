# Environment variables

Start with [`.env.local.example`](../.env.local.example). Restart the local server after editing `.env.local`.
The [Docker build](../Dockerfile) excludes `.env*` through [.dockerignore](../.dockerignore).

## Next.js server

| Variable | Default | Effect |
| --- | --- | --- |
| `BE_URL` | Unset outside Compose | Base address including the backend context path, without a trailing slash. Required for conversion and Swagger. A missing value returns HTTP 500 from the backend route. |
| `SITE_STATUS` | `live` | Accepts `live`, `coming_soon` or `maintenance`. Unknown values fall back to `live`. |
| `SITE_PREVIEW_SECRET` | Unset | Enables preview for a gated site. Empty or whitespace-only values and the reserved value `ne` disable preview. |
| `OTEL_SERVICE_NAME` | Unset | Service name for Azure Monitor. Both telemetry settings must be present at server startup. |
| `APPLICATIONINSIGHTS_CONNECTION_STRING` | Unset | Server-side Application Insights destination. Supply through the deployment's secret store. |
| `environment` | `development` | Lowercase identifier passed to the browser through the Environment context. Keep it free of secrets. |
| `NODE_ENV` | Set by Next.js for local scripts | Use `production` for a deployment. Compose defaults this to `development`. |
| `PORT` | `3000` | HTTP port. Set in the shell before starting Next.js, e.g. `PORT=3001 npm run dev`. |

### Maintenance and preview

```sh
SITE_STATUS=maintenance npm run dev
```

Open [the root page](http://localhost:3000/validujeme) and check the maintenance heading and reduced navigation.
The [proxy](../src/proxy.ts) rewrites matching requests internally. The address bar keeps the requested path.
This includes the conversion and Swagger routes. Static assets and the health and auth prefixes in the matcher are exempt.

With a configured preview secret, open `/validujeme?nahled=<secret>` over HTTPS in a trusted browser.
The server redirects to the URL without the parameter and sets the `dia-nahled` cookie for 30 days
(`HttpOnly`, `Secure`, `SameSite=Lax`, path `/`). Use `?nahled=ne` to remove it.
Rotating the secret invalidates previous cookies. Keep preview URLs out of tickets, screenshots and logs.

## Public build settings

Next.js embeds public values in the browser bundle. Rebuild the app after a change.
The current Compose build passes only `NODE_ENV`. To customize public settings in a container, supply them in the build stage before `npm run build`.

| Variable | Default | Effect |
| --- | --- | --- |
| `NEXT_PUBLIC_BASE_PATH` | `/validujeme` | Next.js base path, Axios prefix and Swagger iframe. The manifest, icon paths and header link still assume `/validujeme`. Review these before deploying under a new prefix. |
| `NEXT_PUBLIC_CONVERT_FORMAT` | `json` | Send `json` for JSON-LD or `ttl` for Turtle. The value also controls the output filename and MIME type. |
| `NEXT_PUBLIC_INCLUDE_DETAILED_REPORT` | Unset | The exact string `true` sends `includeDetailedReport=true`. Otherwise the form omits this field and the backend applies its default. |

## Compose settings

[Compose](../docker-compose.yml) reads these settings when it creates the service. Put them in the shell or a Compose env file.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VALIDATOR_BE_URL` | `http://ismd-validator-backend:8080/validujeme` | Sets `BE_URL` inside the container |
| `VALIDATOR_FRONTEND_IMAGE` | `ghcr.io/datagov-cz/ismd-validator-frontend-dev:latest` | Image for the standard Compose file |
| `VALIDATOR_FRONTEND_PULL_POLICY` | `missing` | Controls image pulls |
| `VALIDATOR_FRONTEND_PATH` | `.` | Source directory used by [the build override](../docker-compose.build.yml) |
