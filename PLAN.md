# Card maker: the plan
An app for the owner and their friends to design game cards on a computer and print them at home.

## Done when
You make three cards, set one to 3 copies, choose colours and a layout, and print. You get five cards at 63 × 88 mm with cut lines, and each has its back on the other side.

## Steps
1. [x] Make one card: name, picture, number and text, with colours and a choice of layouts, saved on its own. Try: make a card, close the app and open it again. See: the card looks as you left it. Proof: ran `node tests/try.js`, 3 OK lines: closed and reopened the browser and the card was as before; empty name and letters or 12,50 as number are kept as typed. `node --test tests/*.test.js`: 5 pass.
2. [ ] Print it, front and back: real size on A4, cut lines, a nice back, and a test page for turning the paper by hand. Try: print the test page, turn it as told and print the other side. See: front and back line up, and the card measures 63 × 88 mm.
3. [x] A whole deck: a list of cards sharing one design, "how many copies", up to nine cards on a sheet, and deleting a card asks first. Try: add three cards, one with 3 copies, and print. See: five cards, each with the right back. Proof: ran `node tests/try-deck.js`, 3 OK lines: three cards with one at 3 copies gave five fronts and a page of backs, delete asked first, the deck was the same after reopening, and copies left empty, abc or 12,50 are refused with a message. Not printed on paper yet.
4. [x] Keep it safe and readable: a backup file you can save and load (loading asks before it replaces cards), and a warning when text does not fit. Try: type far too much text, then save a backup and load it. See: a warning, and all your cards are there. Proof: ran `node tests/try-backup.js`, 2 OK lines: too much text gave a warning, and a saved backup loaded with every card, picture and colour; a wrong file or answering no changed nothing.
5. [x] More fun, more to choose, fits a phone: bright panels and picture buttons, six layouts, six ready colour sets, six borders. Try: click through them, close the app and open it again, then open it on a narrow screen and type. See: the card keeps what was chosen, nothing is cut off at the side and the card stays in view. Proof: ran `node tests/try-looks.js`, 3 OK lines: all can be chosen and are kept, a normal amount of words fits in each, and phone-sized screens work in the computer browser. Not tried on a real phone.

## Not included
Playing the game on screen, ordering printed cards, accounts, sending cards or pictures anywhere, several decks. The app itself may be put online (see Agreed).

## Built with
A single web page you double-click to open: nothing to install and no internet needed.

## Stop and ask
Before spending money, going online or deleting data, and when the same step fails three times.

## Later
Several decks, different designs for different card types, more layouts and backs.

## Agreed
2026-12-29: "Better please. I turn the paper by hand I think, no idea" / "yes, that's the plan"
Step 5, asked for by the owner: "can it look more fun? and I want more to choose: a few more layouts, some ready colour sets, and round or fancy borders. and on my phone everything is squeezed, my friend will open it on a phone"
Web page, asked for by the owner: "yes a web page! ... get it all ready but don't upload yet, I want to look first". With it a "remove picture" button.
