# Nethub – Private Media Hub

Installierbare PWA für iPhone und iPad zur privaten Verwaltung eigener Videos, Bilder, Profile, Sammlungen und Webseiten.
Ohne Build-Schritt und ohne externe Abhängigkeiten – läuft direkt auf GitHub Pages.

## Version 1.0
- Startet leer – keine Beispieldaten mehr. Beim ersten Start nach dem Update werden die Beispieldaten des Prototyps automatisch entfernt; eigene Einträge bleiben erhalten.
- Keine simulierte Wiedergabe mehr. Der Player spielt:
  - importierte Videodateien (offline, aus IndexedDB),
  - direkte Video-URLs (.mp4/.webm/.mov/.m3u8 …),
  - YouTube-, Vimeo- und Dailymotion-Links über den offiziellen Einbett-Player.
  Einträge ohne Quelle zeigen „Datei wählen“ / „URL eintragen“, Webseiten-Links „Im Browser öffnen“.
- Integrierter Browser: Tabs, privater Modus, Verlauf, Lesezeichen/Favoriten, Desktop-Ansicht, Vollbild, Teilen,
  Zurück/Vorwärts auch innerhalb einer Seite, Erkennung bekannter Seiten mit Einbettungsverbot, „In Safari öffnen“ und
  pro Seite „immer extern öffnen“ bzw. „immer in der App versuchen“.

## Veröffentlichen (GitHub Pages)
1. Alle Dateien dieses Ordners ins Repository-Root legen.
2. Repository → Settings → Pages → Branch `main`, Ordner `/ (root)`.
3. Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

## Dateien
- `index.html` – App-Shell
- `app.css` – Design (Dark Mode, violette Akzente, Glassmorphism)
- `app.js` – gesamte App-Logik (gebündelt aus `src/`)
- `src/` – lesbare Quellmodule (Core, Datenmodell, Ansichten, Dialoge, Player, Browser, Sperre)
- `manifest.webmanifest`, `sw.js`, Icons – PWA & Offline

Nach Änderungen in `src/`: `cat src/*.js > app.js` und in `sw.js` die Cache-Version erhöhen.

## Datenhaltung
- IndexedDB (`nethub`): Datensätze im Store `kv`, importierte Dateien als Blobs im Store `files`.
- Mit PIN: Datensätze AES-256-GCM-verschlüsselt (Schlüssel per PBKDF2 aus der PIN). Importierte Mediendateien selbst sind nicht verschlüsselt.
- Backups (JSON, optional passwortverschlüsselt) enthalten keine importierten Mediendateien.
- Keine Tracking-, Analyse- oder Fremddienste.

## Grenzen einer Web-App (technisch nicht umgehbar)
- Viele Dienste (z. B. Instagram, X, Reddit, Google-Startseite, YouTube-Seiten) verbieten per X-Frame-Options/CSP die Anzeige in fremden Apps.
  Nethub erkennt bekannte Fälle und bietet „In Safari öffnen“ an; einzelne Videos dieser Plattformen laufen über den Einbett-Player.
- Die aktuelle Adresse innerhalb einer fremden Seite ist aus Sicherheitsgründen nicht lesbar – die Adressleiste zeigt die zuletzt aufgerufene Adresse.
- Face ID/Touch ID nutzt WebAuthn und funktioniert nur über HTTPS (z. B. GitHub Pages).
