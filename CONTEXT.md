# Card game app: what an agent needs to know

Make your own cards and play the game with friends on one screen.

Before a feature or a plan: `docs/PRODUCT.md`
Before you change a screen: `docs/DESIGN.md`
Before you save, send or delete data, or put the app online: `docs/SECURITY.md`

## Tools
- Browser: to use the app as a person does, `node "<kai-job>/tools/sandbox.js"` (Edge or Chrome on this computer). Tried: `demo` opened its own small page, typed, clicked, read the answer and took 1 picture.

## Test
- `node --test`: the rules of the game. Seen: 9 pass.
- `node tests/download-check.js`: saving a backup, from the page opened as a file. Seen: OK.

## Start
Open `app/index.html` in a browser by double-click. Ready when it shows "Beat the Card!".

## Prove a change
Follow `.claude/skills/verify/SKILL.md`.

## Built with
Plain HTML, CSS and JavaScript, no install and no internet, so it opens by double-click. Cards are kept in the browser, with a "save a backup file" button because clearing browser data erases them. Outside services: none.

## Where things are
`app/` holds the page and its rules, `tests/` the tests. `docs/` holds the pages on product, design and security.

## Keep out
Nothing known.

## Never
- Never push or put anything online without a yes.
- Never delete saved cards or a backup file without a yes.
