/**
 * Pure, unit-testable state engines for the Purim gate-opening mini-games:
 * 1. Purim Symbol Memory Match (unlocks Gate #4 - גלריית העמודים)
 * 2. Royal Mishloach Manot Basket Assembly (unlocks Gate #7 - אולם המשתה)
 * 3. Royal Decree Decoder (unlocks Gate #8 - חדר הסופרים והאיגרות)
 */
import type { AgeTier } from './riddles';

// ---------------------------------------------------------------------------
// 1. PURIM SYMBOL MEMORY MATCH (Gate #3)
// ---------------------------------------------------------------------------

export type PurimMemorySymbolId = 'crown' | 'scroll' | 'grogger' | 'hamantaschen';

export interface PurimMemorySymbolDef {
  id: PurimMemorySymbolId;
  label: string;
  accentHex: string;
}

export const PURIM_MEMORY_SYMBOLS: readonly PurimMemorySymbolDef[] = [
  { id: 'crown', label: 'כתר אסתר', accentHex: '#f59e0b' },
  { id: 'scroll', label: 'מגילת אסתר', accentHex: '#eab308' },
  { id: 'grogger', label: 'רעשן פורים', accentHex: '#dc2626' },
  { id: 'hamantaschen', label: 'אוזן המן', accentHex: '#d97706' },
];

export const MEMORY_TOTAL_PAIRS = PURIM_MEMORY_SYMBOLS.length;
export const MEMORY_BONUS_POINTS = 75;

export interface MemoryCard {
  cardId: number;
  symbolId: PurimMemorySymbolId;
  label: string;
  flipped: boolean;
  matched: boolean;
}

export interface MemoryGameState {
  cards: MemoryCard[];
  openCardIds: number[]; // max 2 currently revealed unmatched cards
  matchedPairs: number;
  moves: number;
  awaitingMismatchHide: boolean;
  completed: boolean;
}

function shuffleCopy<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function createMemoryGameState(rng: () => number = Math.random): MemoryGameState {
  const doubled = [
    ...PURIM_MEMORY_SYMBOLS,
    ...PURIM_MEMORY_SYMBOLS,
  ];
  const shuffled = shuffleCopy(doubled, rng);
  const cards: MemoryCard[] = shuffled.map((sym, idx) => ({
    cardId: idx,
    symbolId: sym.id,
    label: sym.label,
    flipped: false,
    matched: false,
  }));

  return {
    cards,
    openCardIds: [],
    matchedPairs: 0,
    moves: 0,
    awaitingMismatchHide: false,
    completed: false,
  };
}

export function flipMemoryCard(
  state: MemoryGameState,
  cardId: number
): {
  state: MemoryGameState;
  outcome: 'ignored' | 'first_flipped' | 'matched' | 'mismatched';
} {
  if (state.completed || state.awaitingMismatchHide) {
    return { state, outcome: 'ignored' };
  }
  const target = state.cards.find((c) => c.cardId === cardId);
  if (!target || target.flipped || target.matched) {
    return { state, outcome: 'ignored' };
  }

  const nextCards = state.cards.map((c) =>
    c.cardId === cardId ? { ...c, flipped: true } : c
  );

  if (state.openCardIds.length === 0) {
    return {
      state: {
        ...state,
        cards: nextCards,
        openCardIds: [cardId],
      },
      outcome: 'first_flipped',
    };
  }

  const firstId = state.openCardIds[0];
  const firstCard = nextCards.find((c) => c.cardId === firstId)!;
  const secondCard = nextCards.find((c) => c.cardId === cardId)!;
  const nextMoves = state.moves + 1;

  if (firstCard.symbolId === secondCard.symbolId) {
    const matchedCards = nextCards.map((c) =>
      c.cardId === firstId || c.cardId === cardId
        ? { ...c, flipped: true, matched: true }
        : c
    );
    const nextPairs = state.matchedPairs + 1;
    const completed = nextPairs >= MEMORY_TOTAL_PAIRS;
    return {
      state: {
        cards: matchedCards,
        openCardIds: [],
        matchedPairs: nextPairs,
        moves: nextMoves,
        awaitingMismatchHide: false,
        completed,
      },
      outcome: 'matched',
    };
  }

  return {
    state: {
      ...state,
      cards: nextCards,
      openCardIds: [firstId, cardId],
      moves: nextMoves,
      awaitingMismatchHide: true,
    },
    outcome: 'mismatched',
  };
}

export function resolveMemoryMismatch(state: MemoryGameState): MemoryGameState {
  if (!state.awaitingMismatchHide) return state;
  const openSet = new Set(state.openCardIds);
  return {
    ...state,
    cards: state.cards.map((c) =>
      openSet.has(c.cardId) && !c.matched ? { ...c, flipped: false } : c
    ),
    openCardIds: [],
    awaitingMismatchHide: false,
  };
}

// ---------------------------------------------------------------------------
// 2. ROYAL MISHLOACH MANOT BASKET ASSEMBLY (Gate #4)
// ---------------------------------------------------------------------------

export type MishloachItemId =
  | 'hamantaschen'
  | 'grapeJuice'
  | 'candy'
  | 'cookie'
  | 'grapes'
  | 'oldShoe'
  | 'broom'
  | 'stone'
  | 'hamanHat';

export interface MishloachItemDef {
  id: MishloachItemId;
  label: string;
  isValidTreat: boolean;
  wrongQuip?: string;
}

export const MISHLOACH_ITEMS: readonly MishloachItemDef[] = [
  { id: 'hamantaschen', label: 'אוזן המן', isValidTreat: true },
  { id: 'grapeJuice', label: 'מיץ ענבים', isValidTreat: true },
  { id: 'candy', label: 'סוכריית פורים', isValidTreat: true },
  { id: 'cookie', label: 'עוגייה מלכותית', isValidTreat: true },
  { id: 'grapes', label: 'אשכול ענבים', isValidTreat: true },
  {
    id: 'oldShoe',
    label: 'נעל ישנה',
    isValidTreat: false,
    wrongQuip: 'אופס! נעל ישנה לא טעימה במשלוח מנות — בחרו מאכלים או משקה!',
  },
  {
    id: 'broom',
    label: 'מטאטא',
    isValidTreat: false,
    wrongQuip: 'המטאטא שייך לניקיון הארמון, לא לסלסילת משלוח המנות!',
  },
  {
    id: 'stone',
    label: 'אבן מהגינה',
    isValidTreat: false,
    wrongQuip: 'אבן היא קשה מדי לשיניים! חפשו ממתקים, מאפים ופירות מתוקים.',
  },
  {
    id: 'hamanHat',
    label: 'כובע המן',
    isValidTreat: false,
    wrongQuip: 'הכובע של המן נחמד לתחפושת, אבל במשלוח מנות שמים אוכל ושתייה!',
  },
];

export const MISHLOACH_TARGET_COUNT = 5;
export const MISHLOACH_BONUS_POINTS = 75;

export interface MishloachGameState {
  items: MishloachItemDef[];
  packedIds: MishloachItemId[];
  lastMessage: { type: 'packed' | 'wrong' | 'complete'; text: string } | null;
  mistakes: number;
  completed: boolean;
}

export function createMishloachGameState(
  rng: () => number = Math.random
): MishloachGameState {
  return {
    items: shuffleCopy(MISHLOACH_ITEMS, rng),
    packedIds: [],
    lastMessage: null,
    mistakes: 0,
    completed: false,
  };
}

export function selectMishloachItem(
  state: MishloachGameState,
  itemId: MishloachItemId
): {
  state: MishloachGameState;
  outcome: 'ignored' | 'packed' | 'wrong' | 'completed';
} {
  if (state.completed) return { state, outcome: 'ignored' };
  const item = state.items.find((it) => it.id === itemId);
  if (!item) return { state, outcome: 'ignored' };

  if (state.packedIds.includes(itemId)) {
    return { state, outcome: 'ignored' };
  }

  if (!item.isValidTreat) {
    return {
      state: {
        ...state,
        mistakes: state.mistakes + 1,
        lastMessage: {
          type: 'wrong',
          text: item.wrongQuip ?? 'זה אינו מאכל למשלוח מנות — נסו פריט טעים!',
        },
      },
      outcome: 'wrong',
    };
  }

  const nextPacked = [...state.packedIds, itemId];
  const completed = nextPacked.length >= MISHLOACH_TARGET_COUNT;

  return {
    state: {
      ...state,
      packedIds: nextPacked,
      completed,
      lastMessage: completed
        ? {
            type: 'complete',
            text: 'משלוח המנות המלכותי מוכן ומלא בכל טוב! שער אולם המשתה נפתח!',
          }
        : {
            type: 'packed',
            text: `יאמי! הוספתם ${item.label} לסלסילת משלוח המנות (${nextPacked.length}/${MISHLOACH_TARGET_COUNT})`,
          },
    },
    outcome: completed ? 'completed' : 'packed',
  };
}

// ---------------------------------------------------------------------------
// 3. ROYAL DECREE DECODER (Gate #8 - חדר הסופרים והאיגרות)
// ---------------------------------------------------------------------------

export const DECREE_BONUS_POINTS = 75;

export interface DecreeWordOption {
  id: string;
  text: string;
  isCorrectWord: boolean;
}

export interface DecreePuzzleTemplate {
  id: string;
  ageTier: AgeTier;
  title: string;
  /** Always 4 segments surrounding 3 blanks: seg[0] [blank0] seg[1] [blank1] seg[2] [blank2] seg[3] */
  segments: [string, string, string, string];
  answers: [string, string, string];
  distractors: [string, string, string];
  slotHints: [string, string, string];
}

export const ROYAL_DECREE_TEMPLATES: readonly DecreePuzzleTemplate[] = [
  {
    id: 'young-scepter',
    ageTier: 'young',
    title: 'איגרת השמחה של שושן',
    segments: ['הַמֶּלֶךְ אֲחַשְׁוֵרוֹשׁ הוֹשִׁיט לְ', ' אֶת ', ' וְחָגְגוּ בְּשִׂמְחָה בְּעִיר ', '!'],
    answers: ['אסתר', 'שרביט הזהב', 'שושן'],
    distractors: ['המן', 'מטאטא', 'מצרים'],
    slotHints: [
      'שם המלכה האמיצה שהצילה את העם',
      'המקל המלכותי הנוצץ של המלך',
      'שם עיר הבירה שבה עמד הארמון',
    ],
  },
  {
    id: 'young-mitzvot',
    ageTier: 'young',
    title: 'איגרת מנהגי הפורים',
    segments: ['בְּחַג הַפּוּרִים שׁוֹלְחִים ', ' לַחֲבֵרִים, מְסוֹבְבִים ', ' וְאוֹכְלִים ', '!'],
    answers: ['משלוח מנות', 'רעשן', 'אוזן המן'],
    distractors: ['מצה', 'סוכה', 'שופר'],
    slotHints: [
      'סלסילת ממתקים ומתנות לחבר',
      'כלי מסתובב שעושה רעש בשם המן',
      'עוגייה מתוקה בצורת משולש',
    ],
  },
  {
    id: 'older-orah',
    ageTier: 'older',
    title: 'פסוק השמחה במגילת אסתר',
    segments: ['לַיְּהוּדִים הָיְתָה ', ' וְשִׂמְחָה וְ', ' וִ', '!'],
    answers: ['אורה', 'ששון', 'יקר'],
    distractors: ['חושך', 'עצב', 'מלחמה'],
    slotHints: [
      'מילה נרדפת לאור גדול (רמז: "הייתה ___ ושמחה")',
      'מילה מקראית לשמחה וגיל',
      'כבוד וגדולה ("וששון ו___")',
    ],
  },
  {
    id: 'older-signet',
    ageTier: 'older',
    title: 'איגרת טבעת החותם',
    segments: ['וַיָּסַר הַמֶּלֶךְ אֶת ', ' וַיִּתְּנָהּ לְ', ' לַחְתֹּם עַל ', ' הַהַצָּלָה!'],
    answers: ['טבעתו', 'מרדכי', 'איגרות'],
    distractors: ['חרבו', 'המן', 'עמודי'],
    slotHints: [
      'תכשיט החותם שהמלך הסיר מידו',
      'הגיבור היהודי שקיבל את החותם',
      'המכתבים המלכותיים שנשלחו ל-127 המדינות',
    ],
  },
];

export interface DecreeGameState {
  template: DecreePuzzleTemplate;
  filledSlots: [string | null, string | null, string | null];
  activeSlotIndex: number; // 0, 1, 2, or 3 when complete
  wordBank: DecreeWordOption[];
  usedWordIds: string[];
  mistakes: number;
  lastMessage: { type: 'placed' | 'wrong' | 'complete'; text: string } | null;
  completed: boolean;
}

export function createDecreeGameState(
  ageTier: AgeTier = 'older',
  rng: () => number = Math.random
): DecreeGameState {
  const candidates = ROYAL_DECREE_TEMPLATES.filter((t) => t.ageTier === ageTier);
  const pool = candidates.length > 0 ? candidates : ROYAL_DECREE_TEMPLATES;
  const chosen = pool[Math.floor(rng() * pool.length) % pool.length];

  const options: DecreeWordOption[] = [
    ...chosen.answers.map((text, idx) => ({
      id: `ans-${idx}`,
      text,
      isCorrectWord: true,
    })),
    ...chosen.distractors.map((text, idx) => ({
      id: `dist-${idx}`,
      text,
      isCorrectWord: false,
    })),
  ];

  return {
    template: chosen,
    filledSlots: [null, null, null],
    activeSlotIndex: 0,
    wordBank: shuffleCopy(options, rng),
    usedWordIds: [],
    mistakes: 0,
    lastMessage: null,
    completed: false,
  };
}

export function selectDecreeWord(
  state: DecreeGameState,
  wordId: string
): {
  state: DecreeGameState;
  outcome: 'ignored' | 'placed' | 'wrong' | 'completed';
} {
  if (state.completed || state.activeSlotIndex >= 3) {
    return { state, outcome: 'ignored' };
  }
  if (state.usedWordIds.includes(wordId)) {
    return { state, outcome: 'ignored' };
  }
  const chosen = state.wordBank.find((w) => w.id === wordId);
  if (!chosen) {
    return { state, outcome: 'ignored' };
  }

  const expectedText = state.template.answers[state.activeSlotIndex];
  if (chosen.text !== expectedText) {
    return {
      state: {
        ...state,
        mistakes: state.mistakes + 1,
        lastMessage: {
          type: 'wrong',
          text: `המילה "${chosen.text}" לא מתאימה לכאן — רמז: ${state.template.slotHints[state.activeSlotIndex]}!`,
        },
      },
      outcome: 'wrong',
    };
  }

  const nextSlots: [string | null, string | null, string | null] = [
    state.filledSlots[0],
    state.filledSlots[1],
    state.filledSlots[2],
  ];
  nextSlots[state.activeSlotIndex] = chosen.text;
  const nextActive = state.activeSlotIndex + 1;
  const completed = nextActive >= 3;

  return {
    state: {
      ...state,
      filledSlots: nextSlots,
      activeSlotIndex: nextActive,
      usedWordIds: [...state.usedWordIds, wordId],
      completed,
      lastMessage: completed
        ? {
            type: 'complete',
            text: 'איגרת המלך נחתמה בטבעת הזהב! שער חדר הסופרים נפתח!',
          }
        : {
            type: 'placed',
            text: `מצוין! המילה "${chosen.text}" שובצה במקום (${nextActive}/3).`,
          },
    },
    outcome: completed ? 'completed' : 'placed',
  };
}
