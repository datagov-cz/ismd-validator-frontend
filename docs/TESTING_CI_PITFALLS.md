# Testing and CI

## Reproduce the pull request checks

Use the Node version from [`.nvmrc`](../.nvmrc). Run the same steps as the [reusable workflow](../.github/workflows/reusable-test.yml).

```sh
npm ci
npm run build
npm run lint
npm run check-types
```

The build produces Next.js route types. ESLint runs separately with the [flat configuration](../eslint.config.mjs).
The repository has no `npm test` script. The [pull request workflow](../.github/workflows/pr.yml) also runs dependency review.

For a dependency update, check `npm outdated`, `npm ls --all` and `npm audit`. Review the lockfile alongside the manifest.

- Check the peer ranges of `eslint-config-next` and its plugins before changing ESLint or TypeScript.
  Next.js 16.5.3's lint configuration requires TypeScript below 6.1 and its import plugin declares support through ESLint 9.
- The Azure Monitor override selects `@opentelemetry/instrumentation-http` 0.222.0.
  Recheck [the HTTP instrumentation advisory](https://github.com/advisories/GHSA-3v2p-hm54-8qcq)
  and remove the override when Azure Monitor resolves a patched release on its own.
- After an Orval upgrade, [regenerate against the intended backend](LOCAL_DEVELOPMENT_SETUP.md#api-client) in a clean checkout.
  Check that URLs still start with `/api/` and requests pass through `axiosInstance`.

## Browser checks before a release

Run `npm start` after the production build. With the backend running, use [the validator](http://localhost:3000/validujeme).

| Check | Expected behavior |
| --- | --- |
| Open the form, switch theme and reload | Czech strings and icons render. The selected theme survives reload. |
| Select a vocabulary file, then remove it | The filename and size appear. Removing it clears the selection. |
| Select an unsupported or oversized file | The form displays the corresponding attachment error and the convert button is disabled. |
| Convert a test vocabulary | One multipart POST goes through the backend route. The submit button is disabled while pending. |
| Inspect warnings and download a report | Compare the table with the severity groups and CSV rows with the detailed report. |
| Change the input after conversion | The warning about replacing the previous result appears when the next input is set. |
| Select URL and SSP in turn | Verify `fileUrl` and `iri` on their respective [conversion paths](VOCABULARY_CONVERSION.md). URL conversion needs the source in the backend's `CONVERSION_URL_ALLOWED_SOURCES`. |
| Load Swagger UI and the API iframe | Both the schema and UI assets load through the frontend. |
| Restart with each restricted status | The root and API documentation show the selected page. Check [preview and reset](ENVIRONMENT_VARIABLES.md#maintenance-and-preview). |

## Troubleshooting

| Symptom | First check |
| --- | --- |
| HTTP 500 with `BE_URL not configured` | Set the variable on the Next.js server and restart it. |
| Connection refused inside Docker | Use service port 8080 on the shared network. The published port 8082 belongs to the host. |
| HTTP 200 but conversion fails in the UI | Check that the body is the JSON envelope with `success: true` and `data`. A maintenance page returned as HTML is treated as an error. |
| File conversion works but the SSP list is empty | Inspect the browser's external SPARQL request. |
| Clicking the CSV button has no effect | Check whether the response contains `validationReport`. Rebuild with `NEXT_PUBLIC_INCLUDE_DETAILED_REPORT=true` to request it explicitly. |
| Icons missing in a deployed environment | Check whether requests for `/assets/icons/…` reach Next.js. The redirect to `/validujeme/assets/icons/…` requires the ingress to route them to this service. |
| Build fails after upgrading Next.js | Stop the dev server and move the generated `.next` directory aside. Retry from `npm ci`. Turbopack needs local sockets for CSS processing. |
