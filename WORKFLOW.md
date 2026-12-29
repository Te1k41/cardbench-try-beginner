# Workflow: play your own card game with friends

<!-- For agents. The person builds this in the workflow page (/kai-job:workflow); ask before you change what a step says.
Each ## is one step, in order. The [id] stays the same when a step is renamed or moved.
do: the person does this. need / get: what goes in and comes out. tool: what the software must do.
if: another way through. never: a hard limit. unsure: not decided, ask the person first.
code: where the step is built, one file or folder per line. A step with "tool" and no "code" is not built yet.
built: what the step said when its code was last checked against it. Only kai-job writes this line. -->

start: you want to play

## Make cards [make]
- do: Type a card's name and a number from 2 to 12, then add it. Change or delete cards whenever you like.
- tool: Shows your chance of winning the number, keeps the cards in this browser, and asks before deleting one.
- get: Your own set of cards
- code: app/index.html
- code: app/app.js
- code: app/rules.js
- built: sb09qh br7cgo 1swbtkk

## Keep a backup [backup]
- do: Save a backup file now and then. Load it to bring lost cards back.
- need: At least one card worth keeping
- tool: Saves the cards to a file. Loading a file only adds cards and never removes one.
- get: A backup file in your Downloads folder
- code: app/app.js
- code: app/rules.js
- built: 1bk0zu r574ao wdru13 1mhsy5x

## Add players [players]
- do: Type 2 to 6 nicknames and press Start game.
- tool: Refuses an empty or repeated nickname, and sets every score to 0.
- get: A started game, with the first player's turn
- code: app/app.js
- code: app/rules.js
- built: bmq8po 15i1eh9 1tfmaiy

## Draw and roll [turn]
- do: Draw a card, then roll the dice.
- need: A card and a started game
- tool: Picks a card at random, rolls two dice and shows them with dots.
- if: the dice add up to the card's number or more -> go to [score]
- if: they add up to less -> go to [turn]
- get: The next player's turn
- code: app/app.js
- code: app/rules.js
- built: qh8oj7 1nk4g1r u68m2m 2850g0 tmxt9u 1t1v23z

## Score the card [score]
- do: Look at your new score.
- tool: Adds the card's number to your score and sets the card aside. When every card has been won, they all come back.
- if: nobody has 30 points yet -> go to [turn]
- get: A higher score
- code: app/rules.js
- built: 1sigkdh 1ot2krn 9cipc9 l7th3h

## Win [win]
- do: Reach 30 points, then press New game to play again.
- tool: Names the winner and stops further draws.
- get: A winner
- code: app/app.js
- code: app/rules.js
- built: 1sicib2 bxobm8 i1xv57
