# Card game: beat the card

**This is a test project**, made to try out building a small app with an AI helper. Expect rough edges.

Make your own cards, then play with friends on one screen: draw a card, roll two dice, and score
the card if the dice reach its number. The first player to 30 wins.

## How to start it

**In your browser:** <https://te1k41.github.io/cardbench-try-beginner/>

**Or from a download, without internet:**

1. On GitHub, press **Code**, then **Download ZIP**.
2. Unzip it (on Windows: right-click, **Extract All**).
3. Open the `app` folder and double-click `index.html`.

Nothing to install. Tried with Edge or Chrome on Windows only.

## How to play

1. Make some cards: a name and a number from 2 to 12.
2. Add 2 to 6 nicknames and press **Start game**.
3. Take turns: **Draw a card**, then **Roll the dice**.

Cards are kept in your browser. **Save a backup file** now and then, and use **Load a backup file**
to bring cards back or to use them on another computer.
The browser link and a downloaded copy each keep their own cards.

## Checks (only if you change the code)

With [Node.js](https://nodejs.org) installed, run in the project folder:

```
node --test
node tests/download-check.js
node tests/reopen-check.js
```

The last two also need Edge or Chrome, on Windows.
