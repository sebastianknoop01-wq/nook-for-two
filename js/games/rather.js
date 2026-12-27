import {h, css, shuffle} from '../kit.js';
import {backdrop, burst, move} from '../art2d.js';
export const QUESTIONS = `Wake up to the smell of fresh coffee|Wake up to the smell of warm bread
A weekend in a mountain cabin|A weekend in a seaside cottage
Cook dinner together|Order in and stay on the sofa
Dance in the kitchen|Sing loudly in the car
Always have warm feet|Always have a cool pillow
A picnic under the stars|Breakfast in bed
Adopt a sleepy old dog|Adopt a bouncy puppy
Travel by night train|Travel by camper van
Live above a bakery|Live above a bookshop
Get a handwritten letter|Get a surprise playlist
A rainy day with board games|A sunny day with ice cream
Be able to speak every language|Be able to play every instrument
Watch the sunrise|Watch the sunset
Have a garden full of vegetables|Have a garden full of flowers
Revisit our first date|Skip ahead to see us at eighty
A long walk in autumn leaves|A long walk in fresh snow
Share one giant dessert|Each get your own and swap bites
Have a cat that fetches|Have a dog that purrs
A cosy film marathon|A night at a tiny live gig
Learn pottery together|Learn to sail together
Always find a parking space|Always catch the green light
Be a little bit early|Arrive with perfect dramatic timing
Holiday in Japan|Holiday in Italy
A house with a secret library|A house with a slide between floors
Talk to animals|Talk to houseplants
Have pancakes every Sunday|Have pizza every Friday
Stargaze from a hot tub|Read by a crackling fire
Plan the whole trip|Wander with no plan at all
A surprise party|A quiet dinner for two
Grow old in the countryside|Grow old by the sea
Build a blanket fort|Build a sandcastle
Never have to do laundry|Never have to wash up
Be brilliant at baking|Be brilliant at fixing things
A hot-air balloon ride|A glass-bottom boat trip
Get the last bite|Give away the last bite and get praised
Relive a favourite day once|Get one extra free day each month
Have a robot chef|Have a robot gardener
Swim in a warm lagoon|Soak in a snowy hot spring
Slow mornings|Late nights
Run a tiny cafe together|Run a tiny flower shop together
Matching pyjamas|Matching raincoats
A treasure hunt made by your partner|A scrapbook made by your partner
See the northern lights|See a sky full of lanterns
Be hugged from behind|Be greeted with a running hug
Tiny home with a huge view|Big home with a small window seat
Karaoke night|Quiz night
Keep every photo ever taken|Keep every message ever sent
Fly like a bird for a day|Breathe underwater for a day
A midnight snack run|A dawn swim
Have the perfect memory for birthdays|Have the perfect memory for where the keys are
Spend a snow day indoors|Spend a heatwave by a river
Be the big spoon|Be the little spoon
Win a small prize every week|Win one big prize someday
A road trip with great music|A ferry ride with great views
Name a star after your partner|Name a rescue animal together
Try a new food every month|Perfect one signature dish
Camp in a forest|Sleep in a lighthouse
A day with no phones|A day with no clocks
Get flowers for no reason|Get your favourite snack for no reason
Teach your partner something|Be taught something by your partner
Share an umbrella|Run through the rain together
Have your own theme song|Have a narrator for your best moments
Visit a castle|Visit a tiny island
Make each other laugh until you cry|Sit in perfect comfortable silence`.split('\n').map(q => q.split('|'));
const ROUNDS = 12;
// Little drawings, chosen by the words in each option. All are drawn around (100,80) in a 200x150 box.
const INK = '#2b1c22', CREAM = '#fff3da', GOLD = '#ffc861', RED = '#e8604a', LEAF = '#5cae6e', BLUE = '#69b7e0', BROWN = '#a9704a';
const heart = (x, y, k, c = RED) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 26C-30 6-34-12-24-22-14-32-3-24 0-14 3-24 14-32 24-22 34-12 30 6 0 26Z" fill="${c}"/>`;
const star = (x, y, k, c = GOLD) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-12 3-3 12 0 3 3 0 12-3 3-12 0-3-3Z" fill="${c}"/>`;
const flower = (x, y, c, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 6v34" stroke="${LEAF}" stroke-width="5"/><path d="M0 28q16-14 20-4-8 12-20 4" fill="${LEAF}"/><g fill="${c}"><circle cy="-12" r="10"/><circle cx="12" cy="-3" r="10"/><circle cx="7" cy="11" r="10"/><circle cx="-7" cy="11" r="10"/><circle cx="-12" cy="-3" r="10"/></g><circle r="8" fill="${GOLD}"/></g>`;
const pine = (x, y, k, c = '#2f6b52') => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-4" width="8" height="14" fill="#6b4630"/><path d="M0-62 20-34H10l18 24H16l20 26h-72l20-26h-12l18-24h-10Z" transform="translate(0 -14)" fill="${c}"/></g>`;
const MOTIF = {
  coffee: `<path d="M62 70h66v30a33 30 0 0 1-66 0Z" fill="${CREAM}"/><path d="M128 78h9a15 15 0 0 1 0 30h-12" fill="none" stroke="${CREAM}" stroke-width="9"/><ellipse cx="95" cy="71" rx="33" ry="8" fill="#7a4a2e"/><ellipse cx="95" cy="132" rx="54" ry="8" fill="${CREAM}"/><path d="M80 58q-12-14 0-26t0-24M104 58q-12-14 0-26t0-24" fill="none" stroke="${CREAM}" stroke-width="6" stroke-linecap="round" opacity=".8"/>`,
  bread: `<path d="M40 90c0-52 120-52 120 0 0 10-8 12-8 18v20a8 8 0 0 1-8 8H56a8 8 0 0 1-8-8v-20c0-6-8-8-8-18Z" fill="#d99a52"/><path d="M52 92c4-32 92-32 96 0l-8 36H60Z" fill="#f2cc8a"/><path d="M76 62l12 20M100 57l12 20M124 62l10 18" stroke="#b5732f" stroke-width="7" stroke-linecap="round"/>`,
  pizza: `<path d="M36 40q64-28 128 0L100 142Z" fill="#f4c35a"/><path d="M36 40q64-28 128 0l-7 13q-57-22-114 0Z" fill="#c9833f"/><g fill="${RED}"><circle cx="78" cy="66" r="12"/><circle cx="118" cy="62" r="12"/><circle cx="100" cy="98" r="11"/></g><g fill="${LEAF}"><circle cx="99" cy="68" r="5"/><circle cx="86" cy="88" r="4"/></g>`,
  cake: `<path d="M46 84h108v48H46Z" fill="${CREAM}"/><path d="M46 84h108v14q-9 12-18 0t-18 0-18 0-18 0-18 0-18 0Z" fill="#f08aa0"/><rect x="46" y="112" width="108" height="6" fill="#f08aa0"/><ellipse cx="100" cy="134" rx="66" ry="7" fill="${BROWN}"/><rect x="96" y="54" width="8" height="28" fill="${BLUE}"/><path d="M100 32q12 14 0 22-12-8 0-22Z" fill="${GOLD}"/>`,
  icecream: `<path d="M74 80h52l-26 68Z" fill="#d99a52"/><path d="m80 90 34 22M120 90l-34 22" stroke="#a96a30" stroke-width="3"/><circle cx="100" cy="72" r="30" fill="#f7a1b5"/><circle cx="82" cy="52" r="23" fill="${CREAM}"/><circle cx="118" cy="50" r="23" fill="#9fd8b4"/><circle cx="102" cy="28" r="9" fill="${RED}"/>`,
  meal: `<ellipse cx="100" cy="112" rx="72" ry="22" fill="${CREAM}"/><ellipse cx="100" cy="108" rx="46" ry="12" fill="#e9d6b0"/><path d="M62 108c4-34 72-34 76 0Z" fill="${RED}"/><g fill="${LEAF}"><circle cx="82" cy="92" r="9"/><circle cx="118" cy="94" r="8"/></g><path d="M22 60v70M12 60v22q10 10 20 0V60M178 130V60q-16 8-12 40h12" stroke="${CREAM}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  train: `<path d="M22 122h156" stroke="${CREAM}" stroke-width="5"/><rect x="38" y="46" width="124" height="66" rx="16" fill="${RED}"/><rect x="38" y="88" width="124" height="9" fill="${CREAM}"/><g fill="${GOLD}"><rect x="50" y="58" width="24" height="24" rx="4"/><rect x="88" y="58" width="24" height="24" rx="4"/><rect x="126" y="58" width="24" height="24" rx="4"/></g><g fill="${INK}"><circle cx="66" cy="115" r="11"/><circle cx="134" cy="115" r="11"/></g>`,
  van: `<path d="M34 118V64q0-16 16-16h70q10 0 18 10l24 30q6 6 6 14v16Z" fill="#7cc7c0"/><path d="M34 90h134v28H34Z" fill="${CREAM}"/><g fill="#d6f1ff"><rect x="46" y="58" width="28" height="24" rx="5"/><rect x="82" y="58" width="28" height="24" rx="5"/><path d="M118 58h6l22 24h-28Z"/></g><g fill="${INK}" stroke="${CREAM}" stroke-width="5"><circle cx="66" cy="118" r="15"/><circle cx="138" cy="118" r="15"/></g>`,
  plane: `<path d="M20 90q0-14 26-14h34L112 30h18l-14 46h38l16-22h12l-8 36 8 14h-14l-20-10h-34l14 40H110L78 94H46q-26 0-26-4Z" fill="${CREAM}"/><path d="M14 118h56M30 132h70" stroke="${CREAM}" stroke-width="5" stroke-linecap="round" opacity=".6"/>`,
  map: `<path d="m30 46 46-14 48 14 46-14v90l-46 14-48-14-46 14Z" fill="#f3dfae"/><path d="M76 32v90l48 14V46Z" fill="#e6cb8d"/><path d="M50 112q10-40 46-26t50-36" fill="none" stroke="${RED}" stroke-width="5" stroke-dasharray="10 8"/><path d="m136 40 20 20M156 40l-20 20" stroke="${RED}" stroke-width="7"/>`,
  dog: `<ellipse cx="100" cy="86" rx="46" ry="44" fill="#d99a52"/><g fill="#8d5a32"><ellipse cx="54" cy="70" rx="17" ry="36" transform="rotate(18 54 70)"/><ellipse cx="146" cy="70" rx="17" ry="36" transform="rotate(-18 146 70)"/></g><ellipse cx="100" cy="106" rx="27" ry="22" fill="${CREAM}"/><ellipse cx="100" cy="96" rx="11" ry="8" fill="${INK}"/><g fill="${INK}"><circle cx="82" cy="76" r="6"/><circle cx="118" cy="76" r="6"/></g><path d="M100 104v10q10 6 16-4" fill="none" stroke="${INK}" stroke-width="3"/><path d="M93 118q7 20 16 0Z" fill="#f08aa0"/>`,
  cat: `<path d="M54 40 80 58h40l26-18-4 48q4 44-42 44t-42-44Z" fill="#f09a4a"/><path d="m60 50 16 11-16 10ZM140 50l-16 11 16 10Z" fill="#f7c3b0"/><g fill="${INK}"><ellipse cx="80" cy="86" rx="5" ry="8"/><ellipse cx="120" cy="86" rx="5" ry="8"/><path d="m93 101h14l-7 8Z"/></g><path d="M100 108q-6 10-14 4m14-4q6 10 14 4M66 102l-34-6m34 14-32 8M134 102l34-6m-34 14 32 8" stroke="${CREAM}" stroke-width="3" fill="none"/>`,
  bird: `<path d="M38 82q22-42 66-28 30 8 30 34 0 36-46 36-30 0-50-20l-26 6Z" fill="${BLUE}"/><circle cx="126" cy="62" r="27" fill="${BLUE}"/><path d="M72 82q42-4 44 24-32 14-44-24Z" fill="#3f86b8"/><path d="m148 56 26 10-25 10Z" fill="${GOLD}"/><circle cx="133" cy="56" r="5" fill="${INK}"/><path d="M80 124v16M102 124v16" stroke="${GOLD}" stroke-width="5"/>`,
  fish: `<path d="M38 82q38-52 94-12l34-26v80l-34-26q-56 40-94-16Z" fill="#f09a4a"/><path d="M84 56q10 28 0 54" fill="none" stroke="${CREAM}" stroke-width="9"/><circle cx="62" cy="76" r="6" fill="${INK}"/><g fill="none" stroke="${CREAM}" stroke-width="3"><circle cx="30" cy="50" r="7"/><circle cx="20" cy="30" r="4"/></g>`,
  moon: `<path d="M112 20a58 58 0 1 0 50 84 48 48 0 0 1-50-84Z" fill="#ffe7a3"/>${star(40, 40, 1.2)}${star(150, 46, 1.6, CREAM)}${star(36, 108, .8, CREAM)}${star(166, 130, 1)}`,
  sunrise: `<g stroke="${GOLD}" stroke-width="7" stroke-linecap="round"><path d="M100 24v16M48 46l12 12M152 46l-12 12M24 98h18M176 98h-18"/></g><path d="M58 108a42 42 0 0 1 84 0Z" fill="${GOLD}"/><path d="M14 108h172M38 122h124M64 136h72" stroke="${CREAM}" stroke-width="6" stroke-linecap="round"/>`,
  sun: `<g stroke="${GOLD}" stroke-width="8" stroke-linecap="round"><path d="M100 14v18M100 128v18M34 80H16M184 80h-18M53 33l13 13M134 114l13 13M147 33l-13 13M66 114l-13 13"/></g><circle cx="100" cy="80" r="36" fill="${GOLD}"/>`,
  house: `<path d="M50 74h100v60H50Z" fill="#e8b98a"/><path d="M38 80 100 30l62 50Z" fill="${RED}"/><rect x="128" y="34" width="16" height="28" fill="${BROWN}"/><g fill="${GOLD}" stroke="${BROWN}" stroke-width="4"><rect x="62" y="88" width="24" height="22"/><rect x="114" y="88" width="24" height="22"/></g><rect x="90" y="104" width="20" height="30" rx="8" fill="${BROWN}"/>${pine(26, 132, .7)}${pine(178, 132, .8)}`,
  forest: `${pine(52, 120, 1)}${pine(148, 124, .9, '#3c805f')}<path d="m70 134 30-52 30 52Z" fill="#f09a4a"/><path d="m92 134 8-28 8 28Z" fill="${INK}"/><path d="M20 136h160" stroke="${CREAM}" stroke-width="4" stroke-linecap="round"/>`,
  lighthouse: `<path d="m96 46-80-22v44ZM104 46l80-22v44Z" fill="#ffe7a3" opacity=".5"/><path d="m80 136 8-80h24l8 80Z" fill="${CREAM}"/><path d="m85 86h30l2 20H83Z" fill="${RED}"/><rect x="85" y="36" width="30" height="20" fill="${GOLD}"/><path d="M82 38 100 20l18 18Z" fill="${RED}"/><path d="M40 138q30-18 60 0t60 0" fill="none" stroke="${BLUE}" stroke-width="7"/>`,
  music: `<path d="M74 106V40l72-14v66" fill="none" stroke="${CREAM}" stroke-width="9"/><path d="m74 56 72-14" stroke="${CREAM}" stroke-width="9"/><ellipse cx="60" cy="110" rx="18" ry="14" fill="${CREAM}"/><ellipse cx="132" cy="96" rx="18" ry="14" fill="${CREAM}"/>${star(36, 40, 1)}${star(172, 66, 1.2)}`,
  water: `<g fill="none" stroke-linecap="round" stroke-width="9"><path d="M20 108q20-18 40 0t40 0 40 0 40 0" stroke="${CREAM}"/><path d="M20 130q20-18 40 0t40 0 40 0 40 0" stroke="${BLUE}"/></g><path d="M62 92h80l-16 22H78Z" fill="${BROWN}"/><path d="M100 24v68" stroke="${CREAM}" stroke-width="4"/><path d="M106 28v56h38ZM94 42v42H66Z" fill="${CREAM}"/>`,
  snow: `<circle cx="100" cy="112" r="34" fill="#fff"/><circle cx="100" cy="66" r="24" fill="#fff"/><g fill="${INK}"><circle cx="92" cy="60" r="3.5"/><circle cx="108" cy="60" r="3.5"/><circle cx="100" cy="106" r="4"/><circle cx="100" cy="122" r="4"/></g><path d="m100 68 22 6-22 3Z" fill="#f09a4a"/><path d="M78 84q22 12 44 0l3 9q-25 14-50 0Z" fill="${RED}"/><path d="M78 46h44M86 46V24h28v22" stroke="${INK}" stroke-width="6" fill="${INK}"/><g fill="#fff"><circle cx="30" cy="40" r="5"/><circle cx="170" cy="30" r="4"/><circle cx="160" cy="88" r="6"/><circle cx="38" cy="100" r="4"/></g>`,
  love: `${heart(88, 88, 2)}${heart(148, 46, .8, '#f7a1b5')}${heart(42, 40, .6, CREAM)}`,
  garden: `${flower(58, 78, '#f7a1b5')}${flower(100, 58, CREAM, 1.3)}${flower(144, 80, RED)}<path d="M22 134h156" stroke="${LEAF}" stroke-width="8" stroke-linecap="round"/>`,
  veg: `<path d="M72 62q22-6 24 14L60 140q-6-40 12-78Z" fill="#f09a4a"/><path d="M82 60q-4-28-22-34 2 20 16 34M84 60q6-30 22-36 2 24-14 38" fill="${LEAF}"/><circle cx="132" cy="108" r="30" fill="${RED}"/><path d="m132 80-16 4 12 6-2 10 8-10 12 4-8-10 6-10Z" fill="${LEAF}"/>`,
  book: `<path d="M100 50q-30-20-74-10v80q44-10 74 12 30-22 74-12V40q-44-10-74 10Z" fill="${CREAM}"/><path d="M100 50v82" stroke="${BROWN}" stroke-width="4"/><path d="M42 60q22-4 42 6M42 78q22-4 42 6M42 96q22-4 42 6M158 60q-22-4-42 6M158 78q-22-4-42 6" stroke="#b79a72" stroke-width="4" fill="none"/>`,
  dice: `<g transform="rotate(-14 72 86)"><rect x="42" y="56" width="60" height="60" rx="12" fill="${CREAM}"/><g fill="${INK}"><circle cx="56" cy="70" r="6"/><circle cx="72" cy="86" r="6"/><circle cx="88" cy="102" r="6"/></g></g><g transform="rotate(16 136 96)"><rect x="110" y="70" width="52" height="52" rx="11" fill="${RED}"/><g fill="${CREAM}"><circle cx="124" cy="84" r="5"/><circle cx="148" cy="84" r="5"/><circle cx="124" cy="108" r="5"/><circle cx="148" cy="108" r="5"/></g></g>`,
  fire: `<path d="M100 20q44 40 30 76 14-4 14-22 26 56-44 58-66-2-48-54 4 14 16 16-12-34 32-74Z" fill="#f09a4a"/><path d="M100 68q26 28 16 48-8 14-22 12-20-6-14-30 6 8 10 8 0-20 10-38Z" fill="${GOLD}"/><path d="m46 128 108 18M154 128 46 146" stroke="${BROWN}" stroke-width="13" stroke-linecap="round"/>`,
  letter: `<g transform="rotate(-7 100 86)"><rect x="42" y="48" width="116" height="78" rx="6" fill="${CREAM}"/><path d="m42 52 58 44 58-44" fill="none" stroke="#c9a875" stroke-width="5"/>${heart(100, 96, .65)}</g>`,
  gift: `<rect x="54" y="72" width="92" height="64" rx="4" fill="${RED}"/><rect x="46" y="56" width="108" height="22" rx="4" fill="#f0806a"/><rect x="90" y="56" width="20" height="80" fill="${GOLD}"/><path d="M100 56q-40-4-34-28 22-8 34 28 12-36 34-28 6 24-34 28Z" fill="${GOLD}"/>`,
  photo: `<g transform="rotate(-10 80 88)"><rect x="40" y="44" width="76" height="90" fill="${CREAM}"/><rect x="48" y="52" width="60" height="56" fill="${BLUE}"/><path d="m48 108 24-30 14 18 10-10 12 22Z" fill="${LEAF}"/></g><g transform="rotate(12 130 86)"><rect x="96" y="42" width="72" height="86" fill="#fff"/><rect x="103" y="49" width="58" height="54" fill="#f7a1b5"/>${heart(132, 74, .55, CREAM)}</g>`,
  clock: `<circle cx="100" cy="82" r="54" fill="${CREAM}" stroke="${GOLD}" stroke-width="10"/><path d="M100 82V44M100 82l28 16" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M48 40 28 58M152 40l20 18" stroke="${GOLD}" stroke-width="13" stroke-linecap="round"/>`,
  phone: `<rect x="70" y="22" width="60" height="118" rx="14" fill="${INK}" stroke="${CREAM}" stroke-width="6"/><rect x="80" y="40" width="40" height="78" rx="4" fill="${BLUE}"/><circle cx="100" cy="129" r="5" fill="${CREAM}"/>${heart(100, 74, .5, CREAM)}`,
  umbrella: `<path d="M34 82a66 56 0 0 1 132 0q-11-12-22 0-11-12-22 0-11-12-22 0-11-12-22 0-11-12-22 0-11-12-22 0Z" fill="${RED}"/><path d="M100 28v94q0 14-16 10" fill="none" stroke="${CREAM}" stroke-width="7" stroke-linecap="round"/><path d="M30 104l-8 20M58 110l-8 20M150 106l-8 20M176 100l-8 20" stroke="${BLUE}" stroke-width="6" stroke-linecap="round"/>`,
  balloon: `<path d="M52 66a48 50 0 0 1 96 0q0 24-34 50H86q-34-26-34-50Z" fill="${RED}"/><path d="M100 16q-42 40-14 100h28q28-60-14-100Z" fill="${GOLD}"/><path d="m86 116 6 14m22-14-6 14" stroke="${CREAM}" stroke-width="3"/><rect x="88" y="128" width="24" height="18" rx="3" fill="${BROWN}"/>`,
  lantern: [[58, 74, 1], [112, 50, 1.25], [152, 100, .85]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})"><circle r="34" fill="#ffd97a" opacity=".22"/><path d="M-18-20h36l6 34q-24 10-48 0Z" fill="#ffb14e"/><path d="M-9-20v36M9-20v36" stroke="#e8804a" stroke-width="3"/><rect x="-8" y="16" width="16" height="7" fill="${BROWN}"/></g>`).join(''),
  castle: `<path d="M44 140V62h12V50h12v12h12v22h40V62h12V50h12v12h12v78Z" fill="#cdc3d8"/><path d="M84 84V70h8v8h12v-8h12v8h0v6Z" fill="#cdc3d8"/><path d="M88 140v-22a12 14 0 0 1 24 0v22Z" fill="${BROWN}"/><g fill="${INK}"><rect x="56" y="78" width="10" height="18" rx="5"/><rect x="134" y="78" width="10" height="18" rx="5"/></g><path d="M62 50V28l22 7-22 8M138 50V28l22 7-22 8" fill="${RED}" stroke="${CREAM}" stroke-width="3"/>`,
  island: `<path d="M20 126q80-48 160 0Z" fill="#f4d58c"/><path d="M14 132q22-12 44 0t44 0 44 0 44 0" fill="none" stroke="${BLUE}" stroke-width="7"/><path d="M102 110q-10-30 6-62" fill="none" stroke="${BROWN}" stroke-width="9"/><g fill="${LEAF}"><path d="M108 48q-30-24-52 0 28-8 52 0Z"/><path d="M108 48q30-26 54 2-28-10-54-2Z"/><path d="M108 48q-4-32-36-32 26 12 36 32Z"/><path d="M108 48q10-32 40-30-28 8-40 30Z"/></g>`,
  mountain: `<path d="m14 134 58-90 38 58 20-30 56 62Z" fill="#8f7fb0"/><path d="m55 71 17-27 18 28-10-4-8 9-9-9ZM119 89l11-17 15 17-9-3-6 7Z" fill="#fff"/>${pine(40, 136, .6)}${pine(168, 136, .7)}`,
  sofa: `<rect x="40" y="62" width="120" height="50" rx="18" fill="#c5675b"/><rect x="24" y="84" width="34" height="48" rx="14" fill="#e07d6c"/><rect x="142" y="84" width="34" height="48" rx="14" fill="#e07d6c"/><rect x="52" y="96" width="96" height="32" rx="9" fill="#e8917f"/><path d="M40 132v10M160 132v10" stroke="${BROWN}" stroke-width="7"/><rect x="62" y="70" width="30" height="28" rx="8" fill="${GOLD}" transform="rotate(-10 77 84)"/>`,
  bed: `<path d="M26 40v100M174 92v48" stroke="${BROWN}" stroke-width="11" stroke-linecap="round"/><rect x="30" y="92" width="144" height="34" fill="${CREAM}"/><rect x="38" y="76" width="42" height="24" rx="10" fill="#fff"/><path d="M76 90h88q12 0 12 12v24H76Z" fill="${BLUE}"/><path d="M76 108h100" stroke="${CREAM}" stroke-width="5"/>${star(130, 44, 1.3)}${star(158, 60, .8)}`,
  wash: `<rect x="56" y="34" width="88" height="106" rx="10" fill="${CREAM}"/><circle cx="100" cy="100" r="30" fill="${BLUE}" stroke="#9aa7ad" stroke-width="8"/><path d="M76 100q12-12 24 0t24 0" fill="none" stroke="#fff" stroke-width="5"/><g fill="${RED}"><circle cx="74" cy="52" r="6"/><circle cx="92" cy="52" r="6"/></g><g fill="none" stroke="#fff" stroke-width="3"><circle cx="160" cy="50" r="12"/><circle cx="36" cy="70" r="9"/><circle cx="170" cy="86" r="6"/></g>`,
  tools: `<path d="M52 130 118 64" stroke="${BROWN}" stroke-width="15" stroke-linecap="round"/><path d="m98 40 26-16 46 46-16 16-14-4-10 10-28-28 6-12Z" fill="#b9c4cc"/><path d="M150 134 90 74q8-28-22-42v24L52 66 34 50q2 34 36 34l58 62q12 10 22-12Z" fill="${CREAM}"/>`,
  robot: `<path d="M100 40V24" stroke="${CREAM}" stroke-width="6"/><circle cx="100" cy="20" r="8" fill="${RED}"/><rect x="54" y="40" width="92" height="72" rx="20" fill="#b9d3dc"/><g fill="${INK}"><circle cx="80" cy="70" r="11"/><circle cx="120" cy="70" r="11"/></g><g fill="#8ff0d0"><circle cx="83" cy="67" r="4"/><circle cx="123" cy="67" r="4"/></g><path d="M80 94q20 12 40 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><rect x="72" y="116" width="56" height="28" rx="8" fill="#9bb8c4"/>`,
  trophy: `<path d="M68 30h64v30q0 34-32 40-32-6-32-40Z" fill="${GOLD}"/><path d="M68 40H46q0 30 28 34M132 40h22q0 30-28 34" fill="none" stroke="${GOLD}" stroke-width="8"/><path d="M92 98h16v24H92Z" fill="#e0a640"/><rect x="72" y="120" width="56" height="18" rx="4" fill="${BROWN}"/>${star(100, 58, 1.8, CREAM)}`,
  globe: `<circle cx="100" cy="80" r="56" fill="${BLUE}"/><path d="M62 46q26 4 30 20t-18 20-10 24q-30-30-2-64ZM118 30q34 14 38 40-20 6-28-8t-10-32ZM112 100q22-6 28 8-12 20-30 24Z" fill="${LEAF}"/>${star(30, 40, 1)}${star(172, 120, 1.2)}`,
  web: `${heart(100, 66, 1.3)}<path d="M28 108q30 36 72 26t72-26" fill="none" stroke="${CREAM}" stroke-width="8" stroke-linecap="round"/><g fill="${CREAM}"><circle cx="46" cy="76" r="17"/><circle cx="154" cy="76" r="17"/></g><g fill="${INK}"><circle cx="41" cy="74" r="3"/><circle cx="52" cy="74" r="3"/><circle cx="149" cy="74" r="3"/><circle cx="160" cy="74" r="3"/></g><path d="M40 82q6 6 12 0M148 82q6 6 12 0" fill="none" stroke="${INK}" stroke-width="3"/>`
};
// First match wins; a second match is drawn small beside it.
const WORDS = [['coffee', /coffee|cafe/], ['bread', /bread|bakery|baking/], ['pizza', /pizza/], ['icecream', /ice cream/], ['cake', /dessert|pancake|birthday|cake|snack/], ['meal', /cook|food|dish|chef|breakfast|bite|order in/], ['train', /train/], ['van', /camper|road trip|car\b/], ['plane', /japan|italy|travel|holiday/], ['map', /plan|wander|treasure|where the keys|parking/], ['dog', /dog|puppy|animal/], ['cat', /\bcat\b/], ['bird', /bird/], ['fish', /underwater|breathe|aquarium/], ['lantern', /lantern/], ['lighthouse', /lighthouse/], ['island', /island/], ['castle', /castle|\bfort\b|sandcastle/], ['sofa', /sofa|blanket|cosy film|spoon|stay on/], ['bed', /bed|pillow|sleep|pyjamas|late nights|dream/], ['snow', /snow/], ['umbrella', /umbrella|rain|raincoat/], ['water', /seaside|sea\b|sail|swim|boat|ferry|river|lagoon|beach|hot tub|hot spring/], ['fire', /fire|heatwave|warm feet/], ['moon', /night|stars?\b|northern|midnight/], ['sunrise', /sunrise|sunset|dawn|morning/], ['sun', /sunny|summer/], ['forest', /forest|camp\b|autumn|leaves/], ['mountain', /mountain/], ['music', /music|sing|song|gig|karaoke|dance|playlist|instrument|theme|narrator/], ['book', /book|\bread\b|library|letter every|scrapbook|quiz|language/], ['dice', /game|quiz|slide|play/], ['veg', /vegetable/], ['garden', /flower|garden|plant|countryside/], ['letter', /letter|message|handwritten/], ['gift', /present|surprise|gift|prize|win/], ['photo', /photo|favourite day|first date|memory|eighty|relive/], ['clock', /clock|early|timing|day off|free day|extra/], ['phone', /phone/], ['wash', /laundry|wash/], ['tools', /fix|pottery|learn|teach|taught/], ['robot', /robot/], ['balloon', /balloon|fly/], ['house', /home|house|cabin|cottage|live\b/], ['trophy', /brilliant|perfect|win/], ['globe', /world|every language|name a/], ['love', /hug|love|partner|each other|together|dinner for two|kiss/]];
export const motifsFor = text => { const t = text.toLowerCase(), found = WORDS.filter(([, re]) => re.test(t)).map(w => w[0]); return found.length ? found.slice(0, 2) : ['web']; };
function picture(text, side) {
  const [a, b] = motifsFor(text), sky = side ? ['#3f86b8', '#2b5f92', '#1d3f6e'] : ['#f09065', '#d9644f', '#a83f4a'];
  return `<svg viewBox="0 0 200 150" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><circle cx="100" cy="80" r="74" fill="${sky[0]}" opacity=".5"/><circle cx="100" cy="80" r="56" fill="#fff" opacity=".1"/><g>${MOTIF[a]}</g>${b ? `<g transform="translate(138 92) scale(.36)"><circle cx="100" cy="80" r="88" fill="${sky[2]}" stroke="${CREAM}" stroke-width="7"/>${MOTIF[b]}</g>` : ''}</svg>`;
}
const BACK = (() => {
  let s = '<rect width="1000" height="640" fill="#14251f"/>';
  for (let x = 0; x < 1000; x += 80) s += `<rect x="${x}" width="78" height="640" fill="${x % 160 ? '#182d25' : '#1b3129'}"/>`;
  s += '<ellipse cx="240" cy="360" rx="330" ry="330" fill="#ef7a5f" opacity=".13"/><ellipse cx="760" cy="360" rx="330" ry="330" fill="#74c0dc" opacity=".13"/><path d="M0 560h1000v80H0Z" fill="#3a241a"/><path d="M0 560h1000v7H0Z" fill="#5c3b28"/><path d="M0 596h1000M130 567v29M420 596v44M610 567v29M870 596v44" stroke="#2a190f" stroke-width="4"/>';
  return s;
})();
const lanterns = `<svg viewBox="0 0 600 70" aria-hidden="true"><path d="M4 8Q300 54 596 8" fill="none" stroke="#8a6b4a" stroke-width="3"/>${[...Array(12)].map((_, i) => { const t = (i + .5) / 12, x = 4 + 592 * t, y = 8 + 92 * t * (1 - t); return `<g class="rather-lamp" transform="translate(${x} ${y})"><circle class="glow" cy="22" r="24" fill="#ffd97a"/><path d="M0 0v8" stroke="#8a6b4a" stroke-width="2"/><rect x="-7" y="7" width="14" height="5" rx="2" fill="#6b4a30"/><ellipse class="paper" cy="24" rx="13" ry="14"/><path d="M-6 12q-6 12 0 24M6 12q6 12 0 24" fill="none" stroke="#0003" stroke-width="1.5"/><rect x="-5" y="36" width="10" height="5" rx="2" fill="#6b4a30"/></g>`; }).join('')}</svg>`;
const CSS = `.rather{position:relative;width:100cqw;height:100cqh;overflow:hidden;color:#f6ead4;text-align:center}
.rather-in{position:relative;z-index:1;height:100%;max-width:1040px;margin:auto;display:flex;flex-direction:column;align-items:center;gap:1.2cqh;padding:1cqh 14px 1.6cqh}
.rather-string{width:min(600px,100%);flex:none;height:min(70px,11cqh)}.rather-string svg{width:100%;height:100%;overflow:visible}
.rather-lamp .paper{fill:#4a574f;transition:fill .4s}.rather-lamp .glow{opacity:0;transition:opacity .5s}.rather-lamp.on .paper{fill:#ffb95a}.rather-lamp.on .glow{opacity:.3}
.rather h2{font-size:clamp(26px,5.4cqh,40px);color:#f2b35b;line-height:1}.rather-tally{font-size:16px;font-weight:600}
.rather-row{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:clamp(12px,3cqw,34px);perspective:1400px}
.rather-card{position:relative;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;gap:1cqh;padding:2cqh 18px;border-radius:200px 200px 22px 22px;color:#fff8ea;border:6px solid #f6ead4;box-shadow:0 18px 34px #0009,inset 0 0 0 3px #0003,inset 0 -40px 60px #0004;cursor:pointer;transition:translate .2s,filter .3s,box-shadow .3s,border-color .3s}
.rather-card>*{pointer-events:none}.rather-card.a{background:linear-gradient(#e47a55,#b94a47 55%,#6d2b3c)}.rather-card.b{background:linear-gradient(#3b80b3,#285a8c 55%,#172f55)}
.rather-card:hover:enabled{translate:0 -8px;box-shadow:0 26px 40px #000a,0 0 30px #f6ead455}.rather-card:disabled{cursor:default;color:#fff8ea}
.rather-art{flex:1;min-height:0;width:100%}.rather-art svg{width:100%;height:100%;display:block}
.rather-text{font:400 clamp(22px,min(3.4cqw,5.4cqh),36px)/1.15 var(--disp);text-wrap:balance;text-shadow:0 2px 6px #0007;flex:none}
.rather-tags{display:flex;justify-content:center;gap:10px;min-height:34px;flex:none}.rather-tags b{padding:3px 18px;border-radius:99px;color:#1c140d;font-size:17px;box-shadow:0 4px 10px #0008;border:2px solid #fff8ea}
.rather-card.mine{border-color:#ffd47a;box-shadow:0 0 0 4px #f2b35b,0 0 46px #f2b35bcc,0 18px 34px #0009}.rather-card.dim{filter:saturate(.45) brightness(.72)}
.rather-foot{display:flex;align-items:center;justify-content:center;gap:16px;min-height:48px;font-size:19px;font-weight:600;flex:none;flex-wrap:wrap}
.rather-foot span{background:#0d1c17d9;border-radius:99px;padding:7px 20px}
@container (max-width:600px){.rather-row{grid-template-columns:1fr;grid-template-rows:1fr 1fr;gap:12px}.rather-card{border-radius:26px;padding:8px 12px;gap:2px;border-width:5px}.rather-text{font-size:21px}.rather-tags{min-height:28px}.rather-tags b{font-size:16px;padding:1px 12px}.rather-foot{font-size:16px}}
@media (prefers-reduced-motion:reduce){.rather *{transition:none!important}}`;
export default {
  create(ctx) { return {deck: shuffle([...QUESTIONS.keys()], ctx.rand).slice(0, ROUNDS), i: 0, pick: [null, null], phase: 'choose', matches: 0, streak: 0}; },
  act(s, a, seat, ctx) {
    if (s.over || (seat !== 0 && seat !== 1) || !a) return;
    if (a.t === 'pick' && s.phase === 'choose' && (a.v === 0 || a.v === 1) && s.pick[seat] === null) {
      s.pick[seat] = a.v;
      if (s.pick.includes(null)) return;
      const same = s.pick[0] === s.pick[1];
      s.phase = 'reveal'; s.matches += same; s.streak = same ? s.streak + 1 : 0;
    } else if (a.t === 'next' && s.phase === 'reveal' && a.i === s.i) {
      if (s.i === ROUNDS - 1) {
        const m = s.matches;
        const line = m >= 10 ? 'practically one person' : m >= 7 ? 'very much in tune' : m >= 4 ? 'a lovely mix of same and different' : 'proof that opposites attract';
        s.over = {winner: 'team', text: `${m} of ${ROUNDS} matched: you two are ${line}.`};
      } else { s.i++; s.pick = [null, null]; s.phase = 'choose'; }
    }
  },
  hush(s) { return !s.over && s.phase === 'choose'; },
  status(s, seat) { return `Question ${s.i + 1} of ${ROUNDS}: ` + (s.phase === 'reveal' ? (s.pick[0] === s.pick[1] ? 'a match' : 'different') : s.pick[seat] === null ? 'choose in secret' : 'waiting'); },
  mount(el, api) {
    css('rather', CSS);
    let last = '', cur = null, was = null, round = -1;
    const tally = h('div', {class: 'rather-tally'}), note = h('span'), string = h('div', {class: 'rather-string', html: lanterns});
    const lamps = [...string.querySelectorAll('.rather-lamp')];
    const tags = [0, 1].map(() => h('span', {class: 'rather-tags'})), texts = [0, 1].map(() => h('span', {class: 'rather-text'})), arts = [0, 1].map(() => h('span', {class: 'rather-art'}));
    const cards = [0, 1].map(v => h('button', {class: 'rather-card ' + 'ab'[v], 'data-secret': true, 'data-cur': 'opt' + v, onclick: () => { api.send({t: 'pick', v}); api.sfx('tap'); }}, arts[v], texts[v], tags[v]));
    const next = h('button', {class: 'btn primary big', 'data-cur': 'next', onclick: () => api.send({t: 'next', i: cur.i})}, 'Next');
    const root = h('div', {class: 'rather'}, backdrop(BACK), h('div', {class: 'rather-in'}, string, h('h2', {}, 'Would you rather'), tally, h('div', {class: 'rather-row'}, cards), h('div', {class: 'rather-foot'}, note, next)));
    el.append(root);
    return {
      update(s) {
        cur = s;
        const sig = JSON.stringify([s.i, s.pick, s.phase, !!s.over]);
        if (sig === last) return;
        last = sig;
        const show = s.phase === 'reveal', mine = s.pick[api.seat], same = s.pick[0] === s.pick[1];
        const flip = show && was === 'choose', fresh = s.i !== round;
        was = s.phase; round = s.i;
        tally.textContent = `Question ${s.i + 1} of ${ROUNDS}. Matches: ${s.matches}. Streak: ${s.streak}`;
        lamps.forEach((l, i) => l.classList.toggle('on', i < s.streak));
        cards.forEach((card, v) => {
          const text = QUESTIONS[s.deck[s.i]][v];
          if (fresh) { texts[v].textContent = text; arts[v].innerHTML = picture(text, v); move(card, [{transform: 'translateY(46px) scale(.94)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 450, delay: v * 120}); }
          card.disabled = show || mine !== null;
          card.classList.toggle('mine', mine === v);
          card.classList.toggle('dim', show ? !s.pick.includes(v) : mine !== null && mine !== v);
          const names = [0, 1].filter(p => s.pick[p] === v && (show || p === api.seat)).map(p => h('b', {style: {background: api.colors[p]}}, api.names[p]));
          tags[v].replaceChildren(...names);
          if (flip) {
            move(card, [{transform: 'rotateY(0)'}, {transform: 'rotateY(90deg)', offset: .5}, {transform: 'rotateY(-90deg)', offset: .5}, {transform: 'rotateY(0)'}], {duration: 620, delay: v * 90, easing: 'ease-in-out'});
            names.forEach((b, k) => move(b, [{transform: 'translateY(-90px) scale(1.8)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 400, delay: 650 + k * 140}));
          }
        });
        note.textContent = show ? (same ? 'Great minds. You matched.' : 'Different this time. Talk it over.') : mine !== null ? `Waiting for ${api.names[1 - api.seat]}` : 'Pick one in secret';
        next.style.display = show && !s.over ? '' : 'none';
        if (show) api.sfx(same ? 'good' : 'pop');
        if (flip && same) setTimeout(() => root.isConnected && burst(root, s.pick[0] ? 73 : 27, 52, undefined, 60), 650);
      },
      frame() {}, destroy() {}
    };
  }
};
