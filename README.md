# Nook for Two

A private game lounge for two people: video, voice, both cursors, and 42 games. Static files, no server, no accounts.

- Run locally: `npm start`, then open http://localhost:4173 in two different browsers.
- Rule tests: `npm test`. Two-browser tests: `PW=<folder with playwright-core installed> node tests/e2e-core.mjs [url]` and `node tests/e2e-games.mjs [url] [part] [parts]`.
- Little Wilds (3D creature adventure, `js/wilds/`): `node tests/e2e-wilds.mjs [url] start|fight|trade|duel|pad`. `tests/wilds.test.mjs` has robots that finish the whole story, alone and side by side. Creatures, moves and balance live in `js/wilds/data.js`, the valley in `js/wilds/map.js`.
- Small Hours (3D co-op adventure, `js/hours/`): `node tests/e2e-hours.mjs [url] ribbon|boat|boss|clock`. `tests/hours.test.mjs` has robots that finish every part, as a pair and alone.
- Block world and big-save tests: `node tests/e2e-blocks.mjs [url]` and `node tests/e2e-save.mjs [url]`. `ONLY=chess,golf` limits `e2e-games`.
- Controllers: any standard gamepad works in the block world and in every game that uses the arrow keys. Little Wilds can also be played on a phone.
- A kiss button (K, or View on a controller) works in every game. Everyone can hide the two mouse pointers, and they hide by themselves while somebody is choosing in secret.
- Most board games are drawn in 3D by `js/table/table.js`, on the small WebGL2 engine in `js/hours/gl.js`. Without WebGL2 the older flat boards are used where there is one.
- `Unhinged (18+)` is a rude card game for adults. Its words live in `js/games/unhinged-cards.js`.
- On your own: `Look around on your own` on the front page opens every game without a partner, link or camera. In a room you can also play alone until the other person joins. Test: `node tests/e2e-solo.mjs [url] games|join`.
- Add a game: see `docs/GAME-CONTRACT.md`.

Browsers find each other through the public PeerJS service, then talk directly. Progress is saved in both browsers, per room.
PeerJS (MIT) is included in `vendor/`.
