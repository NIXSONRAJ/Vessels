// VESSELS — 16-Bit Top-Down Tile-Based RPG Open World Engine
// Five interconnected maps faithfully recreating every location in the novella:
//   1. harrington (Main Floor: Hallway w/ Mirror, Kitchen, Study, Master Bed, Guest 1, Guest 2, Bathroom)
//   2. garden     (Flooded Back Garden w/ the 6-ft Hole & Basement Stairs + Concrete Cellar)
//   3. varadan    (Varadan Estate: Tamarind Trees, Crumbling Hall, Circular Well, Damaged Symbol)
//   4. apartment  (Nick's Apartment: Floor Mattress, Ceiling Fan, Door Mirror, Bookshelf & 3 Plants)
//   5. mirror     (Desaturated Mirror World: Unbroken Tamarind Tree, Twin House, The Devil's Den Door)

import { drawCharacterSprite, drawKeySymbol } from './sprites.js';

const TILE = 32;
const MAP_W = 24;
const MAP_H = 15;

// Tile codes:
// 0 = void/outer dark, 1 = wood floor, 2 = tile floor (kitchen/bath), 3 = stone/concrete,
// 4 = grass/mud, 5 = flood water, 6 = wall, 7 = ruined wall, 8 = door/open threshold,
// 9 = stair/transition, 10 = cracked dirt near hole, 11 = mirror world street, 12 = carpet
const PHASE_META = {
  before:     { label: 'Before Dark · Dusk',    geok2: '0.3 mG', level: 'ok',     rain: 0.0, darkness: 0.25, mono: false },
  possession: { label: '11:15 PM · Possession', geok2: '2.8 mG', level: 'warn',   rain: 0.4, darkness: 0.62, mono: false },
  storm:      { label: '11:30 PM · Cyclone',    geok2: '4.9 mG', level: 'warn',   rain: 1.0, darkness: 0.68, mono: false },
  wrath:      { label: '12:31 AM · Wrath',      geok2: '5.8 mG', level: 'danger', rain: 1.0, darkness: 0.72, mono: false },
  envy:       { label: '02:43 AM · Envy',       geok2: '6.4 mG', level: 'danger', rain: 0.9, darkness: 0.75, mono: false },
  sloth:      { label: '03:22 AM · Sloth',      geok2: '6.9 mG', level: 'danger', rain: 0.85,darkness: 0.76, mono: false },
  greed:      { label: '04:34 AM · Greed/Lust', geok2: '7.2+ mG',level: 'danger', rain: 0.8, darkness: 0.78, mono: false },
  mirror:     { label: '04:58 AM · Mirror',     geok2: '7.2+ mG',level: 'danger', rain: 0.3, darkness: 0.42, mono: true  },
  hole:       { label: '06:01 AM · The Hole',   geok2: '0.0 mG', level: 'ok',     rain: 0.45,darkness: 0.32, mono: false },
  epilogue:   { label: 'Epilogue · Tuesday AM', geok2: '0.0 mG', level: 'ok',     rain: 0.08,darkness: 0.16, mono: false },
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
  // Top rooms: Study (1..7,1..5), Hallway top (8..10,1..13), Master Bed (11..16,1..5), Guest 2/Kevin (17..22,1..5)
  fillRect(g, 1, 1, 7, 5, 1);
  fillRect(g, 8, 1, 3, 13, 1); // Central Hallway
  fillRect(g, 11, 1, 6, 5, 12); // Master bedroom carpet
  fillRect(g, 17, 1, 6, 5, 1);  // Guest 2 (Kevin)

  // Bottom rooms: Kitchen (1..7,7..13), Guest 1/Shiny (11..16,7..13), Bathroom (17..22,7..13)
  fillRect(g, 1, 7, 7, 7, 2);   // Kitchen tile
  fillRect(g, 11, 7, 6, 7, 1);  // Guest 1 (Shiny)
  fillRect(g, 17, 7, 6, 7, 2);  // Bathroom tile

  // Internal doorway walls carved open
  g[3][7] = 8; g[3][8] = 8; // Study <-> Hallway
  g[3][10] = 8; g[3][11] = 8; // Hallway <-> Master
  g[3][16] = 8; g[3][17] = 8; // Master <-> Kevin
  g[10][7] = 8; g[10][8] = 8; // Kitchen <-> Hallway
  g[10][10] = 8; g[10][11] = 8; // Hallway <-> Shiny
  g[10][16] = 8; g[10][17] = 8; // Shiny <-> Bathroom
  g[6][20] = 8; // Master/Kevin hall connector for easy exploration!
  g[6][4] = 8; // Study <-> Kitchen shortcut
  // Front door (bottom hallway, blocked by tamarind tree during storm!)
  g[14][9] = 9;
  // Back door (top hallway -> Garden & Basement)
  g[0][9] = 9;
  return g;
}

function buildGardenGrid() {
  const g = makeEmptyGrid(4);
  // Outer crumbling walls
  fillRect(g, 0, 0, MAP_W, 1, 7);
  fillRect(g, 0, MAP_H - 1, MAP_W, 1, 7);
  fillRect(g, 0, 0, 1, MAP_H, 7);
  fillRect(g, MAP_W - 1, 0, 1, MAP_H, 7);
  // Flood water patches in garden (left & center)
  fillRect(g, 1, 3, 14, 10, 5);
  fillRect(g, 3, 2, 10, 12, 4);
  fillRect(g, 2, 9, 10, 4, 5);
  // Soft fed earth around The Hole (upper-left corner of garden)
  fillRect(g, 3, 3, 5, 4, 10);
  // Stone porch steps returning to Harrington house
  fillRect(g, 8, 12, 3, 2, 3);
  g[14][9] = 9;
  // Right section: Concrete Basement Cellar
  fillRect(g, 15, 1, 1, 13, 6);
  fillRect(g, 16, 1, 7, 13, 3);
  g[7][15] = 8; // Basement stair doorway
  return g;
}

function buildVaradanGrid() {
  const g = makeEmptyGrid(4);
  fillRect(g, 0, 0, MAP_W, 1, 7);
  fillRect(g, 0, MAP_H - 1, MAP_W, 1, 7);
  // Estate stone footprint
  fillRect(g, 4, 2, 16, 11, 7);
  fillRect(g, 5, 3, 14, 9, 3);
  // Broken floor hall corridor
  fillRect(g, 6, 4, 12, 7, 2);
  // Entrance south
  g[12][11] = 8; g[12][12] = 8;
  g[13][11] = 3; g[13][12] = 3;
  // Rear Utility Room housing the Well & Symbol
  fillRect(g, 8, 3, 8, 5, 3);
  return g;
}

function buildApartmentGrid() {
  const g = makeEmptyGrid(0);
  fillRect(g, 5, 2, 14, 11, 6);
  fillRect(g, 6, 3, 12, 9, 1);
  // Bathroom alcove
  fillRect(g, 14, 3, 4, 4, 2);
  g[6][14] = 8;
  g[11][11] = 9; // Exit door back to Harrington
  return g;
}

function buildMirrorGrid() {
  const g = makeEmptyGrid(11);
  // Silent desaturated twin neighborhood street
  fillRect(g, 0, 6, MAP_W, 4, 3); // asphalt lane
  fillRect(g, 1, 1, 9, 4, 7);   // mirror-twin house facade
  fillRect(g, 2, 2, 7, 3, 11);
  g[4][5] = 8;
  fillRect(g, 16, 2, 6, 11, 0); // void behind Devil's Den
  fillRect(g, 15, 5, 2, 5, 11);
  return g;
}

const MAPS = {
  harrington: {
    id: 'harrington',
    title: 'Harrington House',
    desc: 'Trapped during the cyclone. The front door is jammed by the fallen tamarind tree. Explore the hallway mirror, kitchen Geo-K2 table, Nick’s study, master bedroom, Kevin’s desk, and the bathroom.',
    grid: buildHarringtonGrid(),
    spawn: { x: 9.5, y: 8.5 },
    lights: [
      { x: 4, y: 10, r: 4.5, color: 'rgba(240, 178, 86, 0.25)' }, // Kitchen lantern
      { x: 4, y: 3, r: 3.4, color: 'rgba(224, 165, 82, 0.18)' },  // Study lamp
      { x: 9.5, y: 6.5, r: 2.8, color: 'rgba(217, 56, 64, 0.14)' }, // Mirror faint glow
      { x: 19.5, y: 3, r: 3.0, color: 'rgba(235, 185, 100, 0.18)' }, // Kevin desk
    ],
    hotspots: [
      {
        id: 'mirror', x: 9.5, y: 5.5, label: 'Hallway Mirror', chId: 12, speaker: 'shiny', expr: 'possessed',
        time: '11:15 PM',
        text: 'In the darkness of the glass: a shape with a goat’s face, approximate and ancient. One drop of blood. The door was open. And it came through.',
      },
      {
        id: 'geok2', x: 4.5, y: 10.2, label: 'Kitchen Table · Geo-K2', chId: 14, speaker: 'max', expr: 'tense',
        time: '11:50 PM',
        text: 'Max set the Geo-K2 on the table. 4.9 milligauss in a residential house whose baseline never rose past 0.5. "It’s a literal key for a literal door. And you opened it."',
      },
      {
        id: 'study', x: 4.0, y: 2.6, label: 'Nick’s Study · The Symbol', chId: 9, speaker: 'nick', expr: 'tense',
        time: '10:47 PM',
        text: 'Nick held the completed symbol up to the study mirror to check the lateral reversal. At 10:47 PM, the reflection stopped lagging and the room went cold.',
      },
      {
        id: 'frontdoor', x: 9.5, y: 13.3, label: 'Front Door · Tamarind Tree', chId: 13, speaker: 'max', expr: 'shock',
        time: '11:30 PM',
        text: 'The front door opens two inches — no further. An enormous arm-thick branch of the ancient tamarind tree is wedged against the frame with the weight of the cyclone behind it.',
      },
      {
        id: 'master', x: 13.8, y: 3.2, label: 'Master Bedroom · Chair Wedge', chId: 16, speaker: 'jane', expr: 'tense',
        time: '12:59 AM',
        text: 'Everyone looked at Jane. Kevin wedged a chair beneath the handle — the wrong assumption, locking the grieving exorcist inside while the real vessel made tea.',
      },
      {
        id: 'kevin_desk', x: 19.8, y: 2.6, label: 'Kevin’s Desk · Four Words', chId: 19, speaker: 'kevin', expr: 'hollow',
        time: '3:36 AM',
        text: 'Slumped quiet at the desk beside Max’s notebooks. In Kevin’s careful handwriting, four words on the final line: "Nick. It’s. Shiny. Tell."',
      },
      {
        id: 'bathtub', x: 19.8, y: 10.6, label: 'Bathroom · Still Water', chId: 18, speaker: 'cath', expr: 'shock',
        time: '4:01 AM',
        text: 'Cath sat eleven minutes beside Kevin’s body, knowing and waiting. Eight feet from the kitchen door, the bathroom tub held cold dark water reflecting faint crimson ripples.',
      },
      {
        id: 'ethan_spot', x: 9.5, y: 9.2, label: 'Hallway Blanket · Ethan', chId: 16, speaker: 'ethan', expr: 'shock',
        time: '12:55 AM',
        text: 'A steel breadknife lies cold on the hallway floorboards beneath a linen blanket. Before he died, Ethan tried to tell them: "Jane—"',
      },
    ],
    exits: [
      { x: 9, y: 0, w: 2, h: 1, to: 'garden', spawnX: 9.5, spawnY: 12.2, label: 'Back Door → Garden & Basement' },
      { x: 9, y: 14, w: 2, h: 1, to: 'varadan', spawnX: 11.5, spawnY: 12.2, label: 'Drive Out → Varadan Estate' },
    ],
    npcs: (phase) => {
      const list = [];
      if (phase === 'before') {
        list.push(
          { id: 'shiny', x: 13.5, y: 9.8, dir: 'down', possessed: false },
          { id: 'jane', x: 13.5, y: 3.5, dir: 'left' },
          { id: 'max', x: 4.5, y: 9.2, dir: 'down' },
          { id: 'kevin', x: 19.5, y: 3.5, dir: 'down' },
          { id: 'ethan', x: 6.2, y: 11.0, dir: 'left' },
          { id: 'cath', x: 3.0, y: 11.2, dir: 'right' },
        );
      } else if (phase === 'possession') {
        list.push(
          { id: 'shiny', x: 9.5, y: 4.8, dir: 'up', possessed: true },
          { id: 'demon', x: 9.5, y: 3.6, dir: 'down', ghost: true },
          { id: 'max', x: 4.5, y: 9.2, dir: 'down' },
          { id: 'jane', x: 13.2, y: 3.8, dir: 'left' },
        );
      } else if (phase === 'storm') {
        list.push(
          { id: 'shiny', x: 5.5, y: 9.6, dir: 'left', possessed: true },
          { id: 'max', x: 4.5, y: 8.8, dir: 'down' },
          { id: 'jane', x: 7.0, y: 8.4, dir: 'left' },
          { id: 'kevin', x: 3.2, y: 9.8, dir: 'right' },
          { id: 'ethan', x: 4.5, y: 11.6, dir: 'up' },
          { id: 'cath', x: 6.1, y: 11.5, dir: 'up' },
        );
      } else if (phase === 'wrath') {
        list.push(
          { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true, bloodPool: true },
          { id: 'jane', x: 13.8, y: 3.4, dir: 'down' },
          { id: 'shiny', x: 5.2, y: 10.6, dir: 'right', possessed: true },
          { id: 'kevin', x: 6.0, y: 9.6, dir: 'left' },
        );
      } else if (phase === 'envy') {
        list.push(
          { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
          { id: 'shiny', x: 3.0, y: 9.5, dir: 'down', possessed: true },
          { id: 'jane', x: 13.8, y: 3.4, dir: 'down' },
          { id: 'kevin', x: 18.8, y: 3.6, dir: 'right' },
        );
      } else if (phase === 'sloth') {
        list.push(
          { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
          { id: 'kevin', x: 19.8, y: 3.2, collapsed: true },
          { id: 'cath', x: 19.8, y: 10.6, collapsed: true, bloodPool: true },
          { id: 'shiny', x: 9.5, y: 6.8, dir: 'down', possessed: true },
        );
      } else if (phase === 'greed') {
        list.push(
          { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
          { id: 'jane', x: 9.5, y: 6.1, collapsed: true, bloodPool: true },
          { id: 'kevin', x: 19.8, y: 3.2, collapsed: true },
          { id: 'cath', x: 19.8, y: 10.6, collapsed: true, bloodPool: true },
          { id: 'shiny', x: 4.5, y: 10.6, dir: 'up', possessed: true },
        );
      } else if (phase === 'hole' || phase === 'epilogue') {
        list.push(
          { id: 'ethan', x: 9.5, y: 9.5, collapsed: true, blanket: true },
          { id: 'jane', x: 9.5, y: 6.1, collapsed: true },
        );
      }
      return list;
    },
  },
  garden: {
    id: 'garden',
    title: 'Garden & Basement',
    desc: 'The cyclone-flooded back garden where the six-foot Hole sits soft and steaming in the corner — connected directly to Max’s concrete basement cellar.',
    grid: buildGardenGrid(),
    spawn: { x: 9.5, y: 11.5 },
    lights: [
      { x: 5.5, y: 4.5, r: 3.2, color: 'rgba(130, 150, 175, 0.2)' }, // Hole mist glow
      { x: 19.5, y: 5.5, r: 3.8, color: 'rgba(224, 165, 82, 0.22)' }, // Basement lamp
    ],
    hotspots: [
      {
        id: 'hole', x: 5.5, y: 4.8, label: 'The Hole (6 ft wide)', chId: 23, speaker: 'shiny', expr: 'grief',
        time: '6:01 AM',
        text: 'Dark, wet-fed, perpetually soft earth. Every night from below it comes the low, exhausted crying of someone who made the most irreversible choice of her life. "She jumped. The earth closed above her."',
      },
      {
        id: 'basement_body', x: 19.5, y: 5.8, label: 'Basement Floor · Max’s Lamp', chId: 17, speaker: 'max', expr: 'hollow',
        time: '2:43 AM',
        text: 'Overturned lamp on damp concrete. "Papa, it’s not your fault" playing from nothing in the quiet dark. Max Harrington died in his own basement at 2:43 AM.',
      },
      {
        id: 'flood', x: 10.5, y: 8.2, label: 'Rising Cyclone Floodwater', chId: 13, speaker: 'kevin', expr: 'tense',
        time: '11:34 PM',
        text: 'Moving water dark with suspended soil, already lapping at the back stone steps. No exit out. No sunrise yet.',
      },
    ],
    exits: [
      { x: 9, y: 14, w: 2, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 1.5, label: 'Back Door → Harrington House' },
    ],
    npcs: (phase) => {
      const list = [];
      if (phase === 'envy' || phase === 'sloth' || phase === 'greed') {
        list.push({ id: 'max', x: 19.5, y: 6.2, collapsed: true, bloodPool: true });
      }
      if (phase === 'hole') {
        list.push(
          { id: 'nick', x: 4.3, y: 5.2, dir: 'right' },
          { id: 'shiny', x: 6.7, y: 5.2, dir: 'left' },
        );
      }
      return list;
    },
  },
  varadan: {
    id: 'varadan',
    title: 'Varadan Estate',
    desc: 'Forty minutes outside the city. Towering ancient tamarind trees, crumbling colonial walls, the circular abyssal well, and the four-foot damaged stone symbol.',
    grid: buildVaradanGrid(),
    spawn: { x: 11.5, y: 11.5 },
    lights: [
      { x: 11.5, y: 5.5, r: 4.8, color: 'rgba(205, 195, 170, 0.16)' }, // Sun column
      { x: 14.5, y: 6.5, r: 2.0, color: 'rgba(217, 56, 64, 0.25)' }, // Geo-K2 spike
    ],
    hotspots: [
      {
        id: 'well', x: 11.0, y: 5.5, label: 'The Ruined Well (7.2+ mG)', chId: 8, speaker: 'max', expr: 'shock',
        time: 'Afternoon',
        text: 'The darkness in the well was not the absence of light — it was aware. The Geo-K2 maxed out its 7.2 ceiling. Then the EVP recorder caught a child’s voice: a name.',
      },
      {
        id: 'symbol', x: 14.2, y: 6.2, label: 'Damaged Stone Symbol (4 ft)', chId: 8, speaker: 'shiny', expr: 'tense',
        time: 'Afternoon',
        text: 'Struck repeatedly with focused intent. Only a third survived: arcs, angles, and a central fulcrum. "Photograph it," she said. "We believe it’s a key."',
      },
      {
        id: 'tamarind_estate', x: 3.0, y: 6.5, label: 'Ancient Tamarind Tree', chId: 8, speaker: 'ethan', expr: 'tense',
        time: 'Afternoon',
        text: '"By the edge of a ruined well, a demon haunts the tamarind tree." Ethan looked up at the enormous branches and said nothing, which was unusual.',
      },
    ],
    exits: [
      { x: 11, y: 12, w: 2, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 12.6, label: 'SUV Road → Harrington House' },
    ],
    npcs: () => [
      { id: 'shiny', x: 13.0, y: 7.4, dir: 'up' },
      { id: 'max', x: 9.6, y: 5.8, dir: 'right', lantern: true },
      { id: 'jane', x: 11.5, y: 9.5, dir: 'down' },
      { id: 'ethan', x: 7.8, y: 8.2, dir: 'right' },
      { id: 'cath', x: 15.2, y: 8.8, dir: 'left' },
    ],
  },
  apartment: {
    id: 'apartment',
    title: "Nick's Apartment",
    desc: '5:09 AM. Bare floor mattress, rotating ceiling fan, bookshelf with three neglected plants, and the full-length door mirror where he found the black hair.',
    grid: buildApartmentGrid(),
    spawn: { x: 10.5, y: 8.5 },
    lights: [
      { x: 10.5, y: 6.0, r: 4.5, color: 'rgba(155, 175, 200, 0.16)' }, // Pre-dawn grey
    ],
    hotspots: [
      {
        id: 'mattress', x: 8.2, y: 5.2, label: 'Bare Mattress · Sleep Paralysis', chId: 5, speaker: 'nick', expr: 'tense',
        time: '5:09 AM',
        text: 'The cold came from inside the room’s geometry. It stopped at the foot of the mattress wearing Nick’s face — hollow wells behind the eyes. "You can’t do anything to me. Let’s see who runs."',
      },
      {
        id: 'bookshelf', x: 12.6, y: 4.2, label: 'Bookshelf & Three Plants', chId: 5, speaker: 'nick', expr: 'normal',
        time: '5:09 AM',
        text: 'From the corner by the research folders and three forgotten plants came a sound between a footstep and a settling creak.',
      },
      {
        id: 'apt_mirror', x: 15.8, y: 4.8, label: 'Full-Length Door Mirror', chId: 5, speaker: 'nick', expr: 'normal',
        time: '4:57 AM',
        text: 'Every morning he lit a cigarette before the glass: "You are still here. You are still this." Caught in his zipper teeth, a single impossibly long strand of fine black hair.',
      },
    ],
    exits: [
      { x: 11, y: 11, w: 2, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 12.5, label: 'Front Door → Harrington House' },
    ],
    npcs: () => [
      { id: 'nick', x: 12.8, y: 5.2, dir: 'left', possessed: true }, // His doppelganger!
    ],
  },
  mirror: {
    id: 'mirror',
    title: 'The Mirror World',
    desc: 'A desaturated grey duplicate of the entire neighbourhood. Here the fallen tamarind tree still stands unbroken — and down the fog lane waits the Devil’s Den.',
    grid: buildMirrorGrid(),
    spawn: { x: 5.5, y: 7.5 },
    lights: [
      { x: 16.5, y: 7.2, r: 5.0, color: 'rgba(210, 224, 240, 0.25)' }, // Silver void doorway
    ],
    hotspots: [
      {
        id: 'devils_door', x: 16.0, y: 7.2, label: "The Devil's Den Door", chId: 21, speaker: 'devil', expr: 'devil',
        time: '4:58 AM',
        text: 'The oldest presence in the mirror world’s deepest geography. "You are offering something you do not know how to give." "I know. I’m offering it because it’s all I have." "Good."',
      },
      {
        id: 'mirror_tree', x: 10.5, y: 4.8, label: 'Unbroken Tamarind Tree', chId: 21, speaker: 'nick', expr: 'normal',
        time: '5:12 AM',
        text: 'In the living world it crushed the SUV and sealed them inside. In the Mirror World, it still stood tall and intact, leaves still in air without wind.',
      },
      {
        id: 'twin_house', x: 5.5, y: 4.8, label: 'Reflected Harrington House', chId: 21, speaker: 'nick', expr: 'tense',
        time: '5:02 AM',
        text: 'Every building preserved, every vitality stripped. Step back through the threshold glass to return with the Devil at 5:41 AM.',
      },
    ],
    exits: [
      { x: 4, y: 4, w: 3, h: 1, to: 'harrington', spawnX: 9.5, spawnY: 6.2, label: 'Return Glass → Harrington Hallway' },
    ],
    npcs: () => [
      { id: 'devil', x: 17.5, y: 7.2, dir: 'left' },
    ],
  },
};

export class WorldEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = callbacks;
    this.mapId = 'harrington';
    this.phase = 'storm';
    this.playerChar = 'nick';
    this.player = { x: 9.5, y: 8.5, dir: 'down', frame: 0, walkTimer: 0 };
    this.target = null; // click-to-walk target
    this.keys = new Set();
    this.active = false;
    this.rafId = null;
    this.lastTs = 0;
    this.time = 0;
    this.rain = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      speed: 220 + Math.random() * 140,
      len: 8 + Math.random() * 10,
    }));
    this.lightningAlpha = 0;
    this.nextLightning = 4 + Math.random() * 7;
    this.activeHotspot = null;

    this._bindEvents();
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
      }
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      const rect = this.canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * (MAP_W * TILE);
      const py = ((e.clientY - rect.top) / rect.height) * (MAP_H * TILE);
      const tx = px / TILE;
      const ty = py / TILE;
      // Check if clicking near a hotspot directly
      const map = MAPS[this.mapId];
      const clickedHotspot = map.hotspots.find((h) => Math.hypot(h.x - tx, h.y - ty) < 1.15);
      if (clickedHotspot && Math.hypot(this.player.x - clickedHotspot.x, this.player.y - clickedHotspot.y) < 2.2) {
        this._openHotspot(clickedHotspot);
        return;
      }
      this.target = { x: tx, y: ty, hotspot: clickedHotspot || null };
      this.canvas.focus({ preventScroll: true });
    });
  }

  setDirInput(dir, pressed) {
    const map = { up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright' };
    if (pressed) {
      this.keys.add(map[dir]);
      this.target = null;
    } else {
      this.keys.delete(map[dir]);
    }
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
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  loadMap(mapId, spawnX, spawnY) {
    if (!MAPS[mapId]) return;
    const prevMap = this.mapId;
    this.mapId = mapId;
    const m = MAPS[mapId];
    this.player.x = spawnX ?? m.spawn.x;
    this.player.y = spawnY ?? m.spawn.y;
    this.target = null;
    if (mapId === 'mirror' && this.phase !== 'mirror') {
      this._prevPhase = this.phase;
      this.phase = 'mirror';
      this.cb.onAutoPhase?.('mirror');
    } else if (prevMap === 'mirror' && mapId !== 'mirror' && this.phase === 'mirror') {
      this.phase = this._prevPhase || 'storm';
      this.cb.onAutoPhase?.(this.phase);
    }
    this._emitMapState();
  }

  setPhase(phase) {
    if (PHASE_META[phase]) {
      this.phase = phase;
      this._emitMapState();
    }
  }

  setPlayerChar(charId) {
    this.playerChar = charId;
  }

  walkToHotspot(hotspotId) {
    const map = MAPS[this.mapId];
    const h = map.hotspots.find((item) => item.id === hotspotId);
    if (!h) return;
    this.target = { x: h.x, y: h.y + 0.7, hotspot: h };
    // Immediate highlight if close
    if (Math.hypot(this.player.x - h.x, this.player.y - h.y) < 1.8) {
      this._openHotspot(h);
    }
  }

  interactNearest() {
    const map = MAPS[this.mapId];
    let best = null;
    let bestDist = 2.1;
    for (const h of map.hotspots) {
      const d = Math.hypot(this.player.x - h.x, this.player.y - h.y);
      if (d < bestDist) {
        best = h;
        bestDist = d;
      }
    }
    if (best) {
      this._openHotspot(best);
      return true;
    }
    // Check exits too
    for (const ex of map.exits) {
      const cx = ex.x + ex.w * 0.5;
      const cy = ex.y + ex.h * 0.5;
      if (Math.hypot(this.player.x - cx, this.player.y - cy) < 1.8) {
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

  _isWalkable(tx, ty) {
    const c = Math.floor(tx);
    const r = Math.floor(ty);
    if (c < 0 || c >= MAP_W || r < 0 || r >= MAP_H) return false;
    const t = MAPS[this.mapId].grid[r][c];
    return ![0, 5, 6, 7].includes(t);
  }

  update(dt) {
    this.time += dt;
    const pm = PHASE_META[this.phase] || PHASE_META.storm;

    // Movement vector
    let dx = 0;
    let dy = 0;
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
      } else {
        dx = vx / dist;
        dy = vy / dist;
      }
    }

    const speed = 4.3;
    if (dx !== 0 || dy !== 0) {
      const mag = Math.hypot(dx, dy);
      dx /= mag; dy /= mag;
      const nx = this.player.x + dx * speed * dt;
      const ny = this.player.y + dy * speed * dt;
      if (this._isWalkable(nx, this.player.y)) this.player.x = nx;
      if (this._isWalkable(this.player.x, ny)) this.player.y = ny;

      if (Math.abs(dx) > Math.abs(dy)) this.player.dir = dx < 0 ? 'left' : 'right';
      else this.player.dir = dy < 0 ? 'up' : 'down';

      this.player.walkTimer += dt * 7;
      this.player.frame = Math.floor(this.player.walkTimer) % 2 === 0 ? 1 : 2;
    } else {
      this.player.frame = 0;
    }

    // Exit transitions when stepping onto transition tile
    const map = MAPS[this.mapId];
    for (const ex of map.exits) {
      if (this.player.x >= ex.x && this.player.x <= ex.x + ex.w && this.player.y >= ex.y && this.player.y <= ex.y + ex.h) {
        if (Math.hypot(dx, dy) > 0.1) {
          this.loadMap(ex.to, ex.spawnX, ex.spawnY);
          break;
        }
      }
    }

    // Rain particles
    if (pm.rain > 0) {
      for (const r of this.rain) {
        r.x -= r.speed * 0.28 * dt;
        r.y += r.speed * dt;
        if (r.y > MAP_H * TILE) {
          r.y = -12;
          r.x = Math.random() * (MAP_W * TILE + 100);
        }
        if (r.x < -20) r.x = MAP_W * TILE + 20;
      }
    }

    // Periodic lightning flash during cyclone phases
    if (pm.rain >= 0.7) {
      this.nextLightning -= dt;
      if (this.nextLightning <= 0) {
        this.lightningAlpha = 0.55;
        this.nextLightning = 5 + Math.random() * 9;
      }
    }
    this.lightningAlpha = Math.max(0, this.lightningAlpha - dt * 1.9);
  }

  render() {
    const ctx = this.ctx;
    const W = this.canvas.width;   // 768 = 24 * 32
    const H = this.canvas.height;  // 480 = 15 * 32
    const map = MAPS[this.mapId];
    const pm = PHASE_META[this.phase] || PHASE_META.storm;
    const mono = pm.mono || this.mapId === 'mirror';

    ctx.imageSmoothingEnabled = false;
    ctx.save();

    ctx.fillStyle = mono ? '#0a0d11' : '#050507';
    ctx.fillRect(0, 0, W, H);

    // 1. Tile floor & wall rendering (16-bit textures)
    for (let r = 0; r < MAP_H; r++) {
      for (let c = 0; c < MAP_W; c++) {
        const t = map.grid[r][c];
        const x = c * TILE;
        const y = r * TILE;
        const checker = (r + c) % 2 === 0;
        switch (t) {
          case 1: // Wood floorboards
            ctx.fillStyle = checker ? '#3a2b20' : '#35271d';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#291e16';
            ctx.fillRect(x, y + 7, TILE, 1);
            ctx.fillRect(x, y + 15, TILE, 1);
            ctx.fillRect(x, y + 23, TILE, 1);
            ctx.fillRect(x + ((r * 9) % 24), y, 1, 8);
            break;
          case 2: // Kitchen / Bathroom tile
            ctx.fillStyle = this.mapId === 'harrington' && c >= 17 ? (checker ? '#4b555a' : '#40484d') : (checker ? '#3b3936' : '#312f2c');
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(x, y + TILE - 1, TILE, 1);
            ctx.fillRect(x + TILE - 1, y, 1, TILE);
            break;
          case 3: // Concrete / stone / asphalt
            ctx.fillStyle = checker ? '#2f3236' : '#2b2d31';
            ctx.fillRect(x, y, TILE, TILE);
            if ((r * 7 + c * 13) % 5 === 0) {
              ctx.fillStyle = '#3d4147';
              ctx.fillRect(x + 6, y + 10, 4, 2);
            }
            break;
          case 4: // Wet grass/mud
            ctx.fillStyle = checker ? '#1f2b22' : '#1b261e';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#293a2b';
            if ((r + c * 3) % 2 === 0) ctx.fillRect(x + 8, y + 12, 3, 2);
            break;
          case 5: { // Animated cyclone floodwater
            const wave = Math.sin(this.time * 2.5 + c * 0.8 + r * 0.5) * 3;
            ctx.fillStyle = '#101d28';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#1f3649';
            ctx.fillRect(x + 4 + wave, y + 8, 12, 2);
            ctx.fillRect(x + 14 - wave, y + 22, 10, 2);
            break;
          }
          case 6: // Solid plaster house wall
            ctx.fillStyle = '#191a20';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#2a2c35';
            ctx.fillRect(x, y, TILE, 8);
            ctx.fillStyle = '#111216';
            ctx.fillRect(x, y + TILE - 4, TILE, 4);
            break;
          case 7: // Ruined brick/stone wall
            ctx.fillStyle = '#222124';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#383436';
            ctx.fillRect(x + 2, y + 2, 12, 10);
            ctx.fillRect(x + 16, y + 4, 14, 10);
            ctx.fillRect(x + 4, y + 16, 20, 12);
            break;
          case 8: // Doorway threshold
            ctx.fillStyle = '#4f3a29';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#73563e';
            ctx.fillRect(x + 2, y + 13, TILE - 4, 6);
            break;
          case 9: // Transition exit (glowing threshold arrow)
            ctx.fillStyle = '#38291d';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = `rgba(199, 174, 120, ${0.4 + 0.25 * Math.sin(this.time * 4)})`;
            ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
            break;
          case 10: // Soft fed dark soil around Hole
            ctx.fillStyle = '#1e1614';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = '#2b1b18';
            ctx.fillRect(x + 4, y + 6, 6, 4);
            ctx.fillRect(x + 18, y + 20, 8, 4);
            break;
          case 11: // Mirror world fog tiles
            ctx.fillStyle = checker ? '#363c42' : '#30363c';
            ctx.fillRect(x, y, TILE, TILE);
            break;
          case 12: // Master bedroom rug/carpet
            ctx.fillStyle = checker ? '#382125' : '#331d21';
            ctx.fillRect(x, y, TILE, TILE);
            break;
          default:
            break;
        }
      }
    }

    // 2. Map-specific handcrafted pixel-art props & landmarks
    this._drawMapProps(ctx, map, pm);

    // 3. Y-sorted Characters (Player + NPCs)
    const entities = [];
    for (const npc of map.npcs(this.phase)) {
      entities.push({
        y: npc.y * TILE,
        draw: () => drawCharacterSprite(ctx, npc.id, npc.x * TILE, npc.y * TILE, {
          scale: 1.75, dir: npc.dir || 'down', time: this.time,
          possessed: npc.possessed, collapsed: npc.collapsed, blanket: npc.blanket,
          bloodPool: npc.bloodPool, lantern: npc.lantern,
        }),
      });
    }
    entities.push({
      y: this.player.y * TILE,
      draw: () => drawCharacterSprite(ctx, this.playerChar, this.player.x * TILE, this.player.y * TILE, {
        scale: 1.8, dir: this.player.dir, frame: this.player.frame, time: this.time,
        lantern: pm.darkness > 0.45 && this.mapId !== 'mirror',
        smoking: this.playerChar === 'nick',
      }),
    });
    entities.sort((a, b) => a.y - b.y);
    entities.forEach((e) => e.draw());

    // 4. Hotspot diamond markers (floating diegetic RPG indicators)
    for (const h of map.hotspots) {
      const dist = Math.hypot(this.player.x - h.x, this.player.y - h.y);
      const bob = Math.sin(this.time * 4 + h.x) * 3;
      const hx = h.x * TILE;
      const hy = h.y * TILE - 22 + bob;
      ctx.fillStyle = dist < 2.1 ? '#d93840' : '#c7ae78';
      ctx.beginPath();
      ctx.moveTo(hx, hy - 5);
      ctx.lineTo(hx + 5, hy);
      ctx.lineTo(hx, hy + 5);
      ctx.lineTo(hx - 5, hy);
      ctx.closePath();
      ctx.fill();
      if (dist < 2.1) {
        ctx.font = 'bold 10px "Courier Prime", monospace';
        const label = `[E] ${h.label}`;
        const tw = ctx.measureText(label).width + 10;
        ctx.fillStyle = 'rgba(6, 6, 9, 0.9)';
        ctx.fillRect(hx - tw / 2, hy - 23, tw, 15);
        ctx.strokeStyle = '#c7ae78';
        ctx.lineWidth = 1;
        ctx.strokeRect(hx - tw / 2, hy - 23, tw, 15);
        ctx.fillStyle = '#ece5d8';
        ctx.textAlign = 'center';
        ctx.fillText(label, hx, hy - 12);
      }
    }

    // 5. Darkness & Dynamic Lantern Lighting Overlay
    if (pm.darkness > 0.05) {
      ctx.fillStyle = `rgba(4, 5, 10, ${pm.darkness})`;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.globalCompositeOperation = 'screen';
    // Player lantern cone
    const px = this.player.x * TILE;
    const py = this.player.y * TILE - 14;
    const flicker = 0.92 + Math.sin(this.time * 13) * 0.06;
    const pg = ctx.createRadialGradient(px, py, 6, px, py, 145 * flicker);
    pg.addColorStop(0, mono ? 'rgba(200,215,230,0.42)' : 'rgba(255,198,112,0.5)');
    pg.addColorStop(0.55, mono ? 'rgba(130,145,160,0.16)' : 'rgba(175,112,48,0.16)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(px, py, 145 * flicker, 0, Math.PI * 2);
    ctx.fill();

    // Map ambient lights
    for (const l of map.lights) {
      const lx = l.x * TILE;
      const ly = l.y * TILE;
      const lr = l.r * TILE * flicker;
      const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, lr);
      lg.addColorStop(0, l.color);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    // 6. Rain streaks (exterior or near broken windows)
    if (pm.rain > 0 && (this.mapId === 'garden' || this.mapId === 'varadan' || this.mapId === 'mirror')) {
      ctx.strokeStyle = mono ? 'rgba(210, 222, 232, 0.25)' : 'rgba(180, 200, 220, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < Math.floor(this.rain.length * pm.rain); i++) {
        const r = this.rain[i];
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - 4, r.y + r.len);
      }
      ctx.stroke();
    }

    // 7. Lightning flash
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
      // Room Labels (subtle pixel architecture labels)
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = 'rgba(230, 220, 200, 0.28)';
      ctx.textAlign = 'center';
      ctx.fillText('STUDY', 4.5 * TILE, 1.8 * TILE);
      ctx.fillText('MASTER BED', 14 * TILE, 1.8 * TILE);
      ctx.fillText('KEVIN', 20 * TILE, 1.8 * TILE);
      ctx.fillText('KITCHEN', 4.5 * TILE, 7.9 * TILE);
      ctx.fillText('SHINY', 14 * TILE, 7.9 * TILE);
      ctx.fillText('BATH', 20 * TILE, 7.9 * TILE);

      // Kitchen table + camping lanterns + Geo-K2 meter!
      ctx.fillStyle = '#4e3524';
      ctx.fillRect(3.2 * TILE, 9.6 * TILE, 2.6 * TILE, 1.5 * TILE);
      ctx.strokeStyle = '#261810';
      ctx.lineWidth = 2;
      ctx.strokeRect(3.2 * TILE, 9.6 * TILE, 2.6 * TILE, 1.5 * TILE);
      // Geo-K2 box w/ blinking crimson LED
      ctx.fillStyle = '#181a20';
      ctx.fillRect(4.3 * TILE, 10.1 * TILE, 14, 10);
      ctx.fillStyle = (Math.sin(this.time * 10) > 0 && pm.level === 'danger') ? '#ff3a42' : '#6be074';
      ctx.fillRect(4.3 * TILE + 3, 10.1 * TILE + 3, 8, 4);

      // Nick's Study desk + Key Symbol paper
      ctx.fillStyle = '#463020';
      ctx.fillRect(3 * TILE, 2.2 * TILE, 2.2 * TILE, 1.1 * TILE);
      drawKeySymbol(ctx, 4.1 * TILE, 2.7 * TILE, 10, { color: '#c7ae78', glow: 6, damaged: false });

      // Hallway Mirror (tall ornate frame)
      ctx.fillStyle = '#5c462d';
      ctx.fillRect(8.6 * TILE, 4.5 * TILE, 1.8 * TILE, 0.55 * TILE);
      ctx.fillStyle = this.phase === 'possession' || this.phase === 'greed' ? '#261318' : '#708496';
      ctx.fillRect(8.75 * TILE, 4.55 * TILE, 1.5 * TILE, 0.4 * TILE);
      // Cracked glass lines post-greed/epilogue
      if (['greed', 'mirror', 'hole', 'epilogue'].includes(this.phase)) {
        ctx.strokeStyle = '#e8f0f8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(9.0 * TILE, 4.55 * TILE);
        ctx.lineTo(9.7 * TILE, 4.95 * TILE);
        ctx.moveTo(9.5 * TILE, 4.55 * TILE);
        ctx.lineTo(9.2 * TILE, 4.95 * TILE);
        ctx.stroke();
      }

      // Master Bed + Chair Wedge
      ctx.fillStyle = '#6b2830';
      ctx.fillRect(12.2 * TILE, 2.6 * TILE, 2.6 * TILE, 1.8 * TILE);
      ctx.fillStyle = '#d4cbb8';
      ctx.fillRect(12.3 * TILE, 2.7 * TILE, 0.7 * TILE, 1.6 * TILE);
      if (this.phase === 'wrath') {
        ctx.fillStyle = '#8b6342';
        ctx.fillRect(10.8 * TILE, 3.0 * TILE, 12, 16); // Wedged chair
      }

      // Kevin's desk + open notebooks
      ctx.fillStyle = '#4c3626';
      ctx.fillRect(18.6 * TILE, 2.2 * TILE, 2.2 * TILE, 1.1 * TILE);
      ctx.fillStyle = '#eae2d0';
      ctx.fillRect(19.1 * TILE, 2.4 * TILE, 18, 12);

      // Bathroom Porcelain Bathtub (dark water + subtle crimson ripple)
      ctx.fillStyle = '#c4c9cc';
      ctx.fillRect(18.4 * TILE, 9.8 * TILE, 2.8 * TILE, 1.5 * TILE);
      ctx.fillStyle = this.phase === 'sloth' || this.phase === 'greed' ? '#331218' : '#263a47';
      ctx.fillRect(18.6 * TILE, 10.0 * TILE, 2.4 * TILE, 1.1 * TILE);
      const rip = 6 + ((this.time * 10) % 14);
      ctx.strokeStyle = 'rgba(217, 56, 64, 0.45)';
      ctx.beginPath();
      ctx.ellipse(19.8 * TILE, 10.55 * TILE, rip, rip * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Fallen Tamarind Branch jamming the Front Door during/after storm
      if (this.phase !== 'before' && this.phase !== 'possession') {
        ctx.strokeStyle = '#3b2c1f';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(7.8 * TILE, 14.2 * TILE);
        ctx.lineTo(11.4 * TILE, 13.7 * TILE);
        ctx.stroke();
      }
    } else if (map.id === 'garden') {
      // The Six-Foot Soft Steaming Hole!
      const hx = 5.5 * TILE;
      const hy = 4.9 * TILE;
      ctx.fillStyle = '#070506';
      ctx.beginPath();
      ctx.ellipse(hx, hy, 44, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a2321';
      ctx.lineWidth = 5;
      ctx.stroke();
      // Rising cold mist rings
      for (let i = 0; i < 3; i++) {
        const p = (this.time * 0.4 + i * 0.33) % 1;
        ctx.strokeStyle = `rgba(190, 205, 220, ${(1 - p) * 0.28})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(hx, hy - p * 16, 30 + p * 22, 18 + p * 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = '8px "Press Start 2P", monospace';
      ctx.fillStyle = 'rgba(230,220,200,0.35)';
      ctx.textAlign = 'center';
      ctx.fillText('BASEMENT', 19.5 * TILE, 2.2 * TILE);
      ctx.fillText('BACK GARDEN', 9.5 * TILE, 2.2 * TILE);
    } else if (map.id === 'varadan') {
      // Circular Abyssal Well
      const wx = 11.0 * TILE;
      const wy = 5.4 * TILE;
      ctx.fillStyle = '#5a5c60';
      ctx.beginPath();
      ctx.arc(wx, wy, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#030306';
      ctx.beginPath();
      ctx.arc(wx, wy, 26, 0, Math.PI * 2);
      ctx.fill();
      // Damaged 4-foot carved floor symbol beside the well!
      drawKeySymbol(ctx, 14.2 * TILE, 6.2 * TILE, 28, {
        damaged: true, color: '#9e8b64', glow: 8 + Math.sin(this.time * 3) * 4, spin: this.time * 0.05,
      });
      // Ancient Tamarind Trees at perimeter
      [[3, 4.5], [2.5, 10.5], [21, 5.0], [20.5, 11.0]].forEach(([tx, ty]) => {
        ctx.fillStyle = '#33251a';
        ctx.fillRect(tx * TILE - 7, ty * TILE, 14, 24);
        ctx.fillStyle = '#1b2c1d';
        ctx.beginPath();
        ctx.arc(tx * TILE, ty * TILE - 6, 28, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (map.id === 'apartment') {
      // Bare Mattress on floor
      ctx.fillStyle = '#8b8884';
      ctx.fillRect(6.8 * TILE, 4.3 * TILE, 2.8 * TILE, 2.1 * TILE);
      ctx.fillStyle = '#cbc6be';
      ctx.fillRect(7.0 * TILE, 4.4 * TILE, 0.9 * TILE, 1.9 * TILE);
      // Rotating Ceiling Fan shadow!
      ctx.save();
      ctx.translate(10.5 * TILE, 6.2 * TILE);
      ctx.rotate(this.time * 1.4);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-48, -4, 96, 8);
      ctx.fillRect(-4, -48, 8, 96);
      ctx.restore();
      // Bookshelf + 3 forgotten potted plants
      ctx.fillStyle = '#473322';
      ctx.fillRect(11.6 * TILE, 3.1 * TILE, 2.1 * TILE, 0.7 * TILE);
      [0, 1, 2].forEach((i) => {
        ctx.fillStyle = '#3f613b';
        ctx.fillRect(11.9 * TILE + i * 18, 3.1 * TILE - 6, 8, 8);
      });
      // Mirror on door
      ctx.fillStyle = '#708496';
      ctx.fillRect(15.2 * TILE, 3.5 * TILE, 14, 34);
    } else if (map.id === 'mirror') {
      // Unbroken ghostly tamarind tree!
      ctx.fillStyle = '#474f57';
      ctx.fillRect(10.3 * TILE, 4.2 * TILE, 14, 48);
      ctx.fillStyle = '#5c6670';
      ctx.beginPath();
      ctx.arc(10.5 * TILE, 3.6 * TILE, 40, 0, Math.PI * 2);
      ctx.fill();
      // Colossal Freestanding Devil's Den Door
      ctx.fillStyle = '#090b10';
      ctx.fillRect(15.4 * TILE, 5.2 * TILE, 44, 128);
      ctx.strokeStyle = '#9aa8b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(15.4 * TILE, 5.2 * TILE, 44, 128);
      // Faint constellation shimmer inside open crack
      const a = 0.4 + 0.3 * Math.sin(this.time * 2.5);
      ctx.fillStyle = `rgba(220, 232, 244, ${a})`;
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(15.8 * TILE + (i * 5) % 24, 6.2 * TILE + i * 18, 2, 2);
      }
    }
  }
}
