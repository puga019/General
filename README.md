# Sleepy cat

A puzzle game: tilt the room so the sleeping cat collects a fish, milk and a mouse, which
opens its basket, then slides in without being woken by
an alarm clock or the dog that chases it. Holes link opposite sides, the bird flies up and can hold the cat.
60 levels in six rooms, the 24 original "classic" levels, plus a daily puzzle that is the same for everyone.

## Run it

    npm start        # serves web/, then open the address it prints
    npm test         # rules, every level, and a year of daily puzzles
    npm run levels   # rebuild web/levels.js from the specs in tools/make-levels.mjs

There is nothing to install or build; `web/` is plain HTML, CSS and JavaScript.

## Where things are

- `web/logic.js`: rules, solver and puzzle generator (no drawing code)
- `web/levels.js`: generated levels, don't edit by hand
- `web/classics.js`: the original 24 levels, frozen so people keep their stars
- `web/art.js`: cats, baskets, animals, furniture and other artwork, and which ones are paid extras
- `web/game.js`: drawing, controls, saving and menus

## Not done yet

- Payments: items marked "Extra" are labelled only, and free to use.
- App store builds: `web/` still needs wrapping as an Android and iPhone app.
- Progress and streaks are saved on the one device only.
- The font loads from Google Fonts, so it needs bundling for offline play.
