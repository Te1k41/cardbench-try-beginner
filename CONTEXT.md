# Card maker: what an agent needs to know

An app where the owner and their friends design their own game cards and print them at home.
The owner does not code: speak in plain words.

Before a feature or a plan: `docs/PRODUCT.md`
Before you change a screen or a printout: `docs/DESIGN.md`
Before you save, delete or send data: `docs/SECURITY.md`

## Tools
- Browser: to use the app and look at it, `node "<kai-job plugin>/tools/sandbox.js" demo` shows it works (Edge or Chrome on this computer, nothing to install). Tried: it opened a sample page, typed, clicked, read the answer and took 1 picture.

## Test
- `node --test tests/*.test.js`: 13 pass
- `node tests/try.js`: uses the app in a real browser, 6 OK lines
- `node tests/try-print.js`: checks the print pages, 5 OK lines
- `node tests/try-deck.js`: card list, copies and delete, 3 OK lines
- `node tests/try-backup.js`: text warning and backup file, 2 OK lines
- `node tests/try-looks.js`: layouts, borders, colour sets and phone-sized screens, 4 OK lines
- `node tests/try-web.js`: opens it as a web page, 1 OK line

## Start
Double-click `app/index.html`. Ready when it says "Changes are saved on this computer as you make them".

## Prove a change
Follow `.claude/skills/verify/SKILL.md`.

## Built with
A single web page opened from the computer: nothing to install, works without internet. Outside services: none used by the app. To be published as a web page with GitHub Pages at te1k41.github.io/cardbench-try-beginner.
Cards are kept in the browser, with a button to save and load a backup file.
Paper is A4. Card size 63 x 88 mm, nine to a sheet (suggested, the owner did not object).

## Where things are
- docs: the agreed pages on product, design and security
- `app`: the app (`cards.js` rules, `store.js` saving, `draw.js` cards and print sheets, `app.js` screen)
- `tests`: the automatic checks

## Keep out
Nothing known.

## Never
- Never commit card backups or pictures of real people.
- Never add a library or font that is loaded from the internet.
- Never push this project anywhere without the owner's yes.
- Only the branch `upload` may be pushed, to `main` of Te1k41/cardbench-try-beginner, never by force. Other local branches carry a private email address.
