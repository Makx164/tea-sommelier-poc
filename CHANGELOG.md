# Änderungsprotokoll

## 2026-12-21 – v2 Daily Line Vorschau

- Startseite mit Daily Line: First Light, Midday Pause, Slow Down, 3er-Set und Routine. Finder und Zubehör stehen darunter unter Mehr Tee entdecken
- QR-Zielseiten `/tee/first-light`, `/tee/midday-pause`, `/tee/slow-down` mit Zutaten je 100 g, Zubereitung und Aromaporträt
- Warenkorb im Browser, `/warenkorb`, `/danke` und `/api/checkout` im Vorschaumodus ohne Zahlung
- Partner-Tag `teelotse-21`, die `/go/`-Routen, `robots.txt`, `llms.txt` und das Google-Search-Console-Meta-Tag bleiben

## 2026-11-22 – v1.8 Hero, Markdown, WebMCP, Über uns

- Hero: die Zeile steht aufrecht in der Folge „Find your moment.“, „Find your taste.“, „Find your tea.“. Der Kreis hinter der Tasse ist größer, die Tasse behält ihre Zeichnung. Kleine Blätter, Blüten und Punkte liegen um den Kreis. Der Hero füllt die erste Ansicht, darunter „Weiter zu Finden“
- Seiten mit Inhalt antworten auf `Accept: text/markdown` mit Markdown und `Vary: Accept`. Unbekannte Adressen bleiben 404 und erklären das in Markdown
- Lesende Browser-Werkzeuge, wenn `navigator.modelContext` vorhanden ist: Tee finden, Zubereitung abrufen, Ratgeber suchen
- Neue Seite Über uns, Kontakt mit E-Mail und Postanschrift aus dem Impressum, beide im Footer und in der Sitemap. Organization um Beschreibung und Kontaktpunkt ergänzt
- Partner-Tag `teelotse-21`, die `/go/`-Routen und das Google-Search-Console-Meta-Tag bleiben

## 2026-11-16 – v1.7 Finder, Ingwertee, vier Ratgeber

- Finder: Fenchel ist mild und süßlich, nicht würzig. Rooibos steht nicht mehr bei „Beliebt nach dem Training“. Gunpowder ohne malzig. Da Hong Pao weniger rauchig als Lapsang Souchong. Reifer Pu-Erh trägt den Geschmack erdig statt malzig. Abendtees mit Abendmoment haben eine Abendzeit, koffeinfreie bleiben in den Abendergebnissen vorn. Nach dem Essen, Aufwärmen und Etwas Süßes hängen nicht mehr an nur einer Tageszeit. Ein Tee ohne den gewählten Geschmack wird nicht der erste Treffer. Die Kachel Aufwärmen sagt nicht mehr pauschal würzig
- Aufgeklappte Karten: die Zeile Zubereitung bleibt lesbar
- Ingwertee, koffeinfrei, würzig, für Abend und Aufwärmen, 100 °C, 5–10 Min., mit eigenem Foto und `/go/ingwer`
- Vier Ratgeber: Thermoskanne für Tee, Teethermometer, Cold-Brew-Flasche, Gaiwan. Partner-Tag `teelotse-21`, die `/go/`-Routen und das Google-Search-Console-Meta-Tag bleiben

## 2026-11-13 – v1.6 Teilen, Pinterest, Kanne und Dose

- Jeder Blogbeitrag teilt sein erstes Foto als `og:image` und `twitter:image`, mit Alt-Text, Breite und Höhe. Die übrigen Seiten behalten die Leuchtturm-Zeichnung. Beiträge setzen `article:published_time`, und wo ein Aktualisierungsdatum schon stand, auch `article:modified_time`
- Auf den Bildern im Beitrag stehen `data-pin-description` und `data-pin-url`. Kein Pin-Button und kein Pinterest-Skript
- Zwei Kaufratgeber: Welche Teekanne kaufen (Glas, Porzellan, Gusseisen) und Teedose für losen Tee. Beide in der Blogübersicht, in der Sitemap, in `llms.txt` und als BlogPosting. Partner-Tag `teelotse-21`, die `/go/`-Routen und das Google-Search-Console-Meta-Tag bleiben

## 2026-11-10 – v1.5 Ratgeber und Sorten

- Vier Kaufratgeber: Welcher Wasserkocher für Tee, Matcha-Starterset, Teesieb oder Teekanne mit Sieb, Loser Tee oder Teebeutel
- Drei Sortenporträts: Sencha, Earl Grey, Rooibos. Herkunft, Geschmack, Koffein als Stufe aus dem Datensatz, Zubereitung, Zubehör über bestehende `/go/`-Links
- Blogübersicht, Startseite und Zubehör verlinken die Ratgeber. Sitemap und `llms.txt` führen die neuen Adressen. Partner-Tag `teelotse-21` und das Google-Search-Console-Meta-Tag bleiben
- Blogübersicht: alle Beiträge als gleich große Kacheln, Foto oben, nur die Überschrift im dunkelgrünen Feld. Jede Artikelseite beginnt mit einem großen abgerundeten Titelbild, der Credit bleibt darunter

## 2026-10-26 – Blog

- Zwei Beiträge veröffentlicht: „Tee zubereiten: Wasser, Menge, Ziehzeit im Überblick“ unter `/blog/tee-zubereiten` und „Welche Teesorte passt zu welchem Moment“ unter `/blog/welche-teesorte-moment`. Beide stehen in der Übersicht, im Bau, in der Sitemap und in `llms.txt`
- Temperaturvergleich nur noch an den gezeigten Beispielen. Die Menge steht als Datensatz, nicht als Kartenzeile. Moment-Namen und Listen-Überschriften wie auf der Seite
- Ideen für weitere Beiträge in `docs/blog-ideen.md`

## 2026-10-21 – Favicon

- Tab-Icon ohne hellen Rand: die Fläche ist `--matcha` bis zum Rand. Das Kompass-Motiv bleibt, in 16 und 32 px lesbar. SVG, ICO, PNG, Apple-Touch und Manifest zeigen dasselbe Zeichen

## 2026-10-20 – Auftritt, Bereiche, Sichtbarkeit

- Hero nach der freigegebenen Vorlage: Leuchtturm-Zeichnung, Schriftzug TEELOTSE und die Zeile „Find your taste. Find your moment. Find your tea.“ Die vier Ecken-Labels sind nicht übernommen. Farben Creme, Dunkelgrün und Grau. Display-Schrift Bodoni Moda, selbst gehostet
- Hero über die erste Ansicht, feste Kopfzeile, deutlichere Schrift und wechselnde Flächen für die Bereiche
- Navigation: Finden, Entdecken, Create, Zubehör, Blog. Create ist die bisherige Misch-Vorschau
- Zubehör mit Kauf-Links über `/go/` und `tag=teelotse-21`
- Blog aus Markdown, Entwürfe nicht in der Sitemap
- Eigene Adressen, Meta-Angaben, strukturierte Daten, Sitemap, robots.txt, llms.txt

## 2026-10-19 – Seite in drei Bereiche

- Kopfzeile mit „Find your taste. Find your moment. Find your tea.“ und „Dein Tee für den richtigen Moment.“ Navigation: Finden, Entdecken, Mischen. Die Wortmarke nennt nur noch Teelotse
- Finden: sechs Momente (Mehrfachauswahl), Geschmack optional, Koffein. Ein bis drei Tees. Karten mit Teeart, Satz, Zubereitung und Koffein. Die Zutatenzeile nur, wenn der Datensatz sie enthält. „Zurück“ und „Neue Auswahl“ einmal, unter dem Hinweis
- Entdecken: Listen nach Anlass, im HTML vollständig vorrendern. Mit JavaScript die ersten drei je Liste, der Rest über „Alle anzeigen“. Kauf-Links als Werbung über `/go/` mit `tag=teelotse-21`
- Hinweis zu Schwangerschaft, Stillzeit und Medikamenten im Footer und unter dem Ergebnis
- Mischen, als Vorschau und noch nicht bestellbar: bis zu fünf Teesorten, Anteile immer 100 %, Zutaten nach Anteil, Geschmacksbalken und Koffein-Fakt. Nichts wird gespeichert

## 2026-10-16 – Moment, Treffer, Koffein

- Die Tageszeit ist kein Schritt mehr. Sie folgt aus dem Anlass: Abends runterkommen wird Abend, Guter Start und Wach werden werden Morgen. Pflicht ist nur noch „Worauf hast du Lust?“ mit der Zeile „Dein Moment“. Geschmack bleibt optional, Koffein steht auf Egal
- „Wofür suchst du Tee?“ (Fokus, Verdauung, Beruhigung, Schlaf) entfällt
- Widerspruch: Wach werden oder Konzentriert arbeiten mit koffeinfrei zeigt einen Hinweis zum klaren, frischen Geschmack. Abends runterkommen mit Koffein ja zeigt einen Hinweis und sortiert Tees mit wenig Koffein nach vorn
- „Egal“ verschiebt die Punktzahl nicht mehr nach dem Koffeingehalt
- Auf der Karte steht ein Satz. „passt zu“ nennt höchstens zwei Treffer, die im Datensatz stehen. Sonst heißt es „nächste Entsprechung“
- Ein oder zwei Karten stehen mittig
- Datensatz: Rooibos bleibt ohne kräutig. Apfel-Zimt ist Nachmittag, nicht Abend und nicht Abends runterkommen. Schwache Abend-Markierungen an Nachmittags-Tees (Lapsang, Jasmin, Genmaicha, Bai Mu Dan, Bai Hao Yinzhen, Da Hong Pao) sind weg, ebenso Jasmin bei Abends. Earl Grey ist nicht würzig, reifer Pu-Erh nicht rauchig
- `npm run check:go` prüft alle 29 Weiterleitungen `/go/<Tee>` auf eine Amazon-Suche mit `tag=teelotse-21` und einem Suchbegriff, der den Tee nennt

## 2026-10-16 – Auswahl, Ergebnis, beliebte Tees

- Schritt 1 ist Wirkung / Anlass und Pflicht: elf Kacheln mit Emoji, Mehrfachauswahl und kurze Tipp-Animation. Formulierung: wird traditionell getrunken zum gewählten Anlass
- Schritt 2 Geschmack: kräutig, blumig, fruchtig, würzig, malzig, mild, rauchig, minzig
- Danach Koffein, dann Tageszeit (weiter Mehrfachauswahl, mindestens eine). „Wofür suchst du Tee?“ bleibt optional
- Ergebnis: ein bis zwei Sätze, warum der Tee zur Auswahl passt, darunter Faktkacheln (Teeart, Koffein als keins/wenig/mittel/viel, Geschmack, Ziehzeit, Wassertemperatur, beste Tageszeit, Herkunft). „Zurück“ behält die Auswahl, „Neue Auswahl“ setzt sie zurück
- „Hier kaufen“ bleibt `/go/<Tee>` mit `tag=teelotse-21` und öffnet einen neuen Tab (`rel="sponsored noopener"`)
- Abschnitt „Beliebte Tees für …“ mit festen Karten: Für die Arbeit, Für Sportler, Für den Abend, Koffeinfrei, Für Einsteiger, Für Schwangere. Für Schwangere nur Rooibos und reiner Hagebuttentee, dazu der Hinweis „Bitte im Zweifel mit Hebamme/Ärztin absprechen“

## 2026-10-16

- Amazon-PartnerNet: jede amazon.de-URL in `src/affiliate.json` trägt `tag=teelotse-21`. Ein vorhandener `tag`-Parameter wird ersetzt, andere Query-Parameter bleiben. Werbehinweis, Analytics und `/go/`-Weiterleitung bleiben

## 2026-10-15 – Auswahl

- „Wofür suchst du Tee?“ ist optional. Ohne Richtung zählen Geschmack, Tageszeit und Koffein
- Tageszeit ist eine Mehrfachauswahl und bleibt Pflicht (mindestens eine). Mehrere Zeiten werden gemittelt

## 2026-10-15

Öffentliche Adresse ist https://teelotse.de (Vercel). Die Subdomain tee.yoursidequest.org entfällt.

## 2026-10-15 – v2.0 Teelotse (unveröffentlicht)

Aus Tee-Sommelier wird Teelotse.

- Marke: Teeblatt `#2F5D50`, Matcha `#9DBF8A`, Rooibos `#C8743A`, Creme `#F6F1E7`, Tinte `#1F2A2E`. Schriften Fraunces und Inter selbst gehostet über `@fontsource-variable`, ohne externen Schrift-Server
- Wortmarke in Kopf- und Fußzeile, Icon als Favicon
- Startseite mit großem Hero und Knopf „Finde deinen Tee“. Empfehlungen als Produktkarten mit „Hier kaufen“
- Hinweis „Vorschau, nicht live“ entfernt
- Impressum und Datenschutz nennen Teelotse
- Affiliate-Links, `/go/<Tee>`, `rel="sponsored noopener"`, Werbehinweis, `@vercel/analytics` und `cleanUrls` bleiben
- Auswahl: vier Geschmäcker (fruchtig, blumig, herb, kräftig), Tageszeit, Richtung (Fokus, Verdauung, Beruhigung, Schlaf) als Geschmacksorientierung, Koffein Ja/Nein/Egal. „Nein“ zeigt nur koffeinfreie Tees

## 2026-10-15 – v1.1 (unveröffentlicht)

- Kauf-Link je Tee in `src/affiliate.json` (Amazon-Suche ohne Partner-ID). „Hier kaufen“ führt auf `/go/<Tee>` und zeigt den Hinweis auf Werbung/Affiliate
- Weiterleitungsseiten entstehen beim Bau: `@vercel/analytics` (`inject()`) zählt den Aufruf als Seitenaufruf, danach `location.replace`, Meta-Refresh als Ersatz und ein sichtbarer Link. `noindex`. Kein eigenes Ereignis
- `vercel.json` mit `cleanUrls`, damit `/impressum`, `/datenschutz` und `/go/<Tee>` erreichbar sind; `.html`-Links bleiben gültig
- Datenschutz: Affiliate-Links (Weiterleitung, externer Shop, eigene Datenschutzerklärung, keine personenbezogenen Daten an uns) und Vercel Web Analytics (cookielos, keine persönlichen Profile, zusammengefasste Seitenaufrufe, Vercel Inc.)

## 2026-10-14 – v1.0

Tee-Sommelier ist live auf tee.yoursidequest.org (Vercel).

- Produktionsbau mit Basispfad `/` nach `dist/`
- Status: live auf tee.yoursidequest.org (Vercel)

## 2026-10-13 – v1.0-preview

Erste öffentliche Vorschau des Tee-Sommeliers.

- Geschmack und Tageszeit, regelbasierte Empfehlung von 1–3 Tees aus einem lokalen Datensatz (29 Tees)
- Kurze Begründung, Zubereitung (Temperatur, Ziehzeit, Menge) und Koffeingehalt als Fakt
- Impressum und Datenschutz mit Maximilian Hillert, Illgnerstraße 35, 04442 Zwenkau, maximilianhillert@mail.grokbot.com als Anbieter und verantwortliche Stelle
- Kein Shop, kein Backend, keine Cookies, kein Tracking, keine Gesundheits- oder Heilaussagen
- Alter Clickdummy und das frühere Formular liegen unter `legacy/`
- GitHub-Pages-Workflow nur per `workflow_dispatch`
- Status: Vorschau, nicht live
