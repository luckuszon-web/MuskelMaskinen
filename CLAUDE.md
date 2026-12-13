# MuskelMaskinen
Følg Nexters fælles erfaringer: luckuszon-web/nexter, filen _erfaringer/ERFARINGER.md (branch `claude/erfaringer`).
Hovedpunkter: dansk uden tankestreger, kompakt design uden skabelonpræg, mobiltest ved 390 px (og iPhone SE),
selvhostede skrifttyper og ikoner, ingen eksterne scripts.

## Projektets egne regler
- **Hvad:** Træningsapp til én person (styrketræning og vægtøgning). Bruges på telefonen i fitnesscentret med én hånd.
  Kommunikér på dansk, kort og konkret. Ejeren er ikke udvikler: byg, test og push selv.
- **Design:** mørkt tema som eneste tema (bevidst afvigelse fra Nexters "lyst"), én accentfarve (`--accent`, lime)
  kun til primære handlinger og progressionsmærker. Touch-flader mindst 48 px, sæt-knapper 64 px. Store tal.
- **Premium-design (som BudgetBunkeren):** `css/base.css` (tokens i OKLCH, fonte Manrope + Sora fra `fonts/`, glød bag siden,
  indgangsanimation når `.view` har klassen `enter`, som `main.js` kun sætter ved sideskift), `css/components.css` (kort med
  lys kant og skygge, knapper, ark, glas-bundmenu, ring), `css/views.css` (forside-hero, statkort, pas, vægt). Ikoner i `ui.js`
  (ingen emoji i UI), `ring()` til fremskridt, `sparkline()`/`lineChart({area:true})` i `chart.js`. SVG-farver via `style`.
- **Teknik:** vanilla ES-moduler, ingen build, ingen afhængigheder i appen. GitHub Pages fra roden af `main`.
  Data kun i `localStorage` (nøgle `muskelmaskinen:v1`), ingen login, ingen server. Backup = eksport/import af JSON.
- **Opbygning:**
  - `js/lib/` rene funktioner (testes med `node --test`): `training.js` (næste pas, sidst, progression, Epley, rekorder),
    `bodyweight.js` (7-dages snit, ugentlig ændring, kalorieråd), `format.js` (dansk tal/dato), `chart.js` (SVG), `device.js` (Wake Lock, lyd, vibration).
  - `js/store.js` eneste sted der læser/skriver data. `update()` gemmer og tegner igen; `updateQuiet()` gemmer uden at tegne (mens der skrives).
  - `js/actions.js` start/afslut pas, log vægt. `js/views/*` én fil pr. skærm, hver under 200 linjer.
  - Et aktivt pas (`data.active`) er en kopi af programmet; pausetimerens sluttid gemmes i det, så intet går tabt ved genindlæsning.
  - "Sidst"-værdier og progression slås op på øvelsens **navn** (så Pull-ups og Pull-downs har hver sin historik).
- **Programmer:** `PROGRAMS` i `js/program.js` (Helkrop A/B, Upper/Lower UP/LO, Push/Pull PU/PL). Øvelser pr. pas i
  `data.program[nøgle]`, valgt program i `data.activeProgram`. Næste pas = det efter seneste pas fra samme program.
  `normalize()` tilføjer manglende pas til gamle data uden at røre egne ændringer.
- **Øvelsesbibliotek:** `js/data/exercises-lower.js` og `-upper.js` (navn, kategori, tegning, primære/sekundære muskler,
  standard [sæt, reps fra, reps til, pause, spring], udstyr, forklaring, tips, andre navne). Muskler og kategorier i `js/data/muscles.js`,
  kropskort i `js/lib/bodymap.js`. Slots i programmer har `lib` (id); ellers findes øvelsen via navn (`libFind`).
  Galleri `#/bibliotek`, byg program `#/nyt-program` (egne programmer i `data.customPrograms`, pas-nøgler `C…`),
  kryds øvelser af til et pas `#/vaelg/<nøgle>`. Info-arket (`exercise-info.js`) åbnes fra tegningen i pas og programredigering.
  Ny øvelse: tilføj i datafilen (testen tjekker muskler, tegning og at standardprogrammets navne findes).
- **Regler i domænet:** Op i vægt når alle planlagte sæt rammer toppen af intervallet (+`inc` kg pr. øvelse: 5 underkrop,
  2,5 overkrop, 1 sidehævninger/curls). Ned 10 % (afrundet til 2,5 eller 1 kg) når et sæt er under bunden to pas i træk.
  Kalorier: +200 hvis 7-dages snit ikke er steget på 14 dage, −200 hvis over 0,75 kg/uge to uger i træk. Accept giver 14 dages ro, "Ikke nu" 7 dage.
  Kropsvægt: målinger `{id, date, time, kg, fastH}` (fastH = timer siden sidste måltid, 10 = fastende). Flere pr. dag er tilladt;
  dagens tal = den mest fastende måling (ved lige: tidligste tidspunkt). Snit, graf og råd bruger kun dagens tal.
  Rekord (trofæ) = højeste estimerede 1RM for øvelsen nogensinde (første gang tæller ikke).
- **Arbejdsgang:** `npm test` (enhedstests) og `node tests/smoke.mjs --hurtig` (Playwright, iPhone SE, ~5 s; fuld uden flag:
  SE, iPhone 14 og computer).
- **iPhone-hjemmeskærm:** med `black-translucent` regner iPhone højden for kort, og bundmenuen sidder for højt på korte sider.
  Løsning (fra BudgetBunkeren): script i `index.html` sætter `--app-h` til skærmens højde, og `.view` er mindst den +1 px. Fjern det ikke.
- **Opdateringer (vigtigt):** kør `sh scripts/bump-version.sh` før HVER commit, der ændrer appen. Den skriver samme nummer
  i `version.json` og `js/version.js`. `js/update.js` sammenligner den kørende kode med serveren og viser
  "Ny version · Tryk for at opdatere" (fast øverst); tryk afregistrerer service workeren, rydder cachen og indlæser `?v=<ny version>`. Ved start opdaterer appen sig selv én gang
  (ikke under et pas). Indstillinger viser versionen og har "Opdater app nu". Spørg ejeren om versionsnummeret, når noget mangler. GitHub-tjekket fejler, hvis appen er
  ændret uden nyt versionsnummer. Sammenlign aldrig kun med det nummer, appen selv læste ved start: så ser en telefon,
  der kører en gammel kopi, aldrig beskeden.
  Nye JS-filer skal også i `SHELL` i `sw.js` (ellers virker de ikke offline). Ikoner: ret `icons/icon.svg`, kør `node scripts/icons.mjs`.
- Lokalt i Claude-miljøet: `mkdir -p node_modules && ln -s /opt/node-tools/node_modules/playwright* node_modules/` i stedet for npm install.
- **Tegninger:** `img/oevelser/<id>-1|2.svg` fra Everkinetic (CC BY-SA 4.0, kredit i Indstillinger og `img/oevelser/LICENS.md`).
  Navn → tegning i `js/lib/illustrations.js` (regex, mest specifikke først). Ny tegning: hent SVG fra github.com/everkinetic/data
  `dist/svg/`, fjern `<g fill="#FFF">`-gruppen, sæt stregfarven til `#d4d8df`, og tilføj filerne i `SHELL` i `sw.js`.
  Brug IKKE billeder fra free-exercise-db: de har ingen afklaret ophavsret.
