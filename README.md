# Sleepy cat

A puzzle game: tilt the room so the sleeping cat collects a fish, milk and a mouse, which
opens its basket, then slides in without being woken by
an alarm clock or the dog that chases it. Points from finished levels buy darts, clears and hints. Holes link opposite sides, the bird flies up and can hold the cat.
90 levels in nine rooms that grow from 4x4 to 10x10, the 24 original "classic" levels, plus a daily puzzle that is the same for everyone.

## Run it

    npm start        # serves web/, then open the address it prints
    npm test         # rules, every level, and a year of daily puzzles
    npm run levels   # rebuild web/levels.js from the specs in tools/make-levels.mjs

The browser version needs no build; `web/` is plain HTML, CSS and JavaScript.
The phone apps are made from the same files. See `CLAUDE.md` for how.

## Where things are

- `web/logic.js`: rules, solver and puzzle generator (no drawing code)
- `web/levels.js`: generated levels, don't edit by hand
- `web/classics.js`: the original 24 levels, frozen so people keep their stars
- `web/art.js`: cats, baskets, animals, furniture and other artwork, and which ones are paid extras
- `web/party.js`: the celebration when a level is finished
- `web/sounds/`: real dog and cat recordings, free to use, with credits
- `web/game.js`: drawing, controls, saving and menus

## Not done yet

- Payments: "Extra" cats and baskets and the shop's packs are free to use. Pack prices in `web/art.js` are suggestions.
- App store builds: set up but not made yet. See `CLAUDE.md`.
- Progress and streaks are saved on the one device only.
