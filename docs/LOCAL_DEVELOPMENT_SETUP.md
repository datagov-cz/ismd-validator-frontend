# ISMD Validator Frontend – Local development

[Prerequisites](#prerequisites) · [Local setup](#local-setup) · [Docker Compose](#docker-compose) · [API client](#api-client) · [Assets](#assets)

## Prerequisites

| Component | When needed |
| --- | --- |
| Node.js 26 LTS and its npm | Local development and builds. The [version file](../.nvmrc), Docker stages and GitHub Actions use the same major. |
| ISMD Validator Backend | Conversion, OpenAPI and Swagger. The frontend build runs independently. |
| Java 17 and Maven wrapper | Only for running the backend from source |
| Docker with Compose v2 | Only for the container setup |

## Local setup

1. From the frontend repository root, select the Node version with `nvm use` or install it with `nvm install`. If you manage Node another way, check `node -v` and `npm -v`.
2. Run `npm ci` to install the committed lockfile. On first setup, copy [the example](../.env.local.example) to `.env.local`. Keep existing local overrides.
3. Start the validator backend in a second terminal. With a sibling checkout, run

   ```sh
   cd ../ismd-validator-backend/ismd-backend-validator
   ./mvnw spring-boot:run -Dspring-boot.run.profiles=localhost
   ```

4. Run `npm run dev` in the frontend root and open [the Czech form](http://localhost:3000/validujeme). Use [the environment reference](ENVIRONMENT_VARIABLES.md) if the backend runs on a different host.
5. Check OpenAPI on both sides. Each response should be JSON containing an `openapi` version and `paths`.

   ```sh
   curl -fsS http://localhost:8082/validujeme/v3/api-docs
   curl -fsS http://localhost:3000/validujeme/v3/api-docs
   ```

If only the second request fails, check `BE_URL` in the Next.js process and `SITE_STATUS`.
A maintenance page may return HTTP 200 with HTML. See [testing and troubleshooting](TESTING_CI_PITFALLS.md).

## Docker Compose

Start the validator backend on the shared `ismd-network`. From the frontend root, choose one command.

```sh
# Use the configured image (defaults to the dev image from GHCR)
docker compose up

# Build this checkout and run it using production settings
NODE_ENV=production docker compose -f docker-compose.yml -f docker-compose.build.yml up --build
```

Both options publish port 3000. Stop the local Next.js process first. Run `docker compose down` to stop the frontend stack.
The [Dockerfile](../Dockerfile) builds the app and installs only production dependencies in the runtime image.
The runtime starts `npm start` as the unprivileged Node user. Compose defaults `NODE_ENV` to `development`, so set it explicitly when reproducing a production build.

| Where Next.js runs | Backend location | Setting |
| --- | --- | --- |
| Host | Local Java process or published container port | `BE_URL=http://localhost:8082/validujeme` |
| Compose | Backend on the same Docker network | Default `VALIDATOR_BE_URL=http://ismd-validator-backend:8080/validujeme` |
| Docker Desktop | Backend on host port 8082 | `VALIDATOR_BE_URL=http://host.docker.internal:8082/validujeme` |

For WSL or a remote host, use a hostname reachable from the Next.js process. Test it there with the first curl command.

## API client

[Orval](../orval.config.cjs) reads the OpenAPI definition **directly** at `http://localhost:8082/validujeme/v3/api-docs`.
Changing `BE_URL` affects the running proxy only. Check for local edits before regeneration.

```sh
git status --short src/api/generated.ts
npm run generate:api
git diff -- src/api/generated.ts
npm run check-types
npm run lint
```

The command replaces [generated.ts](../src/api/generated.ts). Review changes to response types, multipart fields and paths.
Orval uses the React Query client with Axios and the [shared mutator](../src/axios-instance.ts).
The wizard constructs its own multipart requests in [Step2](../src/components/formSection/step2/Step2.tsx).
Check that handler against the backend response even when TypeScript passes.

## Assets

After a GOV Design System upgrade, run `npm run copy:icons` and `npm run copy:fonts`.
Review `git diff -- public/assets/icons src/fonts` and check for new files with `git status`.
The commands copy the installed assets recursively. Files removed upstream may remain locally.
