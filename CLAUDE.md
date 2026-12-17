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
  lys kant og skygge, knapper, ark, glas-bundmenu, ring), `css/views.css` (forside-hero, statkort, vægt, galleri), `css/workout.css` (træningsvinduet, boblen). Ikoner i `ui.js`
  (ingen emoji i UI), `ring()` til fremskridt, `sparkline()`/`lineChart({area:true})` i `chart.js`. SVG-farver via `style`.
- **Teknik:** vanilla ES-moduler, ingen build, ingen afhængigheder i appen. GitHub Pages fra roden af `main`.
  Data kun i `localStorage` (nøgle `muskelmaskinen:v1`), ingen login, ingen server. Backup = eksport/import af JSON.
- **Opbygning:**
  - `js/lib/` rene funktioner (testes med `node --test`): `training.js` (næste pas, sidst, progression, Epley, rekorder),
    `bodyweight.js` (7-dages snit, ugentlig ændring, kalorieråd), `format.js` (dansk tal/dato), `chart.js` (SVG), `device.js` (Wake Lock, lyd, vibration).
  - `js/store.js` eneste sted der læser/skriver data. `update()` gemmer og tegner igen; `updateQuiet()` gemmer uden at tegne (mens der skrives).
  - `js/actions.js` start/afslut pas, log vægt. `js/views/*` én fil pr. skærm, hver under 200 linjer.
  - Et aktivt pas (`data.active`) er en kopi af programmet; timerens sluttid (`active.timer`) gemmes i det, så intet går tabt ved genindlæsning.
- **Træningsvinduet (`js/workout/`):** træningen er et vindue oven på appen, bundmenuen er altid synlig.
  `panel.js` (stort vindue ned til bundmenuen med greb, Minimér og swipe ned; mini-bjælke over bundmenuen; faner Øvelser/Overblik;
  `#/pas` åbner det oven på forsiden; første fane hedder "Træning" med tid, når et pas kører), `cards.js` (øvelseskort, ét åbent =
  `active.idx`, -1 = alle lukket), `stepper.js` (− og + med hold-for-gentag; kg i øvelsens `inc`), `menu.js` (⋯: byt, info, flyt,
  supersæt, fjern), `add.js` (fuld vælger med Luk og multivalg), `bubble.js` (flydende timerboble, trækkes og lægger sig mod kanten,
  `data.bubblePos`; quick-timere `data.timers`, auto-pause ved ✓ `data.autoRest`), `notes.js` (`data.notes[navn]`), `overview.js`.
  Beregninger i `js/lib/workout-stats.js` (rene funktioner, testet). Overblik (`overview.js`) og opsummeringen af et gemt pas
  (`views/session-summary.js`, øverst og nederst i `session-detail.js`) deler byggeklodser i `js/lib/session-blocks.js`: tal, sammenligning
  med sidste samme pas (`previousSame`, ikke for `FRI`), rekorder (`livePRs`), volumen pr. øvelse og muskelsæt med kropskort.
  "Gem som program" (`lib/program-from-session.js`): ét pas med øvelserne og antal sæt; spørger om det skal være aktivt.
  Noten vises også på øvelsens fremgangsside (`exercise.js`).
  Fase 3: `tools.js` i kortet: Opvarmning (3 sæt `w` på 50/70/85 % af arbejdsvægten, rundet til 2,5 kg; tager ingen pause) og
  Skiver (kun `eq: 'Stang'`; stang `data.bar` og skiver `data.plates` under Indstillinger). Rene funktioner i `js/lib/barbell.js`.
  Ugens sæt pr. muskel (`weekExercises` + `weekBlock`): forside og Overblik; under 10 gråt, 10 til 20 grønt, over 20 gult.
  Supersæt (`item.ss` = gruppe-id, via ⋯): ✓ hopper til næste i kæden, pausen starter først efter den sidste.
  Lange tal i sætfelterne får mindre skrift (`data-len`, `fit()` i `stepper.js`), så 102,5 kan ses på iPhone SE.
- **iPhone-styring (`js/lib/ios.js`, `css/ios.css`):** swipe fra venstre kant går tilbage på undersider (appens egen sti `trail`
  i `main.js`, ikke browserens historik). Rækker med `.swipe-row` (`.swipe-main` + `.swipe-del`) swipes til venstre for Slet
  (vægtmålinger, pas i historikken). Tryk på aktiv fane ruller til toppen; lister husker rulleposition. Baggrunden låses under ark
  (`html.sheet-open`). Afkrydsning i `.check-row` vises som iOS-kontakt. `maximum-scale=1` forhindrer zoom i felter med lille skrift.
  Touch-hændelser er passive; test dem med `swipe()` i `tests/smoke.mjs` (vent på, at siden er tegnet først).
- **Madlog:** `data.food = { dato: [{ id, n, k, p }] }` (navn, kcal, protein; ryddes efter 120 dage). Kort "Mad i dag" på forsiden og
  arket i `views/food.js`: ét tryk på en madvare tilføjer en portion (senest brugt først, så `js/data/foods.js`), eller skriv kcal og
  protein selv. Dag frem og tilbage. Mål fra `data.goals`. Rene funktioner i `js/lib/food.js`.
- **Påmindelser (web push uden server):** `nudges.js` i roden er et almindeligt script (skema i dansk tid + tekster, `MMNudges`),
  brugt af `sw.js` (importScripts), appen og `scripts/send-push.mjs`. GitHub-jobbet `.github/workflows/paamindelser.yml` kører 4 gange
  dagligt (UTC 5, 6, 15, 16) og sender kun `{ kind }`, når skemaet passer i dansk tid. Teksten vælges på telefonen ud fra `mm-status`
  (cache, skrevet af `writeStatus` i `js/lib/push.js`), så den passer til ugen. Slå til under Indstillinger: appen laver selv et
  VAPID-nøglepar i browseren og giver én kode, som brugeren lægger i GitHub-hemmeligheden `PUSH_CONFIG` (aldrig i repo eller chat).
  Kræver iPhone med appen på hjemmeskærmen (iOS 16.4+). GitHub slår planlagte jobs fra efter 60 dage uden commits.
  Sæt: tomme felter viser sidste gangs tal gråt (`hk`/`hr`); ✓ på et tomt sæt bruger de grå tal. Et sæt gemmes, når det er krydset af
  eller kg og reps er skrevet ind (`typed`). Opvarmningssæt (`w`) tæller aldrig i sæt, volumen, progression eller rekorder.
  Fri træning: pas-nøglen `FRI` (`FREE` i `programs.js`). Arkene (`openSheet`) følger tastaturet (visualViewport) og lukkes med swipe ned.
- **Øvelser:** favoritter `data.favorites` (bibliotek-id'er) og "Senest brugt" (`recentExercises`) øverst i vælgeren.
  Karakterer i `js/data/ratings.js` [sværhedsgrad, effektivitet] 1 til 5 (testen kræver en for hver øvelse).
  Gemte pas kan rettes i `session-detail.js` ("Ret"). Backup-påmindelse på forsiden efter 14 dage; data forsvinder, hvis Safaris websitedata slettes.
  Thumbnails: `img` placeres absolut i kassen (Safari giver ellers 100 % højde i grid forkert). Tegninger skal være lyse streger uden baggrund.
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
