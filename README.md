# Card maker

**This is a test project**, made to try out building a small app with an AI helper. Expect rough edges.

Design your own cards for a card game and print them at home: a name, a picture, a number and some
text, your choice of layout, border and colours, and a matching back.

## How to start it

**In your browser, also on a phone:** <https://te1k41.github.io/cardbench-try-beginner/>

**Or from a download, without internet (on a computer):**

1. On GitHub, press **Code**, then **Download ZIP**.
2. Unzip it (on Windows: right-click, **Extract All**).
3. Open the `app` folder and double-click `index.html`.

Nothing to install and no account. Tried with Edge or Chrome on a Windows computer only:
not yet on a real phone, and not yet on paper.

## Printing

A4 paper, nine cards of 63 x 88 mm on a sheet, with cutting lines. Press **Print…** and do the test
page once: it shows how to turn your paper for the backs.

## Your cards

Cards and pictures stay in your browser. Nothing is uploaded. **Save a backup file** now and then, and
use **Load a backup file** to bring cards back or move them to another device. Loading replaces the
cards that are there. The web page and a downloaded copy each keep their own cards.

This address used to hold a dice game, "Beat the Card!". It is still in the project's history.
Its backup files cannot be loaded here.

## Checks (only if you change the code)

With [Node.js](https://nodejs.org) installed, run in the project folder:

```
node --test tests/cards.test.js
node tests/try.js
node tests/try-print.js
node tests/try-deck.js
node tests/try-backup.js
node tests/try-looks.js
node tests/try-web.js
```

All but the first also need Edge or Chrome.
