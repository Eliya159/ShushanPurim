export const TILE_SIZE = 3.0;
export const WALL_HEIGHT = 5.4;
export const PLAYER_EYE_HEIGHT = 1.65;
export const PLAYER_RADIUS = 0.58;

export interface Vec2 {
  x: number;
  z: number;
}

export interface GateDef {
  id: number; // 0..9
  row: number;
  cols: [number, number];
  worldX: number;
  worldZ: number;
  width: number;
  zoneName: string;
}

export interface ScrollDef {
  id: number; // 0..9 (unlocks Gate id)
  gridX: number;
  gridZ: number;
  worldX: number;
  worldZ: number;
  elevationY: number; // 0 for floor scrolls, >0 for elevated platform-climbing scrolls
  zoneName: string;
}

export type ClimbPlatformStyle = 'crate' | 'marblePlinth' | 'goldenBalcony';

export interface ClimbPlatform {
  id: string;
  zoneIndex: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  style: ClimbPlatformStyle;
}

export interface HiddenOrnamentDef {
  id: number; // 0..9 (one hidden Purim treasure per room)
  gridX: number;
  gridZ: number;
  worldX: number;
  worldZ: number;
  name: string;
  zoneName: string;
}

export interface SecretRoomDef {
  zoneIndex: number;
  doorCol: number;
  doorRow: number;
  doorWorldX: number;
  doorWorldZ: number;
  doorBox: AABB;
  /** Recessed golden wall button on the East face of wall (4, 38), facing into open tile (5, 38) */
  buttonCol: number;
  buttonRow: number;
  buttonWorldX: number;
  buttonWorldZ: number;
  buttonInteractRadius: number;
  /** Rare Shushan Crown bonus treasure inside the Secret Room */
  treasureCol: number;
  treasureRow: number;
  treasureWorldX: number;
  treasureWorldZ: number;
  treasureName: string;
  treasureBonusPoints: number;
}

export interface PropDef {
  type:
    | 'crown'
    | 'goblet'
    | 'hamantaschen'
    | 'pillar'
    | 'torch'
    | 'gardenTree'
    | 'fountain'
    | 'tapestry'
    | 'banquetTable'
    | 'treasureChest';
  worldX: number;
  worldZ: number;
  facing?: 'N' | 'S' | 'E' | 'W';
  scale?: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export const ZONE_NAMES: readonly string[] = [
  'אולם הכניסה',
  'חצר הגינה',
  'מסדרון המבוך',
  'גלריית העמודים',
  'ספריית המגילות',
  'חצר הבשמים והתבלינים',
  'אולם המשתה',
  'חדר הסופרים והאיגרות',
  'אולם האוצר המלכותי',
  'מבואת המלך',
  'חדר הכס של המלך',
];

/**
 * 17 columns x 68 rows Expanded Shushan Palace layout (10 rooms + King's Throne Room = 11 zones).
 * Legend:
 *  '#' = Jerusalem stone palace wall
 *  '.' = Polished marble floor
 *  'C' = Royal crimson carpet path
 *  '1'..'9','A' = Locked golden gates (each 2 tiles wide, framed by solid '#' jambs)
 *  'S' = Hidden Secret Room sliding stone wall door (Zone 4 - ספריית המגילות)
 *  'K' = King Achashverosh's Throne dais center
 */
export const PALACE_GRID_ROWS: readonly string[] = [
  '#################', // 00 North outer wall
  '##.............##', // 01 Zone 10: Throne Room (חדר הכס של המלך)
  '##......K......##', // 02 Throne center
  '##.....CCC.....##', // 03
  '##......C......##', // 04
  '##.....CC......##', // 05
  '##.....CC......##', // 06
  '#######AA########', // 07 Gate 10 (id 9, cols 7,8)
  '#......CC.......#', // 08 Zone 9: Royal Antechamber (מבואת המלך)
  '#......CC.......#', // 09 Elevated Scroll #10 at (14, 9)
  '#...##.CC.##....#', // 10 Symmetrical dividers
  '#..CCCCCC.......#', // 11 Queen Esther NPC at (11, 11)
  '#..CC...........#', // 12
  '###99############', // 13 Gate 9 (id 8, cols 3,4)
  '#..CC.....#.....#', // 14 Zone 8: Royal Treasury Maze (אולם האוצר המלכותי)
  '#..CC..####.....#', // 15 Scroll #9 at (14, 15)
  '#..CC...........#', // 16
  '#..CC..##...##..#', // 17 Branching treasury vaults
  '#..CCCCCCCCCCC..#', // 18
  '############88###', // 19 Gate 8 (id 7, cols 12,13) -> Royal Decree Decoder!
  '#...........CC..#', // 20 Zone 7: Royal Scribes & Decrees (חדר הסופרים והאיגרות)
  '#..##...##..CC..#', // 21 Scroll #8 at (2, 20)
  '#.......##..CC..#', // 22 Branching scribes' desks
  '#..###......CC..#', // 23
  '#..CCCCCCCCCCC..#', // 24
  '###77############', // 25 Gate 7 (id 6, cols 3,4) -> Mishloach Manot!
  '#..CC...........#', // 26 Zone 6: Banquet Hall (אולם המשתה)
  '#..CC...........#', // 27 Scroll #7 at (14, 27)
  '#..CC..####.....#', // 28 Central banquet divider
  '#..CC...........#', // 29 Charvona NPC at (7, 29)
  '#..CCCCCC.......#', // 30
  '#######66########', // 31 Gate 6 (id 5, cols 7,8)
  '#......CC.......#', // 32 Zone 5: Fragrant Spice Court (חצר הבשמים והתבלינים)
  '#......CC.......#', // 33 Elevated Scroll #6 at (14, 33)
  '#..###.CC.......#', // 34 Spice court arch divider
  '#......CC.......#', // 35
  '#......CCCCCC...#', // 36
  '###########55####', // 37 Gate 5 (id 4, cols 11,12)
  '#...#......CC...#', // 38 Zone 4: Library of Scrolls + Secret Room (cols 1-3)!
  '#...S......CC...#', // 39 Secret Door 'S' at (4,39); Secret Treasure at (2,39); Scroll #5 at (14,39)
  '#...#..##..CC...#', // 40 Golden Wall Button on east face of (4,38) facing (5,38)
  '#####......CC...#', // 41 Solid southern seal of Secret Room
  '#..CCCCCCCCCC...#', // 42
  '###44############', // 43 Gate 4 (id 3, cols 3,4) -> Memory Match!
  '#..CC...........#', // 44 Zone 3: Hall of Pillars (גלריית העמודים)
  '#..CC...........#', // 45 Scroll #4 at (14, 45)
  '#..CC..####.....#', // 46 Gallery marble screen
  '#..CC...........#', // 47 Hegai NPC at (8, 47)
  '#..CCCCCCCCCCC..#', // 48
  '############33###', // 49 Gate 3 (id 2, cols 12,13)
  '#.......#...CC..#', // 50 Zone 2: Branching Maze Corridor (מסדרון המבוך)
  '#..##...#...CC..#', // 51 Scroll #3 at (2, 50)
  '#..##.......CC..#', // 52
  '#.......##..CC..#', // 53
  '#..CCCCCCCCCCC..#', // 54
  '###22############', // 55 Gate 2 (id 1, cols 3,4)
  '#..CC...........#', // 56 Zone 1: Palace Garden Court (חצר הגינה)
  '#..CC...........#', // 57 Elevated Scroll #2 at (14, 57)
  '#..CC..####.....#', // 58 Hatach NPC at (6, 58)
  '#..CC...........#', // 59
  '#..CCCCCC.......#', // 60
  '#######11########', // 61 Gate 1 (id 0, cols 7,8)
  '##.....CC......##', // 62 Zone 0: Grand Entrance Hall (אולם הכניסה)
  '##.....CC......##', // 63 Scroll #1 at (11, 63)
  '##.....CC......##', // 64 Mordechai NPC at (6, 64)
  '##.....CC......##', // 65 Player spawn at (8.0, 65.5) facing North (-Z)
  '##.....CC......##', // 66
  '#################', // 67 South outer wall
];

export const GRID_ROWS = PALACE_GRID_ROWS.length;
export const GRID_COLS = PALACE_GRID_ROWS[0].length;

/**
 * Returns 0..9 for gate tiles ('1'..'9','A'), or -1 if not a gate character.
 */
export function getGateIndexFromChar(ch: string): number {
  if (ch >= '1' && ch <= '9') return Number(ch) - 1;
  if (ch === 'A') return 9;
  return -1;
}

export function gridToWorld(col: number, row: number): Vec2 {
  return {
    x: (col + 0.5) * TILE_SIZE,
    z: (row + 0.5) * TILE_SIZE,
  };
}

export function worldToGrid(x: number, z: number): { col: number; row: number } {
  return {
    col: Math.floor(x / TILE_SIZE),
    row: Math.floor(z / TILE_SIZE),
  };
}

export const PLAYER_SPAWN = {
  x: 8.0 * TILE_SIZE, // Center between cols 7 and 8
  z: 65.5 * TILE_SIZE,
  yaw: 0, // Looking straight North (-Z) along the crimson carpet toward Gate 1
};

export const THRONE_POS: Vec2 = gridToWorld(8, 2);
export const THRONE_TRIGGER_RADIUS = 3.8;

export const SECRET_ROOM: SecretRoomDef = (() => {
  const doorCol = 4;
  const doorRow = 39;
  const doorPos = gridToWorld(doorCol, doorRow);
  const buttonCol = 5;
  const buttonRow = 38;
  // Mounted flush on the East face of wall (4, 38), right next to open tile (5, 38)
  const buttonWorldX = 5 * TILE_SIZE + 0.08;
  const buttonWorldZ = (buttonRow + 0.5) * TILE_SIZE;
  const treasureCol = 2;
  const treasureRow = 39;
  const treasurePos = gridToWorld(treasureCol, treasureRow);

  return {
    zoneIndex: 4,
    doorCol,
    doorRow,
    doorWorldX: doorPos.x,
    doorWorldZ: doorPos.z,
    doorBox: {
      minX: doorCol * TILE_SIZE,
      maxX: (doorCol + 1) * TILE_SIZE,
      minZ: doorRow * TILE_SIZE,
      maxZ: (doorRow + 1) * TILE_SIZE,
    },
    buttonCol,
    buttonRow,
    buttonWorldX,
    buttonWorldZ,
    buttonInteractRadius: 4.2,
    treasureCol,
    treasureRow,
    treasureWorldX: treasurePos.x,
    treasureWorldZ: treasurePos.z,
    treasureName: 'כתר שושן הנדיר (אוצר חדר הסתרים)',
    treasureBonusPoints: 200,
  };
})();

export const GATES: readonly GateDef[] = [
  {
    id: 0,
    row: 61,
    cols: [7, 8],
    worldX: 8.0 * TILE_SIZE,
    worldZ: 61.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[0],
  },
  {
    id: 1,
    row: 55,
    cols: [3, 4],
    worldX: 4.0 * TILE_SIZE,
    worldZ: 55.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[1],
  },
  {
    id: 2,
    row: 49,
    cols: [12, 13],
    worldX: 13.0 * TILE_SIZE,
    worldZ: 49.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[2],
  },
  {
    id: 3,
    row: 43,
    cols: [3, 4],
    worldX: 4.0 * TILE_SIZE,
    worldZ: 43.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[3],
  },
  {
    id: 4,
    row: 37,
    cols: [11, 12],
    worldX: 12.0 * TILE_SIZE,
    worldZ: 37.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[4],
  },
  {
    id: 5,
    row: 31,
    cols: [7, 8],
    worldX: 8.0 * TILE_SIZE,
    worldZ: 31.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[5],
  },
  {
    id: 6,
    row: 25,
    cols: [3, 4],
    worldX: 4.0 * TILE_SIZE,
    worldZ: 25.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[6],
  },
  {
    id: 7,
    row: 19,
    cols: [12, 13],
    worldX: 13.0 * TILE_SIZE,
    worldZ: 19.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[7],
  },
  {
    id: 8,
    row: 13,
    cols: [3, 4],
    worldX: 4.0 * TILE_SIZE,
    worldZ: 13.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[8],
  },
  {
    id: 9,
    row: 7,
    cols: [7, 8],
    worldX: 8.0 * TILE_SIZE,
    worldZ: 7.5 * TILE_SIZE,
    width: TILE_SIZE * 2,
    zoneName: ZONE_NAMES[9],
  },
];

function makeScroll(
  id: number,
  gridX: number,
  gridZ: number,
  elevationY: number
): ScrollDef {
  const p = gridToWorld(gridX, gridZ);
  return {
    id,
    gridX,
    gridZ,
    worldX: p.x,
    worldZ: p.z,
    elevationY,
    zoneName: ZONE_NAMES[id],
  };
}

export const SCROLLS: readonly ScrollDef[] = [
  makeScroll(0, 11, 63, 0),   // Zone 0: Entrance Hall
  makeScroll(1, 14, 57, 2.1), // Zone 1: Garden Court (Elevated Climb #1!)
  makeScroll(2, 2, 50, 0),    // Zone 2: Branching Maze Corridor
  makeScroll(3, 14, 45, 0),   // Zone 3: Hall of Pillars (-> Memory Match)
  makeScroll(4, 14, 39, 0),   // Zone 4: Library of Scrolls (+ Secret Room!)
  makeScroll(5, 14, 33, 2.1), // Zone 5: Fragrant Spice Court (Elevated Climb #2!)
  makeScroll(6, 14, 27, 0),   // Zone 6: Banquet Hall (-> Mishloach Manot)
  makeScroll(7, 2, 20, 0),    // Zone 7: Royal Scribes & Decrees (-> Decree Decoder)
  makeScroll(8, 14, 15, 0),   // Zone 8: Royal Treasury Maze
  makeScroll(9, 14, 9, 2.1),  // Zone 9: Royal Antechamber (Elevated Climb #3! -> Ra'ashan)
];

/**
 * Stepped 3D climbable platforms in 3 special rooms (Zone 1 Garden Court,
 * Zone 5 Spice Court, and Zone 9 Royal Antechamber).
 * Each step rises ~0.70m so a kid-friendly jump (~1.24m apex) climbs smoothly.
 */
function makeClimbCourse(zoneIndex: number, scrollRow: number): ClimbPlatform[] {
  const baseZ = scrollRow * TILE_SIZE;
  return [
    {
      id: `z${zoneIndex}-crate`,
      zoneIndex,
      minX: 39.85,
      maxX: 41.75,
      minZ: baseZ + 2.85,
      maxZ: baseZ + 4.75,
      topY: 0.72,
      style: 'crate',
    },
    {
      id: `z${zoneIndex}-plinth`,
      zoneIndex,
      minX: 40.1,
      maxX: 42.1,
      minZ: baseZ + 0.6,
      maxZ: baseZ + 2.6,
      topY: 1.42,
      style: 'marblePlinth',
    },
    {
      id: `z${zoneIndex}-balcony`,
      zoneIndex,
      minX: 42.1,
      maxX: 44.9,
      minZ: baseZ + 0.1,
      maxZ: baseZ + 2.9,
      topY: 2.1,
      style: 'goldenBalcony',
    },
  ];
}

export const CLIMB_PLATFORMS: readonly ClimbPlatform[] = [
  ...makeClimbCourse(1, 57),
  ...makeClimbCourse(5, 33),
  ...makeClimbCourse(9, 9),
];

function makeOrnament(
  id: number,
  gridX: number,
  gridZ: number,
  name: string
): HiddenOrnamentDef {
  const p = gridToWorld(gridX, gridZ);
  return {
    id,
    gridX,
    gridZ,
    worldX: p.x,
    worldZ: p.z,
    name,
    zoneName: ZONE_NAMES[id],
  };
}

export const HIDDEN_ORNAMENTS: readonly HiddenOrnamentDef[] = [
  makeOrnament(0, 3, 62, 'רעשן הזהב'),
  makeOrnament(1, 14, 60, 'מסכת הנשף'),
  makeOrnament(2, 6, 50, 'מגילת הכסף הקטנה'),
  makeOrnament(3, 14, 47, 'טבעת המלך'),
  makeOrnament(4, 14, 42, 'נוצת הסופרים'),
  makeOrnament(5, 2, 33, 'בקבוק הבושם המלכותי'),
  makeOrnament(6, 2, 27, 'משלוח המנות המלכותי'),
  makeOrnament(7, 1, 24, 'חותם השעווה המלכותי'),
  makeOrnament(8, 8, 14, 'תיבת המטבעות הנוצצת'),
  makeOrnament(9, 2, 8, 'שרביט הזהב של אסתר'),
];

export function isWorldPosOnCarpet(worldX: number, worldZ: number): boolean {
  const { col, row } = worldToGrid(worldX, worldZ);
  if (row < 0 || row >= GRID_ROWS || col < 0 || col >= GRID_COLS) return false;
  const ch = PALACE_GRID_ROWS[row][col];
  return ch === 'C' || getGateIndexFromChar(ch) >= 0;
}

export function getZoneIndexForZ(worldZ: number): number {
  const row = worldZ / TILE_SIZE;
  if (row > 61.5) return 0;
  if (row > 55.5) return 1;
  if (row > 49.5) return 2;
  if (row > 43.5) return 3;
  if (row > 37.5) return 4;
  if (row > 31.5) return 5;
  if (row > 25.5) return 6;
  if (row > 19.5) return 7;
  if (row > 13.5) return 8;
  if (row > 7.5) return 9;
  return 10;
}

/**
 * Architectural & festive Purim props placed flush on the marble floor or wall-mounted
 * across all 11 themed zones without ever overlapping climb stairs, NPCs, or Secret Room.
 */
export function buildPalaceProps(): PropDef[] {
  const props: PropDef[] = [];
  const addAt = (
    type: PropDef['type'],
    col: number,
    row: number,
    extra?: Partial<PropDef>
  ) => {
    const p = gridToWorld(col, row);
    props.push({ type, worldX: p.x, worldZ: p.z, ...extra });
  };

  // Grand gilded columns lining the palace halls & Throne Room
  const pillarCoords: [number, number][] = [
    // Zone 0 Entrance columns
    [5.6, 65.2], [9.4, 65.2],
    [5.6, 62.8], [9.4, 62.8],
    // Zone 1 Garden Court columns
    [5.8, 59.5], [12.0, 59.5],
    [5.8, 56.6], [12.0, 56.6],
    // Zone 2 Maze Corridor columns
    [5.8, 53.6], [10.4, 51.0],
    // Zone 3 Hall of Pillars (extra rich colonnade)
    [5.5, 47.5], [11.6, 47.5],
    [5.5, 44.6], [11.6, 44.6],
    // Zone 4 Library of Scrolls
    [9.4, 41.4], [9.4, 38.6],
    [13.4, 41.4],
    // Zone 5 Spice Court
    [5.8, 35.5], [10.5, 35.5],
    [5.8, 32.6], [10.5, 32.6],
    // Zone 6 Banquet Hall
    [5.5, 29.5], [11.8, 29.5],
    [5.5, 26.6], [11.8, 26.6],
    // Zone 7 Royal Scribes & Decrees
    [5.8, 21.5], [10.8, 21.5],
    // Zone 8 Royal Treasury Maze
    [5.6, 17.4], [11.2, 16.2],
    // Zone 9 Royal Antechamber
    [5.8, 11.4], [9.2, 11.4],
    [5.8, 8.5], [9.2, 8.5],
    // Zone 10 Throne Room majestic colonnade
    [4.4, 5.4], [11.6, 5.4],
    [4.4, 3.0], [11.6, 3.0],
    [4.4, 1.4], [11.6, 1.4],
  ];
  for (const [c, r] of pillarCoords) {
    addAt('pillar', c, r);
  }

  // Zone 0 — Entrance Hall festive framing visible immediately at spawn
  addAt('crown', 5.2, 63.8);
  addAt('hamantaschen', 9.9, 64.0);
  addAt('goblet', 12.8, 65.2);
  addAt('goblet', 3.4, 64.8);

  // Zone 1 — Palace Garden Court (Myrtle Trees + Turquoise Fountain)
  addAt('hamantaschen', 1.8, 59.5);
  addAt('goblet', 1.8, 56.8);
  addAt('fountain', 10.0, 59.5);
  addAt('gardenTree', 7.4, 56.6);
  addAt('gardenTree', 11.4, 56.6);
  addAt('gardenTree', 1.7, 58.1);
  addAt('gardenTree', 11.4, 60.0);

  // Zone 2 — Branching Maze Corridor
  addAt('crown', 14.3, 52.8);
  addAt('goblet', 1.7, 52.2);
  addAt('hamantaschen', 10.6, 53.5);

  // Zone 3 — Hall of Pillars
  addAt('crown', 14.2, 46.2);
  addAt('hamantaschen', 1.8, 47.4);
  addAt('goblet', 1.8, 44.8);

  // Zone 4 — Library of Scrolls + Secret Room Alcove
  addAt('goblet', 6.4, 41.2);
  addAt('crown', 14.2, 40.8);
  addAt('treasureChest', 1.8, 38.4); // Secret Room extra golden chest!
  addAt('treasureChest', 1.8, 40.3); // Secret Room extra golden chest!

  // Zone 5 — Fragrant Spice & Perfume Court
  addAt('fountain', 9.5, 34.0);
  addAt('gardenTree', 2.0, 35.4);
  addAt('gardenTree', 7.2, 32.6);
  addAt('goblet', 4.4, 32.6);
  addAt('hamantaschen', 1.8, 32.5);

  // Zone 6 — Royal Banquet Hall
  addAt('hamantaschen', 1.8, 29.5);
  addAt('goblet', 1.8, 26.8);
  addAt('crown', 14.2, 28.4);
  addAt('goblet', 14.2, 29.5);
  addAt('banquetTable', 9.0, 29.3);
  addAt('banquetTable', 9.0, 26.7);

  // Zone 7 — Royal Scribes & Decrees Chamber
  addAt('banquetTable', 6.5, 22.8);
  addAt('crown', 14.3, 21.0);
  addAt('goblet', 14.3, 23.2);
  addAt('hamantaschen', 5.4, 20.4);

  // Zone 8 — Royal Treasury Maze
  addAt('treasureChest', 1.8, 14.8);
  addAt('treasureChest', 14.2, 17.0);
  addAt('treasureChest', 9.4, 16.2);
  addAt('crown', 11.6, 14.4);
  addAt('goblet', 1.8, 17.5);

  // Zone 9 — Royal Antechamber
  addAt('crown', 1.8, 9.0);
  addAt('goblet', 1.8, 11.6);
  addAt('hamantaschen', 14.2, 11.6);
  addAt('treasureChest', 3.4, 8.6);
  addAt('treasureChest', 11.2, 8.4);

  // Zone 10 — Throne Room flanking treasures
  addAt('crown', 5.8, 2.2);
  addAt('goblet', 10.2, 2.2);
  addAt('hamantaschen', 2.8, 4.5);
  addAt('hamantaschen', 13.2, 4.5);

  // Wall-mounted royal Persian tapestries across halls
  const tapestrySpots: Array<{ col: number; row: number; facing: 'N' | 'S' | 'E' | 'W' }> = [
    { col: 2, row: 63, facing: 'E' },
    { col: 14, row: 63, facing: 'W' },
    { col: 1, row: 45, facing: 'E' },
    { col: 1, row: 47, facing: 'E' },
    { col: 15, row: 45, facing: 'W' },
    { col: 15, row: 47, facing: 'W' },
    { col: 15, row: 39, facing: 'W' },
    { col: 1, row: 21, facing: 'E' },
    { col: 15, row: 21, facing: 'W' },
    { col: 1, row: 15, facing: 'E' },
    { col: 15, row: 15, facing: 'W' },
    { col: 2, row: 3, facing: 'E' },
    { col: 14, row: 3, facing: 'W' },
  ];
  for (const tp of tapestrySpots) {
    const p = gridToWorld(tp.col, tp.row);
    const wallOffset = TILE_SIZE * 0.46;
    let wx = p.x;
    let wz = p.z;
    if (tp.facing === 'E') wx -= wallOffset;
    if (tp.facing === 'W') wx += wallOffset;
    if (tp.facing === 'S') wz -= wallOffset;
    if (tp.facing === 'N') wz += wallOffset;
    props.push({ type: 'tapestry', worldX: wx, worldZ: wz, facing: tp.facing });
  }

  // Wall-mounted flickering torches across all 11 zones (4 pooled PointLights track the nearest!)
  const torchSpots: Array<{ col: number; row: number; facing: 'N' | 'S' | 'E' | 'W' }> = [
    // Zone 0
    { col: 2, row: 64, facing: 'E' },
    { col: 14, row: 64, facing: 'W' },
    { col: 6, row: 62, facing: 'S' },
    { col: 9, row: 62, facing: 'S' },
    // Zone 1
    { col: 1, row: 58, facing: 'E' },
    { col: 15, row: 58, facing: 'W' },
    { col: 5, row: 56, facing: 'S' },
    // Zone 2
    { col: 1, row: 52, facing: 'E' },
    { col: 15, row: 52, facing: 'W' },
    { col: 11, row: 50, facing: 'S' },
    // Zone 3
    { col: 1, row: 46, facing: 'E' },
    { col: 15, row: 46, facing: 'W' },
    { col: 5, row: 44, facing: 'S' },
    // Zone 4 (+ subtle torch inside Secret Room)
    { col: 15, row: 40, facing: 'W' },
    { col: 10, row: 38, facing: 'S' },
    { col: 1, row: 39, facing: 'E' },
    // Zone 5
    { col: 1, row: 34, facing: 'E' },
    { col: 15, row: 34, facing: 'W' },
    { col: 6, row: 32, facing: 'S' },
    // Zone 6
    { col: 1, row: 28, facing: 'E' },
    { col: 15, row: 28, facing: 'W' },
    { col: 5, row: 26, facing: 'S' },
    // Zone 7
    { col: 1, row: 22, facing: 'E' },
    { col: 15, row: 22, facing: 'W' },
    { col: 11, row: 20, facing: 'S' },
    // Zone 8
    { col: 1, row: 16, facing: 'E' },
    { col: 15, row: 16, facing: 'W' },
    { col: 5, row: 14, facing: 'S' },
    // Zone 9
    { col: 1, row: 10, facing: 'E' },
    { col: 15, row: 10, facing: 'W' },
    { col: 6, row: 8, facing: 'S' },
    { col: 9, row: 8, facing: 'S' },
    // Zone 10 Throne Room
    { col: 2, row: 4, facing: 'E' },
    { col: 14, row: 4, facing: 'W' },
    { col: 6, row: 1, facing: 'S' },
    { col: 10, row: 1, facing: 'S' },
  ];

  for (const t of torchSpots) {
    const p = gridToWorld(t.col, t.row);
    const wallOffset = TILE_SIZE * 0.44;
    let wx = p.x;
    let wz = p.z;
    if (t.facing === 'E') wx -= wallOffset;
    if (t.facing === 'W') wx += wallOffset;
    if (t.facing === 'S') wz -= wallOffset;
    if (t.facing === 'N') wz += wallOffset;
    props.push({ type: 'torch', worldX: wx, worldZ: wz, facing: t.facing });
  }

  return props;
}

export const PALACE_PROPS: readonly PropDef[] = buildPalaceProps();

/**
 * Static wall AABBs (built once from the grid; excludes dynamic Secret Room door 'S').
 */
export function buildWallColliders(): AABB[] {
  const boxes: AABB[] = [];
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      if (PALACE_GRID_ROWS[row][col] === '#') {
        boxes.push({
          minX: col * TILE_SIZE,
          maxX: (col + 1) * TILE_SIZE,
          minZ: row * TILE_SIZE,
          maxZ: (row + 1) * TILE_SIZE,
        });
      }
    }
  }
  for (const prop of PALACE_PROPS) {
    if (prop.type === 'pillar') {
      const r = 0.45;
      boxes.push({
        minX: prop.worldX - r,
        maxX: prop.worldX + r,
        minZ: prop.worldZ - r,
        maxZ: prop.worldZ + r,
      });
    }
  }
  return boxes;
}

export const WALL_COLLIDERS: readonly AABB[] = buildWallColliders();

export function getGateCollider(gate: GateDef): AABB {
  return {
    minX: gate.cols[0] * TILE_SIZE,
    maxX: (gate.cols[1] + 1) * TILE_SIZE,
    minZ: gate.row * TILE_SIZE + TILE_SIZE * 0.28,
    maxZ: (gate.row + 1) * TILE_SIZE - TILE_SIZE * 0.28,
  };
}

function pushCircleOutOfBox(x: number, z: number, radius: number, box: AABB): Vec2 {
  const closestX = Math.max(box.minX, Math.min(x, box.maxX));
  const closestZ = Math.max(box.minZ, Math.min(z, box.maxZ));
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x, z };
  }

  const dist = Math.sqrt(distSq);
  if (dist > 0.0001) {
    const overlap = radius - dist;
    return {
      x: x + (dx / dist) * overlap,
      z: z + (dz / dist) * overlap,
    };
  }

  const left = Math.abs(x - box.minX);
  const right = Math.abs(box.maxX - x);
  const top = Math.abs(z - box.minZ);
  const bottom = Math.abs(box.maxZ - z);
  const minSide = Math.min(left, right, top, bottom);
  if (minSide === left) return { x: box.minX - radius, z };
  if (minSide === right) return { x: box.maxX + radius, z };
  if (minSide === top) return { x, z: box.minZ - radius };
  return { x, z: box.maxZ + radius };
}

// ---------------------------------------------------------------------------
// 3D Vertical Jump & Climbable Platform Physics (pure & unit-testable)
// ---------------------------------------------------------------------------

export const JUMP_VELOCITY = 7.4; // m/s -> ~1.24m jump apex under GRAVITY=22
export const GRAVITY = 22.0; // m/s^2
export const STEP_UP_HEIGHT = 0.38;
export const COYOTE_TIME_SEC = 0.12;
export const JUMP_BUFFER_SEC = 0.12;
export const MAX_FEET_Y = WALL_HEIGHT - PLAYER_EYE_HEIGHT - 0.35;

export interface PlayerVerticalState {
  feetY: number;
  vy: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  standingPlatformStyle: ClimbPlatformStyle | null;
}

export function createInitialVerticalState(): PlayerVerticalState {
  return {
    feetY: 0,
    vy: 0,
    grounded: true,
    coyoteTimer: COYOTE_TIME_SEC,
    jumpBufferTimer: 0,
    standingPlatformStyle: null,
  };
}

export function getSupportingSurface(
  x: number,
  z: number,
  feetY: number,
  radius: number = PLAYER_RADIUS * 0.72
): { y: number; style: ClimbPlatformStyle | null } {
  let bestY = 0;
  let bestStyle: ClimbPlatformStyle | null = null;

  for (let i = 0; i < CLIMB_PLATFORMS.length; i++) {
    const p = CLIMB_PLATFORMS[i];
    if (
      x + radius > p.minX &&
      x - radius < p.maxX &&
      z + radius > p.minZ &&
      z - radius < p.maxZ &&
      p.topY <= feetY + STEP_UP_HEIGHT &&
      p.topY > bestY
    ) {
      bestY = p.topY;
      bestStyle = p.style;
    }
  }

  return { y: bestY, style: bestStyle };
}

/**
 * Resolves horizontal player movement against walls, columns, locked gates,
 * the Secret Room stone wall door (while closed), AND elevated climb platforms.
 */
export function resolveMovementCollision3D(
  targetX: number,
  targetZ: number,
  feetY: number,
  unlockedGates: readonly boolean[],
  radius: number = PLAYER_RADIUS,
  secretDoorOpen: boolean = false
): Vec2 {
  let x = targetX;
  let z = targetZ;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < WALL_COLLIDERS.length; i++) {
      const box = WALL_COLLIDERS[i];
      if (
        x + radius <= box.minX ||
        x - radius >= box.maxX ||
        z + radius <= box.minZ ||
        z - radius >= box.maxZ
      ) {
        continue;
      }
      const next = pushCircleOutOfBox(x, z, radius, box);
      x = next.x;
      z = next.z;
    }

    if (!secretDoorOpen) {
      const sBox = SECRET_ROOM.doorBox;
      if (
        x + radius > sBox.minX &&
        x - radius < sBox.maxX &&
        z + radius > sBox.minZ &&
        z - radius < sBox.maxZ
      ) {
        const next = pushCircleOutOfBox(x, z, radius, sBox);
        x = next.x;
        z = next.z;
      }
    }

    for (let g = 0; g < GATES.length; g++) {
      if (unlockedGates[g]) continue;
      const box = getGateCollider(GATES[g]);
      if (
        x + radius <= box.minX ||
        x - radius >= box.maxX ||
        z + radius <= box.minZ ||
        z - radius >= box.maxZ
      ) {
        continue;
      }
      const next = pushCircleOutOfBox(x, z, radius, box);
      x = next.x;
      z = next.z;
    }

    for (let pIdx = 0; pIdx < CLIMB_PLATFORMS.length; pIdx++) {
      const plat = CLIMB_PLATFORMS[pIdx];
      if (feetY + STEP_UP_HEIGHT >= plat.topY) continue;
      if (
        x + radius <= plat.minX ||
        x - radius >= plat.maxX ||
        z + radius <= plat.minZ ||
        z - radius >= plat.maxZ
      ) {
        continue;
      }
      const next = pushCircleOutOfBox(x, z, radius, plat);
      x = next.x;
      z = next.z;
    }
  }

  return { x, z };
}

export function resolveMovementCollision(
  targetX: number,
  targetZ: number,
  unlockedGates: readonly boolean[],
  radius: number = PLAYER_RADIUS,
  secretDoorOpen: boolean = false
): Vec2 {
  return resolveMovementCollision3D(targetX, targetZ, 0, unlockedGates, radius, secretDoorOpen);
}

export function stepVerticalPhysics(
  prev: PlayerVerticalState,
  x: number,
  z: number,
  jumpPressedEdge: boolean,
  dt: number
): {
  state: PlayerVerticalState;
  jumped: boolean;
  landed: boolean;
  landedSurface: ClimbPlatformStyle | null;
} {
  let feetY = prev.feetY;
  let vy = prev.vy;
  let grounded = prev.grounded;
  let coyoteTimer = grounded ? COYOTE_TIME_SEC : Math.max(0, prev.coyoteTimer - dt);
  let jumpBufferTimer = jumpPressedEdge
    ? JUMP_BUFFER_SEC
    : Math.max(0, prev.jumpBufferTimer - dt);

  let jumped = false;
  let landed = false;
  let standingPlatformStyle = prev.standingPlatformStyle;

  if (jumpBufferTimer > 0 && coyoteTimer > 0) {
    vy = JUMP_VELOCITY;
    grounded = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    jumped = true;
  }

  const prevFeetY = feetY;
  vy -= GRAVITY * dt;
  feetY += vy * dt;

  if (feetY > MAX_FEET_Y) {
    feetY = MAX_FEET_Y;
    if (vy > 0) vy = 0;
  }

  const probeY = vy <= 0 ? Math.max(prevFeetY, feetY) : feetY;
  const support = getSupportingSurface(x, z, probeY);

  if (vy <= 0 && feetY <= support.y) {
    const wasAirborne = !prev.grounded && prev.vy < -1.5;
    feetY = support.y;
    vy = 0;
    grounded = true;
    coyoteTimer = COYOTE_TIME_SEC;
    standingPlatformStyle = support.style;
    if (wasAirborne) {
      landed = true;
    }
  } else {
    grounded = false;
    standingPlatformStyle = null;
  }

  return {
    state: {
      feetY,
      vy,
      grounded,
      coyoteTimer,
      jumpBufferTimer,
      standingPlatformStyle,
    },
    jumped,
    landed,
    landedSurface: landed ? standingPlatformStyle : null,
  };
}

/**
 * Pure BFS reachability verifier for automated unit tests.
 */
export function isCellReachable(
  startCol: number,
  startRow: number,
  targetCol: number,
  targetRow: number,
  unlockedGates: readonly boolean[],
  secretDoorOpen: boolean = false
): boolean {
  const visited = new Uint8Array(GRID_ROWS * GRID_COLS);
  const queue: number[] = [startRow * GRID_COLS + startCol];
  visited[startRow * GRID_COLS + startCol] = 1;

  const isPassable = (c: number, r: number): boolean => {
    if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return false;
    const ch = PALACE_GRID_ROWS[r][c];
    if (ch === '#') return false;
    if (ch === 'S') return secretDoorOpen;
    const gateIdx = getGateIndexFromChar(ch);
    if (gateIdx >= 0) {
      return Boolean(unlockedGates[gateIdx]);
    }
    return true;
  };

  let head = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (head < queue.length) {
    const cur = queue[head++];
    const r = Math.floor(cur / GRID_COLS);
    const c = cur % GRID_COLS;
    if (c === targetCol && r === targetRow) return true;

    for (const [dc, dr] of dirs) {
      const nc = c + dc;
      const nr = r + dr;
      if (!isPassable(nc, nr)) continue;
      const idx = nr * GRID_COLS + nc;
      if (!visited[idx]) {
        visited[idx] = 1;
        queue.push(idx);
      }
    }
  }

  return false;
}
