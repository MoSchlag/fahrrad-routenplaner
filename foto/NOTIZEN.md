# Fotowerkstatt: Absprachen und Stand

Diese Datei hält fest, was besprochen und gebaut wurde. Sie ist öffentlich, deshalb gehören keine persönlichen Angaben hinein.

## Wunsch
- Ein Programm statt zwei: Fotos verwalten und entwickeln wie in Lightroom, retuschieren und mit Ebenen arbeiten wie in Photoshop.
- Läuft auf Mac und iPad.
- Übernimmt die vorhandenen Lightroom-Einstellungen.
- Viele Fotos liegen auf einem NAS.

## Entscheidungen
- Web-App ohne Server, wie die anderen Apps hier. Originale werden nie verändert und gehen nur auf eigenen Wunsch an eigene Geräte.
- Regler heißen intern wie in Lightroom (`xmp.js`), damit Werte ohne Umrechnung hin und her gehen.
- Von Lightroom exportierte JPEG tragen `crs:AlreadyApplied`. Ihre Einstellungen sind schon im Bild und werden nicht noch einmal angewendet.
- Beim Sichern für Lightroom wird in die vorhandene .xmp geschrieben; alles Unbekannte darin bleibt stehen.
- Eigene Retusche, Masken und Texte stehen dort zusätzlich unter `fw:Arbeit`; Lightroom zeigt sie nicht an.
- Eine eigene Bearbeitung in der App geht vor einer später geänderten Lightroom-Datei (Hinweis unter „Info“).

## Stile (`stile.js`)
- „Tageslicht“ (natürlich, schonend zur Haut) und „Editorial“ (mehr Kontrast, kühlere Schatten, leichte Vignette), abgestimmt an einer Innenaufnahme mit wenig Licht.
- Zu finden unter „Licht“ und in der Bibliothek über „Auswählen“, „Stil anwenden“.
- Die Aufhellung eines Paares per Maske gehört nicht zum Stil, weil sie vom Foto abhängt.
- Bei RAW wirkt die Farbkorrektur des Stils zusätzlich zur Kelvin-Einstellung; in die .xmp für Lightroom kommt dieser Teil nicht mit.

- Ein Stil setzt alle Regler außer Zuschnitt, Masken, Retusche, Ebenen, Kelvin-Wert und Rauschminderung für Helligkeit. Das gilt auch für eigene Stile („+ Stil merken“).

## Ordnen (`ordnung.js`)
- Sammlungen sind nur Listen, Dateien werden nicht bewegt. Sammlungen aus einem Filter füllen sich von selbst; der gewählte Ordner gehört nicht zur Regel, weil Pfade je Gerät verschieden sind.
- Farbmarkierungen wie in Lightroom (Tasten 6 bis 9 für Rot, Gelb, Grün, Blau), geschrieben werden die deutschen Namen.
- Vergleichsansicht für zwei bis vier Fotos mit gemeinsamem Zoom. RAW zeigt dort die Kamera-Vorschau mit den Einstellungen, nicht die volle Entwicklung.
- Sammlungen und Stile gehen beim Abgleich und in der Sicherungsdatei mit. Ändern zwei getrennte Geräte dieselbe Sammlung, bleibt beides erhalten.
- Sammlungen aus Lightroom selbst werden weiterhin nicht übernommen.

## Zeigen (`zeigen.js`, `pdf.js`)
- Gilt für die Auswahl, sonst für alle Fotos, die der Filter gerade zeigt, in deren Reihenfolge.
- Diashow: Titel, Dauer, langsames Zoomen, eigene Musikdatei (bleibt nur bis zum Schließen geladen). Kein Export als Video.
- Wasserzeichen: Text oder Logo, wird beim Export gewählt und nie ins Original geschrieben.
- Fotobuch: Fotos werden nie beschnitten. Jede PDF-Seite ist ein JPEG mit 300 dpi in sRGB, ohne Beschnittzugabe. Dieselbe Zeichenroutine macht Vorschau und Druck.
- Die App merkt sich ein Buch je Gerät; Buch und Wasserzeichen gehen weder in den Abgleich noch in die Sicherung.

## Masken (`auswahl.js`)
- „Motiv“ sucht selbst und lässt sich durch Antippen ergänzen oder verkleinern, danach malen und radieren. MediaPipe rechnet auf dem Gerät; die rund 18 MB werden erst beim ersten Gebrauch geladen.
- MediaPipe bewusst in Fassung 0.10.21: Neuere schicken Nutzungsdaten an Google. Vor einem Wechsel prüfen.
- „Himmel“ verbindet zwei Wege: Ein Modell (DeepLab mit ADE20K, rund 6 MB) sagt, wo Himmel ist, und eine vom oberen Rand wachsende glatte Fläche liefert die Kanten. Ohne das Modell (erster Gebrauch ohne Internet) bleibt nur der zweite Weg.
- „Farbe“ und „Helligkeit“ rechnen je Bildpunkt nach dem unbearbeiteten Foto. Beides kann auch jede andere Maske begrenzen.
- Gefundene Flächen stehen als Text in den Einstellungen und gehen deshalb beim Abgleich, in der Sicherung und in der .xmp mit. Lightroom zeigt sie nicht an.

- Porträt-Pinsel „Haut weicher“, „Zähne heller“, „Augen klarer“ sind gewöhnliche Pinselmasken mit vorbelegten Reglern. Dafür gibt es in Masken auch „Struktur“ (in Lightroom `LocalTexture`).

## Gruppen in Gruppen (`ebenen.js`)
- Eine Gruppe kann mit `in` zu einer anderen gehören. Die Liste bleibt flach: Jede Gruppe steht direkt über allem, was in ihr und ihren Untergruppen liegt (`ordne`). `kette` liefert die umschließenden Gruppen, `mitglieder` alles darin.
- Deckkraft multipliziert sich nach innen, das Auge der äußeren gilt für alles darin. Gruppen mit Effekt oder Mischmodus werden zuerst für sich gerechnet, die äußerste zuerst.
- Aus Photoshop kommt die volle Verschachtelung und geht so zurück. Eine ältere Fassung der App auf einem anderen Gerät zeigt innere Gruppen nicht richtig.

## Ebenen-Palette (`palette.js`)
- Gewünscht nach dem Vorbild von Photoshop: rechts unten sehen, was gemacht wurde, mit Auge zum Ein- und Ausschalten, und in einer Gruppe das Gesicht wählen, das bearbeitet werden soll. Immer sichtbar, Kopfzeile klappt zu, Ziehen ändert die Höhe (je Gerät gemerkt).
- Oben die echten Ebenen mit Gruppen, Effekten und Filtern, darunter Gesicht, Masken, Retusche, Licht und Farbe, ganz unten das Foto.
- Ebenen und Gruppen lassen sich am Griff ≡ ziehen (`ziehe`, `verlege` in `ebenen.js`), mit der Maus auch am Namen. Am Finger bleibt der Name zum Rollen frei. Auf eine Gruppe gezogen kommt die Ebene hinein; Zugeschnittenes wandert mit seiner Unterlage; auch Gruppen lassen sich in Gruppen ziehen, nur nicht in sich selbst. Gesicht, Masken, Retusche und Licht haben keine Reihenfolge und deshalb keinen Griff.
- Ausgeschaltetes bleibt in den Einstellungen und wird nur nicht gerechnet: einzeln `aus`, ganze Gruppen in `ruht`. Entscheiden tut allein `wirksam` in `entwickeln.js`; alles, was zeichnet oder ausgibt, muss darüber gehen (im Labor `sw`).
- Auch Rahmen, Effekt aus „Allerlei“ und Zuschnitt haben ein Auge. Rahmen und Effekt sieht man nur in ihrem Reiter, deshalb springt das Umschalten dorthin. Der Zuschnitt, den „Gerade Linien“ oder die Objektivkorrektur selbst setzen, steht nicht in der Liste.
- Wer etwas Ausgeschaltetes verstellt, schaltet es damit wieder ein (`weckt`).
- Gesichter können eigene Werte haben (`falten`, `haut`, `augen` am Gesicht), sonst gelten die gemeinsamen.
- Ist die Palette offen, fehlen die alten Listen unter „Ebenen“ und „Masken“, damit nichts doppelt steht.
- „Für Lightroom sichern“ schreibt ausgeschaltetes Licht und ausgeschalteten Zuschnitt nicht; die Werte reisen in `verwahrt` mit. Stellt jemand inzwischen in Lightroom etwas ein, gilt das. Masken, die aus Lightroom stammen, bleiben in der Datei stehen.

## Gesicht auffrischen (`gesicht.js`)
- Gewünscht: mit einem Klick tiefe Falten mildern und die Haut verbessern, aber natürlich, „nicht wie Plastik“. Ein Knopf unter „Retusche“, danach drei Regler und jedes Gesicht einzeln abwählbar.
- Nur Helligkeit und Farbe ändern sich, nie Form oder Größe. Poren (alles feiner als etwa 0,3 % der Gesichtsbreite) bleiben unberührt. Dabei bleiben, daran hängt die Natürlichkeit.
- MediaPipe findet 478 Punkte je Gesicht auf dem Gerät. In den Einstellungen stehen nur die nötigen Punkte (rund 2 KB je Gesicht), gemessen wird auf jedem Gerät neu.
- Gemessen an künstlicher Haut mit Falten bekannter Tiefe: „Natürlich“ nimmt schmalen Falten rund die Hälfte, „Stärker“ rund 70 %, Poren bleiben zu 100 %. Breite Falten geben weniger nach.
- Die Korrektur sitzt im Shader bewusst an einer einzigen Stelle. In `hol` eingebaut dauerte der erste Start fast doppelt so lange.
- Hals: eigene Messung unter dem Kiefer und eigener Regler, damit der Schatten unter dem Kinn bleibt. Bewusst schwächer als im Gesicht („Natürlich“ rund ein Drittel, „Stärker“ rund die Hälfte). Wer vorher aufgefrischt hat, bekommt den Hals erst über den Regler.
- Heller Stoff und weißer Hintergrund haben kaum Farbkraft und gelten nicht als Haut (`kraft`), sonst bekommt ein weißer Kragen einen rosa Schimmer. Am Rand zu Haar, Augen und Nase wirkt es schwächer, dort ist Dunkles meist Schatten.
- In der Bibliothek geht es für alle ausgewählten Fotos auf einmal (`frischeViele`), auch wieder zurück. Schon aufgefrischte bleiben, wie sie sind.
- Zum Testen keine Fotos bekannter Persönlichkeiten nehmen.

## Entfernen (`entfernen.js`, `fuellen.js`)
- Gewünscht: Störende Personen übermalen, dann sind sie weg. Zu finden unter „Retusche“: „Übermalen“, „Antippen“ oder wie bisher „Stempel“.
- Gespeichert werden keine Bildpunkte, sondern je Zelle der Versatz zur Stelle, von der abgeschrieben wird (`entfernt`). Darum gilt das Ergebnis für jede Auflösung, für RAW, im Abgleich und in der .xmp, und alle Regler wirken danach weiter.
- Verfahren: häufige Verschiebungen im Bild suchen, dann per kleinstem Schnitt so verteilen, dass die Nähte kaum auffallen. Ein erster Versuch mit gemittelten Bildstücken (PatchMatch) gab graue Schlieren.
- Personen und andere erkannte Motive dienen nicht als Vorlage, sonst wuchs neben der Frau ein zweiter Haarschopf. Ausnahme: Die Stelle liegt selbst auf einer Person.
- Grenze: Es wird nur aus dem Foto abgeschrieben, nichts erfunden. Große Flächen vor verwickeltem Hintergrund bleiben erkennbar. „Anders füllen“ probiert eine andere Lösung.
- „Motiv versetzen“ (Ebenen) schneidet das Motiv aus, füllt die Lücke und legt es als Ebene darüber (höchstens 2200 Pixel, mit der Bearbeitung von diesem Moment).

## Ebenen (`ebenen.js`)
- Gewünscht: arbeiten wie in Photoshop. Arten: Text, Bild, Einstellung (wirkt auf alles darunter), Pinsel, Farbfläche oder Verlauf, Gruppe.
- Jede Ebene kann eine Maske haben (malen oder Motiv freistellen). Ihre Punkte gelten im Rechteck der Ebene und wandern deshalb mit.
- „Nur auf Ebene darunter“ ist die Schnittmaske, zum Beispiel ein Foto in einer Schrift.
- Eine Gruppe steht direkt über ihren Mitgliedern (`in`). Ihre Deckkraft wird mit der jeder Ebene malgenommen, sie wird nicht vorher zusammengerechnet.
- „Hinter das Motiv“ bei einer Einstellung ändert nur den Hintergrund. „Hintergrund austauschen“ legt ein Bild bildfüllend hinter das angetippte Motiv.
- Maske und Papierrand schließen sich bei einem Bild gegenseitig aus.

## Photoshop-Dateien mit Ebenen (`psd.js`, `psdlesen.js`)
- Gewünscht: PSD mit ihren Ebenen öffnen. Zu finden unter „Ebenen“, wenn eine PSD oder PSB offen ist. Es entsteht ein neues Foto im Ordner „Photoshop“: Die unterste deckende Ebene wird das Foto (sonst Weiß), der Rest liegt als Ebenen darüber. Die Datei selbst bleibt unverändert.
- Übernommen werden Bildebenen, Masken (auch Vektormasken und die von Gruppen), Gruppen, Schnittmasken, Deckkraft, Mischmodi, Farbflächen, Kurven, Tonwertkorrektur und Umkehren. Helligkeit/Kontrast, Farbton/Sättigung und Schwarzweiß nur ungefähr. Was fehlt, sagt die App nach dem Öffnen. Texte siehe unten.
- Auf iPad und iPhone werden sehr große Dateien verkleinert (zusammen höchstens 70 Millionen Bildpunkte), sonst reicht der Speicher nicht.
- Export „Photoshop-Datei mit Ebenen“: Einstellungen gehen als fertig gerechnetes Bild mit, nur reine Kurven bleiben einstellbar. Ohne Rahmen, Effekte und Wasserzeichen.
- Geprüft an 108 Testdateien von ag-psd (MIT, viele davon aus echtem Photoshop, auch 16 und 32 Bit, CMYK, PSB), Ebenen gegen das Gesamtbild. Bei Änderungen am Einlesen wieder so prüfen, das hat viele stille Fehler gezeigt.
- Mischmodi, die der Browser nicht kennt (`MISCHEN_MEHR`), rechnet `mische` in `filter.js`. Gruppen können einen eigenen Mischmodus haben.
- Hat eine Ebene einen Mischmodus und innere Effekte, verrechnet Photoshop jeden Effekt einzeln mit dem Hintergrund (`innen` in `wende`), außer bei „Interne Effekte als Gruppe“ (`fxgruppe`). Mehrere Konturen stehen in `kontur.mehr`, die obere spart die unteren aus.
- Formen mit Schneiden oder Abziehen werden zur Farbfläche mit Maske, Smart Objects mit geteiltem Verkrümmungsnetz bleiben ein Bild.
- „Mischen, wenn“ (`wenn`, 32 Werte wie in der Datei) geht in beide Richtungen, bei RGB. Regler unter „Mischen, wenn …“ für Grau; Werte je Farbkanal aus Photoshop bleiben erhalten. Ausgeschaltete Filter gehen als ausgeschaltete Smartfilter hin und zurück.
- Muster aus Photoshop beginnen am Bezugspunkt der Ebene (`fxrp`), nicht an ihrer Ecke.
- Durchsichtiger Hintergrund wird weiß. `klar` in den Einstellungen sagt, dass dieses Weiß nicht zum Bild gehört: Einstellungsebenen und Mischmodi wirken dann nur auf die Ebenen, und beim Speichern für Photoshop fehlt die Fotoebene.

## Formen, Verformen, Smart Objects (`formen.js`, `ebenen.js`)
- Gewünscht: Smart Objects, Formen und freies Verformen wie in Photoshop.
- Formen (`vektor`) bestehen immer aus Bézier-Knoten im Rechteck der Ebene. „In Pfad umwandeln“ macht jede Form frei bearbeitbar, „Pfad zeichnen“ beginnt von vorn.
- Verformen: vier Ecken mit Perspektive (`ecken`) und ein Netz aus 4×4 Punkten (`netz`), beides zusammen möglich und jederzeit zurücknehmbar. Die Maske einer Ebene verzerrt sich mit. Geht nicht zusammen mit einem Papierrand.
- Smart Object: eigene Ebenenliste in `settings.smart`, auf die beliebig viele Ebenen zeigen (`smart`). „Verdoppeln“ teilt den Inhalt, „Eigenständig machen“ trennt ihn. Unbenutzte Inhalte räumt `fest()` weg. Im Inhalt arbeitet dasselbe Ebenenfeld (`this.E`).
- Aus Photoshop kommen eingebettete Bilder und PSD/PSB als bearbeitbares Smart Object mit Lage, Perspektive und freier Verkrümmung, einfarbige Formen als Pfad. Mit Smartfiltern, fertigen Verkrümmungsarten, eigener Maske oder verknüpfter Datei bleibt es ein Bild.
- Nach Photoshop gehen Formen ohne Kontur und Verformung als echte Formebenen.
- In die .xmp kommen Smart Objects wie eingefügte Bilder nicht mit.

## Texte aus Photoshop und Ebeneneffekte (`effekte.js`, `psdlesen.js`)
- Gewünscht: Texte aus PSD änderbar. Wie in Photoshop selbst bleibt zuerst das fertige Bild der Datei stehen (`ptext`), damit es auch ohne die Schrift stimmt. Erst „Text ändern“ macht echten Text daraus, an derselben Stelle. Fehlt die Schrift, sagt es die App.
- Ein Text kann Läufe mit abweichender Größe, Farbe und Schrift haben (`laeufe`), sie wandern beim Tippen mit. Farbe, Schrift, Fett und Kursiv in der Leiste gelten für den ganzen Text.
- Hat der Text eine Maske oder Verformung, kommt er beim Ändern in ein Smart Object, sonst passte beides nicht mehr.
- Text auf einer Bahn (`teile`, `bw`, `hv` am Text, `aufBahn` in `effekte.js`): Kreis, Bogen, Welle, selbst gezeichnet oder von einer vorhandenen Form. Bei geschlossenen Bahnen sitzt die Mitte des Texts am Anfangspunkt.
- Die Bahn aus Photoshop steht im Abschnitt „Txt2“, der nicht öffentlich beschrieben ist. Echte Dateien haben dort keine äußeren Klammern und eine eigene Lage der Bahn (`frameMatrix`). Geprüft an zwei echten Dateien. Passt die Bahn nicht zur Lage des Texts, wird er beim Ändern gerade.
- Schreiben: `textbahn.js` legt „Txt2“ mit allen Texten der Datei an, aber nur, wenn wirklich eine Bahn dabei ist. Die Zeichenlagen, die Photoshop dort zwischenspeichert, fehlen. In echtem Photoshop noch nicht geprüft, deshalb gibt es beim Export ein Häkchen zum Abschalten.
- Verkrümmen (`verb`, `KRUMM` in `formen.js`): die 15 Arten aus Photoshop mit Biegung und Verzerrung, für Texte, Bilder und Formen. Adobes Formeln sind nicht öffentlich, die Arten sind nach Augenschein nachgebaut. Nach Photoshop geht nur Art und Wert, dort rechnet Photoshop selbst.
- Glanz (`glanz`) und Muster (`muster`): Kacheln aus der PSD liegen als Bild im Speicher, dazu fünf eingebaute Muster und eigene Bilder. Die Kachelbreite ist ein Anteil der Bildbreite. Farbflächen können auch ein Muster tragen.
- Effekte (`fx`): Schlagschatten, Schein außen und innen, Kontur, Farb- und Verlaufsüberlagerung, Schatten nach innen, abgeflachte Kante (nur ungefähr wie Photoshop). „Füllung der Ebene“ blendet den Inhalt aus, die Effekte bleiben. Größen sind Anteile der Bildbreite.
- Gerechnet wird über den Schatten der Leinwand, weil Safari keine Filter auf der Leinwand kennt. Danach die Schattenfarbe immer zurücksetzen, sonst löscht das nächste Zuschneiden alles.
- Effekte auf Gruppen gehen nur bei der äußersten Gruppe.

## Bearbeitbar nach Photoshop (`psdangaben.js`, `psd.js`)
- Gewünscht: Texte, Effekte und Smart Objects bleiben in Photoshop bearbeitbar.
- Das Format dieser Angaben schreibt ag-psd (`vendor/agpsd`, erst beim Export geladen) in eine winzige Hilfsdatei, die Blöcke kommen von dort in die eigene Datei. So bleiben die großen Bilddaten beim sparsamen eigenen Schreiber. Fehlt die Bibliothek (erster Export ohne Internet), gehen Effekte eingerechnet als Bilder mit.
- Jede Ebene enthält ihr Bild ohne Effekte, die Effekte rechnet Photoshop dazu. Das Gesamtbild ist das der App.
- Smart Objects: Ein einzelnes unverändertes Bild wird im Original eingebettet, alles andere als eigene PSB mit Ebenen. Verzerrte Bilder gehen auch als Smart Object hinaus, damit die Verformung rückgängig zu machen ist.
- Verformte Texte und Formen gehen als Smart Object mit dem unverformten Inhalt.
- Einstellungen gehen als Kurven und Kanalmixer hinaus (`alsSchritte`): Helligkeit, Kontrast, Temperatur und Tönung sind reine Kurven, Farbton und Sättigung lineare Mischungen. Bei weichen Masken und zwei Schritten ist der Übergang minimal anders.
- 16 Bit und CMYK sind mit selbst gebauten Dateien geprüft. Die Standardschrift der App heißt in Photoshop Helvetica Neue.
- ag-psd erwartet Maßstab, Stärke und Bereich als Anteil (1 = 100 %), nicht in Prozent. Das war bei Verläufen zuerst falsch (hundertfach zu groß), ohne dass ein Leser es meldete. Nach Änderungen alle `UntF#Prc`-Werte in der Datei prüfen: nur `Scl ` darf über 100 liegen.
- Geprüft mit psd-tools, ag-psd und dem eigenen Leser, noch nicht im echten Photoshop.

## Selektive Farbkorrektur und Farb-Lookup (`ebenen.js`, `lut.js`)
- Beides gehört zur Einstellungsebene, in dieser Reihenfolge: Regler, Farbmischung, selektive Farbkorrektur, Kurve, Lookup. Die Stärke regelt die Deckkraft der Ebene.
- Die selektive Farbkorrektur rechnet wie der gleichnamige Filter von ffmpeg, geprüft mit höchstens einer Stufe Abweichung.
- Lookups aus .cube, .3dl und Farbprofilen (.icc abstrakt in Lab, Geräteverknüpfung RGB; gegen LittleCMS geprüft, im Mittel unter einer Stufe Abweichung), auch aus Photoshop-Dateien. Gespeichert als kleines PNG bei den Ebenenbildern, damit Abgleich und Sicherung sie mitnehmen. Nach Photoshop geht eine .cube.

## Filter (`filter.js`)
- Weich, scharf, Bewegung, Mosaik, Rauschen als `e.filter` an jeder Ebene, Längen als Anteil der Bildbreite. An einer Einstellungsebene wirken sie auf alles darunter.
- „Hintergrund unscharf“ ist eine Einstellungsebene hinter dem Motiv. Das freigestellte Motiv wird vor dem Weichzeichnen herausgenommen (`brauchtFrei`), sonst liefe es als Saum in den Hintergrund. Nicht wieder weglassen.
- Geeicht an der öffentlichen Testdatei `smart-filters` von ag-psd, in der Photoshops ungefiltertes und gefiltertes Bild liegen: Radius = Streuung, Mosaik am Ursprung des Fotos ausgerichtet, Bewegung = Abstand + 1 Pixel, Rauschen = Stärke mal Tonumfang. Nicht nach Gefühl ändern.
- Kurven als Filter (`filter.kurven`, gleiche Form wie bei der Einstellungsebene), an einer echten Datei geprüft: aus 66 wird 111, wie in Photoshop.
- Tonwertkorrektur (`filter.tonwert`) und Farbton/Sättigung (`filter.farbton`, auch Einfärben), Farbbalance (`filter.balance`) und Schwarzweiß (`filter.sw`, auch mit Tönung) als Filter. Für alle vier gab es **keine echte Photoshop-Datei**: Der Aufbau folgt der Beschreibung in ag-psd, gerechnet wird nach den üblichen Formeln. Farbbalance und Tönung sind nur angenähert, Adobes Rechenweg ist nicht bekannt; die App sagt es beim Öffnen. Kommt eine echte Datei, zuerst damit prüfen. Farbton mit Änderungen an einzelnen Farbbereichen bleibt ein Bild.
- Smartfilter in beide Richtungen: Gaußscher Weichzeichner, Feld-Weichzeichnung (`kasten`), Bewegungsunschärfe, radialer Weichzeichner kreisförmig (`dreh`, Mitte des Fotos), Mosaik, Unscharf maskieren, Hochpass, Relief (`praeg`), Rauschen hinzufügen. Dazu Deckkraft und Mischmodus je Filter (`filter.art`) und die Filtermaske (`filter.maske`, Bild in Fotogröße). Masken sind nur an selbst geschriebenen Dateien geprüft. Bei anderen Filtern bleibt die Ebene ein Bild, und die App sagt es beim Öffnen. Die Reihenfolge (`folge`) gilt als „erster in der Liste wirkt zuerst“, das ist eine Annahme.
- Nach Photoshop werden Bilder, Texte und Formen mit Filter zu Smart Objects. Einstellungsebenen mit Filter, Pinselebenen und Texte auf einer Bahn mit Filter gehen als fertiges Bild. Zu jedem Smartfilter gehören im Abschnitt „FEid“ das ungefilterte Bild und eine weiße Maske.

## Virtuelle Kopien (`app.js`)
- Eigener Eintrag mit `kopieVon` = Schlüssel des Originals, ohne eigene Datei. `da()` und `datei()` in `werkstatt.js` fragen immer das Original.
- Kopien dürfen nie eine .xmp schreiben (sie gehört dem Original), nicht kopiert oder gesendet werden und zählen nicht bei Belichtungsreihen und großen Fassungen.
- Aus dem Lightroom-Katalog kommen sie mit eigenen Einstellungen, Sternen und Sammlungen, Schlüssel `|vlr<Nummer>`, damit ein zweites Einlesen nichts verdoppelt. Wer eine löscht, bekommt sie nicht wieder.

## Aussehen
- Gewünscht: mittleres Grau statt fast Schwarz, das wirkte zu düster. Die Farben stehen oben in `foto.css` (`--g0` bis `--g3`). Nur die Diashow bleibt schwarz.

## Gerade Linien (`linien.js`)
- Unter „Zuschnitt“: Senkrechte automatisch aufrichten, auf Wunsch auch Waagerechte, dazu Regler für Kippen, Drehen, Wölbung und Größe sowie ein Raster.
- Gerechnet wird wie bei einer echten Kamera (drehen, neigen, schief halten). Für „Senkrecht und waagerecht“ schätzt die Automatik die Brennweite mit (`form.b`).
- Leere Ecken schneidet die App weg und behält dabei das Seitenverhältnis des Fotos. Ein selbst gewählter Ausschnitt wird höchstens kleiner.
- Masken und Retusche hängen am Original und wandern deshalb mit.
- Die Werte gehören der App (`form` in `fw:Arbeit`). Lightrooms eigene Perspektive und Objektivprofile werden weiter nur als fehlend gemeldet, weil ihre Skala nicht bekannt ist. In Lightroom ist umgekehrt nur der Zuschnitt zu sehen, nicht die Begradigung.
- Wird nicht mit „Einstellungen kopieren“ oder Stilen übertragen.

## Hinter dem Motiv und Rahmen (`rahmen.js`)
- Gewünscht: Text oder Bild liegt halb hinter dem Motiv (Name hinter dem Kopf des Hundes). Jede Ebene hat dafür „Hinter das Motiv“. Welches Motiv vorn steht, tippt man selbst an, und nur dieses wird freigestellt (`motiv`), ausdrücklich so gewünscht: der Hund ohne die dunklen Beine dahinter. Dafür prüft die App, was angetippt ist (Hund, Mensch …), und lässt anderes weg. Weg kommt ein Stück aber nur, wenn es groß ist und eine andere Farbe hat als das sichere Innere, sonst fehlten Ohren und Pfoten (war in einer Fassung so). Gewünscht: mehrere auswählen, zum Beispiel beide von einem Paar. Die Auswahl bleibt offen bis „Fertig“, jedes Antippen nimmt jemanden dazu oder wieder weg, Rot zeigt den Stand. Beim Hintergrundtausch erscheint das neue Bild erst danach. Eine vorhandene Motiv-Maske lässt sich übernehmen. Verbessern geht durch Tippen und Malen.
- Gewünscht: Ränder wie bei alten Fotos, die Ecken lassen sich anheben. Vier Arten (altes Foto, gerissen, Sofortbild, weißer Rand), Ecken per Ziehen oder Regler, dazu Alter, Wellen, Schieflage, Text auf dem Rand und Untergrund.
- Reißnadeln sind wählbar (keine, eine, zwei, vier) mit Farbe, Ausgangswert ist ohne. Die weißen Winkel in den Ecken sind nur Anfasser und nicht im fertigen Bild.
- Eingefügte Bilder (Ebenen) bekommen dieselben Ränder einzeln, mit Schatten auf dem Foto.
- Der Rahmen kommt ganz zum Schluss um das fertige Bild. Zu sehen ist er im Reiter „Rahmen“, in der Übersicht, im Fotobuch, in der Diashow und im Export, nicht in den anderen Reitern. Die gewählte Exportgröße gilt einschließlich Rahmen.
- „Einstellungen kopieren“ nimmt den Rahmen mit, Stile lassen ihn in Ruhe. Lightroom zeigt beides nicht.

## Allerlei (`allerlei.js`)
- Gewünscht: ein Reiter für Spielereien mit dem fertigen Foto, das Puzzle ist der erste, weitere sollen folgen.
- Puzzle: 6 bis 500 Teile, einzelne herausziehen und daneben ablegen, drehen, zufällig verteilen. Nah am Platz rasten sie wieder ein. Rundherum kommt einstellbarer Platz dazu, als Untergrund Farbe, altes Papier oder Holz.
- Briefmarke (`post.js`): Zähnung, Wert, Schriften und ein Poststempel zum Verschieben. Die Schrift ist frei, Vorgabe „FOTOPOST“, damit sie nicht wie eine echte Marke eines Landes aussieht.
- Postkarte (`post.js`): Vorderseite mit „Grüße aus …“, Rückseite mit Nachricht, Anschrift und dem Foto als Briefmarke, oder beide Seiten zusammen auf dem Tisch.
- Puzzleteile sollen deutlich dreidimensional aussehen: gewölbte Kanten mit Licht (WebGL aus einer Höhenkarte), Pappdicke und Schatten, Stärke über „Plastisch (3D)“.
- Filmstreifen (`film.js`): 2 bis 8 Bilder, auch weitere Fotos, Sepia, Schwarzweiß oder Farbe, gewellt, Kratzer, hochkant.
- Filmplakat (`film.js`): gewünscht waren alte Filme zum Aussuchen, in die man den Hund einsetzt. Echte Plakate sind meist geschützt, darum sieben eigene Zeichnungen im alten Stil (Monster, Western, Grusel, Weltraum, Krimi, Abenteuer, Liebe) und „Eigenes Plakat laden“. Der Star ist das freigestellte Motiv.
- Zeitungsseite (`papier.js`): Schlagzeile, gerastertes Bild, Artikel in Spalten, kurze Meldungen und Kasten. Ohne eigenen Text schreibt die App einen erfundenen, harmlosen Artikel über den eingetragenen Star.
- Zeichnung (`papier.js`): Bleistift, Buntstift, Kohle, mit Unterschrift. „Nur das Motiv zeichnen“ lässt den Hintergrund weiß, gedacht für dunkle Fotos. Dunkle Bilder werden vorher von selbst aufgehellt.
- Gebrauchsspuren (`gebrauch.js`): gewünscht für die Zeitung, auch im Steckbrief. Ein Regler für Knitter, Falten, Risse und Flecken, dazu Kaffeefleck und Pfotenabdrücke zum Einschalten.
- Steckbrief und Comic (`spass.js`): Steckbrief mit Belohnung und Nagel, bewusst freundlich formuliert (kein „tot oder lebendig“). Comic mit Druckpunkten, Kasten, Sprechblase und Knall-Wort, beides verschiebbar.
- `extra.js` enthält die sieben weiteren gewünschten Effekte: Zauberkugel, Titelblatt, Sammelkarte, Ölgemälde, Kalenderblatt, Schallplatte, Kirchenfenster. Jeder beschreibt Größe, Zeichnung und Regler selbst; neue Effekte hier eintragen, dazu den Namen in `WIRKUNG` (`xmp.js`) und `GRUPPEN` (`allerlei.js`).
- Tier jünger oder älter: Augen und Nase einmal antippen, dann schieben (graue Schnauze oder Welpengesicht). Rechnet in der Entwicklung (`jung` und `grau` in `entwickeln.js`) und wirkt deshalb in jedem Effekt. Gewünscht war es auch für Menschen; bewusst nicht gebaut, echte Gesichter werden nicht täuschend echt verändert. Erkennt die App einen Menschen, lehnt sie ab.
- „Motiv kopieren“ legt das freigestellte Motiv ab, „+ Kopiertes Motiv“ setzt es als Ebene in jedes andere Foto.
- Es wirkt immer nur ein Effekt (`effekt`), die Einstellungen der anderen bleiben gemerkt. Mit Effekt oder Rahmen ist der Export höchstens 7000 Pixel lang.
- Reihenfolge am Schluss: Foto mit Ebenen, dann der Effekt, dann Rahmen (`fertige`). Zu sehen ist der Effekt in „Allerlei“, „Rahmen“, Übersicht, Buch, Diashow und Export.
- Eine andere Teilezahl legt alle Teile zurück. „Einstellungen kopieren“ und Stile nehmen die Effekte nicht mit.

## Werkstattordner (`werkstatt.js`)
- Gewünscht: Fotos vom iPhone auswählen, auf dem iPad immer greifbar haben und von dort in einen NAS-Ordner kopieren.
- Eine Web-App darf auf dem iPad keinen Ordner in „Dateien“ anlegen. Die Kopien liegen deshalb im Speicher der App (IndexedDB, `original`), angezeigt als Ordner „001 Fotowerkstatt“. „nur hier“ heißt: noch nicht auf dem NAS.
- Fotos werden an Name und Größe erkannt. Hängt das iPad beim Sichern „ 2“ an, findet die App das Foto trotzdem.
- NAS: Chrome auf dem Mac schreibt selbst und vergleicht jede Datei danach, überschrieben wird nie (gleicher Name mit anderem Inhalt kommt in Unterordner „2“). iPad und iPhone gehen über das Teilen-Menü, dort bestätigt man selbst.
- Senden geht über den Abgleich direkt von Gerät zu Gerät, verschlüsselt und mit Prüfsumme. Abgebrochenes lässt sich wiederholen, Vorhandenes wird übersprungen.
- Auf dem iPhone ausdrücklich so gewünscht: Fotos anwählen, „Fertig“, und sie gehen ohne Rückfrage ans iPad. Ist es nicht erreichbar, warten sie und gehen später von selbst los. Nach geprüfter Ankunft räumt das iPhone seine Kopie weg. Einstellbar unter „Abgleich“, auf iPad und Mac ist es aus.
- Der Ordner für gesendete Fotos wird auf dem iPhone oben einmal eingestellt (Hochzeit, Radfahren …) und gilt bis zum Wechsel, damit das Senden weiter ohne Rückfrage geht. Ordner des anderen Geräts stehen mit zur Auswahl.
- Gewünschte Ablage auf dem NAS: ein oberer Ordner mit Unterordnern je Thema. Die App bietet auch den oberen Ordner im Filter an. Beim Teilen vom iPad kommt jeder Ordner in eine eigene Runde.
- Kopien und der Hinweis „auf dem NAS“ gelten je Gerät und sind nicht in der Sicherungsdatei.
- Vom iPhone ans iPad klappt auf echten Geräten, das iPhone übergibt dabei JPEG. Kopieren aufs NAS vom iPad aus ist noch nicht bestätigt.

## Abgleich zwischen Geräten (`abgleich.js`)
- Gewünscht: automatisch zwischen Mac und iPad. Einmal mit einem 12-stelligen Code koppeln, danach verbinden sich die Geräte von selbst.
- Direkt über WebRTC, zusätzlich mit einem Schlüssel aus dem Code verschlüsselt. Übertragen werden Bearbeitungen, Bewertungen, Stichwörter, Ebenenbilder und kleine Vorschauen. Originale nur, wenn man sie ausdrücklich sendet.
- Je Foto gilt die spätere Bearbeitung (`ez`), nicht eine Mischung aus beiden. Rückgängig geht, solange das Foto dabei offen war.
- „Aus Liste nehmen“ gilt nur auf dem jeweiligen Gerät.
- Kein QR-Code: Er würde auf dem iPad Safari öffnen, und die App vom Home-Bildschirm hat dort einen eigenen Speicher.

## Abgleich über das NAS (`nasabgleich.js`, `nas/fotowerkstatt.php`)
- Gewünscht: Mac und iPad müssen nicht gleichzeitig offen sein. Eine PHP-Datei auf dem NAS bewahrt den Stand auf, nur im Heimnetz. Der direkte Abgleich läuft zusätzlich weiter, beide nutzen denselben Code.
- Das NAS sieht nur verschlüsselte Stücke (AES-GCM) unter Kennungen aus einem geheimen Schlüssel, dazu Zeitpunkt, Größe und Art (f Foto, o Ordnung, e Ebenenbild, b Vorschau). Kein Zugang ohne das Kennwort, das aus dem Code entsteht; der erste Code nimmt die Ablage in Besitz.
- Je Foto gilt die spätere Bearbeitung (`ez`). Die Ordnung (Sammlungen, Stile) wird zusammengeführt und nur geschrieben, wenn niemand dazwischenkam.
- Große Bilder werden geteilt, damit auch kleine PHP-Grenzen reichen. Wird die Ablage gelöscht, baut sie sich aus den Geräten neu auf (`marke`).
- Die Adresse braucht https mit gültigem Zertifikat. Chrome fragt einmal nach dem Zugriff auf das lokale Netzwerk, deshalb geht die erste Anfrage immer von einem Knopfdruck aus.
- Geprüft mit PHP 8.3 und zwei getrennten Browsern in Chromium. Noch nicht geprüft: echtes NAS, Safari auf dem iPad.

## Aus Lightroom übernommen
Licht, Präsenz, Kurven, Weißabgleich, Farben (HSL), Schwarzweiß, Color-Grading, Schärfe, Rauschen, Vignette, Körnung, Zuschnitt und Winkel, einfache lineare und radiale Masken, Sterne, Ablehnung, Farbmarkierung, Stichwörter, Drehung.

## Noch nicht übernommen (die App sagt es beim Foto)
Entfernen mit KI, Perspektive, Kameraprofile/Looks. Die Form von KI-Masken steht nicht in der XMP: Himmel, Motiv und Hintergrund merkt die App ausgeschaltet vor (`suche`) und sucht sie auf Knopfdruck neu. Andere KI-Masken (Objekt, Person, Teile davon) fehlen weiter. Objektivprofile werden nicht von selbst angewendet, lassen sich aber unter „Details“ nachholen.

## Lightroom-Katalog, Pinselmasken, Reparaturstellen (`katalog.js`, `xmp.js`)
- „Mehr“, „Lightroom-Katalog laden (.lrcat)“: nur lesend, mit SQLite (`vendor/sqljs`) im Worker. Übernommen werden Sammlungen, Sterne, Markierung, Farbe, Stichwörter und Einstellungen für Fotos, die schon in der Liste stehen. Selbst bearbeitete Fotos bekommen nur die Sammlungen.
- Smart-Sammlungen kommen mit ihren Regeln mit (`lua`, `regelAus`, `klug` in `ordnung.js`), wenn die App jede Regel kennt: Sterne, Markierung, Farbe, Stichwörter, Dateiname, Ordner, Kamera, Objektiv, Aufnahmedatum, bearbeitet, virtuelle Kopie. Sonst nennt sie die Sammlung beim Laden. Lieber weglassen als falsch füllen. Nur an selbst gebauten Regeln geprüft.
- Zugeordnet wird nach Dateiname, dann Ordnern von hinten und Aufnahmezeit; im Zweifel gar nicht.
- Gemalte Masken werden zu Pinselstrichen, zusammengesetzte zu `art:'gruppe'` mit Bausteinen (dazu oder schneiden, Abziehen ist Schneiden mit Umkehrung). Fehlt ein Baustein (KI), fällt die ganze Maske weg und die App sagt es.
- Radien von Lightroom gelten hier als Anteil der langen Seite (`lang`). Das und der Aufbau des Katalogs sind nur an selbst gebauten Beispielen geprüft, noch nicht an echten Dateien.

## Objektive (`objektiv.js`, `vendor/lensfun`)
- Verzeichnung, Randabschattung und Farbsäume nach den Messwerten von Lensfun, unter „Details“ oder für viele Fotos über „Auswählen“, „Objektiv korrigieren“. Gegen das Original von Lensfun geprüft: höchstens 0,2 Bildpunkte Abstand bei 24 Megapixeln.
- Nicht von selbst, weil viele Kameras JPEG schon korrigieren. Leere Ränder entstehen nicht, die App vergrößert passend.
- Die fertigen Werte stehen in den Einstellungen (`objektiv`), die Datenbank braucht es nur beim Auswählen. Sie gelten für Brennweite und Blende dieses Fotos und werden deshalb nicht mitkopiert.

## Bekannte Grenzen
- Das Bild ähnelt Lightroom, ist aber nicht pixelgleich: Adobes Rechenwege sind nicht öffentlich.
- Mit echten Kamera-RAWs, Safari und iPad noch nicht geprüft (Tests liefen in Chromium mit selbst erzeugten Dateien). Das Vorzeichen von `CropAngle` an einem echten schrägen Zuschnitt prüfen.
- Der direkte Abgleich läuft nur, während die App auf beiden Geräten offen ist; über das NAS geht es auch nacheinander. Über den öffentlichen PeerJS-Vermittler und mit echtem Mac und iPad noch nicht geprüft.
- Safari merkt sich geöffnete Ordner nicht, sie müssen je Sitzung neu gewählt werden (Kopien in der Werkstatt bleiben). Chrome auf dem Mac kann es und schreibt .xmp direkt.
- Höchstens 8 Masken und 48 Retuschestellen je Foto. Ausgabe in sRGB, ohne GPS-Daten.

## Ideen für später
1. Generatives Füllen mit erfundenem Inhalt bräuchte einen fremden Dienst, an den Fotos gehen. Nicht eingebaut, erst nach ausdrücklicher Entscheidung.
2. Photoshop: weitere Smartfilter (übrige Farbkorrekturen als Filter, Filtergalerie, Verflüssigen).
Vereinbarte Reihenfolge der Ausbaupakete: Ordnen (fertig), Zeigen (fertig), bessere Masken (fertig), gerade Linien (fertig).

## Große Ordner (gewünscht: mit 1400 Hochzeitsfotos flott)

- Das grobe Vorschaubild kommt aus dem Kopf der Datei (gespeichert als `mini|…`), das feine folgt nur für Fotos, die gerade zu sehen sind. Bis zu 4 Vorschaubilder und 8 Dateien zugleich.
- Unbearbeitete Fotos werden für die Übersicht nur gedreht, nicht entwickelt. JPEG werden gleich beim Öffnen verkleinert.
- Ordner werden in Portionen zu 250 Dateien aufgenommen, `.xmp` und RAW immer zuerst, sonst stimmt die Zuordnung nicht.
- Gemerkte Ordner verbinden sich beim Start von selbst, sobald Chrome den Zugriff dauerhaft erlaubt („Bei jedem Besuch erlauben“). Erlaubnisse immer zuerst für alle Ordner holen und danach lesen, sonst ist der Klick für den zweiten Ordner schon verfallen.
- DNG aus Lightroom: Die eingebaute Vorschau ist schon bearbeitet und zugeschnitten (`vorApp`, `lrs`). Solange niemand etwas ändert, zeigt die App genau dieses Bild. Nach einer Änderung rechnet sie aus dem RAW. Nie Einstellungen auf diese Vorschau anwenden, sonst wirkt alles doppelt.
- Was gerade angesehen wird, wird immer zuerst berichtigt (`nachlesen`), nie auf den Durchlauf im Hintergrund warten lassen. Ändert sich, was beim Einlesen gemerkt wird, die Zahl in `vs` erhöhen.
- Reihenfolge gewünscht wie in Lightroom: Älteste zuerst, in Übersicht und Filmstreifen. Die Wahl wird gemerkt.
- TIFF liest `tif.js` selbst, weil Chrome es nicht kann: 1 bis 32 Bit, LZW, ZIP, PackBits, JPEG, mit Umrechnung der Farbprofile (Adobe RGB, ProPhoto) nach sRGB. Gerechnet wird mit 8 Bit weiter.
- HEIC liest Chrome über `vendor/heif` (libheif), Safari selbst. Das Profil Display P3 wird umgerechnet.
- Kleine Bilder werden bei Lesefehlern dreimal versucht und nach dem Verbinden eines Ordners erneut angestoßen (`nochmal`). Gemeldet war: TIFs erschienen erst nach dem Anklicken.
- TIFF mit ZIP: Chrome verwirft alles, wenn hinter den gepackten Daten noch Bytes stehen. `entzippe` nimmt deshalb, was kommt. Der Grund steht bei einem Fehler auf der Kachel.
- PSD und PSB liest ebenfalls `tif.js`: gezeigt wird das Gesamtbild, das Photoshop mit „Kompatibilität maximieren“ ablegt. Fehlt es, bleibt nur die kleine Miniatur.
- Canon-CR2: Sensordaten und Vorschau sehen in der Datei gleich aus. Deshalb prüft `jpegMass` jedes eingebaute Bild, sonst bleibt die Übersicht schwarz oder grau.
- Beim Einlesen wird gesammelt gespeichert (`merkeSpaeter`).

## Große Ansicht (`ansicht.js`)
- Gewünscht: aufgebaut wie Lightroom Classic, „dann fühl ich mich wie zuhause“. Ab 1200 Punkten Breite von selbst, abschaltbar unter „Mehr“ („Einfache Ansicht“). iPhone und schmale Fenster bleiben einfach.
- Bibliothek: links Navigator, Katalog, Ordnerbaum, Sammlungen, Farben; Mitte Raster oder Lupe; rechts Histogramm, Auswahl, Ad-hoc-Entwicklung, Stichwörter, Metadaten; unten Werkzeugleiste und Filmstreifen.
- Entwickeln: links Vorgaben und Verlauf, rechts Licht, Farbe und Details untereinander zum Zuklappen (`p_grund`).
- Ein Klick wählt aus, Doppelklick öffnet die Lupe. Tasten wie gewohnt: G, E, C, D, R, Q, P, X, U, 0 bis 9, Pfeile.
- Die Seitenleisten setzen nur die vorhandenen Auswahlfelder (`#fordner`, `#fsammlung` …), dort liegt der Zustand.
- Schrift: Die erste Fassung war zu klein zum Lesen. Ausgangswert ist deshalb „groß“, der Knopf „Aa“ oben wechselt zwischen normal, groß und sehr groß.
- Ordnerbaum: Ein Klick auf den Namen wählt den Ordner und klappt ihn auf, noch einmal klappt zu. Das Dreieck klappt nur. Der Stand bleibt gemerkt.
- Kein Logo und keine Symbole von Adobe verwenden.
- Stile „Hochzeit“ (warm, weich, weiße Kleider geschützt) und „Hochzeit Schwarzweiß“ gehören zu den mitgelieferten.

## Von Web-Auflösung auf große Dateien (`gross.js`)
- Gewünscht: Erst mit den kleinen Dateien aussuchen und bearbeiten, später die großen desselben Namens öffnen und nichts verlieren.
- Die App fragt erst („Arbeit übernehmen …“ in der Hinweiszeile). Übernommen werden Sterne, Markierung, Farbe, Stichwörter, Einstellungen, Sammlungen und das Fotobuch. Dateien werden nie gelöscht.
- Die kleinen verschwinden aus der Liste und kommen beim nächsten Einlesen nicht wieder (`ersetzt`), solange die große Fassung da ist.
- Im Zweifel kein Treffer: anderes Seitenverhältnis, andere Aufnahmezeit, mehrere gleiche Namen ohne Aufnahmezeit und RAW bleiben außen vor.

## Panorama und HDR (`serie.js`, `naht.js`)
- Gewünscht: Panoramen zusammensetzen wie in Lightroom, auch mit HDR-Look. Zwei bis 30 Fotos auswählen, dann „Panorama“ oder „HDR“.
- `naht.js` rechnet als Worker ohne fremde Bibliothek: Punkte suchen, zuordnen, Drehungen und Brennweite gemeinsam verfeinern, Horizont richten, Helligkeit angleichen, Nähte durch ähnliche Stellen, in mehreren Feinheiten überblenden.
- HDR verschmilzt eine Belichtungsreihe direkt zu einem normalen Bild, ohne 32-Bit-Zwischendatei. Was sich zwischen den Fotos bewegt hat, kommt aus dem mittleren Foto.
- Belichtungsreihen sind ausdrücklich wichtig. `reihen.js` erkennt sie an Uhrzeit, Kamera, Brennweite und Belichtung (3 bis 9 Fotos, Abstand ab einer halben Blende). Kopien derselben Aufnahme zählen einmal. Zu finden links im Katalog und unter „Mehr“, mehrere auf einmal möglich. „HDR“ bei einem einzelnen Foto nimmt dessen ganze Reihe.
- „HDR-Look“ ist ein gewöhnlicher Stil und lässt sich wieder abschalten.
- RAW geht mit der eingebauten Kamera-Vorschau ein. Das Ergebnis ist ein JPEG im App-Speicher (Ordner „Panoramen“ oder „HDR“) und kommt über „Kopieren & senden“ aufs NAS.
- Grenze: Die Kamera muss sich auf der Stelle drehen. Seitliches Gehen und sehr nahe Dinge geben Versatz.
