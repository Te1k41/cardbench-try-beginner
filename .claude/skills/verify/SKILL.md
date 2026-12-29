---
name: verify
description: Use to prove that a change to the card maker works, before saying it is done.
---
# Prove a change

1. Rules: `node --test tests/*.test.js`. Expected: fail 0.
2. The app, like a person: `node tests/try.js <folder for screen pictures>`.
   It opens `app/index.html` in Edge or Chrome with a throw-away profile (the person's cards are never touched),
   makes a sample card, closes the browser, opens it again and compares.
   Expected: only lines that start with `OK`, then the folder of pictures.
   Printing: `node tests/try-print.js <folder>`. Expected: 5 OK lines (one A4 page each, places of 63 x 88 mm), then the folder with the PDF files.
   The deck: `node tests/try-deck.js`. Expected: 3 OK lines.
   Backup and text warning: `node tests/try-backup.js`. Expected: 2 OK lines.
   Looks and phone screens: `node tests/try-looks.js`. Expected: 4 OK lines.
   As a web page: `node tests/try-web.js`. Expected: 1 OK line.
3. A screen changed: open the pictures and judge them against `docs/DESIGN.md`.

Both run in seconds, send nothing and stop the browser they started.

## What this cannot show
The real printer. The owner prints one test page at 100% size and measures a card: 63 x 88 mm.
