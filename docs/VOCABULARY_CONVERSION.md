# Vocabulary conversion

[Česká verze](VOCABULARY_CONVERSION_CS.md) · [Request diagram](workflows/vocabulary-conversion.html) · [Architecture](FRONTEND_ARCHITECTURE.md)

The wizard on [the home page](../src/app/page.tsx) sends one conversion request per submission.
The backend validates the vocabulary during conversion. The browser builds the downloads from the response.

## 1. Select the input

[Step1](../src/components/formSection/step1/Step1.tsx) switches between three sources. Changing the source clears the input fields.
The following paths are relative to the Axios prefix `/validujeme/api/backend`.

| Source | Multipart field | POST path | Input handling |
| --- | --- | --- | --- |
| File | `file` | `/api/converter/convert` | Single file, 10 MiB. The picker accepts `.xlsx`, `.xml`, `.xmi` and `.ttl`. A file of another type or over the limit disables the convert button. |
| URL | `fileUrl` | `/api/converter/convert` | The form checks URL syntax. The backend downloads only from sources listed in its `CONVERSION_URL_ALLOWED_SOURCES`. The list is empty by default, which returns `UPLOAD_URL_REJECTED`. |
| SSP dictionary | `iri` | `/api/converter/ssp/convert` | The selector shows the Czech label and sends the selected vocabulary IRI. |

The browser queries the public SSP endpoint directly on page load. An empty list can indicate a failed SPARQL request
even when local file conversion works. Check the [query](../src/lib/constants.ts) and browser network log separately.

## 2. Convert and interpret the response

[Step2](../src/components/formSection/step2/Step2.tsx) appends `output=json` or `output=ttl` and optionally
`includeDetailedReport=true`. While the mutation is pending the submit button is disabled.

To test the proxy with a local vocabulary, replace the file path in this example.

```sh
curl -sS -F 'file=@vocabulary.ttl' -F 'output=json' -F 'includeDetailedReport=true' \
  http://localhost:3000/validujeme/api/backend/api/converter/convert
```

| UI state | Condition | Result |
| --- | --- | --- |
| Success | Conversion data with no severity groups or only `Informace` | Show the result and download controls |
| Warning | At least one group with a severity other than `Informace`, ignoring case | Show counts, descriptions and severities. Inspect which downloads the backend supplied. |
| Error | Failed request, `success: false` or missing `data` | Display the backend `message` in step 2 and hide the result panel |

A successful conversion may carry `conformanceIssues`. The result accordion explains which values or concepts the converter omitted.
A blocked conversion can return `VOCABULARY_OFN_NONCONFORMANT` with `message`, `data.vocabularyIri` and `data.issues`.
[The OFN parser](../src/lib/ofnConformance.ts) recognizes this shape and the error panel lists the issues.
A refusal with `VOCABULARY_DUPLICATE_CONCEPT_NAMES` carries `data.duplicates`. The backend message names each shared name.

## 3. Download the result

[DownloadSection](../src/components/formSection/step3/DownloadSection.tsx) uses the ontology name from the detailed report,
preferring Czech, then English, then another available language. Without a name it uses the input filename, URL or SSP label.

| Data | Filename | Browser behavior |
| --- | --- | --- |
| JSON output | `<name>.jsonld` | Serialize indented JSON with MIME type `application/ld+json` |
| Turtle output | `<name>.ttl` | Save text with MIME type `text/turtle` |
| Detailed report | `<name>-report.csv` | Build UTF-8 CSV with a BOM from `validationReport.validation` |

The [CSV builder](../src/lib/downloadUtils.ts) writes one row per rule violation and one row for a concept without violations.
It quotes special characters and prefixes formula-like cells with an apostrophe. A missing report produces no CSV.
The backend only validates Turtle input and returns no `output`. The vocabulary download is then disabled with an explanation. The report download remains available.

Changing the input after a completed conversion shows a warning. The previous result remains visible until another submission changes the status.
