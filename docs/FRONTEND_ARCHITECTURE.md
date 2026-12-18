# Frontend architecture

The validator uses the Next.js App Router. React renders the Czech wizard and handles downloads.
The validator backend performs the conversion and validation. The [conversion diagram](workflows/vocabulary-conversion.html) follows a request across that boundary.

## Routes

Paths below include the default base path from [next.config.mjs](../next.config.mjs).

| Browser path | Handler | Purpose |
| --- | --- | --- |
| `/validujeme` | [Home](../src/app/page.tsx) | Wizard, explanatory content and SSP lookup |
| `/validujeme/api/backend/*` | [Backend route](../src/app/api/backend/%5B...path%5D/route.ts) | Server-side forwarding for GET, POST, PUT, PATCH and DELETE |
| `/validujeme/api-docs` | [API page](../src/app/api-docs/page.tsx) | Full-page iframe with Swagger UI |
| `/validujeme/swagger-ui/*`, `/validujeme/v3/api-docs` and its children | Next.js rewrites | Serve UI, schema and Swagger configuration through the backend route |
| `/validujeme/maintenance`, `/validujeme/coming-soon` | [Proxy](../src/proxy.ts) and status pages | Restricted site modes and preview |

### Two request handlers

The proxy in `src/proxy.ts` runs before routing. It checks the [site settings](ENVIRONMENT_VARIABLES.md#maintenance-and-preview)
and marks restricted requests with `x-site-gated`. The [root layout](../src/app/layout.tsx) reads that header to select the reduced header and footer.

The backend route takes the remaining path segments and query string and appends them to `BE_URL`.
For example, the browser posts to `/validujeme/api/backend/api/converter/convert`.
With the example configuration the server calls `http://localhost:8082/validujeme/api/converter/convert`.
The repeated `api` is intentional. The first belongs to Next.js and the second belongs to the backend.

The handler passes `Accept` and `Content-Type`, streams request and response bodies and preserves the upstream status.
Browser cookies and authorization headers stay on the frontend side. It filters hop-by-hop response headers and
`X-Frame-Options` so Swagger UI can load inside the iframe.

## State and rendering

| Owner | Responsibility |
| --- | --- |
| [Providers](../src/app/providers.tsx) | Theme, environment context and TanStack Query |
| [Query client](../src/app/get-query-client.ts) | One client per server invocation, shared browser client and one-minute query freshness |
| [SSP store](../src/store/sspDictionariesStore.ts) | Vocabulary IRIs and Czech names loaded by Home from the public SPARQL endpoint |
| [Form store](../src/store/formStore.ts) | Current input, status, previous conversion result, filename and warning flag |
| [Step2](../src/components/formSection/step2/Step2.tsx) | Multipart mutation, pending state, error messages and OFN details |
| [Step3](../src/components/formSection/step3/Step3.tsx) | Findings, optional OFN exclusions and download controls |

The form lives in memory. Reloading discards its result. The [theme provider](../src/components/contexts/ThemeProvider.tsx)
reads `localStorage.theme` after hydration and updates `data-theme` on the root element.
The [locale configuration](../src/i18n/request.ts) loads [Czech messages](../messages/cs.json) through next-intl.
The [icon adapter](../src/components/shared/GovIcon.tsx) fetches SVG files under the application base path.

## API changes

Keep the [generated types](../src/api/generated.ts), the Axios mutator and the wizard aligned.
Use [the regeneration procedure](LOCAL_DEVELOPMENT_SETUP.md#api-client) after backend changes.
The backend wraps every response in `{ data, message, success, errorCode }`. Step2 stores `data` from a
successful response. On an error it shows `message`, and for `VOCABULARY_OFN_NONCONFORMANT` and
`VOCABULARY_DUPLICATE_CONCEPT_NAMES` also the details in `data`. Orval does not generate the error bodies,
so check the handler against the backend's `GlobalExceptionHandler` after it changes.

## Observability

[register()](../src/instrumentation.ts) imports [Azure Monitor](../src/instrumentation.node.ts) in the Node.js runtime.
Next.js loads the package externally so its module hooks can observe outbound requests.
Both telemetry settings are optional. Local development works with neither set.
