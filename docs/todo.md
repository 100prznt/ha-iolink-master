# Offene Punkte

- **Browser-Test in die CI aufnehmen:** `scripts/check_frontend.cjs` prüft das Panel gegen die lokale Demo (`scripts/preview.py`), läuft aber noch nicht in `.github/workflows/tests.yml`. Er deckt auch Ports ohne Geräteprofil ab und hätte den in 0.8.3 behobenen Absturz der Portübersicht vor dem Release gemeldet. Benötigt Playwright mit Chromium (`PLAYWRIGHT_CHANNEL=chromium`) und den Ordner `tmp/` für Screenshots.
