# Card game: the plan
A web page where you make your own cards and play them with friends on one screen.

## Done when
You make a card "Dragon, 9", type two nicknames and play: draw, roll, see
"won" or "missed", and watch the game name a winner at 30 points.

## How a turn works
- 2 to 6 players take turns on the same phone or computer.
- Draw a card, then roll two dice. Match or beat its number to score that number.
- A missed card goes back into the pile.
- A won card is set aside. When the pile is empty, all cards are shuffled back.
- Card numbers go from 2 to 12. The first player to reach 30 wins at once.

## Steps
1. [x] Make a card, draw it and roll. Try: add "Dragon, 9", draw, roll. See: two dice and "won" or "missed"; the card is still there after reopening. Proof: saw "Dragon, 2" still there after reload and "You won it!" on phone and desktop; empty name, "abc" and "12,50" were refused with a message; `node --test` 3 pass.
2. [x] Manage your cards safely. Try: change and delete a card, save a backup file, load it back. See: "are you sure?" before deleting; the cards return. Proof: saw a change kept, "12,50" refused, Cancel keeping the card, OK deleting it and a backup file adding "Owl, 6"; ran `node tests/download-check.js`, OK.
3. [x] Play a full game. Try: enter two nicknames and take turns. See: whose turn it is, both scores, and a winner at 30. Proof: saw turns pass from Ann to Ben, "Ann wins!" at 30 to 28; an empty nickname, a taken one and a single player were refused, "12,50" is taken as a nickname.
4. [x] See your chances while making a card. Try: pick the number 9. See: "28% chance to win it". Proof: saw "28% chance to win it" for 9; an empty box, "abc" and "12,50" showed no chance.

## Not included
Pictures, special powers, printing cards, playing on separate phones, accounts.

## Built with
A plain web page that opens by double-click: nothing to install, no internet.

## Stop and ask
Before spending money, going online or deleting saved cards, and when the
same step fails three times.

## Later
Pictures on cards, special powers, printing paper cards, each friend's own phone.

## Agreed
2026-12-29: "yes thats fun, beat the card. 30 points", "Better", "yes"
