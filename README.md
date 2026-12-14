# GeoQuiz

Mobil optimiertes Geografiequiz auf Deutsch mit React, TypeScript und Vite.

| Spielmodus | Aufgabe | Umfang |
| --- | --- | --- |
| Flaggen | Zum ausgeschriebenen Land die Flagge finden | 194 Staaten |
| Hauptstädte | Land zur Stadt oder Stadt zum Land finden | 185 Paare |
| Länderumrisse | Eine Silhouette erkennen | 168 Umrisse |
| Kontinentkarte | Das markierte Land erkennen | 138 Länder auf sechs Karten |
| US-Bundesstaaten | Den markierten Bundesstaat erkennen | alle 50 Bundesstaaten |

Jede Frage hat vier Antworten. Vor dem Start wählt man eine der drei Schwierigkeitsstufen und ein Ziel von 1 bis 100 richtigen Antworten. Nach einem Fehler zeigt das Spiel die Lösung. Die nächste Frage folgt auf „Weiter“. Ein neuer Durchlauf durch die Fragen beginnt erst, wenn alle Ziele der Stufe dran waren.

Die Seite übernimmt beim ersten Besuch das helle oder dunkle Design des Geräts. Die eigene Auswahl, Ton, Rundeneinstellungen und die Statistik abgeschlossener Runden bleiben in diesem Browser gespeichert.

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
```

Die UI-Tests starten eine temporäre Vorschau des Builds und verwenden Playwright mit installiertem Google Chrome. Mit der Umgebungsvariable `BROWSER_CHANNEL` lässt sich ein anderer installierter Chromium-Kanal auswählen.

## Vercel

Das GitHub-Repository als Vite-Projekt importieren. Projektwurzel ist das Hauptverzeichnis, Build-Befehl ist `npm run build`, Ausgabeverzeichnis ist `dist`. Es werden weder Umgebungsvariablen noch eine Datenbank benötigt.

## Daten und Illustrationen

Die Datei [countries.txt](scripts/countries.txt) enthält die ISO-Codes, manuell gewählten Schwierigkeitsstufen und Hauptstädte. Ein Strich lässt Länder mit mehreren, umstrittenen oder im Wechsel befindlichen Hauptstädten beim Städtequiz aus. Die deutschen Ländernamen stammen überwiegend aus `Intl.DisplayNames`.

[assets.mjs](scripts/assets.mjs) erzeugt beim Start und beim Build die Quizdaten und SVGs. Bei den Umrissen werden teils entfernte Inseln und Überseegebiete ausgeblendet. Sehr kleine Gebiete werden je nach Darstellung ausgelassen oder durch einen Ring hervorgehoben. Die Karten sind für das Quiz vereinfacht.

- [world-atlas](https://github.com/topojson/world-atlas) mit Geometrien von Natural Earth und [us-atlas](https://github.com/topojson/us-atlas) mit US-Census-Geometrien
- [flag-icons](https://github.com/lipis/flag-icons) für Flaggen im einheitlichen 4:3-Format
- [Lucide](https://lucide.dev/) für Symbole, [Fontsource](https://fontsource.org/) für Nunito und Baloo 2
- Die sechs dekorativen WebP-Illustrationen in [public/art](public/art) wurden mit dem integrierten OpenAI-Bildgenerator erstellt.

Schriften, Quizbilder und Karten werden lokal ausgeliefert. Die Lizenztexte für die verwendeten Datensätze, Flaggen und Schriften liegen nach dem Build in `dist/generated/licenses`.
