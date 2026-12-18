# Kontrola a převod slovníku

[English version](VOCABULARY_CONVERSION.md) · [Schéma požadavků](workflows/vocabulary-conversion.html) · [Konfigurace](ENVIRONMENT_VARIABLES.md)

Formulář na [úvodní stránce](../src/app/page.tsx) odešle při každém spuštění jeden požadavek.
Backend slovník během převodu zkontroluje. Prohlížeč z odpovědi připraví soubory ke stažení.

## 1. Výběr vstupu

[Přepnutí zdroje](../src/components/formSection/step1/Step1.tsx) vymaže vstupní pole.
Axios k cestám v tabulce přidá předponu `/validujeme/api/backend`.

| Zdroj | Pole formuláře | Cesta pro POST | Jak se vstup zpracuje |
| --- | --- | --- | --- |
| Soubor | `file` | `/api/converter/convert` | Jeden soubor do 10 MiB. Výběr přijímá přípony `.xlsx`, `.xml`, `.xmi` a `.ttl`. Soubor jiného typu nebo nad limit zablokuje tlačítko převodu. |
| URL | `fileUrl` | `/api/converter/convert` | Formulář ověří syntaxi adresy. Backend stahuje jen ze zdrojů uvedených v `CONVERSION_URL_ALLOWED_SOURCES`. Ve výchozím stavu je seznam prázdný a backend vrátí `UPLOAD_URL_REJECTED`. |
| Sémantický slovník pojmů (SSP) | `iri` | `/api/converter/ssp/convert` | Uživatel vybírá podle českého názvu. Formulář odešle IRI slovníku. |

Seznam slovníků SSP načítá prohlížeč při otevření stránky přímo z veřejné služby.
Pokud je seznam prázdný a převod souboru funguje, zkontrolujte v síťovém panelu prohlížeče [dotaz SPARQL](../src/lib/constants.ts).

## 2. Převod a vyhodnocení odpovědi

[Druhý krok](../src/components/formSection/step2/Step2.tsx) přidá pole `output=json` nebo `output=ttl`
a podle konfigurace také `includeDetailedReport=true`. Během zpracování je tlačítko převodu neaktivní.

Převod přes lokální frontend můžete vyzkoušet následujícím příkazem. Nahraďte cestu k souboru vlastním slovníkem.

```sh
curl -sS -F 'file=@slovnik.ttl' -F 'output=json' -F 'includeDetailedReport=true' \
  http://localhost:3000/validujeme/api/backend/api/converter/convert
```

| Stav | Podmínka | Co uživatel uvidí |
| --- | --- | --- |
| Úspěch | Výsledek bez skupin zjištění nebo jen se závažností `Informace` | Výsledek a nabídku ke stažení |
| Varování | Alespoň jedna skupina má jinou závažnost než `Informace`. Velikost písmen nerozhoduje. | Počty, popis a závažnost zjištění. Dostupnost souborů závisí na obsahu odpovědi. |
| Chyba | Požadavek selhal, odpověď má `success: false` nebo chybí `data` | Chybovou zprávu ve druhém kroku. Panel s výsledkem se skryje. |

Při úspěšném převodu může backend vrátit `conformanceIssues`. Rozbalovací seznam ukáže hodnoty nebo pojmy,
které převodník vynechal kvůli požadavkům otevřené formální normy (OFN).
Pokud nesoulad s OFN převod zastaví, [zpracování chyby](../src/lib/ofnConformance.ts) rozpozná kód
`VOCABULARY_OFN_NONCONFORMANT` a pole `message`, `data.vocabularyIri` a `data.issues`.
Seznam problémů se zobrazí přímo u chyby.
Odmítnutí s kódem `VOCABULARY_DUPLICATE_CONCEPT_NAMES` nese `data.duplicates`. Sdílené názvy uvádí už zpráva backendu.

## 3. Stažení souborů

[Panel pro stažení](../src/components/formSection/step3/DownloadSection.tsx) přednostně použije český název ontologie
z podrobného výpisu, poté anglický a nakonec jiný dostupný název. Pokud název chybí, vychází ze souboru, URL nebo názvu v SSP.

| Obsah | Soubor | Zpracování v prohlížeči |
| --- | --- | --- |
| JSON-LD | `<název>.jsonld` | Odsazený JSON typu `application/ld+json` |
| Turtle | `<název>.ttl` | Text typu `text/turtle` |
| Výpis z kontroly | `<název>-report.csv` | CSV v UTF-8 s BOM z pole `validationReport.validation` |

[Generátor CSV](../src/lib/downloadUtils.ts) zapíše jeden řádek pro každé porušení pravidla a jeden řádek pro pojem bez porušení.
Ošetří speciální znaky a před hodnoty podobné vzorcům vloží apostrof. Bez podrobného výpisu CSV nevznikne.
Vstup v Turtle backend pouze kontroluje a `output` nevrací. Stažení slovníku je pak neaktivní a formulář vysvětlí proč. Výpis z kontroly lze stáhnout dál.

Po změně vstupu se zobrazí upozornění. Předchozí výsledek zůstane viditelný, dokud další převod nezmění stav.
