import { TILE_SIZE, ZONE_NAMES, gridToWorld } from './palaceMap';
import { AgeTier } from './riddles';

export type NpcCharacterId = 'mordechai' | 'hatach' | 'hegai' | 'charvona' | 'esther';

export interface PalaceNpcDef {
  id: number; // 0..4 (index into PALACE_NPCS)
  zoneIndex: number; // 0..9 matching the palace room & scroll index
  characterId: NpcCharacterId;
  name: string;
  role: string;
  zoneName: string;
  gridX: number;
  gridZ: number;
  worldX: number;
  worldZ: number;
  facingYaw: number;
  robeHex: number;
  accentHex: number;
  hasCrown?: boolean;
  hasBeard?: boolean;
  hasScrollProp?: boolean;
  hasScepter?: boolean;
  dialogueYoung: string;
  dialogueOlder: string;
  scrollDirectionHint: string;
}

export interface ZoneVisualTheme {
  zoneIndex: number;
  name: string;
  subtitle: string;
  wallTintHex: number;
  floorTintHex: number;
  ceilingTintHex: number;
  minimapFloorHex: string;
  hudAccentHex: string;
}

export const ZONE_THEMES: readonly ZoneVisualTheme[] = [
  {
    zoneIndex: 0,
    name: ZONE_NAMES[0],
    subtitle: 'שער הארמון המלכותי',
    wallTintHex: 0xfff8ec,
    floorTintHex: 0xf7ecd8,
    ceilingTintHex: 0xf8ebd4,
    minimapFloorHex: '#dec9a4',
    hudAccentHex: '#ffd24c',
  },
  {
    zoneIndex: 1,
    name: ZONE_NAMES[1],
    subtitle: 'גינת ביתן המלך — עצי הדס וטיפוס למרפסת',
    wallTintHex: 0xe3f2dc,
    floorTintHex: 0xd5ebd0,
    ceilingTintHex: 0xdff0e3,
    minimapFloorHex: '#bfd8b8',
    hudAccentHex: '#86efac',
  },
  {
    zoneIndex: 2,
    name: ZONE_NAMES[2],
    subtitle: 'מעברי האבן המסועפים של הארמון',
    wallTintHex: 0xf5e8d0,
    floorTintHex: 0xebd9b7,
    ceilingTintHex: 0xf4e4c7,
    minimapFloorHex: '#d5be95',
    hudAccentHex: '#fcd34d',
  },
  {
    zoneIndex: 3,
    name: ZONE_NAMES[3],
    subtitle: 'אולם השיש התכול — אתגר הזיכרון',
    wallTintHex: 0xdce9f9,
    floorTintHex: 0xd2e2f5,
    ceilingTintHex: 0xe0ecfa,
    minimapFloorHex: '#b9cde3',
    hudAccentHex: '#93c5fd',
  },
  {
    zoneIndex: 4,
    name: ZONE_NAMES[4],
    subtitle: 'גנזך המגילות — שמועות על כפתור זהב סודי!',
    wallTintHex: 0xefe3f8,
    floorTintHex: 0xe4d4f2,
    ceilingTintHex: 0xf1e6fa,
    minimapFloorHex: '#cbb8df',
    hudAccentHex: '#d8b4fe',
  },
  {
    zoneIndex: 5,
    name: ZONE_NAMES[5],
    subtitle: 'חצר המור והבשמים — טיפוס למרפסת הגבוהה',
    wallTintHex: 0xd8f3ee,
    floorTintHex: 0xc9ebe4,
    ceilingTintHex: 0xdcf5f0,
    minimapFloorHex: '#aad8ce',
    hudAccentHex: '#5eead4',
  },
  {
    zoneIndex: 6,
    name: ZONE_NAMES[6],
    subtitle: 'שולחנות המשתה — אתגר משלוח המנות',
    wallTintHex: 0xfae1d4,
    floorTintHex: 0xf2d2c2,
    ceilingTintHex: 0xf7dfd2,
    minimapFloorHex: '#e4bfa9',
    hudAccentHex: '#fdba74',
  },
  {
    zoneIndex: 7,
    name: ZONE_NAMES[7],
    subtitle: 'לשכת הסופרים — אתגר פענוח איגרת המלך',
    wallTintHex: 0xe5e7fb,
    floorTintHex: 0xd8dcf7,
    ceilingTintHex: 0xe8eafc,
    minimapFloorHex: '#bdc3e8',
    hudAccentHex: '#a5b4fc',
  },
  {
    zoneIndex: 8,
    name: ZONE_NAMES[8],
    subtitle: 'מבוך אוצרות הזהב של שושן',
    wallTintHex: 0xfcf0c8,
    floorTintHex: 0xf6e4ae,
    ceilingTintHex: 0xfbf0cc,
    minimapFloorHex: '#e5d191',
    hudAccentHex: '#fde047',
  },
  {
    zoneIndex: 9,
    name: ZONE_NAMES[9],
    subtitle: 'מבואת המלך — המגילה העשירית ואתגר הרעשן',
    wallTintHex: 0xfce6d8,
    floorTintHex: 0xf4d6c4,
    ceilingTintHex: 0xfae8dc,
    minimapFloorHex: '#e2bda8',
    hudAccentHex: '#fb923c',
  },
  {
    zoneIndex: 10,
    name: ZONE_NAMES[10],
    subtitle: 'היכל המלכות של אחשוורוש',
    wallTintHex: 0xfce4ec,
    floorTintHex: 0xf4dce4,
    ceilingTintHex: 0xfbe7ee,
    minimapFloorHex: '#e6c2cf',
    hudAccentHex: '#f9a8d4',
  },
];

export function getZoneTheme(zoneIndex: number): ZoneVisualTheme {
  const idx = Math.max(0, Math.min(ZONE_THEMES.length - 1, zoneIndex));
  return ZONE_THEMES[idx];
}

function makeNpc(
  def: Omit<PalaceNpcDef, 'worldX' | 'worldZ' | 'zoneName'>
): PalaceNpcDef {
  const pos = gridToWorld(def.gridX, def.gridZ);
  return {
    ...def,
    worldX: pos.x,
    worldZ: pos.z,
    zoneName: ZONE_NAMES[def.zoneIndex],
  };
}

/**
 * 5 iconic Megillat Esther NPCs placed along the 10-room royal journey
 * (Zones 0, 1, 3, 6, 9). Talking to all 5 unlocks the "ידיד גיבורי המגילה" achievement!
 */
export const PALACE_NPCS: readonly PalaceNpcDef[] = [
  makeNpc({
    id: 0,
    zoneIndex: 0,
    characterId: 'mordechai',
    name: 'מרדכי היהודי',
    role: 'יושב בשער המלך',
    gridX: 6,
    gridZ: 64,
    facingYaw: 0.45,
    robeHex: 0x1d4ed8,
    accentHex: 0xf4c95d,
    hasBeard: true,
    hasScrollProp: true,
    dialogueYoung:
      'שלום לכם, חברים אמיצים! אני מרדכי. לפניכם 10 חדרים מופלאים בארמון, ובכל חדר מחכה מגילה זוהרת שפותחת את שער הזהב!',
    dialogueOlder:
      'ברוכים הבאים לשער ארמון שושן! אני מרדכי היהודי. כדי להגיע אל חדר הכס ולהציל את השמחה, עליכם לאסוף את 10 המגילות החתומות — וחפשו גם סודות נסתרים בקירות!',
    scrollDirectionHint: 'המגילה הראשונה של אולם הכניסה מרחפת בצד ימין של האולם!',
  }),
  makeNpc({
    id: 1,
    zoneIndex: 1,
    characterId: 'hatach',
    name: 'התך',
    role: 'שליח המלכה אסתר',
    gridX: 6,
    gridZ: 58,
    facingYaw: -0.35,
    robeHex: 0x15803d,
    accentHex: 0xfde047,
    hasScrollProp: true,
    dialogueYoung:
      'איזה יופי שהגעתם לגינת הארמון! אני התך, השליח של אסתר. המגילה כאן נמצאת גבוה על מרפסת הזהב — קפצו על הארגז ובמת השיש כדי להגיע אליה!',
    dialogueOlder:
      'זוהי גינת ביתן המלך, מוקפת עצי הדס ומזרקות. כמשרתה הנאמן של אסתר אני מעביר מסרים בשושן — טפסו בקפיצה [רווח] אל המרפסת הגבוהה כדי להשיג את המגילה!',
    scrollDirectionHint: 'המגילה השנייה מרחפת גבוה בצד הימני-צפוני — טפסו על הארגז ובמת השיש!',
  }),
  makeNpc({
    id: 2,
    zoneIndex: 3,
    characterId: 'hegai',
    name: 'הגיי',
    role: 'שומר הארמון',
    gridX: 8,
    gridZ: 47,
    facingYaw: -0.3,
    robeHex: 0x4338ca,
    accentHex: 0x38bdf8,
    hasBeard: true,
    dialogueYoung:
      'ברוכים הבאים לגלריית העמודים התכולים! שמועה אומרת שבחדר הבא (ספריית המגילות) מסתתר כפתור זהב סודי בקיר שפותח חדר סתרים!',
    dialogueOlder:
      'התבוננו בעמודי השיש והתכלת של הגלריה המלכותית. טיפ מסודי של שומר הארמון: בספריית המגילות שמעבר לשער מסתתר כפתור זהב בקיר המערבי הפותח חדר סתרים!',
    scrollDirectionHint: 'המגילה הרביעית מחכה בפינה הימנית-צפונית ותפתח את אתגר הזיכרון!',
  }),
  makeNpc({
    id: 3,
    zoneIndex: 6,
    characterId: 'charvona',
    name: 'חרבונה',
    role: 'מסריסי המלך',
    gridX: 7,
    gridZ: 29,
    facingYaw: 0.4,
    robeHex: 0x991b1b,
    accentHex: 0xfbbf24,
    hasBeard: true,
    dialogueYoung:
      'פורים שמח באולם המשתה! אני חרבונה. השולחנות עמוסים בגביעי זהב ואוזני המן — אספו את המגילה השביעית והכינו משלוח מנות מלכותי!',
    dialogueOlder:
      'ברוכים הבאים לאולם המשתה המפואר! כאן ערכה אסתר את שני המשתאות הגורליים למלך ולהמן. אחרי שתפתרו את המגילה כאן, מחכים לכם חדר הסופרים ומבוך האוצר!',
    scrollDirectionHint: 'עברו מעבר לשולחן המשתה אל הפינה הימנית העליונה למגילה השביעית!',
  }),
  makeNpc({
    id: 4,
    zoneIndex: 9,
    characterId: 'esther',
    name: 'אסתר המלכה',
    role: 'מלכת שושן',
    gridX: 11,
    gridZ: 11,
    facingYaw: -0.45,
    robeHex: 0x7e22ce,
    accentHex: 0xfacc15,
    hasCrown: true,
    hasScepter: true,
    dialogueYoung:
      'כמה משמח לראות אתכם מגיעים עד הנה! אני המלכה אסתר. נשארה רק המגילה העשירית והאחרונה על המרפסת הגבוהה לפני חדר הכס!',
    dialogueOlder:
      'כל הכבוד על המסע האמיץ לאורך כל 10 חדרי הארמון! טפסו אל המגילה העשירית על המרפסת, סובבו את רעשן הפורים — וחדר הכס של המלך ייפתח בפניכם!',
    scrollDirectionHint: 'המגילה העשירית והאחרונה מחכה גבוה על מרפסת הזהב מימין!',
  }),
];

export const NPC_TALK_BONUS_POINTS = 30;
export const NPC_INTERACT_RADIUS = 4.6;

export function getNpcDialogueForAge(npc: PalaceNpcDef, ageTier: AgeTier): string {
  return ageTier === 'young' ? npc.dialogueYoung : npc.dialogueOlder;
}

/**
 * Zone row bounds (inclusive in grid row coordinates) matching getZoneIndexForZ.
 */
export const ZONE_ROW_BOUNDS: readonly { zoneIndex: number; minRow: number; maxRow: number }[] = [
  { zoneIndex: 0, minRow: 61.5, maxRow: 68 },
  { zoneIndex: 1, minRow: 55.5, maxRow: 61.5 },
  { zoneIndex: 2, minRow: 49.5, maxRow: 55.5 },
  { zoneIndex: 3, minRow: 43.5, maxRow: 49.5 },
  { zoneIndex: 4, minRow: 37.5, maxRow: 43.5 },
  { zoneIndex: 5, minRow: 31.5, maxRow: 37.5 },
  { zoneIndex: 6, minRow: 25.5, maxRow: 31.5 },
  { zoneIndex: 7, minRow: 19.5, maxRow: 25.5 },
  { zoneIndex: 8, minRow: 13.5, maxRow: 19.5 },
  { zoneIndex: 9, minRow: 7.5, maxRow: 13.5 },
  { zoneIndex: 10, minRow: 0, maxRow: 7.5 },
];

export function getZoneFloorRectWorld(zoneIndex: number): {
  centerZ: number;
  depth: number;
} {
  const b = ZONE_ROW_BOUNDS[zoneIndex] ?? ZONE_ROW_BOUNDS[0];
  const minZ = b.minRow * TILE_SIZE;
  const maxZ = b.maxRow * TILE_SIZE;
  return {
    centerZ: (minZ + maxZ) * 0.5,
    depth: maxZ - minZ,
  };
}
