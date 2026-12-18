# ISMD Validator Frontend

Czech web interface for checking vocabularies and converting them to OFN Slovníky JSON-LD or Turtle.
The Next.js server forwards conversion requests to **ISMD Validator Backend**.

## Local development

Use Node.js 26 LTS and npm. From the repository root, run

```sh
nvm use
npm ci
# Only on first setup, if you have no .env.local yet
cp -n .env.local.example .env.local
npm run dev
```

Open [the validator](http://localhost:3000/validujeme). Conversion and
[Swagger UI](http://localhost:3000/validujeme/swagger-ui/index.html) require the validator backend.
The example uses its local address `http://localhost:8082/validujeme`.

## Documentation

| Guide | What it covers |
| --- | --- |
| [Local development](docs/LOCAL_DEVELOPMENT_SETUP.md) | Node.js, Docker Compose, backend connectivity, client generation |
| [Environment variables](docs/ENVIRONMENT_VARIABLES.md) | Build and runtime configuration, maintenance mode, telemetry |
| [Frontend architecture](docs/FRONTEND_ARCHITECTURE.md) | Routes, proxy, state, design system, API contract |
| [Vocabulary conversion](docs/VOCABULARY_CONVERSION.md) · [Česky](docs/VOCABULARY_CONVERSION_CS.md) | Inputs, conversion results, OFN issues, downloads |
| [Conversion paths](docs/workflows/vocabulary-conversion.html) | Standalone diagram to open locally in a browser |
| [Testing and CI](docs/TESTING_CI_PITFALLS.md) | Release checks and troubleshooting |
