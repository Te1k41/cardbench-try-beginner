---
name: verify
description: Prove that a change to the card game app works. Use after any change to the app, before saying it is done.
---

# Prove a change

1. Rules: `node --test`. Every test passes.
2. The app: `node "<kai-job>/tools/sandbox.js" try .`
   It opens a copy of the app in Edge or Chrome, runs every try in `sandbox.json` (next to this file)
   on phone and computer sizes, and stops by itself. Every line says `OK`.
   Example: after "Dragon, 2" is added, drawn and rolled, the screen says "You won it!".
3. Open each picture it names and look: nothing cut off, crowded or unclear.

Something new a person can do gets its own try in `sandbox.json`. Made-up cards only.
4. Backup changed: `node tests/download-check.js` (the browser tool cannot do downloads). It says `OK`.
