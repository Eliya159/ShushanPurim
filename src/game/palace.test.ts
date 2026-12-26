import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLIMB_PLATFORMS,
  GATES,
  GRID_COLS,
  GRID_ROWS,
  HIDDEN_ORNAMENTS,
  PALACE_GRID_ROWS,
  PLAYER_SPAWN,
  SCROLLS,
  SECRET_ROOM,
  THRONE_POS,
  TILE_SIZE,
  createInitialVerticalState,
  getSupportingSurface,
  getZoneIndexForZ,
  gridToWorld,
  isCellReachable,
  isWorldPosOnCarpet,
  resolveMovementCollision,
  resolveMovementCollision3D,
  stepVerticalPhysics,
  worldToGrid,
} from './palaceMap';
import {
  PALACE_NPCS,
  ZONE_THEMES,
  getNpcDialogueForAge,
  getZoneTheme,
} from './palaceNpcs';
import {
  PURIM_RIDDLES,
  PURIM_RIDDLES_OLDER,
  PURIM_RIDDLES_YOUNG,
  selectRunRiddles,
} from './riddles';
import {
  CHALLENGE_TIME_LIMIT_SEC,
  HINT_PENALTY,
  WRONG_ANSWER_PENALTY,
  applyScorePenalty,
  calculateRiddleSolveDelta,
  calculateStars,
  calculateVictoryBonus,
  formatTimer,
  getDisplayTimerSeconds,
  mergeBestRecord,
} from './gameLogic';
import {
  ACHIEVEMENTS,
  SPEED_RUN_LIMIT_SEC,
  TREASURE_HUNTER_SCORE_THRESHOLD,
  countUnlockedAchievements,
  evaluateRunAchievements,
} from './achievements';
import {
  GROGGER_BONUS_POINTS,
  GROGGER_MAX_PROGRESS,
  applyGroggerSpin,
  createInitialGroggerState,
  getGroggerStageLabel,
  tickGroggerState,
} from './grogger';
import {
  MAX_LEADERBOARD_ENTRIES,
  MAX_PLAYER_NAME_LENGTH,
  addLeaderboardEntry,
  filterLeaderboardEntries,
  sanitizePlayerName,
} from './leaderboard';
import {
  DECREE_BONUS_POINTS,
  MEMORY_BONUS_POINTS,
  MEMORY_TOTAL_PAIRS,
  MISHLOACH_BONUS_POINTS,
  MISHLOACH_ITEMS,
  MISHLOACH_TARGET_COUNT,
  createDecreeGameState,
  createMemoryGameState,
  createMishloachGameState,
  flipMemoryCard,
  resolveMemoryMismatch,
  selectDecreeWord,
  selectMishloachItem,
} from './purimMiniGames';

test('11-zone palace grid is rectangular and all 10 gates are framed by solid wall jambs', () => {
  assert.equal(PALACE_GRID_ROWS.length, GRID_ROWS);
  for (const row of PALACE_GRID_ROWS) {
    assert.equal(row.length, GRID_COLS);
  }
  assert.equal(GATES.length, 10);
  assert.equal(SCROLLS.length, 10);
  assert.equal(HIDDEN_ORNAMENTS.length, 10);

  for (const gate of GATES) {
    const leftJamb = PALACE_GRID_ROWS[gate.row][gate.cols[0] - 1];
    const rightJamb = PALACE_GRID_ROWS[gate.row][gate.cols[1] + 1];
    assert.equal(leftJamb, '#', `Gate ${gate.id} missing left wall jamb`);
    assert.equal(rightJamb, '#', `Gate ${gate.id} missing right wall jamb`);
  }
});

test('BFS verifies progressive reachability of all 10 scrolls, 10 hidden ornaments, Secret Room, and King Throne', () => {
  const spawnCell = worldToGrid(PLAYER_SPAWN.x, PLAYER_SPAWN.z);
  const throneCell = worldToGrid(THRONE_POS.x, THRONE_POS.z);
  const unlocked = Array.from({ length: 10 }, () => false);

  // Scroll 0 and Ornament 0 must be reachable at start, while Zone 1+ items are blocked
  assert.equal(
    isCellReachable(spawnCell.col, spawnCell.row, SCROLLS[0].gridX, SCROLLS[0].gridZ, unlocked),
    true
  );
  assert.equal(
    isCellReachable(
      spawnCell.col,
      spawnCell.row,
      HIDDEN_ORNAMENTS[0].gridX,
      HIDDEN_ORNAMENTS[0].gridZ,
      unlocked
    ),
    true
  );
  assert.equal(
    isCellReachable(spawnCell.col, spawnCell.row, SCROLLS[1].gridX, SCROLLS[1].gridZ, unlocked),
    false
  );
  assert.equal(
    isCellReachable(spawnCell.col, spawnCell.row, throneCell.col, throneCell.row, unlocked),
    false
  );

  // Unlock gates one by one and confirm each next scroll & hidden ornament becomes reachable
  for (let i = 0; i < 10; i++) {
    unlocked[i] = true;
    if (i + 1 < 10) {
      assert.equal(
        isCellReachable(
          spawnCell.col,
          spawnCell.row,
          SCROLLS[i + 1].gridX,
          SCROLLS[i + 1].gridZ,
          unlocked
        ),
        true,
        `Scroll ${i + 1} should be reachable after unlocking gate ${i}`
      );
      assert.equal(
        isCellReachable(
          spawnCell.col,
          spawnCell.row,
          HIDDEN_ORNAMENTS[i + 1].gridX,
          HIDDEN_ORNAMENTS[i + 1].gridZ,
          unlocked
        ),
        true,
        `Hidden ornament ${i + 1} should be reachable after unlocking gate ${i}`
      );
    }

    // Once Gate 3 opens (entering Zone 4, Scroll Library), Secret Wall Button is reachable,
    // while Secret Treasure remains sealed behind 'S' until secretDoorOpen === true
    if (i === 3) {
      assert.equal(
        isCellReachable(
          spawnCell.col,
          spawnCell.row,
          SECRET_ROOM.buttonCol,
          SECRET_ROOM.buttonRow,
          unlocked,
          false
        ),
        true,
        'Secret Room golden wall button must be reachable in Zone 4'
      );
      assert.equal(
        isCellReachable(
          spawnCell.col,
          spawnCell.row,
          SECRET_ROOM.treasureCol,
          SECRET_ROOM.treasureRow,
          unlocked,
          false
        ),
        false,
        'Secret Room treasure must be blocked while secret door is closed'
      );
      assert.equal(
        isCellReachable(
          spawnCell.col,
          spawnCell.row,
          SECRET_ROOM.treasureCol,
          SECRET_ROOM.treasureRow,
          unlocked,
          true
        ),
        true,
        'Secret Room treasure must become reachable once secret door opens'
      );
    }
  }

  // With all 10 gates unlocked, Throne Room must be reachable
  assert.equal(
    isCellReachable(spawnCell.col, spawnCell.row, throneCell.col, throneCell.row, unlocked),
    true
  );
});

test('collision detection blocks walls, locked gates, and closed secret wall door until opened', () => {
  const locked = Array.from({ length: 10 }, () => false);
  const spawnResolved = resolveMovementCollision(PLAYER_SPAWN.x, PLAYER_SPAWN.z, locked);
  assert.ok(Math.abs(spawnResolved.x - PLAYER_SPAWN.x) < 0.001);
  assert.ok(Math.abs(spawnResolved.z - PLAYER_SPAWN.z) < 0.001);
  assert.equal(isWorldPosOnCarpet(PLAYER_SPAWN.x, PLAYER_SPAWN.z), true);
  assert.equal(isWorldPosOnCarpet(SCROLLS[0].worldX, SCROLLS[0].worldZ), false);

  // Attempting to push through locked Gate 0 should be clamped South of Gate 0
  const gate0 = GATES[0];
  const pushedIntoGate = resolveMovementCollision(gate0.worldX, gate0.worldZ + 0.1, locked);
  assert.ok(pushedIntoGate.z > gate0.worldZ + 0.5, 'Locked gate must block player');

  // Once Gate 0 is unlocked, passing straight through Gate 0 succeeds without clamping
  const unlocked0 = [true, ...Array.from({ length: 9 }, () => false)];
  const passedGate = resolveMovementCollision(gate0.worldX, gate0.worldZ, unlocked0);
  assert.ok(Math.abs(passedGate.z - gate0.worldZ) < 0.001, 'Unlocked gate must allow passage');

  // Secret wall door 'S' blocks collision while closed, allows free passage once opened
  const allOpen = Array.from({ length: 10 }, () => true);
  const doorWorld = gridToWorld(SECRET_ROOM.doorCol, SECRET_ROOM.doorRow);
  const blockedSecret = resolveMovementCollision3D(
    doorWorld.x + 0.2,
    doorWorld.z,
    0,
    allOpen,
    undefined,
    false
  );
  assert.ok(
    Math.abs(blockedSecret.x - (doorWorld.x + 0.2)) > 0.3,
    'Closed secret door must block player horizontally'
  );
  const openSecret = resolveMovementCollision3D(
    doorWorld.x,
    doorWorld.z,
    0,
    allOpen,
    undefined,
    true
  );
  assert.ok(
    Math.abs(openSecret.x - doorWorld.x) < 0.001,
    'Opened secret door must allow smooth entry'
  );

  assert.equal(getZoneIndexForZ(PLAYER_SPAWN.z), 0);
  assert.equal(getZoneIndexForZ(THRONE_POS.z), 10);
  assert.equal(getZoneIndexForZ(58 * TILE_SIZE), 1);
});

test('Purim riddle banks for Grades 1-3 and Grades 4-6 each have 20 graded Hebrew questions (40 total) selected progressively', () => {
  assert.equal(PURIM_RIDDLES_YOUNG.length, 20);
  assert.equal(PURIM_RIDDLES_OLDER.length, 20);
  assert.equal(PURIM_RIDDLES.length, 20);

  const seenIds = new Set<string>();
  for (const bank of [PURIM_RIDDLES_YOUNG, PURIM_RIDDLES_OLDER]) {
    const levelCounts = { easy: 0, medium: 0, hard: 0 };
    for (const r of bank) {
      assert.ok(!seenIds.has(r.id), `Duplicate riddle id ${r.id}`);
      seenIds.add(r.id);
      levelCounts[r.level]++;
      assert.equal(r.options.length, 4);
      assert.equal(r.wrongFeedback.length, 4);
      assert.ok(r.correctIndex >= 0 && r.correctIndex < 4);
      assert.ok(r.question.length > 8);
      assert.ok(r.hint.length > 8);
      assert.ok(r.npcClue.length > 8);
    }
    assert.deepEqual(levelCounts, { easy: 7, medium: 7, hard: 6 });
  }

  let seed = 42;
  const seededRng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const youngSelected = selectRunRiddles(10, 'young', seededRng);
  assert.equal(youngSelected.length, 10);
  assert.equal(new Set(youngSelected.map((q) => q.id)).size, 10);
  assert.ok(youngSelected.every((q) => q.ageTier === 'young'));
  assert.deepEqual(
    youngSelected.map((q) => q.level),
    ['easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'medium', 'hard', 'hard', 'hard']
  );

  const olderSelected = selectRunRiddles(10, 'older', seededRng);
  assert.equal(olderSelected.length, 10);
  assert.equal(new Set(olderSelected.map((q) => q.id)).size, 10);
  assert.ok(olderSelected.every((q) => q.ageTier === 'older'));
  assert.deepEqual(
    olderSelected.map((q) => q.level),
    ['easy', 'easy', 'easy', 'medium', 'medium', 'medium', 'medium', 'hard', 'hard', 'hard']
  );
});

test('all 5 Purim character NPCs stand on reachable open tiles and all 11 palace zones have distinct visual themes', () => {
  assert.equal(PALACE_NPCS.length, 5);
  assert.equal(ZONE_THEMES.length, 11);

  // Every zone has a unique wall and floor theme color
  assert.equal(new Set(ZONE_THEMES.map((z) => z.wallTintHex)).size, 11);
  assert.equal(new Set(ZONE_THEMES.map((z) => z.floorTintHex)).size, 11);
  assert.equal(getZoneTheme(1).name, 'חצר הגינה');
  assert.equal(getZoneTheme(10).name, 'חדר הכס של המלך');

  const spawnCell = worldToGrid(PLAYER_SPAWN.x, PLAYER_SPAWN.z);

  for (const npc of PALACE_NPCS) {
    assert.notEqual(
      PALACE_GRID_ROWS[npc.gridZ][npc.gridX],
      '#',
      `NPC ${npc.name} placed inside wall`
    );
    assert.ok(getNpcDialogueForAge(npc, 'young').length > 15);
    assert.ok(getNpcDialogueForAge(npc, 'older').length > 15);

    const scroll = SCROLLS[npc.zoneIndex];
    const ornament = HIDDEN_ORNAMENTS[npc.zoneIndex];
    assert.ok(
      npc.gridX !== scroll.gridX || npc.gridZ !== scroll.gridZ,
      `NPC ${npc.name} overlaps scroll ${npc.zoneIndex}`
    );
    assert.ok(
      npc.gridX !== ornament.gridX || npc.gridZ !== ornament.gridZ,
      `NPC ${npc.name} overlaps hidden ornament ${npc.zoneIndex}`
    );

    const unlockedBefore = Array.from({ length: 10 }, (_, idx) => idx < npc.zoneIndex);
    assert.equal(
      isCellReachable(spawnCell.col, spawnCell.row, npc.gridX, npc.gridZ, unlockedBefore),
      true,
      `NPC ${npc.name} in zone ${npc.zoneIndex} must be reachable`
    );
  }
});

test('scoring, hints, stars, 8-minute challenge timer, and best-record merging work accurately', () => {
  assert.equal(CHALLENGE_TIME_LIMIT_SEC, 480);
  assert.equal(calculateRiddleSolveDelta('normal', 0), 250);
  assert.equal(calculateRiddleSolveDelta('normal', 1), 200);
  assert.equal(calculateRiddleSolveDelta('challenge', 0), 300);

  assert.equal(applyScorePenalty(100, HINT_PENALTY), 60);
  assert.equal(applyScorePenalty(10, WRONG_ANSWER_PENALTY), 0);

  assert.equal(calculateVictoryBonus('normal', 180), 250);
  assert.equal(calculateVictoryBonus('challenge', 180), 250 + (CHALLENGE_TIME_LIMIT_SEC - 180));

  assert.equal(
    calculateStars({ difficulty: 'normal', elapsedSec: 320, hintsUsed: 2, wrongAnswers: 3 }),
    3
  );
  assert.equal(
    calculateStars({ difficulty: 'normal', elapsedSec: 420, hintsUsed: 4, wrongAnswers: 6 }),
    2
  );
  assert.equal(
    calculateStars({ difficulty: 'normal', elapsedSec: 600, hintsUsed: 6, wrongAnswers: 10 }),
    1
  );

  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(125), '02:05');
  assert.equal(getDisplayTimerSeconds('normal', 75), 75);
  assert.equal(getDisplayTimerSeconds('challenge', 75), CHALLENGE_TIME_LIMIT_SEC - 75);

  const first = mergeBestRecord(undefined, { score: 2200, elapsedSec: 240, stars: 3 });
  assert.equal(first.isNewBest, true);
  assert.equal(first.record.bestScore, 2200);

  const worse = mergeBestRecord(first.record, { score: 1900, elapsedSec: 260, stars: 2 });
  assert.equal(worse.isNewBest, false);
  assert.equal(worse.record.bestScore, 2200);
  assert.equal(worse.record.bestTimeSec, 240);

  const better = mergeBestRecord(first.record, { score: 2950, elapsedSec: 210, stars: 3 });
  assert.equal(better.isNewBest, true);
  assert.equal(better.record.bestScore, 2950);
  assert.equal(better.record.bestTimeSec, 210);
});

test('all 12 achievements evaluate mid-run & victory milestones accurately and merge without duplicates', () => {
  assert.equal(ACHIEVEMENTS.length, 12);
  assert.equal(SPEED_RUN_LIMIT_SEC, 240);
  assert.equal(TREASURE_HUNTER_SCORE_THRESHOLD, 3000);

  // Mid-run unlocking all 7 mid-run achievements (ornaments, secret room, NPCs, climbing, mini-games, halfway, 3000+ score)
  const midRun = evaluateRunAchievements(
    {},
    {
      elapsedSec: 150,
      hintsUsed: 0,
      wrongAnswers: 0,
      ornamentsCollected: 10,
      totalOrnaments: 10,
      difficulty: 'normal',
      completedGame: false,
      score: 3150,
      scrollsSolved: 6,
      secretRoomFound: true,
      npcsTalkedCount: 5,
      totalNpcs: 5,
      elevatedScrollsSolved: 3,
      totalElevatedScrolls: 3,
      miniGamesCompleted: 4,
      totalMiniGames: 4,
    },
    1000
  );
  assert.equal(countUnlockedAchievements(midRun.updated), 7);
  assert.equal(midRun.newlyUnlocked.includes('all_ornaments'), true);
  assert.equal(midRun.newlyUnlocked.includes('secret_finder'), true);
  assert.equal(midRun.newlyUnlocked.includes('social_hero'), true);
  assert.equal(midRun.newlyUnlocked.includes('sky_climber'), true);
  assert.equal(midRun.newlyUnlocked.includes('minigame_champion'), true);
  assert.equal(midRun.newlyUnlocked.includes('halfway_explorer'), true);
  assert.equal(midRun.newlyUnlocked.includes('treasure_hunter'), true);

  // Completing in 225s (< 4m) with 0 hints, 0 wrong answers in challenge mode unlocks the remaining 5 victory achievements
  const fullVictory = evaluateRunAchievements(
    midRun.updated,
    {
      elapsedSec: 225,
      hintsUsed: 0,
      wrongAnswers: 0,
      ornamentsCollected: 10,
      totalOrnaments: 10,
      difficulty: 'challenge',
      completedGame: true,
      score: 3600,
      scrollsSolved: 10,
      secretRoomFound: true,
      npcsTalkedCount: 5,
      totalNpcs: 5,
      elevatedScrollsSolved: 3,
      totalElevatedScrolls: 3,
      miniGamesCompleted: 4,
      totalMiniGames: 4,
    },
    2000
  );
  assert.equal(countUnlockedAchievements(fullVictory.updated), 12);
  assert.equal(fullVictory.newlyUnlocked.length, 5);
  assert.equal(fullVictory.newlyUnlocked.includes('speed_runner'), true);
  assert.equal(fullVictory.newlyUnlocked.includes('no_hints'), true);
  assert.equal(fullVictory.newlyUnlocked.includes('flawless_scholar'), true);
  assert.equal(fullVictory.newlyUnlocked.includes('challenge_master'), true);
  assert.equal(fullVictory.newlyUnlocked.includes('first_escape'), true);

  // Slow run (>= 240s) with hints should NOT unlock speed_runner or no_hints
  const slowRun = evaluateRunAchievements(
    {},
    {
      elapsedSec: 250,
      hintsUsed: 2,
      wrongAnswers: 1,
      ornamentsCollected: 3,
      totalOrnaments: 10,
      difficulty: 'normal',
      completedGame: true,
      score: 1800,
      scrollsSolved: 10,
    },
    3000
  );
  assert.deepEqual(slowRun.newlyUnlocked.sort(), ['first_escape', 'halfway_explorer']);
});

test("Purim Ra'ashan (Grogger) mini-game accumulates spins, decays smoothly, and completes cleanly", () => {
  let state = createInitialGroggerState();
  assert.equal(state.progress, 0);
  assert.equal(state.completed, false);
  assert.ok(getGroggerStageLabel(0).length > 5);

  state = applyGroggerSpin(state);
  assert.equal(state.spins, 1);
  assert.ok(state.progress > 0 && state.progress < GROGGER_MAX_PROGRESS);
  assert.ok(state.angularVelocity > 0);

  const afterDecay = tickGroggerState(state, 0.2);
  assert.ok(afterDecay.progress < state.progress && afterDecay.progress >= 0);
  assert.ok(afterDecay.angularVelocity < state.angularVelocity);

  for (let i = 0; i < 15; i++) {
    state = applyGroggerSpin(state);
  }
  assert.equal(state.progress, GROGGER_MAX_PROGRESS);
  assert.equal(state.completed, true);
  assert.equal(GROGGER_BONUS_POINTS, 75);
  assert.ok(getGroggerStageLabel(100).includes('נשבר'));

  const completedTick = tickGroggerState(state, 0.2);
  assert.equal(completedTick.progress, GROGGER_MAX_PROGRESS);
  assert.equal(completedTick.completed, true);
});

test('local classroom/family leaderboard sanitizes names, sorts by score then time, filters by age tier, and caps at 25', () => {
  assert.equal(sanitizePlayerName('   נועה   ג2  '), 'נועה ג2');
  assert.equal(sanitizePlayerName('   '), '');
  assert.equal(sanitizePlayerName('א'.repeat(40)).length, MAX_PLAYER_NAME_LENGTH);

  assert.throws(() => {
    addLeaderboardEntry([], {
      playerName: '   ',
      score: 900,
      elapsedSec: 120,
      stars: 3,
      ageTier: 'young',
      difficulty: 'normal',
    });
  });

  let board = addLeaderboardEntry(
    [],
    {
      playerName: 'נועה',
      score: 1200,
      elapsedSec: 145,
      stars: 3,
      ageTier: 'young',
      difficulty: 'normal',
    },
    1000
  ).entries;

  const res2 = addLeaderboardEntry(
    board,
    {
      playerName: 'איתי',
      score: 1200,
      elapsedSec: 110,
      stars: 3,
      ageTier: 'older',
      difficulty: 'challenge',
    },
    2000
  );
  board = res2.entries;
  assert.equal(res2.overallRank, 1);
  assert.equal(res2.tierRank, 1);
  assert.equal(board[0].playerName, 'איתי');
  assert.equal(board[1].playerName, 'נועה');

  const res3 = addLeaderboardEntry(
    board,
    {
      playerName: 'מאיה',
      score: 1450,
      elapsedSec: 130,
      stars: 3,
      ageTier: 'young',
      difficulty: 'normal',
    },
    3000
  );
  board = res3.entries;
  assert.equal(res3.overallRank, 1);
  assert.equal(res3.tierRank, 1);

  assert.equal(filterLeaderboardEntries(board, 'all').length, 3);
  assert.deepEqual(
    filterLeaderboardEntries(board, 'young').map((e) => e.playerName),
    ['מאיה', 'נועה']
  );
  assert.deepEqual(
    filterLeaderboardEntries(board, 'older').map((e) => e.playerName),
    ['איתי']
  );

  let capped = board;
  for (let i = 0; i < 30; i++) {
    capped = addLeaderboardEntry(
      capped,
      {
        playerName: `שחקן ${i + 1}`,
        score: 500 + i * 20,
        elapsedSec: 150,
        stars: 2,
        ageTier: i % 2 === 0 ? 'young' : 'older',
        difficulty: 'normal',
      },
      4000 + i
    ).entries;
  }
  assert.equal(capped.length, MAX_LEADERBOARD_ENTRIES);
  assert.equal(capped[0].playerName, 'מאיה');
});

test('3D jumping & platform climbing physics let player climb step-by-step to elevated scrolls in Zones 1, 5, and 9', () => {
  assert.equal(CLIMB_PLATFORMS.length, 9);

  // Elevated scrolls #2 (id 1), #6 (id 5), and #10 (id 9) sit directly above their golden balconies
  for (const scrollId of [1, 5, 9]) {
    const scroll = SCROLLS[scrollId];
    assert.ok(scroll.elevationY > 1.8, `Scroll ${scrollId} must be elevated`);
    const support = getSupportingSurface(scroll.worldX, scroll.worldZ, scroll.elevationY);
    assert.equal(support.style, 'goldenBalcony');
    assert.ok(Math.abs(support.y - scroll.elevationY) < 0.01);
  }

  // Test jump apex & landing onto Zone 1 wooden crate (topY = 0.72)
  const crate = CLIMB_PLATFORMS[0];
  const crateCx = (crate.minX + crate.maxX) * 0.5;
  const crateCz = (crate.minZ + crate.maxZ) * 0.5;
  const allOpen = Array.from({ length: 10 }, () => true);

  const blockedOnFloor = resolveMovementCollision3D(crateCx, crateCz, 0, allOpen);
  assert.ok(
    Math.hypot(blockedOnFloor.x - crateCx, blockedOnFloor.z - crateCz) > 0.5,
    'Floor-level player should be blocked horizontally by crate sides'
  );

  let vState = createInitialVerticalState();
  let maxApex = 0;
  let didJump = false;
  for (let step = 0; step < 60; step++) {
    const res = stepVerticalPhysics(vState, PLAYER_SPAWN.x, PLAYER_SPAWN.z, step === 0, 0.02);
    if (res.jumped) didJump = true;
    vState = res.state;
    if (vState.feetY > maxApex) maxApex = vState.feetY;
  }
  assert.equal(didJump, true);
  assert.ok(maxApex > 1.0 && maxApex < 1.8, `Expected jump apex ~1.24m, got ${maxApex}`);
  assert.equal(vState.grounded, true);
  assert.equal(vState.feetY, 0);

  const overCrate = resolveMovementCollision3D(crateCx, crateCz, 1.0, allOpen);
  assert.ok(Math.abs(overCrate.x - crateCx) < 0.001);
  assert.ok(Math.abs(overCrate.z - crateCz) < 0.001);

  let landState = {
    ...createInitialVerticalState(),
    feetY: 1.0,
    vy: -2.0,
    grounded: false,
  };
  let landedOnCrate = false;
  for (let step = 0; step < 30; step++) {
    const res = stepVerticalPhysics(landState, crateCx, crateCz, false, 0.02);
    landState = res.state;
    if (res.landed && res.landedSurface === 'crate') {
      landedOnCrate = true;
      break;
    }
  }
  assert.equal(landedOnCrate, true);
  assert.equal(landState.grounded, true);
  assert.ok(Math.abs(landState.feetY - crate.topY) < 0.001);
});

test('Purim Memory Match, Mishloach Manot, and Royal Decree Decoder mini-games run cleanly end-to-end', () => {
  let seed = 11;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  // 1. Memory Match
  let mem = createMemoryGameState(rng);
  assert.equal(mem.cards.length, MEMORY_TOTAL_PAIRS * 2);
  assert.equal(MEMORY_BONUS_POINTS, 75);

  const firstCard = mem.cards[0];
  const diffCard = mem.cards.find((c) => c.symbolId !== firstCard.symbolId)!;
  const r1 = flipMemoryCard(mem, firstCard.cardId);
  assert.equal(r1.outcome, 'first_flipped');
  const r2 = flipMemoryCard(r1.state, diffCard.cardId);
  assert.equal(r2.outcome, 'mismatched');
  assert.equal(r2.state.awaitingMismatchHide, true);
  mem = resolveMemoryMismatch(r2.state);
  assert.equal(mem.awaitingMismatchHide, false);
  assert.equal(mem.cards[firstCard.cardId].flipped, false);

  const bySymbol = new Map<string, number[]>();
  for (const c of mem.cards) {
    const arr = bySymbol.get(c.symbolId) ?? [];
    arr.push(c.cardId);
    bySymbol.set(c.symbolId, arr);
  }
  for (const pair of bySymbol.values()) {
    const a = flipMemoryCard(mem, pair[0]);
    assert.equal(a.outcome, 'first_flipped');
    const b = flipMemoryCard(a.state, pair[1]);
    assert.equal(b.outcome, 'matched');
    mem = b.state;
  }
  assert.equal(mem.completed, true);
  assert.equal(mem.matchedPairs, MEMORY_TOTAL_PAIRS);

  // 2. Mishloach Manot Basket Assembly
  let basket = createMishloachGameState(rng);
  assert.equal(basket.items.length, MISHLOACH_ITEMS.length);
  assert.equal(MISHLOACH_BONUS_POINTS, 75);

  const wrongRes = selectMishloachItem(basket, 'oldShoe');
  assert.equal(wrongRes.outcome, 'wrong');
  assert.equal(wrongRes.state.mistakes, 1);
  assert.ok((wrongRes.state.lastMessage?.text.length ?? 0) > 10);
  basket = wrongRes.state;

  const validIds = MISHLOACH_ITEMS.filter((i) => i.isValidTreat).map((i) => i.id);
  assert.equal(validIds.length, MISHLOACH_TARGET_COUNT);
  for (let i = 0; i < validIds.length; i++) {
    const res = selectMishloachItem(basket, validIds[i]);
    basket = res.state;
    assert.equal(res.outcome, i === validIds.length - 1 ? 'completed' : 'packed');
  }
  assert.equal(basket.completed, true);
  assert.equal(basket.packedIds.length, MISHLOACH_TARGET_COUNT);

  // 3. Royal Decree Decoder (both Grades 1-3 and Grades 4-6)
  assert.equal(DECREE_BONUS_POINTS, 75);
  for (const tier of ['young', 'older'] as const) {
    let decree = createDecreeGameState(tier, rng);
    assert.equal(decree.template.ageTier, tier);
    assert.equal(decree.filledSlots.length, 3);
    assert.equal(decree.completed, false);

    // Wrong word for slot 0 increments mistakes and keeps slot 0 active
    const distractor = decree.wordBank.find((w) => !w.isCorrectWord)!;
    const wrongDecree = selectDecreeWord(decree, distractor.id);
    assert.equal(wrongDecree.outcome, 'wrong');
    assert.equal(wrongDecree.state.mistakes, 1);
    assert.equal(wrongDecree.state.activeSlotIndex, 0);
    decree = wrongDecree.state;

    // Fill slots 0, 1, 2 in order to seal the Royal Decree
    for (let slot = 0; slot < 3; slot++) {
      const rightWord = decree.wordBank.find((w) => w.id === `ans-${slot}`)!;
      const res = selectDecreeWord(decree, rightWord.id);
      decree = res.state;
      assert.equal(res.outcome, slot === 2 ? 'completed' : 'placed');
    }
    assert.equal(decree.completed, true);
    assert.equal(decree.filledSlots.every(Boolean), true);
  }
});
