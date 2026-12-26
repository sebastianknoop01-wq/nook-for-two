export const CATS = [['board', 'Classic board'], ['versus', 'Competitive'], ['coop', 'Co-op'], ['puzzle', 'Puzzle & escape'], ['party', 'Party'], ['romantic', 'Date night'], ['long', 'Long-term'], ['mini', 'Mini-games']];
const G = (id, title, mins, cats, blurb, how, extra = {}) => ({id, title, mins, cats: cats.split(' '), blurb, how, ...extra});
const O = {original: true}, P = {original: true, persistent: true};
export const GAMES = [
  G('blocks', 'Our Block World', 'keeps going', 'long coop romantic', 'An endless world of blocks for the two of you: dig, build, craft, farm animals and survive the night.', 'Click the world to look around. WASD to move, Space to jump, left mouse digs, right mouse places or uses, E opens your bag. Controllers work too: sticks to move and look, triggers to dig and place, X for your bag.', {...P, single: true}),
  G('wilds', 'Little Wilds', 'keeps going', 'coop long romantic versus', 'Befriend forty wildlings, win four lights and wake the Sky Lantern. A 3D creature adventure, side by side or on your own.', 'WASD to walk, Shift to run, drag to look around, E to talk. Walk into a wildling in the tall grass to battle it, then throw a lantern to befriend it. Stay close together and you fight as a team. Controllers work too.', {...P, single: true}),
  G('hours', 'Small Hours', '60 min', 'coop long romantic puzzle', 'Two shelf toys wake up after midnight. A 3D adventure where each of you has a different power, and neither gets home alone.', 'WASD to run, mouse to look, Space to jump twice, Shift to dash, click or E for your power. Controllers work too: sticks to run and look, A to jump, B to dash, X or the right trigger for your power. Both of you have to reach the glowing ring.', P),
  G('island', 'Our Little Island', 'keeps going', 'long coop romantic', 'Farm, fish, build and slowly clear the mist off an island that belongs to both of you.', 'Pick a tool, then click a tile. Crops keep growing while you are away. Spend coins to clear mist and place decorations.', P),
  G('escape', 'Escape Together', '20 min', 'puzzle coop', 'You each see different clues in the same locked rooms. Describe what you have.', 'Your partner sees things you cannot. Talk, compare clues and work the locks before the hour runs out.', O),
  G('kitchen', 'Kitchen Chaos', '5 min', 'coop party', 'Chop, cook, plate and serve before the customers give up on you.', 'Move with WASD or arrows. Space picks up, puts down, chops and serves. Match the orders at the top.', O),
  G('brains', 'Two Brains, One Escape', '15 min', 'puzzle coop', 'One jumps high, one pushes heavy things. Neither gets out alone.', 'Move with A/D or arrows, jump with W, up or Space. The fox double-jumps; the bear pushes crates and holds heavy plates. Both must reach the door.', O),
  G('mystery', 'Murder Mystery Date Night', '20 min', 'puzzle coop romantic', 'Three cases, five suspects each, and half of the evidence in each of your hands.', 'Search places to find evidence. Some notes only one of you can read. Agree on who, how and why, then accuse.', O),
  G('space', 'Space Disaster', '6 min', 'coop party', 'The ship is falling apart. One of you has the manual for what the other must fix.', 'Your panel shows your controls. Your orders are often for your partner\'s panel, so shout. Keep the hull alive to the end.', O),
  G('dreamlife', 'Build Your Dream Life', 'keeps going', 'long romantic coop', 'A home, a pet, trips, and a photo album that fills up over time.', 'Work together to earn, furnish rooms, look after your pets and save for trips. Everything is kept for next time.', P),
  G('quiz', 'Couples Quiz', '10 min', 'romantic party', 'Answer for yourself, then guess what the other one said.', 'Each round one of you answers about yourself in secret while the other guesses. A match scores.', O),
  G('draw', 'Drawing Duel', '8 min', 'party versus', 'Sixty seconds, one silly word, no letters allowed.', 'Take turns drawing. Type guesses as fast as you can. Faster guesses score more for both roles.', O),
  G('golf', 'Mini Golf', '10 min', 'versus mini', 'Six little courses with windmills, ponds and bouncy walls.', 'Drag back from your ball and let go to putt. Fewest strokes over six holes wins.', O),
  G('chess', 'Chess', '20 min', 'board versus', 'The big one, with castling, en passant and promotion.', 'Click a piece, then a highlighted square. Checkmate wins.'),
  G('checkers', 'Checkers', '10 min', 'board versus', 'Jumps are compulsory. Kings go both ways.', 'Click a piece, then where it goes. If you can jump, you must, and keep jumping while you can.'),
  G('connect4', 'Connect Four', '5 min', 'board versus', 'Drop discs. Four in a row wins.', 'Click a column to drop your disc.'),
  G('reversi', 'Reversi', '10 min', 'board versus', 'Trap a line of discs to flip it.', 'Place a disc so it sandwiches theirs. Most discs at the end wins.'),
  G('battleship', 'Battleship', '10 min', 'board versus', 'Hide your fleet and hunt theirs.', 'Place five ships, then take turns firing. A hit gives you another shot.'),
  G('dots', 'Dots and Boxes', '8 min', 'board versus', 'Draw one line at a time and steal the boxes.', 'Closing a box scores it and gives you another line.'),
  G('gomoku', 'Gomoku', '8 min', 'board versus', 'Five stones in a row on a wide board.', 'Take turns placing stones. Five in a row, any direction, wins.'),
  G('mancala', 'Mancala', '8 min', 'board versus', 'Scoop, sow and capture.', 'Pick one of your pits. Ending in your store gives another turn; ending in your own empty pit captures the pit opposite.'),
  G('ultimate', 'Ultimate Tic-Tac-Toe', '10 min', 'board versus', 'Nine small boards inside one big one.', 'Your square decides which small board your partner must play in. Win three small boards in a row.'),
  G('ladders', 'Snakes and Ladders', '8 min', 'board mini', 'Pure luck, plenty of betrayal.', 'Roll on your turn. A six rolls again. Land exactly on 100 to win.'),
  G('dice', 'Five Dice', '15 min', 'board versus', 'Roll, hold and fill thirteen boxes.', 'Up to three rolls a turn. Click dice to hold them, then choose a box to score.'),
  G('eights', 'Crazy Eights', '8 min', 'board versus', 'Match suit or rank. Eights change everything.', 'Play a matching card, or draw. An eight lets you name the suit. Empty your hand to win.'),
  G('memory', 'Memory Match', '5 min', 'mini versus', 'Flip two. Remember everything.', 'Find a pair to score and go again.'),
  G('hangman', 'Hangman', '5 min', 'party mini', 'Set a secret word and watch them sweat.', 'One of you types a word or phrase, the other guesses letters. Then swap.'),
  G('hockey', 'Air Hockey', '4 min', 'mini versus', 'Fast puck, first to seven.', 'Move your mouse to steer your paddle.'),
  G('rps', 'Rock Paper Scissors', '2 min', 'mini party', 'Settles who is doing the dishes.', 'Choose in secret. First to five.'),
  G('rather', 'Would You Rather', '8 min', 'romantic party', 'Pick in secret, then find out how alike you are.', 'Both choose, then both see. Matching answers build your streak.'),
  G('jigsaw', 'Jigsaw', '15 min', 'coop puzzle', 'One picture, two pairs of hands.', 'Drag pieces into place. They snap when they are close. You can both move pieces at once.'),
  G('maze', 'Blind Maze', '8 min', 'coop puzzle', 'One sees the map, the other does the walking.', 'The guide sees walls and traps. The walker moves with arrows. You swap jobs every level.'),
  G('mines', 'Minesweeper for Two', '6 min', 'coop puzzle mini', 'Clear the field without a bang.', 'Click to open, right-click to flag. You share three hearts.')
];
const byId = Object.fromEntries(GAMES.map(g => [g.id, g])), cache = {};
export const registry = {
  get: id => Object.hasOwn(byId, id) ? byId[id] : null,
  load: id => cache[id] ??= import(`./games/${id}.js`).then(m => m.default, e => { delete cache[id]; throw e; })
};
