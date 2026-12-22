// Blocks, items and recipes. Saves store the ids: only ever add to the end.
export const TEX = 'grass_top grass_side dirt stone cobble sand water log_side log_top leaves planks glass coal_ore iron_ore diamond_ore bedrock snow snow_side ice cactus birch_side birch_top birch_leaves pine_side pine_top pine_leaves torch table_top table_side furnace_front furnace_side chest_front chest_side bed_top bed_side door brick stone_brick heart wool_red wool_orange wool_yellow wool_green wool_blue wool_purple wool_pink wool_white rose daisy bluebell tallgrass pumpkin_side pumpkin_top jack books gravel clay mushroom birch_planks pine_planks white'.split(' ');
const T = n => TEX.indexOf(n);
const b = (name, tex, hard, o = {}) => { const [s, t = s, d = t] = tex.split(' '); return {name, top: T(t), side: T(s), bottom: T(d), hard, opaque: true, solid: true, shape: 'cube', light: 0, tool: null, tier: -1, ...o}; };
const pick = {tool: 'pick', tier: 0}, axe = {tool: 'axe'}, dig = {tool: 'shovel'}, soft = {opaque: false, att: 1}, plant = {opaque: false, solid: false, shape: 'cross', plant: true, soft: true};
const box = (...q) => ({shape: 'box', box: q, opaque: false});
const wool = c => b(c[0].toUpperCase() + c.slice(1) + ' wool', 'wool_' + c, .6);
export const BLOCKS = [
  null, b('Grass', 'grass_side grass_top dirt', .7, {...dig, drop: 2}), b('Dirt', 'dirt', .6, dig), b('Stone', 'stone', 2, {...pick, drop: 4}), b('Cobblestone', 'cobble', 2.2, pick), b('Sand', 'sand', .6, dig),
  b('Water', 'water', 0, {opaque: false, solid: false, liquid: true, att: 2}), b('Oak log', 'log_side log_top', 1.8, axe), b('Oak leaves', 'leaves', .3, {...soft, leaf: true}), b('Oak planks', 'planks', 1.5, axe), b('Glass', 'glass', .4, soft),
  b('Coal ore', 'coal_ore', 2.6, {...pick, drop: 129}), b('Iron ore', 'iron_ore', 3, {tool: 'pick', tier: 1}), b('Diamond ore', 'diamond_ore', 3.6, {tool: 'pick', tier: 2, drop: 131}), b('Bedrock', 'bedrock', 0, {}), b('Snowy grass', 'snow_side snow dirt', .7, {...dig, drop: 2}),
  b('Ice', 'ice', .6, soft), b('Cactus', 'cactus', .6, {...box(1, 0, 1, 15, 16, 15)}), b('Birch log', 'birch_side birch_top', 1.8, axe), b('Birch leaves', 'birch_leaves', .3, {...soft, leaf: true}), b('Pine log', 'pine_side pine_top', 1.8, axe), b('Pine needles', 'pine_leaves', .3, {...soft, leaf: true}),
  b('Torch', 'torch', .1, {...box(7, 0, 7, 9, 10, 9), solid: false, light: 14, soft: true}), b('Workbench', 'table_side table_top planks', 1.6, axe), b('Furnace', 'furnace_front furnace_side', 2.4, {...pick, light: 6}), b('Shared chest', 'chest_front chest_side', 1.6, {...axe, ...box(1, 0, 1, 15, 14, 15)}), b('Bed', 'bed_side bed_top', .5, box(0, 0, 0, 16, 9, 16)),
  b('Door', 'door', 1.2, {...axe, ...box(0, 0, 6, 16, 16, 9), door: 29}), b('Door', 'door', 1.2, {...axe, ...box(6, 0, 0, 9, 16, 16), door: 30, drop: 27}), b('Door', 'door', 1.2, {...axe, ...box(0, 0, 0, 3, 16, 16), solid: false, door: 27, drop: 27}), b('Door', 'door', 1.2, {...axe, ...box(0, 0, 0, 16, 16, 3), solid: false, door: 28, drop: 27}),
  b('Bricks', 'brick', 2.2, pick), b('Stone bricks', 'stone_brick', 2.2, pick), b('Wooden slab', 'planks', 1.2, {...axe, ...box(0, 0, 0, 16, 8, 16)}), b('Stone slab', 'stone_brick', 1.8, {...pick, ...box(0, 0, 0, 16, 8, 16)}), b('Fence', 'planks', 1.2, {...axe, ...box(5, 0, 5, 11, 16, 11)}),
  b('Heart lantern', 'heart', .4, {light: 15}), ...['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'white'].map(wool), b('Rose', 'rose', .05, plant), b('Daisy', 'daisy', .05, plant), b('Bluebell', 'bluebell', .05, plant), b('Tall grass', 'tallgrass', .05, {...plant, drop: 0, replace: true}),
  b('Pumpkin', 'pumpkin_side pumpkin_top', 1, axe), b('Pumpkin light', 'jack pumpkin_top', 1, {...axe, light: 14}), b('Bookshelf', 'books planks', 1.4, axe), b('Gravel', 'gravel', .7, dig), b('Clay', 'clay', .7, dig), b('Mushroom', 'mushroom', .05, {...plant, light: 3}), b('Birch planks', 'birch_planks', 1.5, axe), b('Pine planks', 'pine_planks', 1.5, axe)
];
const TIERS = [['Wooden', '#a9723f'], ['Stone', '#9aa5a3'], ['Iron', '#e6e9ea'], ['Diamond', '#5fdcd6']], KINDS = [['pickaxe', 'pick'], ['axe', 'axe'], ['shovel', 'shovel'], ['sword', 'sword']];
export const ITEMS = {128: {name: 'Stick'}, 129: {name: 'Coal'}, 130: {name: 'Iron bar'}, 131: {name: 'Diamond'}, 132: {name: 'Apple', food: 4}, 133: {name: 'Raw meat', food: 2}, 134: {name: 'Roast', food: 9}, 135: {name: 'Glow goo'}};
TIERS.forEach(([n, c], t) => KINDS.forEach(([k, tool], i) => { ITEMS[140 + t * 4 + i] = {name: `${n} ${k}`, tool, tier: t, color: c, one: true, dmg: tool === 'sword' ? 5 + t * 2 : tool === 'axe' ? 4 + t : 2 + t}; }));
export const info = id => id < 128 ? BLOCKS[id] : ITEMS[id];
export const isItem = id => Number.isInteger(id) && id > 0 && !!info(id) && ![6, 14, 28, 29, 30].includes(id);
export const PLACE = Object.keys(BLOCKS).map(Number).filter(i => i && isItem(i));
// [result, how many, {ingredient: count}, station]. 'wood' and 'plank' stand for any kind.
export const ANY = {wood: [7, 18, 20], plank: [9, 55, 56], wool: [37, 38, 39, 40, 41, 42, 43, 44]};
const tools = [['plank', 0], [4, 4], [130, 8], [131, 12]].flatMap(([m, o]) => [[140 + o, 1, {[m]: 3, 128: 2}, 'table'], [141 + o, 1, {[m]: 3, 128: 2}, 'table'], [142 + o, 1, {[m]: 1, 128: 2}, 'table'], [143 + o, 1, {[m]: 2, 128: 1}, 'table']]);
export const RECIPES = [
  [9, 4, {7: 1}], [55, 4, {18: 1}], [56, 4, {20: 1}], [128, 4, {plank: 2}], [23, 1, {plank: 4}], [22, 4, {129: 1, 128: 1}], ...tools, [24, 1, {4: 8}, 'table'], [25, 1, {plank: 8}, 'table'], [26, 1, {plank: 3, wool: 3}, 'table'], [27, 1, {plank: 4}, 'table'], [35, 3, {plank: 2, 128: 2}, 'table'], [33, 4, {plank: 2}, 'table'], [34, 4, {4: 2}, 'table'], [32, 4, {3: 4}, 'table'], [51, 1, {plank: 6, 128: 3}, 'table'], [36, 1, {10: 4, 22: 1, 135: 1}, 'table'], [50, 1, {49: 1, 22: 1}, 'table'],
  [37, 2, {wool: 2, 45: 1}, 'table'], [41, 2, {wool: 2, 47: 1}, 'table'], [39, 2, {wool: 2, 46: 1}, 'table'], [43, 2, {wool: 2, 45: 1, 46: 1}, 'table'], [42, 2, {wool: 2, 45: 1, 47: 1}, 'table'], [40, 2, {wool: 2, 47: 1, 46: 1}, 'table'], [38, 2, {wool: 2, 49: 1}, 'table'],
  [130, 1, {12: 1, 129: 1}, 'fire'], [10, 4, {5: 4, 129: 1}, 'fire'], [3, 4, {4: 4, 129: 1}, 'fire'], [31, 4, {53: 4, 129: 1}, 'fire'], [134, 2, {133: 2, 129: 1}, 'fire'], [129, 2, {wood: 3}, 'fire']
];
// Seconds to break a block with an item in hand, and whether it drops anything.
export function dig_(id, held) {
  const q = BLOCKS[id], t = held ? ITEMS[held] : null, right = t && t.tool === q.tool; let time = q.hard / (right ? [2, 3.5, 5.5, 8][t.tier] : 1); const ok = q.tier < 0 || !!right && t.tier >= q.tier; if (!ok) time *= 2.2; return {time, ok};
}
