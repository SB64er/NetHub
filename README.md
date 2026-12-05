# Nethub – Private Media Hub (Prototyp)

Interaktiver High-Fidelity-Prototyp als installierbare PWA für iPhone und iPad.
Ohne Build-Schritt und ohne externe Abhängigkeiten – läuft direkt auf GitHub Pages.

## Veröffentlichen (GitHub Pages)
1. Alle Dateien dieses Ordners ins Repository-Root legen (z. B. `SB64er/ProfilHUB`).
2. Repository → Settings → Pages → Branch `main`, Ordner `/ (root)`.
3. Seite in Safari öffnen → Teilen → „Zum Home-Bildschirm“.

## Dateien
- `index.html` – App-Shell
- `app.css` – Design (Dark Mode, violette Akzente, Glassmorphism)
- `app.js` – gesamte App-Logik (gebündelt aus `src/`)
- `src/` – lesbare Quellmodule (Core, Demo-Daten, Ansichten, Dialoge, Player, Browser, Sperre)
- `manifest.webmanifest`, `sw.js`, Icons – PWA & Offline

Nach Änderungen in `src/`: `cat src/*.js > app.js` und in `sw.js` die Cache-Version erhöhen.

## Datenhaltung
- IndexedDB (`nethub`): Datensätze im Store `kv`, importierte Dateien als Blobs im Store `files`.
- Mit PIN: Datensätze AES-256-GCM-verschlüsselt (Schlüssel per PBKDF2 aus der PIN). Importierte Mediendateien selbst sind nicht verschlüsselt.
- Keine Tracking-, Analyse- oder Fremddienste.

## Bekannte Grenzen
- Viele Webseiten verbieten die Einbettung (X-Frame-Options/CSP). Der In-App-Browser zeigt dann einen Hinweis mit „Extern öffnen“.
- Demo-Videos sind Platzhalter mit simulierter Wiedergabe; importierte Dateien und direkte Video-URLs (.mp4/.webm/.mov/.m3u8) laufen echt.
- Face ID/Touch ID nutzt WebAuthn und funktioniert nur über HTTPS (z. B. GitHub Pages).
- Für die Produktivversion ist der Umstieg auf React + TypeScript + Tailwind + shadcn/ui geplant.
