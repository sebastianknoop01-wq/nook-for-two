import {World} from './world.js'; import {mesh} from './mesher.js';
let world; const edits = new Map();
onmessage = ({data: m}) => {
  if (m.seed !== undefined) world = new World(m.seed, (x, z) => edits.get(x + ',' + z));
  else if (m.edits) { const k = m.cx + ',' + m.cz; edits.set(k, m.edits); world.drop(m.cx, m.cz); }
  else { const r = mesh(world, m.cx, m.cz); postMessage({cx: m.cx, cz: m.cz, v: m.v, ...r}, [r.solid, r.water, r.light.buffer]); }
};
