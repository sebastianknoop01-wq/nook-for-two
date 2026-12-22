# Our Block World: design

**Want:** a block-building world shared by two people, playable with a controller.
**Approaches:** (1) own WebGL2 renderer with a meshing worker (chosen: small, no dependency, full control of light and look); (2) three.js (bigger download, still needs a custom mesher); (3) embedding an existing clone (no shared save, no video room, licence questions).
**Decisions:** original name and art. Endless seeded terrain; only changes are stored, per 16x16 chunk. Each browser moves its own player at once; the host owns blocks, items, creatures and time. Survival by default, creative and "no monsters" switches for both. One shared chest: every chest opens the same box. Dying keeps your things. Fox and bear are the players.
