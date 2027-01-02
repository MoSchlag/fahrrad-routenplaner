# Fahrrad-Routenplaner

Web-App zum Planen von Radtouren, für iPad, Handy und Computer.

**Installieren (iPad/iPhone):** Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

Es gibt keinen eigenen Server: Routen von BRouter, Suche über Nominatim, Orte über Overpass, Wetter von Open-Meteo, Karten u. a. von OpenStreetMap. Gemerkte Routen bleiben nur auf dem jeweiligen Gerät. Mit „Alle Routen sichern“ und „Sicherung laden“ lassen sie sich als Datei aufbewahren und auf andere Geräte übertragen.

**Meine Wege:** Unter „Karte“ lassen sich eigene Radfahrten und Spaziergänge als Ebene unter der Route einblenden. „Meine Wege laden“ liest den Garmin-Datenexport (ZIP) sowie einzelne FIT- und GPX-Dateien. Die Strecken werden nur im Browser des Geräts gespeichert und nirgendwohin übertragen.

`radwege.brf`, `touren.brf`, `gravel.brf`, `mtb.brf` und `rennrad.brf` sind angepasste Fassungen der Profile (u. a. mit Fähren-Wahl) von [BRouter](https://github.com/abrensch/brouter) (MIT). Kartenbibliothek: [Leaflet](https://leafletjs.com) (BSD-2).

## Spiele

Im Ordner `muehle/` liegt eine eigenständige Spielesammlung: Mühle, Dame, Halma, Stadt, Land, Fluss, Rauswerfen und Der Ringdieb (gemeinsame Diebessuche im Schloss), allein oder zusammen an mehreren Geräten. Mehrere Geräte verbindet der öffentliche Vermittler von [PeerJS](https://peerjs.com) (MIT) über einen fünfstelligen Code, danach laufen die Züge direkt über WebRTC. Der QR-Code entsteht mit [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). Die Stimmen in `muehle/ton/` sind mit [Piper](https://github.com/rhasspy/piper) aus den Stimmen „Thorsten“ und „Kerstin“ (beide CC0) erzeugt, die Sätze dazu stehen als `SPRUCH` in `ringdieb.js`.

## Puzzle

Im Ordner `puzzle/` liegt ein eigenständiges Puzzle für eigene Fotos mit 500, 252, 120 oder 48 Teilen. Kleine Fotos werden vorher auf dem Gerät hochgerechnet, mit [TensorFlow.js](https://www.tensorflow.org/js) (Apache 2.0) und dem Modell ESRGAN-slim von [UpscalerJS](https://github.com/thekevinscott/UpscalerJS) (MIT). Fotos und Spielstände bleiben im Browser. Weitergeben lassen sich das Bild, das Bild mit Puzzlelinien oder das ganze Puzzle als Datei, auf Wunsch mit Spielstand.

## Oberhausen-Karte

Im Ordner `oberhausen/` liegt eine eigenständige Karte: drei Stadtbezirke, ihre Stadtteile mit Einwohnerzahlen (31.12.2023) sowie Emscher-Weg, HOAG-Trasse, Jacobi-Bahn und Grüner Pfad mit Richtungsangaben. Alle Daten stehen in `daten.js`, die Karte läuft ohne weitere Dienste. Geodaten © OpenStreetMap-Mitwirkende und Overture Maps (ODbL). Gestrichelte Stadtteilgrenzen sind nur ungefähr.

## Fotowerkstatt

Im Ordner `foto/` liegt eine eigenständige App zum Verwalten und Bearbeiten von Fotos auf Mac und iPad: Bibliothek mit Sternen und Stichwörtern, RAW-Entwicklung, Masken, Retusche, Entfernen von Personen und Gegenständen, Ebenen mit Masken, Gruppen, Formen, Smart Objects und Verformung, Photoshop-Dateien lesen und schreiben. Einstellungen aus Lightroom (XMP in der Datei oder daneben) werden übernommen. Originale werden nie verändert, und alles rechnet auf dem Gerät. Bearbeitungen gleichen sich auf Wunsch zwischen eigenen Geräten ab, direkt und verschlüsselt; zum Finden dient der öffentliche Vermittler von [PeerJS](https://peerjs.com) (MIT). Auf Wunsch geht es auch über eine kleine PHP-Datei auf dem eigenen NAS (`foto/nas/`), dann müssen die Geräte nicht gleichzeitig offen sein. RAW-Dateien öffnet [LibRaw](https://www.libraw.org) (LGPL 2.1/CDDL 1.0) über [libraw-wasm](https://github.com/ybouane/LibRaw-Wasm) (ISC). Photoshop-Angaben zu Texten, Effekten und Smart Objects schreibt [ag-psd](https://github.com/Agamnentzar/ag-psd) (MIT). Lightroom-Kataloge liest [sql.js](https://github.com/sql-js/sql.js) (MIT). Objektivdaten stammen von [Lensfun](https://lensfun.github.io) (CC BY-SA 3.0). Motive erkennt [MediaPipe](https://github.com/google-ai-edge/mediapipe), den Himmel ein DeepLab-Modell mit [TensorFlow.js](https://www.tensorflow.org/js) (beide Apache 2.0), ebenfalls auf dem Gerät. Absprachen und offene Punkte stehen in `foto/NOTIZEN.md`.
