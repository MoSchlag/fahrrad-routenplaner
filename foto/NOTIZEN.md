# Fotowerkstatt: Absprachen und Stand

Diese Datei hält fest, was besprochen und gebaut wurde. Sie ist öffentlich, deshalb gehören keine persönlichen Angaben hinein.

## Wunsch
- Ein Programm statt zwei: Fotos verwalten und entwickeln wie in Lightroom, retuschieren und mit Ebenen arbeiten wie in Photoshop.
- Läuft auf Mac und iPad.
- Übernimmt die vorhandenen Lightroom-Einstellungen.
- Viele Fotos liegen auf einem NAS.

## Entscheidungen
- Web-App ohne Server, wie die anderen Apps hier. Fotos verlassen das Gerät nicht, Originale werden nie verändert.
- Regler heißen intern wie in Lightroom (`xmp.js`), damit Werte ohne Umrechnung hin und her gehen.
- Beim Sichern für Lightroom wird in die vorhandene .xmp geschrieben; alles Unbekannte darin bleibt stehen.
- Eigene Retusche, Masken und Texte stehen dort zusätzlich unter `fw:Arbeit`; Lightroom zeigt sie nicht an.
- Eine eigene Bearbeitung in der App geht vor einer später geänderten Lightroom-Datei (Hinweis unter „Info“).

## Aus Lightroom übernommen
Licht, Präsenz, Kurven, Weißabgleich, Farben (HSL), Schwarzweiß, Color-Grading, Schärfe, Rauschen, Vignette, Körnung, Zuschnitt und Winkel, einfache lineare und radiale Masken, Sterne, Ablehnung, Farbmarkierung, Stichwörter, Drehung.

## Noch nicht übernommen (die App sagt es beim Foto)
Pinsel-, KI- und zusammengesetzte Masken, Bereichsreparatur, Objektivprofile, Perspektive, Kameraprofile/Looks. Sammlungen und virtuelle Kopien stehen nur im Lightroom-Katalog und fehlen ganz.

## Bekannte Grenzen
- Das Bild ähnelt Lightroom, ist aber nicht pixelgleich: Adobes Rechenwege sind nicht öffentlich.
- Mit echten Kamera-RAWs, Safari und iPad noch nicht geprüft (Tests liefen in Chromium mit selbst erzeugten Dateien). Das Vorzeichen von `CropAngle` an einem echten schrägen Zuschnitt prüfen.
- Mac und iPad gleichen sich nicht selbst ab; dafür gibt es die Sicherungsdatei unter „Mehr“.
- Safari merkt sich geöffnete Ordner nicht, sie müssen je Sitzung neu gewählt werden. Chrome auf dem Mac kann es und schreibt .xmp direkt.
- Höchstens 8 Masken und 24 Retuschestellen je Foto. Ausgabe in sRGB, ohne GPS-Daten.

## Ideen für später
1. Abgleich von Mac und iPad über einen kleinen Dienst auf dem NAS.
2. Lightroom-Katalog (.lrcat) direkt lesen, samt Sammlungen.
3. Pinselmasken und Bereichsreparatur aus Lightroom.
4. Freistellen, Ebenenmasken, PSD öffnen.
5. Objektivkorrektur und Perspektive.
