# Fahrrad-Routenplaner

Web-App zum Planen von Radtouren, für iPad, Handy und Computer.

**Installieren (iPad/iPhone):** Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

Es gibt keinen eigenen Server: Routen von BRouter, Suche über Nominatim, Orte über Overpass, Wetter von Open-Meteo, Karten u. a. von OpenStreetMap. Gemerkte Routen bleiben nur auf dem jeweiligen Gerät. Mit „Alle Routen sichern“ und „Sicherung laden“ lassen sie sich als Datei aufbewahren und auf andere Geräte übertragen.

**Meine Wege:** Unter „Karte“ lassen sich eigene Radfahrten und Spaziergänge als Ebene unter der Route einblenden. „Meine Wege laden“ liest den Garmin-Datenexport (ZIP) sowie einzelne FIT- und GPX-Dateien. Die Strecken werden nur im Browser des Geräts gespeichert und nirgendwohin übertragen.

`radwege.brf`, `touren.brf`, `gravel.brf`, `mtb.brf` und `rennrad.brf` sind angepasste Fassungen der Profile (u. a. mit Fähren-Wahl) von [BRouter](https://github.com/abrensch/brouter) (MIT). Kartenbibliothek: [Leaflet](https://leafletjs.com) (BSD-2).

## Mühle und Dame

Im Ordner `muehle/` liegt eine eigenständige Spiele-App mit Mühle und Dame (deutsche Regeln): allein gegen den Computer, zu zweit an einem Gerät oder zu zweit an zwei Geräten. Bei zwei Geräten verbindet der öffentliche Vermittler von [PeerJS](https://peerjs.com) (MIT) sie über einen fünfstelligen Code, danach laufen die Züge direkt über WebRTC. Der QR-Code entsteht mit [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT).
