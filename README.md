# Rheinwetter · Düsseldorf

Ein Wetterfenster für das Tablet: übersichtliche Vorhersagen vor einer langsam vorbeiziehenden, prozedural erzeugten Stadtlandschaft. Mit ICE, Regionalzügen, Güterverkehr und Rangierbetrieb.

[Live ansehen](https://czielinski.github.io/rheinwetter/) · [Fehler melden](https://github.com/czielinski/rheinwetter/issues) · [CC BY 4.0](LICENSE)

## Funktionen

- Aktuelles Wetter für Düsseldorf mit Temperatur, Niederschlag und Wind.
- Stundenweise Vorhersage für die nächsten 24 Stunden sowie eine Tagesansicht.
- Sieben-Tage-Ausblick mit Tiefst- und Höchsttemperaturen, Regenwahrscheinlichkeit und Niederschlagsmenge.
- Prozedurale Stadtlandschaft mit viergleisiger Bahnstrecke, Bahnhöfen, Weichen, Autos und Schiffen.
- Tageszeit und Wetter beeinflussen die Szene, einschließlich Regen und Schnee.
- Transparente Overlays, seitliche Sicherheitsabstände und ein Layout für Tablets im Querformat.
- Vollbild, pausierbare Animation und eine Ansicht ohne Wetter-Overlays.

Die Landschaft und der Verkehr sind fiktiv; sie bilden keine realen Verkehrsbewegungen ab.

## Verwendung auf einem Tablet

Öffne **https://czielinski.github.io/rheinwetter/** im Browser oder als Startseite einer Android-Kiosk-App. Nutze das Querformat und aktiviere dort bei Bedarf Vollbild und regelmäßiges Neuladen, beispielsweise alle zwei Stunden.

Die Webseite lädt Wetterdaten beim Öffnen, Neuladen oder manuellen Aktualisieren. Sie führt keinen automatischen Seiten-Refresh durch. Eine kleine Versionsnummer in der Anzeige hilft, ältere Cache-Versionen zu erkennen.

## Selbst hosten

Die Anwendung besteht aus statischen Dateien. PHP, ein Backend und ein Build-Schritt sind nicht erforderlich.

1. Lade die Dateien dieses Repositorys herunter.
2. Kopiere sie gemeinsam in das gewünschte Verzeichnis deines Webspaces.
3. Öffne dessen `index.html` über HTTPS.

Für GitHub Pages: unter **Settings → Pages** den Branch `main` und das Stammverzeichnis `/ (root)` auswählen. Die Datei `.nojekyll` verhindert eine Verarbeitung durch Jekyll.

Zum lokalen Ausprobieren im Projektordner:

```bash
python3 -m http.server 8000
```

Anschließend `http://localhost:8000` öffnen.

## Wetterdaten

Die Vorhersagen stammen von [Open-Meteo](https://open-meteo.com/) und unterliegen dessen [CC-BY-4.0-Datenlizenz](https://open-meteo.com/en/terms). Es handelt sich um Modellvorhersagen, nicht um Messungen am eigenen Haus. Niederschlagsmengen werden in Millimetern angegeben; Schnee wird dabei als Wasseräquivalent berücksichtigt. Die Tageswahrscheinlichkeit entspricht dem höchsten stündlichen Wert.

Bei Verbindungsproblemen können zuvor gespeicherte Vorhersagen angezeigt werden. Ihr Stand wird gekennzeichnet; Daten älter als 36 Stunden gelten nicht als aktuell.

## Projektstruktur

| Datei | Aufgabe |
| --- | --- |
| `index.html`, `assets/css/style.css` | Oberfläche und Layout |
| `assets/js/app.js`, `assets/js/weather-core.js` | Wetterdaten, Aufbereitung und Bedienung |
| `assets/js/city/city-procedural.js`, `assets/js/city/city-world.js` | Prozedurale Landschaft und Weltmodell |
| `assets/js/city/city-renderer.js`, `assets/js/city/city.js` | Darstellung und Szenensteuerung |
| `sw.js` | Service Worker und Cache |
| `manifest.webmanifest`, `assets/icons/icon.svg` | Web-App-Metadaten und Symbol |

## Mitwirken

Fehlerberichte und Verbesserungsvorschläge sind willkommen. Bitte nenne bei Darstellungs- oder Performanceproblemen die angezeigte Version, Gerät, Browser und Bildschirmauflösung. Ein Screenshot hilft besonders bei Geometriefehlern. Lesbarkeit auf älteren Tablets und flüssige Animationen sind wichtige Projektziele.

## Lizenz und Namensnennung

© 2026 Christian Zielinski. Die eigenen Inhalte dieses Projekts einschließlich Quellcode und Dokumentation stehen unter **Creative Commons Attribution 4.0 International (CC BY 4.0)**. Den vollständigen Lizenztext findest du in [LICENSE](LICENSE).

Beispiel für die Namensnennung:

> Rheinwetter von Christian Zielinski — https://github.com/czielinski/rheinwetter — lizenziert unter CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

Änderungen sind als solche kenntlich zu machen. Die Wetterdaten von Open-Meteo sind zusätzlich entsprechend ihrer eigenen Lizenz zu attribuieren.

