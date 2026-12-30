# Sleepy cat

A puzzle game: tilt the room so the sleeping cat slides into its basket without touching an alarm clock.
24 levels in three rooms, plus a daily puzzle that is the same for everyone.

## Run it

    npm start        # serves web/, then open the address it prints
    npm test         # rules, every level, and a year of daily puzzles
    npm run levels   # rebuild web/levels.js from the specs in tools/make-levels.mjs

There is nothing to install or build; `web/` is plain HTML, CSS and JavaScript.

## Where things are

- `web/logic.js`: rules, solver and puzzle generator (no drawing code)
- `web/levels.js`: generated levels, don't edit by hand
- `web/art.js`: cats, baskets and other artwork, and which ones are paid extras
- `web/game.js`: drawing, controls, saving and menus

## Not done yet

- Payments: items marked "Extra" are labelled only, and free to use.
- App store builds: `web/` still needs wrapping as an Android and iPhone app.
- Progress and streaks are saved on the one device only.
- The font loads from Google Fonts, so it needs bundling for offline play.
