# GeoQuiz

Mobil optimiertes Geografiequiz auf Deutsch mit React, TypeScript und Vite.

Die [Ideen für mögliche Verbesserungen](VERBESSERUNGEN.md) sammeln wir zur Diskussion, bis weiteres Feedback zur Grundversion vorliegt.

| Spielmodus | Aufgabe | Umfang |
| --- | --- | --- |
| Flaggen | Zum ausgeschriebenen Land die Flagge finden | 194 Staaten |
| Hauptstädte | Land zur Stadt oder Stadt zum Land finden | 185 Paare |
| Karten | Länderumrisse oder US-Bundesstaaten spielen | 168 Umrisse und 50 Staaten |
| Kontinentkarte | Markierte Länder erkennen oder alle Länder eines Kontinents nennen | 138 Länder im klassischen Quiz, 194 im Endlosmodus |
| Nachbarländer | Unter vier Ländern das mit einer gemeinsamen Landgrenze finden | 155 Ausgangsländer |
| Fun Facts | Fragen zu Ländern, Städten und Flaggen beantworten | 34 leichte, 33 mittlere und 33 schwere Fragen |

In den regulären Quizrunden gibt es vier Antworten pro Frage. Vor dem Start wählt man eine der drei Schwierigkeitsstufen und ein Ziel von 1 bis 100 richtigen Antworten. Nach einem Fehler zeigt das Spiel die Lösung. „Weiter“ wird nach der Antwort aktiv. Ein neuer Durchlauf durch die Fragen beginnt erst, wenn alle Ziele der Stufe dran waren.

Unter **Karten → US-Bundesstaaten** stehen drei Varianten zur Auswahl.

- **Karte** zeigt den gesuchten Bundesstaat auf der Karte.
- **Endlos** nimmt die 50 Namen in beliebiger Reihenfolge als Text entgegen. Zum Bestätigen dient die Eingabetaste oder der Pfeil. Doppelte Namen werden ignoriert. Der Browser speichert den Zwischenstand.
- **Hauptstädte** fragt alle 50 Staaten einmal ab und wiederholt danach nur verfehlte Zuordnungen, bis jede Hauptstadt richtig gewählt wurde.

Unter **Kontinentkarte → Endlos** wählst du einen Kontinent und gibst die Ländernamen in beliebiger Reihenfolge ein. Bestätige mit Enter oder dem Pfeil. Die Karte färbt gefundene Länder ein. Kleine Staaten und Inseln haben zusätzlich einen Punkt. Deutsche und englische Namen sowie geläufige Schreibvarianten zählen. Doppelte Eingaben ändern die Trefferquote nicht. Der Browser speichert angefangene Runden und abgeschlossene Ergebnisse pro Kontinent getrennt.

Die Zuordnung folgt der Länderliste des Spiels. Jedes Land kommt genau einmal vor. Europa hat 43 Länder, Afrika 54, Asien 48, Nordamerika 23, Südamerika 12 und Ozeanien 14. Russland, die Türkei und Zypern zählen hier zu Asien. Nordamerika schließt Mittelamerika und die Karibik ein.

Die Seite übernimmt beim ersten Besuch das helle oder dunkle Design des Geräts. Die eigene Auswahl, Ton, Rundeneinstellungen und die Statistik abgeschlossener Runden bleiben in diesem Browser gespeichert. Die Trefferquote zeigt richtige Antworten geteilt durch alle gewerteten Versuche. Ältere Runden ohne gespeicherte Schwierigkeit zählen nur zur Gesamtquote. Die beiden US-Varianten über alle 50 Staaten haben separate Einträge ohne Schwierigkeitsstufe.

## Auf Android installieren

Öffne [GeoQuiz](https://flags-and-cities.vercel.app/) in Chrome. Tippe auf „Installieren“, sobald Chrome die Installation anbietet. Alternativ öffne das Dreipunkt-Menü und wähle „Installieren und Verknüpfung erstellen“ → „Installieren“. Die [Chrome-Hilfe](https://support.google.com/chrome/answer/9658361?co=GENIE.Platform%3DAndroid&hl=de) beschreibt die Schritte.

Beim ersten Start benötigt GeoQuiz eine Internetverbindung. Sobald der Service Worker die Inhalte gespeichert hat, stehen auch zuvor ungespielte Runden offline zur Verfügung. Beim nächsten Onlinebesuch kann Chrome eine neue Version im Hintergrund laden. Aktive Runden werden nicht automatisch neu geladen.

## Lokal starten

Node.js 22.18 oder neuer und npm verwenden.

```sh
npm ci
npm run dev
```

## Prüfen

```sh
npm test
npm run build
npm run test:ui
npm run test:pwa
```

Die UI-Tests starten eine temporäre Vorschau des Builds und verwenden Playwright mit installiertem Google Chrome. Mit der Umgebungsvariable `BROWSER_CHANNEL` lässt sich ein anderer installierter Chromium-Kanal auswählen.

Der PWA-Test prüft das Manifest, die Symbole und Chromes Installierbarkeitsprüfung in einem temporären Profil. Er simuliert den Installationsdialog und startet den Build ohne Netzwerk neu. Mit `PWA_URL` lässt sich dieselbe Prüfung gegen die öffentliche HTTPS-Adresse ausführen. Für lokale Offline-Tests den Produktionsbuild über `npm run preview` öffnen. Im Entwicklungsserver ist der Service Worker deaktiviert.

## Vercel

Das GitHub-Repository als Vite-Projekt importieren. Projektwurzel ist das Hauptverzeichnis, Build-Befehl ist `npm run build`, Ausgabeverzeichnis ist `dist`. Es werden weder Umgebungsvariablen noch eine Datenbank benötigt.

## Daten und Illustrationen

Die Datei [countries.txt](scripts/countries.txt) enthält die ISO-Codes, manuell gewählten Schwierigkeitsstufen und Hauptstädte. Ein Strich lässt Länder mit mehreren, umstrittenen oder im Wechsel befindlichen Hauptstädten beim Städtequiz aus. Die deutschen Ländernamen stammen überwiegend aus `Intl.DisplayNames`.

Für die Hauptstädte kommen weitere Städte aus [cities.txt](scripts/cities.txt) und Antworten aus Nachbarländern zum Einsatz. Bei zu wenigen Alternativen, etwa auf Inseln, ergänzen geografisch nahe Staaten die Auswahl. Die [US-Hauptstädte](scripts/state-capitals.json) wurden mit der [Karte der Arizona State University](https://geoalliance.asu.edu/sites/g/files/litvpz866/files/maps/States_With_Capitals.pdf) abgeglichen.

Die [100 Fun-Fact-Fragen](src/facts.json) enthalten je Zeile Stufe, Thema, Frage, Lösung und drei falsche Antworten. Die Reihenfolge der Antworten wird bei jeder Frage gemischt. Zu den Quellen für die Fragen zählen die UNESCO-Seiten über [Petra](https://whc.unesco.org/en/list/326/), [Timbuktu](https://whc.unesco.org/en/list/119/), [Valparaíso](https://whc.unesco.org/en/list/959/) und [Stone Town](https://whc.unesco.org/en/list/173/).

[assets.mjs](scripts/assets.mjs) erzeugt beim Start und beim Build die Quizdaten und SVGs. Bei den Umrissen werden teils entfernte Inseln und Überseegebiete ausgeblendet. Sehr kleine Gebiete werden je nach Darstellung ausgelassen oder durch einen Ring hervorgehoben. Die Karten sind für das Quiz vereinfacht.

- [world-atlas](https://github.com/topojson/world-atlas) mit Geometrien von Natural Earth und [us-atlas](https://github.com/topojson/us-atlas) mit US-Census-Geometrien
- [flag-icons](https://github.com/lipis/flag-icons) für Flaggen im einheitlichen 4:3-Format
- [Lucide](https://lucide.dev/) für Symbole, [Fontsource](https://fontsource.org/) für Nunito und Baloo 2
- Die acht dekorativen WebP-Illustrationen in [public/art](public/art) wurden mit dem integrierten OpenAI-Bildgenerator erstellt.

Schriften, Quizbilder und Karten werden lokal ausgeliefert. Die Lizenztexte für die verwendeten Datensätze, Flaggen und Schriften liegen nach dem Build in `dist/generated/licenses`.
