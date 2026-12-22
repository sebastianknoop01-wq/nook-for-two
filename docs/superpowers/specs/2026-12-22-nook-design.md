# Nook for Two: design

**Why:** two people apart should feel like they are at the same table: faces, voices, both mice, and a lot to play.

**Approaches considered**
1. Static site + WebRTC peer to peer (chosen): free, one link, nothing to run. A public broker only introduces the browsers. Strict networks may block it.
2. Own real-time server: works on more networks, but costs money and upkeep.
3. Embedding third-party games and a video service: no shared cursors, no saves.

**Decisions**
- Room = code in the URL fragment. Two slots. Slot 0 is the host and runs the rules; both browsers keep a copy of everything, and the newer copy wins on reconnect.
- Seats belong to a person (browser id), not to a slot, so a refresh never swaps sides.
- Camera off really stops the camera.
- Cursors are sent relative to the element underneath, so different window sizes and flipped boards line up. Elements marked `data-secret` never share the cursor.
- Clicking a game card opens the same sheet on both screens; either person starts it.
- Island and Dream Life save per room, in both browsers.
- Games are modules behind one contract (`docs/GAME-CONTRACT.md`) plus one line in `js/registry.js`.
- Built for laptops and desktops.

**Non-goals:** accounts, strangers, more than two players, cheat protection between partners.
