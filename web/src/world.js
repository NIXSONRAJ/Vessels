// VESSELS — Living 16-Bit Top-Down Tile-Based RPG Open World Engine
// Five interconnected maps with autonomous, story-aware thinking NPCs, floating
// contextual thought bubbles, surface-accurate footsteps, breath frost puffs in 14°C
// rooms, fluttering lantern moths, dripping ceiling leaks, blood trails, lightning-
// synced thunder, and continuous spatial audio ambience!

import { drawCharacterSprite, drawKeySymbol } from './sprites.js';

const TILE = 32;
const MAP_W = 24;
const MAP_H = 15;

export const PHASE_ORDER = ['before', 'possession', 'storm', 'wrath', 'envy', 'sloth', 'greed', 'mirror', 'hole', 'epilogue'];
export const MAP_ORDER = ['harrington', 'garden', 'varadan', 'apartment', 'mirror'];

const PHASE_META = {
  before:     { label: 'Before Dark · Dusk',    geok2: '0.3 mG',  level: 'ok',     rain: 0.0,  darkness: 0.24, cold: false, mono: false },
  possession: { label: '11:15 PM · Possession', geok2: '2.8 mG',  level: 'warn',   rain: 0.4,  darkness: 0.60, cold: true,  mono: false },
  storm:      { label: '11:30 PM · Cyclone',    geok2: '4.9 mG',  level: 'warn',   rain: 1.0,  darkness: 0.66, cold: true,  mono: false },
  wrath:      { label: '12:31 AM · Wrath',      geok2: '5.8 mG',  level: 'danger', rain: 1.0,  darkness: 0.70, cold: true,  mono: false },
  envy:       { label: '02:43 AM · Envy',       geok2: '6.4 mG',  level: 'danger', rain: 0.9,  darkness: 0.72, cold: true,  mono: false },
  sloth:      { label: '03:22 AM · Sloth',      geok2: '6.9 mG',  level: 'danger', rain: 0.85, darkness: 0.74, cold: true,  mono: false },
  greed:      { label: '04:34 AM · Greed/Lust', geok2: '7.2+ mG', level: 'danger', rain: 0.8,  darkness: 0.76, cold: true,  mono: false },
  mirror:     { label: '04:58 AM · Mirror',     geok2: '7.2+ mG', level: 'danger', rain: 0.3,  darkness: 0.40, cold: true,  mono: true  },
  hole:       { label: '06:01 AM · The Hole',   geok2: '0.0 mG',  level: 'ok',     rain: 0.45, darkness: 0.30, cold: true,  mono: false },
  epilogue:   { label: 'Epilogue · Tuesday AM', geok2: '0.0 mG',  level: 'ok',     rain: 0.08, darkness: 0.14, cold: false, mono: false },
};

function makeEmptyGrid(fill = 0) {
  return Array.from({ length: MAP_H }, () => Array(MAP_W).fill(fill));
}
function fillRect(grid, x, y, w, h, val) {
  for (let r = y; r < y + h; r++) {
    for (let c = x; c < x + w; c++) {
      if (r >= 0 && r < MAP_H && c >= 0 && c < MAP_W) grid[r][c] = val;
    }
  }
}

function buildHarringtonGrid() {
  const g = makeEmptyGrid(6);
  fillRect(g, 1, 1, 7, 5, 1);   // Study
  fillRect(g, 8, 1, 3, 13, 1);  // Central Hallway
  fillRect(g, 11, 1, 6, 5, 12); // Master Bed
  fillRect(g, 17, 1, 6, 5, 1);  // Guest 2 (Kevin)
  fillRect(g, 1, 7, 7, 7, 2);   // Kitchen
  fillRect(g, 11, 7, 6, 7, 1);  // Guest 1 (Shiny)
  fillRect(g, 17, 7, 6, 7, 2);  // Bathroom
  g[3][7] = 8; g[3][8] = 8;
  g[3][10] = 8; g[3][11] = 8;
  g[3][16] = 8; g[3][17] = 8;
  g[10][7] = 8; g[10][8] = 8;
  g[10][10] = 8; g[10][11] = 8;
  g[10][16] = 8; g[10][17] = 8;
  g[6][20] = 8; g[6][4] = 8;
  g[14][9] = 9; g[0][9] = 9;
  return g;
}
function buildGardenGrid() {
  const g = makeEmptyGrid(4);
  fillRect(g, 0, 0, MAP_W, 1, 7);
  fillRect(g, 0, MAP_H - 1, MAP_W, 1, 7);
  fillRect(g, 0, 0, 1, MAP_H, 7);
  fillRect(g, MAP_W - 1, 0, 1, MAP_H, 7);
  fillRect(g, 1, 3, 14, 10, 5);
  fillRect(g, 3, 2, 10, 12, 4);
  fillRect(g, 2, 9, 10, 4, 5);
  fillRect(g, 3, 3, 5, 4, 10);
  fillRect(g, 8, 12, 3, 2, 3);
  g[14][9] = 9;
  fillRect(g, 15, 1, 1, 13, 6);
  fillRect(g, 16, 1, 7, 13, 3);
  g[7][15] = 8;
  return g;
}
function buildVaradanGrid() {
  const g = makeEmptyGrid(4);
  fillRect(g, 0, 0, MAP_W, 1, 7);
  fillRect(g, 0, MAP_H - 1, MAP_W, 1, 7);
  fillRect(g, 4, 2, 16, 11, 7);
  fillRect(g, 5, 3, 14, 9, 3);
  fillRect(g, 6, 4, 12, 7, 2);
  g[12][11] = 8; g[12][12] = 8;
  g[13][11] = 3; g[13][12] = 3;
  fillRect(g, 8, 3, 8, 5, 3);
  return g;
}
function buildApartmentGrid() {
  const g = makeEmptyGrid(0);
  fillRect(g, 5, 2, 14, 11, 6);
  fillRect(g, 6, 3, 12, 9, 1);
  fillRect(g, 14, 3, 4, 4, 2);
  g[6][14] = 8;
  g[11][11] = 9;
  return g;
}
function buildMirrorGrid() {
  const g = makeEmptyGrid(11);
  fillRect(g, 0, 6, MAP_W, 4, 3);
  fillRect(g, 1, 1, 9, 4, 7);
  fillRect(g, 2, 2, 7, 3, 11);
  g[4][5] = 8;
  fillRect(g, 16, 2, 6, 11, 0);
  fillRect(g, 15, 5, 2, 5, 11);
  return g;
}

const MAPS = {
  harrington: {
    id: 'harrington',
    title: 'Harrington House',
    desc: 'Trapped by the fallen tamarind tree. Self-moving NPCs pace and react to the exact Story Hour as Geo-K2 readings climb, cold breath rises, and leaks drip inside the dark.',
    grid: buildHarringtonGrid(),
    spawn: { x: 9.5, y: 8.5 },
    lights: [
      { x: 4, y: 10, r: 4.5, color: 'rgba(240, 178, 86, 0.26)', moth: true },
      { x: 4, y: 3, r: 3.4, color: 'rgba(224, 165, 82, 0.20)', moth: true },
      { x: 9.5, y: 6.5, r: 2.8, color: 'rgba(217, 56, 64, 0.14)' },
      { x: 19.5, y: 3, r: 3.0, color: 'rgba(235, 185, 100, 0.18)', moth: true },
    ],
    geoSources: [{ x: 4.5, y: 10.2, strength: 1.0 }, { x: 9.5, y: 4.8, strength: 0.75 }],
    hotspots: [
      { id: 'mirror', x: 9.5, y: 5.5, label: 'Hallway Mirror', chId: 12, speaker: 'shiny', expr: 'possessed', time: '11:15 PM', text: 'In the darkness of the glass: a shape with a goat’s face, approximate and ancient. One drop of blood. The door was open. And it came through.' },
      { id: 'geok2', x: 4.5, y: 10.2, label: 'Kitchen Table · Geo-K2', chId: 14, speaker: 'max', expr: 'tense', time: '11:50 PM', text: 'Max set the Geo-K2 on the table. 4.9 milligauss in a residential house whose baseline never rose past 0.5. "It’s a literal key for a literal door. And you opened it."' },
      { id: 'study', x: 4.0, y: 2.6, label: 'Nick’s Study · The Symbol', chId: 9, speaker: 'nick', expr: 'tense', time: '10:47 PM', text: 'Nick held the completed symbol up to the study mirror to check the lateral reversal. At 10:47 PM, the reflection stopped lagging and the room went cold.' },
      { id: 'frontdoor', x: 9.5, y: 13.3, label: 'Front Door · Tamarind Tree', chId: 13, speaker: 'max', expr: 'shock', time: '11:30 PM', text: 'The front door opens two inches — no further. An enormous arm-thick branch of the ancient tamarind tree is wedged against the frame with the weight of the cyclone behind it.' },
      { id: 'master', x: 13.8, y: 3.2, label: 'Master Bedroom · Chair Wedge', chId: 16, speaker: 'jane', expr: 'tense', time: '12:59 AM', text: 'Everyone looked at Jane. Kevin wedged a chair beneath the handle — the wrong assumption, locking the grieving exorcist inside while the real vessel made tea.' },
      { id: 'kevin_desk', x: 19.8, y: 2.6, label: 'Kevin’s Desk · Four Words', chId: 19, speaker: 'kevin', expr: 'hollow', time: '3:36 AM', text: 'Slumped quiet at the desk beside Max’s notebooks. In Kevin’s careful handwriting, four words on the final line: "Nick. It’s. Shiny. Tell."' },
      { id: 'bathtub', x: 19.8, y: 10.6, label: 'Bathroom · Still Water', chId: 18, speaker: 'cath', expr: 'shock', time: '4:01 AM', text: 'Cath sat eleven minutes beside Kevin’s body, knowing and waiting. Eight feet from the kitchen door, the bathroom tub held cold dark water reflecting faint crimson ripples.' },
      { id: 'ethan_spot', x: 9.5, y: 9.2, label: 'Hallway Blanket · Ethan', chId: 16, speaker: 'ethan', expr: 'shock', time: '12:55 AM', text: 'A steel breadknife lies cold on the hallway floorboards beneath a linen blanket. Before he died, Ethan tried to tell them: "Jane—"' },
    ],
    exits: [
      { x: 9, y: 0, w: 2, h: 1, to: 'garden', spawnX: 9.5, spawnY: 12.2, label: 'Back Door → Garden & Basement' },
      { x: 9, y: 14, w: 2, h: 1, to: 'varadan', spawnX: 11.5, spawnY: 12.2, label: 'Drive Out → Varadan Estate' },
    ],
    npcs: (phase) => {
      if (phase === 'before') return [
        { id: 'shiny', x: 13.5, y: 9.8, dir: 'down', patrol: [[13.5, 9.8], [13.5, 11.4], [12.0, 10.0]], speed: 1.0, thoughts: ['14°C?', 'Pattern check…', 'Keep it locked.', 'He stayed.'] },
        { id: 'jane', x: 13.5, y: 3.5, dir: 'left', patrol: [[13.5, 3.5], [15.1, 3.8], [12.6, 4.4]], speed: 0.7, thoughts: ['Lana…', 'The door is close.', 'Stop paying attention.'] },
        { id: 'max', x: 4.5, y: 9.2, dir: 'down', patrol: [[4.5, 9.2], [6.2, 8.6], [3.0, 9.4]], speed: 0.8, thoughts: ['0.3 mG baseline.', 'Check Geo-K2.', 'Sixty years of rain.'] },
        { id: 'kevin', x: 19.5, y: 3.5, dir: 'down', patrol: [[19.5, 3.5], [20.8, 4.5], [18.2, 3.0]], speed: 0.8, thoughts: ['Log the timestamps.', 'Don’t let Ethan drive.', 'Watch the geometry.'] },
        { id: 'ethan', x: 6.2, y: 11.0, dir: 'left', patrol: [[6.2, 11.0], [3.5, 11.8], [6.0, 9.6]], speed: 1.5, thoughts: ['Did you hear that?', 'EVP is armed!', 'Ghosts. Definitely ghosts.'] },
        { id: 'cath', x: 3.0, y: 11.2, dir: 'right', patrol: [[3.0, 11.2], [5.0, 12.2], [3.2, 9.0]], speed: 1.0, thoughts: ['Coffee’s still warm.', 'I’ll stay right here.', 'Everyone breathe.'] },
      ];
      if (phase === 'possession') return [
        { id: 'shiny', x: 9.5, y: 4.9, dir: 'up', possessed: true, watchPlayer: true, speed: 0, thoughts: ['14 degrees.', 'One drop of blood.', 'Five before sunrise.'] },
        { id: 'demon', x: 9.5, y: 3.5, dir: 'down', ghost: true, patrol: [[9.2, 3.4], [9.8, 3.6]], speed: 0.35, thoughts: ['The door is open.'] },
        { id: 'max', x: 4.5, y: 9.2, dir: 'right', patrol: [[4.5, 9.2], [6.2, 9.5]], speed: 0.6, thoughts: ['Why is it so cold?'] },
        { id: 'jane', x: 13.2, y: 3.8, dir: 'left', thoughts: ['It’s inside.', 'I knew…'] },
      ];
      if (phase === 'storm') return [
        { id: 'shiny', x: 5.8, y: 9.6, dir: 'left', possessed: true, watchPlayer: true, thoughts: ['…calm.', 'No exit.', 'Watch them argue.'] },
        { id: 'max', x: 4.5, y: 8.8, dir: 'down', patrol: [[4.5, 8.8], [6.5, 10.2], [4.5, 11.8]], speed: 0.9, thoughts: ['Two inches only.', '4.9 mG!', 'Back garden flooded.'] },
        { id: 'jane', x: 7.0, y: 8.4, dir: 'left', thoughts: ['A key for a door.', 'It needs a vessel.'] },
        { id: 'kevin', x: 3.2, y: 9.8, dir: 'right', patrol: [[3.2, 9.8], [3.2, 11.2]], speed: 0.7, thoughts: ['10:47 PM.', 'Count every minute.'] },
        { id: 'ethan', x: 4.5, y: 11.6, dir: 'up', patrol: [[4.5, 11.6], [6.2, 12.2], [2.8, 12.0]], speed: 1.35, thoughts: ['Who is the vessel?!', 'Look at Jane!'] },
        { id: 'cath', x: 6.1, y: 11.5, dir: 'up', thoughts: ['Don’t split up.', 'Stay together.'] },
      ];
      if (phase === 'wrath') return [
        { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true, bloodPool: true },
        { id: 'jane', x: 13.8, y: 3.4, dir: 'down', patrol: [[13.8, 3.4], [12.4, 4.4], [15.0, 4.2]], speed: 0.65, thoughts: ['Wrong door.', 'It isn’t me.', 'Lana…'] },
        { id: 'shiny', x: 5.2, y: 10.6, dir: 'right', possessed: true, watchPlayer: true, thoughts: ['Two to go.', 'Making tea…', 'Look at Jane.'] },
        { id: 'kevin', x: 6.0, y: 9.6, dir: 'left', patrol: [[6.0, 9.6], [4.5, 9.6]], speed: 0.7, thoughts: ['Timing doesn’t match.', 'Keep watching.'] },
      ];
      if (phase === 'envy') return [
        { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
        { id: 'shiny', x: 3.0, y: 9.5, dir: 'down', possessed: true, watchPlayer: true, patrol: [[3.0, 9.5], [5.8, 10.4], [9.2, 6.6]], speed: 0.85, thoughts: ['Papa, it’s not…', 'Kettle’s boiled.', 'Still watching.'] },
        { id: 'jane', x: 13.8, y: 3.4, dir: 'down', thoughts: ['Max?!', 'MAX!'] },
        { id: 'kevin', x: 18.8, y: 3.6, dir: 'right', patrol: [[18.8, 3.6], [20.2, 3.6]], speed: 0.6, thoughts: ['Gluttony of knowing.', 'Write four words.'] },
      ];
      if (phase === 'sloth') return [
        { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
        { id: 'kevin', x: 19.8, y: 3.2, collapsed: true },
        { id: 'cath', x: 19.8, y: 10.6, collapsed: true, bloodPool: true },
        { id: 'shiny', x: 9.5, y: 6.8, dir: 'down', possessed: true, watchPlayer: true, patrol: [[9.5, 6.8], [9.5, 8.2], [9.5, 5.4]], speed: 0.72, thoughts: ['Eleven minutes.', 'She waited.', 'Three left.'] },
      ];
      if (phase === 'greed') return [
        { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
        { id: 'jane', x: 9.5, y: 6.1, collapsed: true, bloodPool: true },
        { id: 'kevin', x: 19.8, y: 3.2, collapsed: true },
        { id: 'cath', x: 19.8, y: 10.6, collapsed: true, bloodPool: true },
        { id: 'shiny', x: 4.5, y: 10.6, dir: 'up', possessed: true, watchPlayer: true, thoughts: ['I know you’re in there.', 'Tell me the price.'] },
      ];
      return [
        { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
        { id: 'jane', x: 9.5, y: 6.1, collapsed: true },
      ];
    },
  },
  garden: {
    id: 'garden',
    title: 'Garden & Basement',
    desc: 'The cyclone-flooded back garden where the six-foot Hole steams softly in the mud — linked directly to Max’s concrete basement cellar.',
    grid: buildGardenGrid(),
    spawn: { x: 9.5, y: 11.5 },
    lights: [
      { x: 5.5, y: 4.5, r: 3.3, color: 'rgba(130, 150, 175, 0.22)' },
      { x: 19.5, y: 5.5, r: 3.9, color: 'rgba(224, 165, 82, 0.24)', moth: true },
    ],
    geoSources: [{ x: 19.5, y: 5.8, strength: 0.65 }],
    holeSource: { x: 5.5, y: 4.9 },
    hotspots: [
      { id: 'hole', x: 5.5, y: 4.8, label: 'The Hole (6 ft wide)', chId: 23, speaker: 'shiny', expr: 'grief', time: '6:01 AM', text: 'Dark, wet-fed, perpetually soft earth. Every night from below it comes the low, exhausted crying of someone who made the most irreversible choice of her life. "She jumped. The earth closed above her."' },
      { id: 'basement_body', x: 19.5, y: 5.8, label: 'Basement Floor · Max’s Lamp', chId: 17, speaker: 'max', expr: 'hollow', time: '2:43 AM', text: 'Overturned lamp on damp concrete. "Papa, it’s not your fault" playing from nothing in the quiet dark. Max Harrington died in his own basement at 2:43 AM.' },
      { id: 'flood', x: 10.5, y: 8.2, label: 'Rising Cyclone Floodwater', chId: 13, speaker: 'kevin', expr: 'tense', time: '11:34 PM', text: 'Moving water dark with suspended soil, already lapping at the back stone steps. No exit out. No sunrise yet.' },
    ],
    exits: [{ x: 9, y: 14, w: 2, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 1.5, label: 'Back Door → Harrington House' }],
    npcs: (phase) => {
      const list = [];
      if (['envy', 'sloth', 'greed'].includes(phase)) list.push({ id: 'max', x: 19.5, y: 6.2, collapsed: true, bloodPool: true });
      if (phase === 'hole') list.push(
        { id: 'nick', x: 4.3, y: 5.2, dir: 'right', thoughts: ['Eleven minutes.', 'Never too late to know.'] },
        { id: 'shiny', x: 6.7, y: 5.2, dir: 'left', thoughts: ['…Stay.', 'I love you.'] },
      );
      return list;
    },
  },
  varadan: {
    id: 'varadan',
    title: 'Varadan Estate',
    desc: 'Forty minutes outside the city. Ancient tamarind trees, crumbling colonial walls, the circular abyssal well (7.2+ mG), and the four-foot damaged stone symbol.',
    grid: buildVaradanGrid(),
    spawn: { x: 11.5, y: 11.5 },
    lights: [
      { x: 11.5, y: 5.5, r: 4.8, color: 'rgba(205, 195, 170, 0.16)' },
      { x: 14.5, y: 6.5, r: 2.2, color: 'rgba(217, 56, 64, 0.28)' },
    ],
    geoSources: [{ x: 11.0, y: 5.4, strength: 1.0 }, { x: 14.2, y: 6.2, strength: 0.9 }],
    hotspots: [
      { id: 'well', x: 11.0, y: 5.5, label: 'The Ruined Well (7.2+ mG)', chId: 8, speaker: 'max', expr: 'shock', time: 'Afternoon', text: 'The darkness in the well was not the absence of light — it was aware. The Geo-K2 maxed out its 7.2 ceiling. Then the EVP recorder caught a child’s voice: a name.' },
      { id: 'symbol', x: 14.2, y: 6.2, label: 'Damaged Stone Symbol (4 ft)', chId: 8, speaker: 'shiny', expr: 'tense', time: 'Afternoon', text: 'Struck repeatedly with focused intent. Only a third survived: arcs, angles, and a central fulcrum. "Photograph it," she said. "We believe it’s a key."' },
      { id: 'tamarind_estate', x: 3.0, y: 6.5, label: 'Ancient Tamarind Tree', chId: 8, speaker: 'ethan', expr: 'tense', time: 'Afternoon', text: '"By the edge of a ruined well, a demon haunts the tamarind tree." Ethan looked up at the enormous branches and said nothing, which was unusual.' },
    ],
    exits: [{ x: 11, y: 12, w: 2, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 12.6, label: 'SUV Road → Harrington House' }],
    npcs: () => [
      { id: 'shiny', x: 13.0, y: 7.4, dir: 'up', patrol: [[13.0, 7.4], [14.2, 7.6], [12.0, 7.0]], speed: 0.65, thoughts: ['Photograph it.', 'A third survived.'] },
      { id: 'max', x: 9.6, y: 5.8, dir: 'right', lantern: true, patrol: [[9.6, 5.8], [9.4, 6.8]], speed: 0.55, thoughts: ['Maxing out 7.2!', 'Above scale.'] },
      { id: 'jane', x: 11.5, y: 9.5, dir: 'down', thoughts: ['We should not be here.', 'That voice…'] },
      { id: 'ethan', x: 7.8, y: 8.2, dir: 'right', patrol: [[7.8, 8.2], [7.0, 9.6]], speed: 1.0, thoughts: ['We should go.', 'Check the EVP.'] },
      { id: 'cath', x: 15.2, y: 8.8, dir: 'left', thoughts: ['Nick, step back!'] },
    ],
  },
  apartment: {
    id: 'apartment',
    title: "Nick's Apartment",
    desc: '5:09 AM. Bare floor mattress, stuttering ceiling fan, bookshelf with three forgotten plants, and the door mirror where Nick found the impossibly long black hair.',
    grid: buildApartmentGrid(),
    spawn: { x: 10.5, y: 8.5 },
    lights: [{ x: 10.5, y: 6.0, r: 4.5, color: 'rgba(155, 175, 200, 0.16)' }],
    geoSources: [{ x: 12.8, y: 5.2, strength: 0.7 }],
    hotspots: [
      { id: 'mattress', x: 8.2, y: 5.2, label: 'Bare Mattress · Sleep Paralysis', chId: 5, speaker: 'nick', expr: 'tense', time: '5:09 AM', text: 'The cold came from inside the room’s geometry. It stopped at the foot of the mattress wearing Nick’s face — hollow wells behind the eyes. "You can’t do anything to me. Let’s see who runs."' },
      { id: 'bookshelf', x: 12.6, y: 4.2, label: 'Bookshelf & Three Plants', chId: 5, speaker: 'nick', expr: 'normal', time: '5:09 AM', text: 'From the corner by the research folders and three forgotten plants came a sound between a footstep and a settling creak.' },
      { id: 'apt_mirror', x: 15.8, y: 4.8, label: 'Full-Length Door Mirror', chId: 5, speaker: 'nick', expr: 'normal', time: '4:57 AM', text: 'Every morning he lit a cigarette before the glass: "You are still here. You are still this." Caught in his zipper teeth, a single impossibly long strand of fine black hair.' },
    ],
    exits: [{ x: 11, y: 11, w: 2, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 12.5, label: 'Front Door → Harrington House' }],
    npcs: () => [{ id: 'nick', x: 12.8, y: 5.2, dir: 'left', possessed: true, watchPlayer: true, thoughts: ['…smiling with his mouth.', 'Still here?'] }],
  },
  mirror: {
    id: 'mirror',
    title: 'The Mirror World',
    desc: 'A desaturated grey duplicate of the entire neighbourhood. Unbroken tamarind tree, ash fog, and down the silent lane — the Devil’s Den.',
    grid: buildMirrorGrid(),
    spawn: { x: 5.5, y: 7.5 },
    lights: [{ x: 16.5, y: 7.2, r: 5.2, color: 'rgba(210, 224, 240, 0.25)' }],
    geoSources: [{ x: 16.0, y: 7.2, strength: 0.9 }],
    hotspots: [
      { id: 'devils_door', x: 16.0, y: 7.2, label: "The Devil's Den Door", chId: 21, speaker: 'devil', expr: 'devil', time: '4:58 AM', text: 'The oldest presence in the mirror world’s deepest geography. "You are offering something you do not know how to give." "I know. I’m offering it because it’s all I have." "Good."' },
      { id: 'mirror_tree', x: 10.5, y: 4.8, label: 'Unbroken Tamarind Tree', chId: 21, speaker: 'nick', expr: 'normal', time: '5:12 AM', text: 'In the living world it crushed the SUV and sealed them inside. In the Mirror World, it still stood tall and intact, leaves still in air without wind.' },
      { id: 'twin_house', x: 5.5, y: 4.8, label: 'Reflected Harrington House', chId: 21, speaker: 'nick', expr: 'tense', time: '5:02 AM', text: 'Every building preserved, every vitality stripped. Step back through the threshold glass to return with the Devil at 5:41 AM.' },
    ],
    exits: [{ x: 4, y: 4, w: 3, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 6.2, label: 'Return Glass → Harrington Hallway' }],
    npcs: () => [{ id: 'devil', x: 17.5, y: 7.2, dir: 'left', watchPlayer: true, thoughts: ['Very, very old.', 'You opened the door.', 'Good.'] }],
  },
};

function surfaceNameForTile(t) {
  if (t === 1 || t === 8 || t === 9 || t === 12) return 'wood';
  if (t === 2) return 'tile';
  if (t === 3) return 'stone';
  if (t === 4 || t === 10) return 'mud';
  if (t === 5) return 'water';
  if (t === 11) return 'mirror';
  return 'stone';
}

export class WorldEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;
    this.mapId = 'harrington';
    this.phase = 'storm';
    this.playerChar = 'nick';
    this.player = { x: 9.5, y: 8.5, dir: 'down', frame: 0, walkTimer: 0, lastStepPhase: -1 };
    this.target = null;
    this.keys = new Set();
    this.active = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;
    this.shake = 0;
    this.lightningAlpha = 0;
    this.nextLightning = 4 + Math.random() * 6;
    this.nextDrip = 1.6 + Math.random() * 2.5;
    this.activeHotspot = null;

    // Live autonomous NPC instances + environmental particles
    this.npcActors = [];
    this.footParticles = [];
    this.breathPuffs = [];
    this.dripRings = [];
    this.moths = Array.from({ length: 10 }, (_, i) => ({ phase: i * 1.4, rad: 10 + (i % 3) * 8, spd: 1.5 + (i % 4) * 0.4 }));
    this.rain = Array.from({ length: 95 }, () => ({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, speed: 220 + Math.random() * 140, len: 8 + Math.random() * 10 }));

    this._initNpcActors();
    this._bindEvents();
  }

  _initNpcActors() {
    const map = MAPS[this.mapId];
    const defs = map.npcs(this.phase);
    this.npcActors = defs.map((d, i) => ({
      ...d,
      homeX: d.x,
      homeY: d.y,
      patrolIdx: 0,
      pauseT: 1 + (i * 0.7) % 3,
      walkT: 0,
      frame: 0,
      thoughtText: '',
      thoughtTimer: 0,
      nextThought: 2.5 + i * 2.1 + Math.random() * 3,
    }));
  }

  _bindEvents() {
    this._onKeyDown = (e) => {
      if (!this.active) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        this.keys.add(k);
        this.target = null;
      } else if (k === 'e' || k === ' ' || k === 'enter') {
        if (document.activeElement === this.canvas || k === 'e') {
          e.preventDefault();
          this.interactNearest();
        }
      } else if (k === 'm') {
        this.cycleMap(1);
      } else if (k === 'h') {
        this.cyclePhase(1);
      }
    };
    this._onKeyUp = (e) => this.keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      this.cb.onUnlockAudio?.();
      const rect = this.canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * (MAP_W * TILE);
      const py = ((e.clientY - rect.top) / rect.height) * (MAP_H * TILE);
      const tx = px / TILE;
      const ty = py / TILE;
      const map = MAPS[this.mapId];
      const clickedHotspot = map.hotspots.find((h) => Math.hypot(h.x - tx, h.y - ty) < 1.2);
      if (clickedHotspot && Math.hypot(this.player.x - clickedHotspot.x, this.player.y - clickedHotspot.y) < 2.2) {
        this._openHotspot(clickedHotspot);
        return;
      }
      this.target = { x: tx, y: ty, hotspot: clickedHotspot || null };
      this.canvas.focus({ preventScroll: true });
    });
  }

  setDirInput(dir, pressed) {
    if (pressed) this.cb.onUnlockAudio?.();
    const map = { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright' };
    if (pressed) { this.keys.add(map[dir]); this.target = null; }
    else this.keys.delete(map[dir]);
  }

  cycleMap(step = 1) {
    const i = MAP_ORDER.indexOf(this.mapId);
    const next = MAP_ORDER[(i + step + MAP_ORDER.length) % MAP_ORDER.length];
    this.loadMap(next);
  }

  cyclePhase(step = 1) {
    const i = PHASE_ORDER.indexOf(this.phase);
    const next = PHASE_ORDER[(i + step + PHASE_ORDER.length) % PHASE_ORDER.length];
    this.setPhase(next);
    this.cb.onAutoPhase?.(next);
  }

  start() {
    if (this.active) return;
    this.active = true;
    this.lastTs = performance.now();
    const tick = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.05, (now - this.lastTs) / 1000);
      this.lastTs = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
    this._emitMapState();
  }

  stop() {
    this.active = false;
    this.keys.clear();
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    this.cb.onAmbience?.({ active: false });
  }

  loadMap(mapId, spawnX, spawnY) {
    if (!MAPS[mapId]) return;
    const prevMap = this.mapId;
    this.mapId = mapId;
    const m = MAPS[mapId];
    this.player.x = spawnX ?? m.spawn.x;
    this.player.y = spawnY ?? m.spawn.y;
    this.target = null;
    this.footParticles = [];
    this.dripRings = [];
    if (mapId === 'mirror' && this.phase !== 'mirror') {
      this._prevPhase = this.phase;
      this.phase = 'mirror';
      this.cb.onAutoPhase?.('mirror');
    } else if (prevMap === 'mirror' && mapId !== 'mirror' && this.phase === 'mirror') {
      this.phase = this._prevPhase || 'storm';
      this.cb.onAutoPhase?.(this.phase);
    }
    this._initNpcActors();
    this._emitMapState();
  }

  setPhase(phase) {
    if (PHASE_META[phase]) {
      this.phase = phase;
      this._initNpcActors();
      this._emitMapState();
    }
  }

  setPlayerChar(charId) { this.playerChar = charId; }

  walkToHotspot(hotspotId) {
    const map = MAPS[this.mapId];
    const h = map.hotspots.find((item) => item.id === hotspotId);
    if (!h) return;
    this.target = { x: h.x, y: h.y + 0.7, hotspot: h };
    if (Math.hypot(this.player.x - h.x, this.player.y - h.y) < 1.9) this._openHotspot(h);
  }

  interactNearest() {
    const map = MAPS[this.mapId];
    let best = null;
    let bestDist = 2.2;
    for (const h of map.hotspots) {
      const d = Math.hypot(this.player.x - h.x, this.player.y - h.y);
      if (d < bestDist) { best = h; bestDist = d; }
    }
    if (best) { this._openHotspot(best); return true; }
    for (const ex of map.exits) {
      if (Math.hypot(this.player.x - (ex.x + ex.w * 0.5), this.player.y - (ex.y + ex.h * 0.5)) < 1.8) {
        this.loadMap(ex.to, ex.spawnX, ex.spawnY);
        return true;
      }
    }
    return false;
  }

  _openHotspot(h) {
    this.activeHotspot = h;
    this.cb.onHotspot?.(h);
  }

  _emitMapState() {
    const m = MAPS[this.mapId];
    const pm = PHASE_META[this.phase] || PHASE_META.storm;
    this.cb.onMapChange?.({ map: m, phase: this.phase, phaseMeta: pm });
  }

  _tileAt(tx, ty) {
    const c = Math.floor(tx);
    const r = Math.floor(ty);
    if (c < 0 || c >= MAP_W || r < 0 || r >= MAP_H) return 0;
    return MAPS[this.mapId].grid[r][c];
  }

  _isWalkable(tx, ty) {
    return ![0, 5, 6, 7].includes(this._tileAt(tx, ty));
  }

  update(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 16);
    const map = MAPS[this.mapId];
    const pm = PHASE_META[this.phase] || PHASE_META.storm;

    // 1. Player movement + footsteps + dust/water particles
    let dx = 0; let dy = 0;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;

    if (dx === 0 && dy === 0 && this.target) {
      const vx = this.target.x - this.player.x;
      const vy = this.target.y - this.player.y;
      const dist = Math.hypot(vx, vy);
      if (dist < 0.28) {
        const hs = this.target.hotspot;
        this.target = null;
        if (hs) this._openHotspot(hs);
      } else { dx = vx / dist; dy = vy / dist; }
    }

    const speed = 4.35;
    if (dx !== 0 || dy !== 0) {
      const mag = Math.hypot(dx, dy);
      dx /= mag; dy /= mag;
      const nx = this.player.x + dx * speed * dt;
      const ny = this.player.y + dy * speed * dt;
      if (this._isWalkable(nx, this.player.y)) this.player.x = nx;
      if (this._isWalkable(this.player.x, ny)) this.player.y = ny;
      this.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
      this.player.walkTimer += dt * 7.2;
      const stepPhase = Math.floor(this.player.walkTimer);
      this.player.frame = stepPhase % 2 === 0 ? 1 : 2;
      if (stepPhase !== this.player.lastStepPhase) {
        this.player.lastStepPhase = stepPhase;
        const surf = surfaceNameForTile(this._tileAt(this.player.x, this.player.y));
        this.cb.onFootstep?.(surf);
        this.footParticles.push({
          x: this.player.x * TILE, y: this.player.y * TILE,
          life: 0.5, max: 0.5, col: surf === 'mud' ? '#4a3d33' : surf === 'mirror' ? '#8ea0b2' : 'rgba(210,200,180,0.45)',
        });
      }
    } else {
      this.player.frame = 0;
    }

    // 2. Exit transitions
    for (const ex of map.exits) {
      if (this.player.x >= ex.x && this.player.x <= ex.x + ex.w && this.player.y >= ex.y && this.player.y <= ex.y + ex.h) {
        if (Math.hypot(dx, dy) > 0.1) { this.loadMap(ex.to, ex.spawnX, ex.spawnY); break; }
      }
    }

    // 3. Autonomous Thinking NPCs!
    let dangerProx = 0;
    for (const n of this.npcActors) {
      const distPlayer = Math.hypot(this.player.x - n.x, this.player.y - n.y);
      if ((n.possessed || n.id === 'demon') && distPlayer < 5.2) {
        dangerProx = Math.max(dangerProx, 1 - distPlayer / 5.2);
      }

      if (n.collapsed) continue;

      // Eerie watch behavior: possessed Shiny / Demon / Doppelganger turns to stare at player!
      if (n.watchPlayer && distPlayer < 5.8) {
        const vx = this.player.x - n.x;
        const vy = this.player.y - n.y;
        n.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
        // Slow unnerving freeze when close
        if (n.possessed && distPlayer < 2.6) {
          n.frame = 0;
        }
      }

      // Autonomous patrol between story-grounded waypoints
      if (n.patrol && n.patrol.length > 1 && n.speed > 0 && !(n.possessed && distPlayer < 2.6)) {
        if (n.pauseT > 0) {
          n.pauseT -= dt;
          n.frame = 0;
        } else {
          const [wx, wy] = n.patrol[n.patrolIdx % n.patrol.length];
          const vx = wx - n.x; const vy = wy - n.y;
          const d = Math.hypot(vx, vy);
          if (d < 0.15) {
            n.patrolIdx = (n.patrolIdx + 1) % n.patrol.length;
            n.pauseT = 1.6 + Math.random() * 2.4;
            n.frame = 0;
          } else {
            const nx = n.x + (vx / d) * n.speed * dt;
            const ny = n.y + (vy / d) * n.speed * dt;
            if (this._isWalkable(nx, n.y)) n.x = nx;
            if (this._isWalkable(n.x, ny)) n.y = ny;
            if (!n.watchPlayer || distPlayer >= 5.8) {
              n.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
            }
            n.walkT += dt * 5;
            n.frame = Math.floor(n.walkT) % 2 === 0 ? 1 : 2;
          }
        }
      }

      // Contextual floating story thought bubbles
      if (n.thoughts && n.thoughts.length > 0) {
        if (n.thoughtTimer > 0) {
          n.thoughtTimer -= dt;
        } else {
          n.nextThought -= dt;
          if (n.nextThought <= 0) {
            n.thoughtText = n.thoughts[Math.floor(Math.random() * n.thoughts.length)];
            n.thoughtTimer = 3.2;
            n.nextThought = 6 + Math.random() * 7;
          }
        }
      }

      // Breath frost puff in 14°C rooms!
      if (pm.cold && Math.random() < dt * 0.45 && n.id !== 'devil' && n.id !== 'demon') {
        this.breathPuffs.push({ x: n.x * TILE, y: n.y * TILE - 28, vy: -8, life: 1.0, max: 1.0 });
      }
    }
    if (pm.cold && Math.random() < dt * 0.6) {
      this.breathPuffs.push({ x: this.player.x * TILE, y: this.player.y * TILE - 28, vy: -9, life: 1.0, max: 1.0 });
    }

    // 4. Particles & ceiling leak drips
    this.footParticles = this.footParticles.filter((p) => { p.life -= dt; return p.life > 0; });
    this.breathPuffs = this.breathPuffs.filter((p) => { p.y += p.vy * dt; p.life -= dt; return p.life > 0; });
    this.dripRings = this.dripRings.filter((r) => { r.t += dt; return r.t < 1.1; });

    if (pm.rain >= 0.6 && (this.mapId === 'harrington' || this.mapId === 'garden')) {
      this.nextDrip -= dt;
      if (this.nextDrip <= 0) {
        this.nextDrip = 1.9 + Math.random() * 2.8;
        const spots = this.mapId === 'garden' ? [[19.5, 8], [21, 5.5], [18, 10]] : [[9.5, 7.2], [19.8, 10.6], [5.8, 11.2]];
        const [dxS, dyS] = spots[Math.floor(Math.random() * spots.length)];
        this.dripRings.push({ x: dxS * TILE, y: dyS * TILE, t: 0 });
        if (Math.hypot(this.player.x - dxS, this.player.y - dyS) < 7) this.cb.onDrip?.();
      }
    }

    // 5. Rain & lightning-synced thunder!
    if (pm.rain > 0) {
      for (const r of this.rain) {
        r.x -= r.speed * 0.28 * dt;
        r.y += r.speed * dt;
        if (r.y > MAP_H * TILE) { r.y = -12; r.x = Math.random() * (MAP_W * TILE + 100); }
        if (r.x < -20) r.x = MAP_W * TILE + 20;
      }
      if (pm.rain >= 0.7) {
        this.nextLightning -= dt;
        if (this.nextLightning <= 0) {
          this.lightningAlpha = 0.52;
          this.shake = 4.5;
          this.nextLightning = 6 + Math.random() * 10;
          this.cb.onLightning?.();
        }
      }
    }
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.9);

    // 6. Compute exact spatial proximity metrics for continuous ambience engine!
    let geoProx = 0;
    for (const gs of map.geoSources || []) {
      const d = Math.hypot(this.player.x - gs.x, this.player.y - gs.y);
      if (d < 6) geoProx = Math.max(geoProx, (1 - d / 6) * gs.strength);
    }
    let holeProx = 0;
    if (map.holeSource && (this.phase === 'hole' || this.phase === 'epilogue')) {
      const d = Math.hypot(this.player.x - map.holeSource.x, this.player.y - map.holeSource.y);
      if (d < 8) holeProx = 1 - d / 8;
    }
    this.cb.onAmbience?.({
      active: true, mapId: this.mapId, phase: this.phase,
      rain: pm.rain, geoProx, dangerProx, holeProx, mirrorMode: pm.mono || this.mapId === 'mirror',
    });
  }

  render() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const map = MAPS[this.mapId];
    const pm = PHASE_META[this.phase] || PHASE_META.storm;
    const mono = pm.mono || this.mapId === 'mirror';

    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (this.shake > 0.1) ctx.translate((Math.random() - 0.5) * this.shake * 2, (Math.random() - 0.5) * this.shake * 2);

    ctx.fillStyle = mono ? '#0a0d11' : '#050507';
    ctx.fillRect(0, 0, W, H);

    // 1. Tiles
    for (let r = 0; r < MAP_H; r++) {
      for (let c = 0; c < MAP_W; c++) {
        const t = map.grid[r][c];
        const x = c * TILE; const y = r * TILE;
        const checker = (r + c) % 2 === 0;
        switch (t) {
          case 1:
            ctx.fillStyle = checker ? '#3a2b20' : '#35271d'; ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#291e16'; ctx.fillRect(x, y + 7, TILE, 1); ctx.fillRect(x, y + 15, TILE, 1); ctx.fillRect(x, y + 23, TILE, 1); ctx.fillRect(x + ((r * 9) % 24), y, 1, 8);
            break;
          case 2:
            ctx.fillStyle = this.mapId === 'harrington' && c >= 17 ? (checker ? '#4b555a' : '#40484d') : (checker ? '#3b3936' : '#312f2c'); ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y + TILE - 1, TILE, 1); ctx.fillRect(x + TILE - 1, y, 1, TILE);
            break;
          case 3:
            ctx.fillStyle = checker ? '#2f3236' : '#2b2d31'; ctx.fillRect(x, y, TILE, TILE);
            if ((r * 7 + c * 13) % 5 === 0) { ctx.fillStyle = '#3d4147'; ctx.fillRect(x + 6, y + 10, 4, 2); }
            break;
          case 4:
            ctx.fillStyle = checker ? '#1f2b22' : '#1b261e'; ctx.fillRect(x, y, TILE, TILE);
            if ((r + c * 3) % 2 === 0) { ctx.fillStyle = '#293a2b'; ctx.fillRect(x + 8, y + 12, 3, 2); }
            break;
          case 5: {
            const wave = Math.sin(this.time * 2.5 + c * 0.8 + r * 0.5) * 3;
            ctx.fillStyle = '#101d28'; ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#1f3649'; ctx.fillRect(x + 4 + wave, y + 8, 12, 2); ctx.fillRect(x + 14 - wave, y + 22, 10, 2);
            break;
          }
          case 6:
            ctx.fillStyle = '#191a20'; ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#2a2c35'; ctx.fillRect(x, y, TILE, 8);
            ctx.fillStyle = '#111216'; ctx.fillRect(x, y + TILE - 4, TILE, 4);
            break;
          case 7:
            ctx.fillStyle = '#222124'; ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#383436'; ctx.fillRect(x + 2, y + 2, 12, 10); ctx.fillRect(x + 16, y + 4, 14, 10); ctx.fillRect(x + 4, y + 16, 20, 12);
            break;
          case 8:
            ctx.fillStyle = '#4f3a29'; ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#73563e'; ctx.fillRect(x + 2, y + 13, TILE - 4, 6);
            break;
          case 9:
            ctx.fillStyle = '#38291d'; ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = `rgba(199, 174, 120, ${0.4 + 0.25 * Math.sin(this.time * 4)})`; ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
            break;
          case 10:
            ctx.fillStyle = '#1e1614'; ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#2b1b18'; ctx.fillRect(x + 4, y + 6, 6, 4); ctx.fillRect(x + 18, y + 20, 8, 4);
            break;
          case 11:
            ctx.fillStyle = checker ? '#363c42' : '#30363c'; ctx.fillRect(x, y, TILE, TILE);
            break;
          case 12:
            ctx.fillStyle = checker ? '#382125' : '#331d21'; ctx.fillRect(x, y, TILE, TILE);
            break;
          default: break;
        }
      }
    }

    // 2. Props + subtle environmental storytelling (blood trails, drip ripples)
    this._drawMapProps(ctx, map, pm);

    for (const r of this.dripRings) {
      ctx.strokeStyle = `rgba(170, 198, 222, ${(1 - r.t / 1.1) * 0.55})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, 4 + r.t * 14, 2 + r.t * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of this.footParticles) {
      ctx.globalAlpha = p.life / p.max;
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 3);
    }
    ctx.globalAlpha = 1;

    // 3. Y-sorted entities
    const entities = this.npcActors.map((npc) => ({
      y: npc.y * TILE,
      draw: () => drawCharacterSprite(ctx, npc.id, npc.x * TILE, npc.y * TILE, {
        scale: 1.75, dir: npc.dir || 'down', frame: npc.frame || 0, time: this.time,
        possessed: npc.possessed, collapsed: npc.collapsed, blanket: npc.blanket,
        bloodPool: npc.bloodPool, lantern: npc.lantern, monochrome: mono,
      }),
    }));
    entities.push({
      y: this.player.y * TILE,
      draw: () => drawCharacterSprite(ctx, this.playerChar, this.player.x * TILE, this.player.y * TILE, {
        scale: 1.8, dir: this.player.dir, frame: this.player.frame, time: this.time,
        lantern: pm.darkness > 0.45 && !mono, smoking: this.playerChar === 'nick', monochrome: mono,
      }),
    });
    entities.sort((a, b) => a.y - b.y);
    entities.forEach((e) => e.draw());

    // Cold breath puffs (14°C)
    for (const b of this.breathPuffs) {
      ctx.fillStyle = `rgba(215, 228, 240, ${(b.life / b.max) * 0.45})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 2 + (1 - b.life / b.max) * 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Floating NPC Thought Bubbles (drawn cleanly above sprites!)
    for (const n of this.npcActors) {
      if (n.thoughtTimer > 0 && n.thoughtText && !n.collapsed) {
        ctx.font = 'bold 9px "Courier Prime", monospace';
        const tw = ctx.measureText(n.thoughtText).width + 10;
        const bx = Math.max(4, Math.min(W - tw - 4, n.x * TILE - tw / 2));
        const by = n.y * TILE - 62;
        ctx.globalAlpha = Math.min(1, n.thoughtTimer * 2);
        ctx.fillStyle = n.possessed || n.id === 'demon' ? 'rgba(28, 6, 10, 0.92)' : 'rgba(10, 11, 16, 0.90)';
        ctx.fillRect(bx, by, tw, 15);
        ctx.strokeStyle = n.possessed || n.id === 'demon' ? '#d93840' : '#b7a06d';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, tw, 15);
        ctx.fillStyle = '#f2ece0';
        ctx.textAlign = 'left';
        ctx.fillText(n.thoughtText, bx + 5, by + 11);
        ctx.globalAlpha = 1;
      }
    }

    // 5. Hotspot diamond markers
    for (const h of map.hotspots) {
      const dist = Math.hypot(this.player.x - h.x, this.player.y - h.y);
      const bob = Math.sin(this.time * 4 + h.x) * 3;
      const hx = h.x * TILE;
      const hy = h.y * TILE - 22 + bob;
      ctx.fillStyle = dist < 2.2 ? '#d93840' : '#c7ae78';
      ctx.beginPath();
      ctx.moveTo(hx, hy - 5); ctx.lineTo(hx + 5, hy); ctx.lineTo(hx, hy + 5); ctx.lineTo(hx - 5, hy);
      ctx.closePath(); ctx.fill();
      if (dist < 2.2) {
        ctx.font = 'bold 10px "Courier Prime", monospace';
        const label = `[A/E] ${h.label}`;
        const tw = ctx.measureText(label).width + 10;
        ctx.fillStyle = 'rgba(6, 6, 9, 0.92)';
        ctx.fillRect(hx - tw / 2, hy - 23, tw, 15);
        ctx.strokeStyle = '#c7ae78'; ctx.lineWidth = 1;
        ctx.strokeRect(hx - tw / 2, hy - 23, tw, 15);
        ctx.fillStyle = '#ece5d8'; ctx.textAlign = 'center';
        ctx.fillText(label, hx, hy - 12);
      }
    }

    // 6. Darkness + lantern cones + fluttering moths
    if (pm.darkness > 0.05) {
      ctx.fillStyle = `rgba(4, 5, 10, ${pm.darkness})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.globalCompositeOperation = 'screen';
    const px = this.player.x * TILE; const py = this.player.y * TILE - 14;
    const flicker = 0.92 + Math.sin(this.time * 13) * 0.06;
    const pg = ctx.createRadialGradient(px, py, 6, px, py, 148 * flicker);
    pg.addColorStop(0, mono ? 'rgba(200,215,230,0.42)' : 'rgba(255,198,112,0.52)');
    pg.addColorStop(0.55, mono ? 'rgba(130,145,160,0.16)' : 'rgba(175,112,48,0.16)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, 148 * flicker, 0, Math.PI * 2); ctx.fill();

    for (const l of map.lights) {
      const lx = l.x * TILE; const ly = l.y * TILE; const lr = l.r * TILE * flicker;
      const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      lg.addColorStop(0, l.color); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
      if (l.moth && !mono) {
        ctx.fillStyle = 'rgba(255, 224, 150, 0.75)';
        this.moths.slice(0, 3).forEach((m, i) => {
          const mx = lx + Math.cos(this.time * m.spd + m.phase + i) * m.rad;
          const my = ly + Math.sin(this.time * m.spd * 1.3 + m.phase) * (m.rad * 0.6);
          ctx.fillRect(mx, my, 2, 2);
        });
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // 7. Rain streaks outdoors
    if (pm.rain > 0 && (this.mapId === 'garden' || this.mapId === 'varadan' || this.mapId === 'mirror')) {
      ctx.strokeStyle = mono ? 'rgba(210, 222, 232, 0.24)' : 'rgba(180, 200, 220, 0.36)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < Math.floor(this.rain.length * pm.rain); i++) {
        const r = this.rain[i];
        ctx.moveTo(r.x, r.y); ctx.lineTo(r.x - 4, r.y + r.len);
      }
      ctx.stroke();
    }

    if (this.lightningAlpha > 0) {
      ctx.fillStyle = `rgba(225, 235, 255, ${this.lightningAlpha})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (mono) {
      ctx.fillStyle = 'rgba(130, 148, 168, 0.14)';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  _drawMapProps(ctx, map, pm) {
    if (map.id === 'harrington') {
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = 'rgba(230, 220, 200, 0.28)';
      ctx.textAlign = 'center';
      ctx.fillText('STUDY', 4.5 * TILE, 1.8 * TILE);
      ctx.fillText('MASTER BED', 14 * TILE, 1.8 * TILE);
      ctx.fillText('KEVIN', 20 * TILE, 1.8 * TILE);
      ctx.fillText('KITCHEN', 4.5 * TILE, 7.9 * TILE);
      ctx.fillText('SHINY', 14 * TILE, 7.9 * TILE);
      ctx.fillText('BATH', 20 * TILE, 7.9 * TILE);

      // Subtle dried crimson smears leading toward Bathroom / Hallway after Wrath/Sloth
      if (['wrath', 'envy', 'sloth', 'greed'].includes(this.phase)) {
        ctx.fillStyle = 'rgba(128, 16, 22, 0.42)';
        [[9.3, 9.6], [9.8, 10.1]].forEach(([bx, by]) => ctx.fillRect(bx * TILE, by * TILE, 7, 4));
      }
      if (['sloth', 'greed'].includes(this.phase)) {
        ctx.fillStyle = 'rgba(128, 16, 22, 0.4)';
        [[18.2, 10.4], [19.0, 10.8], [19.5, 11.1]].forEach(([bx, by]) => ctx.fillRect(bx * TILE, by * TILE, 5, 3));
      }

      ctx.fillStyle = '#4e3524'; ctx.fillRect(3.2 * TILE, 9.6 * TILE, 2.6 * TILE, 1.5 * TILE);
      ctx.strokeStyle = '#261810'; ctx.lineWidth = 2; ctx.strokeRect(3.2 * TILE, 9.6 * TILE, 2.6 * TILE, 1.5 * TILE);
      ctx.fillStyle = '#181a20'; ctx.fillRect(4.3 * TILE, 10.1 * TILE, 14, 10);
      ctx.fillStyle = (Math.sin(this.time * 10) > 0 && pm.level === 'danger') ? '#ff3a42' : '#6be074';
      ctx.fillRect(4.3 * TILE + 3, 10.1 * TILE + 3, 8, 4);

      ctx.fillStyle = '#463020'; ctx.fillRect(3 * TILE, 2.2 * TILE, 2.2 * TILE, 1.1 * TILE);
      drawKeySymbol(ctx, 4.1 * TILE, 2.7 * TILE, 10, { color: '#c7ae78', glow: 6, damaged: false });

      ctx.fillStyle = '#5c462d'; ctx.fillRect(8.6 * TILE, 4.5 * TILE, 1.8 * TILE, 0.55 * TILE);
      ctx.fillStyle = this.phase === 'possession' || this.phase === 'greed' ? '#261318' : '#708496';
      ctx.fillRect(8.75 * TILE, 4.55 * TILE, 1.5 * TILE, 0.4 * TILE);
      if (['greed', 'mirror', 'hole', 'epilogue'].includes(this.phase)) {
        ctx.strokeStyle = '#e8f0f8'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(9.0 * TILE, 4.55 * TILE); ctx.lineTo(9.7 * TILE, 4.95 * TILE);
        ctx.moveTo(9.5 * TILE, 4.55 * TILE); ctx.lineTo(9.2 * TILE, 4.95 * TILE); ctx.stroke();
      }

      ctx.fillStyle = '#6b2830'; ctx.fillRect(12.2 * TILE, 2.6 * TILE, 2.6 * TILE, 1.8 * TILE);
      ctx.fillStyle = '#d4cbb8'; ctx.fillRect(12.3 * TILE, 2.7 * TILE, 0.7 * TILE, 1.6 * TILE);
      if (this.phase === 'wrath') { ctx.fillStyle = '#8b6342'; ctx.fillRect(10.8 * TILE, 3.0 * TILE, 12, 16); }

      ctx.fillStyle = '#4c3626'; ctx.fillRect(18.6 * TILE, 2.2 * TILE, 2.2 * TILE, 1.1 * TILE);
      ctx.fillStyle = '#eae2d0'; ctx.fillRect(19.1 * TILE, 2.4 * TILE, 18, 12);

      ctx.fillStyle = '#c4c9cc'; ctx.fillRect(18.4 * TILE, 9.8 * TILE, 2.8 * TILE, 1.5 * TILE);
      ctx.fillStyle = this.phase === 'sloth' || this.phase === 'greed' ? '#331218' : '#263a47';
      ctx.fillRect(18.6 * TILE, 10.0 * TILE, 2.4 * TILE, 1.1 * TILE);
      const rip = 6 + ((this.time * 10) % 14);
      ctx.strokeStyle = 'rgba(217, 56, 64, 0.45)';
      ctx.beginPath(); ctx.ellipse(19.8 * TILE, 10.55 * TILE, rip, rip * 0.45, 0, 0, Math.PI * 2); ctx.stroke();

      if (this.phase !== 'before' && this.phase !== 'possession') {
        ctx.strokeStyle = '#3b2c1f'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(7.8 * TILE, 14.2 * TILE); ctx.lineTo(11.4 * TILE, 13.7 * TILE); ctx.stroke();
      }
    } else if (map.id === 'garden') {
      const hx = 5.5 * TILE; const hy = 4.9 * TILE;
      ctx.fillStyle = '#070506'; ctx.beginPath(); ctx.ellipse(hx, hy, 44, 30, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4a2321'; ctx.lineWidth = 5; ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const p = (this.time * 0.4 + i * 0.33) % 1;
        ctx.strokeStyle = `rgba(190, 205, 220, ${(1 - p) * 0.30})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(hx, hy - p * 16, 30 + p * 22, 18 + p * 12, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = 'rgba(230,220,200,0.35)'; ctx.textAlign = 'center';
      ctx.fillText('BASEMENT', 19.5 * TILE, 2.2 * TILE); ctx.fillText('BACK GARDEN', 9.5 * TILE, 2.2 * TILE);
    } else if (map.id === 'varadan') {
      ctx.fillStyle = '#5a5c60'; ctx.beginPath(); ctx.arc(11.0 * TILE, 5.4 * TILE, 36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#030306'; ctx.beginPath(); ctx.arc(11.0 * TILE, 5.4 * TILE, 26, 0, Math.PI * 2); ctx.fill();
      drawKeySymbol(ctx, 14.2 * TILE, 6.2 * TILE, 28, { damaged: true, color: '#9e8b64', glow: 8 + Math.sin(this.time * 3) * 4, spin: this.time * 0.05 });
      [[3, 4.5], [2.5, 10.5], [21, 5.0], [20.5, 11.0]].forEach(([tx, ty]) => {
        ctx.fillStyle = '#33251a'; ctx.fillRect(tx * TILE - 7, ty * TILE, 14, 24);
        ctx.fillStyle = '#1b2c1d'; ctx.beginPath(); ctx.arc(tx * TILE, ty * TILE - 6, 28, 0, Math.PI * 2); ctx.fill();
      });
    } else if (map.id === 'apartment') {
      ctx.fillStyle = '#8b8884'; ctx.fillRect(6.8 * TILE, 4.3 * TILE, 2.8 * TILE, 2.1 * TILE);
      ctx.fillStyle = '#cbc6be'; ctx.fillRect(7.0 * TILE, 4.4 * TILE, 0.9 * TILE, 1.9 * TILE);
      ctx.save(); ctx.translate(10.5 * TILE, 6.2 * TILE); ctx.rotate(this.time * 1.4);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-48, -4, 96, 8); ctx.fillRect(-4, -48, 8, 96); ctx.restore();
      ctx.fillStyle = '#473322'; ctx.fillRect(11.6 * TILE, 3.1 * TILE, 2.1 * TILE, 0.7 * TILE);
      [0, 1, 2].forEach((i) => { ctx.fillStyle = '#3f613b'; ctx.fillRect(11.9 * TILE + i * 18, 3.1 * TILE - 6, 8, 8); });
      ctx.fillStyle = '#708496'; ctx.fillRect(15.2 * TILE, 3.5 * TILE, 14, 34);
    } else if (map.id === 'mirror') {
      ctx.fillStyle = '#474f57'; ctx.fillRect(10.3 * TILE, 4.2 * TILE, 14, 48);
      ctx.fillStyle = '#5c6670'; ctx.beginPath(); ctx.arc(10.5 * TILE, 3.6 * TILE, 40, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#090b10'; ctx.fillRect(15.4 * TILE, 5.2 * TILE, 44, 128);
      ctx.strokeStyle = '#9aa8b8'; ctx.lineWidth = 3; ctx.strokeRect(15.4 * TILE, 5.2 * TILE, 44, 128);
      const a = 0.4 + 0.3 * Math.sin(this.time * 2.5);
      ctx.fillStyle = `rgba(220, 232, 244, ${a})`;
      for (let i = 0; i < 6; i++) ctx.fillRect(15.8 * TILE + (i * 5) % 24, 6.2 * TILE + i * 18, 2, 2);
    }
  }
}
