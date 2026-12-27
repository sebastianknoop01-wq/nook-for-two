# Adding a game

Add a line to `js/registry.js`, a cover in `js/covers.js`, and `js/games/<id>.js`:

```js
import {h, grid, canvas, shuffle, pick} from '../kit.js';
export default {
  create(ctx) {},          // -> plain JSON state. ctx = {rand, names:[a,b], first:0|1}
  act(s, a, seat, ctx) {}, // mutate s. Runs ONLY on the host. MUST silently ignore illegal, malformed or out-of-turn actions (never throw).
  tick(s, dt, ctx) {},     // optional, real-time games, ~60/s on the host, dt in seconds
  resume(s, ctx) {},       // optional, called when a persistent save is reopened
  status(s, seat, names) {}, // optional -> short line shown in the top bar ("Your turn")
  mount(el, api) { return {update(s){}, frame(s, dt){}, destroy(){}}; }
};
```
- `seat` is 0 or 1. `api = {seat, names, colors:[c0,c1], send(action), sfx(name), signal(msg), onSignal(fn)}`. sfx: tap, pop, good, bad, win, tick, boom, roll, clack.
- `update(s)` runs after every state change; `frame(s, dt)` on every animation frame. State can be replaced between calls: never hold references to it. Do not rebuild the DOM in `update` in a way that kills clicks in progress or flickers; create cells once, then update them.
- Finish by setting `s.over = {winner: 0 | 1 | 'draw' | 'team' | 'lost', text: 'optional line'}`. The shell shows the result, keeps score and offers a rematch. Ignore actions once `s.over` is set.
- State must survive `JSON.parse(JSON.stringify(s))`: no undefined, NaN, Infinity, Map, Set.
- No DOM at module top level (tests import modules in Node).
- Give clickable things a stable `data-cur="<id>"` (grid() does this) so the partner's cursor lands on them. Put `data-secret` on anything the partner must not see being pointed at.
- If you change the shape of a state, add `fits(s)`: return false for an old one and the shell starts that game again.
- `api.names` are typed by people: always render as text, never innerHTML.
- The stage is a size container: size boards with `cqw`/`cqh`. `grid()` and `canvas()` already fit themselves. Must fit 1280x720 windows with a 260px video rail without scrolling.
- Inject game-specific CSS with `css(id, text)` from kit; prefix class names with the game id.

## Secrets, kisses and typing

- `hush(s, seat)` on the module: return true while this seat is choosing something the partner must not see. The shell then hides both mouse pointers.
- `kiss(seat)` on the view: called when that player presses the kiss button. Without it the shell shows its own hearts.
- `typing: true` in the registry line: the game has a text box, so the K key does not blow a kiss.

## The 3D table

`js/table/table.js` draws a lit wooden table. `new Table(el, {w, d, h, mood, props, draw(dt, t)})` fits a board of that size into the stage. In `draw`, call `T.mesh(name, build)` for shapes that stay the same, `T.add(mesh, matrix)` to show them, and return true while something moves. `T.put(grid.el, {w, d, y})` lays real, invisible buttons over the board, so clicks, cursors and tests work as in a flat game. `T.pick(event, height)` says where on the board a pointer is. Return `T.view({update, destroy})` from `mount`. Use `on3d(view, flat)` if there is also a flat version. `js/table/boards.js` has short examples.

## Large states and controllers

Only changed top-level keys of the state are sent. If a key holds a lot of data, give its object a number `_v` and raise it on every change: the sync then compares that number instead of the contents. The block world keeps each edited chunk in its own `e:x,z` key this way.

`keys()` in `js/kit.js` already listens to a controller (stick or d-pad, A or X or right trigger = act, B = alt). `readPad()` gives raw sticks and buttons.

## One person

`ctx.solo` is the seat of someone playing alone, or null; `api.solo` is true for them. The shell lets them switch seats and follows `state.turn` (0 or 1) by itself, so most games need nothing extra. If one person can play the whole game from one seat, set `single: true` in the registry and the seat button stays hidden. `api.solo` can change while a game is open, so read it each time.
