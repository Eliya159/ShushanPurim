import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  PalaceScene,
  PlayerHudTelemetry,
  TouchControlsState,
} from './game/PalaceScene';
import { HIDDEN_ORNAMENTS, SCROLLS, SECRET_ROOM } from './game/palaceMap';
import {
  NPC_TALK_BONUS_POINTS,
  PALACE_NPCS,
  getZoneTheme,
} from './game/palaceNpcs';
import { AgeTier, PurimRiddle, selectRunRiddles } from './game/riddles';
import {
  CHALLENGE_TIME_LIMIT_SEC,
  DifficultyMode,
  GameScreenState,
  HINT_PENALTY,
  StoredRecords,
  WRONG_ANSWER_PENALTY,
  applyScorePenalty,
  calculateRiddleSolveDelta,
  calculateStars,
  calculateVictoryBonus,
  formatTimer,
  getDisplayTimerSeconds,
  loadStoredRecords,
  mergeBestRecord,
  saveStoredRecords,
} from './game/gameLogic';
import {
  ACHIEVEMENTS,
  AchievementId,
  StoredAchievements,
  evaluateRunAchievements,
  loadStoredAchievements,
  saveStoredAchievements,
} from './game/achievements';
import {
  LeaderboardEntry,
  addLeaderboardEntry,
  clearLeaderboard,
  loadLeaderboard,
  saveLeaderboard,
} from './game/leaderboard';
import { palaceAudio } from './game/audio';
import { MiniMap, MiniMapHandle } from './components/MiniMap';
import { TouchControls } from './components/TouchControls';
import { RiddleModal } from './components/RiddleModal';
import { NpcDialogueModal } from './components/NpcDialogueModal';
import { GroggerMiniGameModal } from './components/GroggerMiniGameModal';
import { MemoryMiniGameModal } from './components/MemoryMiniGameModal';
import { MishloachMiniGameModal } from './components/MishloachMiniGameModal';
import { DecreeMiniGameModal } from './components/DecreeMiniGameModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import {
  AchievementsModal,
  PauseModal,
  TimeoutModal,
  TitleScreen,
  VictoryModal,
  VictorySnapshot,
} from './components/GameModals';
import {
  MusicIcon,
  OrnamentGemIcon,
  PauseIcon,
  ScrollPipIcon,
  SoundIcon,
} from './components/PalaceIcons';

const ORNAMENT_BONUS_POINTS = 75;
const TOTAL_SCROLLS = SCROLLS.length;
const TOTAL_ORNAMENTS = HIDDEN_ORNAMENTS.length;
const TOTAL_NPCS = PALACE_NPCS.length;
const TOTAL_ELEVATED_SCROLLS = SCROLLS.filter((s) => s.elevationY > 0.5).length;
const TOTAL_MINI_GAMES = 4;

function makeFalseArray(len: number): boolean[] {
  return Array.from({ length: len }, () => false);
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<PalaceScene | null>(null);
  const minimapRef = useRef<MiniMapHandle | null>(null);

  const [screen, setScreen] = useState<GameScreenState>('title');
  const [ageTier, setAgeTier] = useState<AgeTier>('older');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('normal');
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [records, setRecords] = useState<StoredRecords>(() => loadStoredRecords());
  const [achievements, setAchievements] = useState<StoredAchievements>(() =>
    loadStoredAchievements()
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() =>
    loadLeaderboard()
  );
  const [showAchievementsModal, setShowAchievementsModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [lastSavedEntryId, setLastSavedEntryId] = useState<string | null>(null);

  // Live run state (discrete updates only — zero 60Hz React state churn)
  const [runRiddles, setRunRiddles] = useState<PurimRiddle[]>(() =>
    selectRunRiddles(TOTAL_SCROLLS, 'older')
  );
  const [solvedScrolls, setSolvedScrolls] = useState<boolean[]>(() =>
    makeFalseArray(TOTAL_SCROLLS)
  );
  const [collectedOrnaments, setCollectedOrnaments] = useState<boolean[]>(() =>
    makeFalseArray(TOTAL_ORNAMENTS)
  );
  const [talkedNpcs, setTalkedNpcs] = useState<boolean[]>(() =>
    makeFalseArray(TOTAL_NPCS)
  );
  const [npcCluesUnlocked, setNpcCluesUnlocked] = useState<boolean[]>(() =>
    makeFalseArray(TOTAL_SCROLLS)
  );
  const [activeRiddleScrollId, setActiveRiddleScrollId] = useState<number | null>(null);
  const [activeNpcId, setActiveNpcId] = useState<number | null>(null);
  const [nearbyScrollId, setNearbyScrollId] = useState<number | null>(null);
  const [elevatedScrollHintId, setElevatedScrollHintId] = useState<number | null>(null);
  const [nearbyNpcId, setNearbyNpcId] = useState<number | null>(null);
  const [nearLockedGateId, setNearLockedGateId] = useState<number | null>(null);
  const [nearSecretButton, setNearSecretButton] = useState(false);
  const [currentZoneIdx, setCurrentZoneIdx] = useState(0);

  const [score, setScore] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [wrongAnswers, setWrongAnswers] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [victorySnapshot, setVictorySnapshot] = useState<VictorySnapshot | null>(null);

  // Refs synced to latest values so the Three.js scene mounted once never tears down
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const ageTierRef = useRef(ageTier);
  ageTierRef.current = ageTier;
  const solvedScrollsRef = useRef(solvedScrolls);
  solvedScrollsRef.current = solvedScrolls;
  const collectedOrnamentsRef = useRef(collectedOrnaments);
  collectedOrnamentsRef.current = collectedOrnaments;
  const talkedNpcsRef = useRef(talkedNpcs);
  talkedNpcsRef.current = talkedNpcs;
  const difficultyRef = useRef(difficulty);
  difficultyRef.current = difficulty;
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const elapsedSecRef = useRef(elapsedSec);
  elapsedSecRef.current = elapsedSec;
  const hintsUsedRef = useRef(hintsUsed);
  hintsUsedRef.current = hintsUsed;
  const wrongAnswersRef = useRef(wrongAnswers);
  wrongAnswersRef.current = wrongAnswers;
  const recordsRef = useRef(records);
  recordsRef.current = records;
  const achievementsRef = useRef(achievements);
  achievementsRef.current = achievements;
  const secretRoomFoundRef = useRef(false);
  const miniGamesCompletedRef = useRef<Set<string>>(new Set());
  const runNewAchievementsRef = useRef<AchievementId[]>([]);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  // Evaluate and persist any mid-run achievements immediately (secret room, NPCs, climbing, halfway, mini-games, ornaments, 3000+ score)
  const checkMidRunAchievements = useCallback(
    (overrides?: {
      score?: number;
      solvedScrolls?: boolean[];
      collectedOrnaments?: boolean[];
      talkedNpcs?: boolean[];
      secretRoomFound?: boolean;
      miniGamesCompletedCount?: number;
    }): AchievementId[] => {
      const solvedArr = overrides?.solvedScrolls ?? solvedScrollsRef.current;
      const ornamentsArr = overrides?.collectedOrnaments ?? collectedOrnamentsRef.current;
      const npcsArr = overrides?.talkedNpcs ?? talkedNpcsRef.current;
      const currentScore = overrides?.score ?? scoreRef.current;
      const secretFound = overrides?.secretRoomFound ?? secretRoomFoundRef.current;
      const miniCount =
        overrides?.miniGamesCompletedCount ?? miniGamesCompletedRef.current.size;

      const elevatedSolvedCount = SCROLLS.filter(
        (s) => s.elevationY > 0.5 && solvedArr[s.id]
      ).length;

      const res = evaluateRunAchievements(achievementsRef.current, {
        elapsedSec: elapsedSecRef.current,
        hintsUsed: hintsUsedRef.current,
        wrongAnswers: wrongAnswersRef.current,
        ornamentsCollected: ornamentsArr.filter(Boolean).length,
        totalOrnaments: TOTAL_ORNAMENTS,
        difficulty: difficultyRef.current,
        completedGame: false,
        score: currentScore,
        scrollsSolved: solvedArr.filter(Boolean).length,
        secretRoomFound: secretFound,
        npcsTalkedCount: npcsArr.filter(Boolean).length,
        totalNpcs: TOTAL_NPCS,
        elevatedScrollsSolved: elevatedSolvedCount,
        totalElevatedScrolls: TOTAL_ELEVATED_SCROLLS,
        miniGamesCompleted: miniCount,
        totalMiniGames: TOTAL_MINI_GAMES,
      });

      if (res.newlyUnlocked.length > 0) {
        achievementsRef.current = res.updated;
        setAchievements(res.updated);
        saveStoredAchievements(res.updated);
        runNewAchievementsRef.current = [
          ...runNewAchievementsRef.current,
          ...res.newlyUnlocked,
        ];
        palaceAudio.playAchievementUnlock();
      }
      return res.newlyUnlocked;
    },
    []
  );

  // Sync document.body.dataset.state & background Purim melody state
  useEffect(() => {
    const isInteractiveModal =
      screen === 'riddle' ||
      screen === 'dialogue' ||
      screen === 'memory' ||
      screen === 'mishloach' ||
      screen === 'decree' ||
      screen === 'grogger';
    const bodyState =
      screen === 'victory' || screen === 'timeout'
        ? 'gameover'
        : isInteractiveModal
        ? 'playing'
        : screen;
    document.body.dataset.state = bodyState;

    if (screen === 'playing') {
      palaceAudio.setBackgroundMusicActive(true, false);
    } else if (isInteractiveModal) {
      palaceAudio.setBackgroundMusicActive(true, true);
    } else {
      palaceAudio.setBackgroundMusicActive(false, false);
    }
  }, [screen]);

  const startGame = useCallback(
    (overrideDifficulty?: DifficultyMode) => {
      const modeToUse = overrideDifficulty ?? difficultyRef.current;
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      setShowAchievementsModal(false);
      setShowLeaderboardModal(false);
      setLastSavedEntryId(null);
      const freshRiddles = selectRunRiddles(TOTAL_SCROLLS, ageTierRef.current);
      setRunRiddles(freshRiddles);

      const freshSolved = makeFalseArray(TOTAL_SCROLLS);
      setSolvedScrolls(freshSolved);
      solvedScrollsRef.current = freshSolved;

      const freshOrnaments = makeFalseArray(TOTAL_ORNAMENTS);
      setCollectedOrnaments(freshOrnaments);
      collectedOrnamentsRef.current = freshOrnaments;

      const freshTalked = makeFalseArray(TOTAL_NPCS);
      setTalkedNpcs(freshTalked);
      talkedNpcsRef.current = freshTalked;

      setNpcCluesUnlocked(makeFalseArray(TOTAL_SCROLLS));
      secretRoomFoundRef.current = false;
      miniGamesCompletedRef.current = new Set();
      runNewAchievementsRef.current = [];

      setActiveRiddleScrollId(null);
      setActiveNpcId(null);
      setNearbyScrollId(null);
      setElevatedScrollHintId(null);
      setNearbyNpcId(null);
      setNearLockedGateId(null);
      setNearSecretButton(false);
      setCurrentZoneIdx(0);
      setScore(0);
      scoreRef.current = 0;
      setElapsedSec(0);
      elapsedSecRef.current = 0;
      setHintsUsed(0);
      hintsUsedRef.current = 0;
      setWrongAnswers(0);
      wrongAnswersRef.current = 0;
      setVictorySnapshot(null);
      setToastMessage(null);

      setScreen('playing');
      screenRef.current = 'playing';
      document.body.dataset.state = 'playing';

      sceneRef.current?.startNewRun();
      if (modeToUse === 'challenge') {
        showToast('מצב מאתגר: מצאו את 10 המגילות תוך 8 דקות!');
      }
    },
    [showToast]
  );

  const openScrollRiddle = useCallback((scrollId: number) => {
    if (screenRef.current !== 'playing') return;
    if (solvedScrollsRef.current[scrollId]) return;
    palaceAudio.playScrollOpen();
    setActiveRiddleScrollId(scrollId);
    setScreen('riddle');
    sceneRef.current?.setMode('frozen');
  }, []);

  const handleCloseRiddle = useCallback(() => {
    setActiveRiddleScrollId(null);
    setScreen('playing');
    sceneRef.current?.setMode('playing');
  }, []);

  const openNpcDialogue = useCallback(
    (npcId: number) => {
      if (screenRef.current !== 'playing') return;
      const npc = PALACE_NPCS[npcId];
      if (!npc) return;

      palaceAudio.playNpcGreet();
      sceneRef.current?.markNpcTalked(npcId);

      if (!talkedNpcsRef.current[npcId]) {
        const nextTalked = [...talkedNpcsRef.current];
        nextTalked[npcId] = true;
        talkedNpcsRef.current = nextTalked;
        setTalkedNpcs(nextTalked);

        const nextScore = scoreRef.current + NPC_TALK_BONUS_POINTS;
        scoreRef.current = nextScore;
        setScore(nextScore);

        const newly = checkMidRunAchievements({
          score: nextScore,
          talkedNpcs: nextTalked,
        });
        if (newly.length > 0) {
          const title = ACHIEVEMENTS.find((a) => a.id === newly[0])?.title ?? 'ידיד גיבורי המגילה';
          showToast(`🏆 הישג נפתח: ${title}! (+${NPC_TALK_BONUS_POINTS} נק׳)`);
        } else {
          showToast(`פגשתם את ${npc.name}! (+${NPC_TALK_BONUS_POINTS} נק׳)`);
        }
      }

      setActiveNpcId(npcId);
      setScreen('dialogue');
      sceneRef.current?.setMode('frozen');
    },
    [checkMidRunAchievements, showToast]
  );

  const handleUnlockNpcClue = useCallback(() => {
    if (activeNpcId === null) return;
    const npc = PALACE_NPCS[activeNpcId];
    if (!npc) return;
    palaceAudio.playHint();
    setNpcCluesUnlocked((prev) => {
      if (prev[npc.zoneIndex]) return prev;
      const next = [...prev];
      next[npc.zoneIndex] = true;
      return next;
    });
  }, [activeNpcId]);

  const handleCloseDialogue = useCallback(() => {
    setActiveNpcId(null);
    setScreen('playing');
    sceneRef.current?.setMode('playing');
  }, []);

  const handleUseHint = useCallback(() => {
    palaceAudio.playHint();
    setHintsUsed((h) => h + 1);
    setScore((s) => {
      const next = applyScorePenalty(s, HINT_PENALTY);
      scoreRef.current = next;
      return next;
    });
  }, []);

  const handleWrongAttempt = useCallback(() => {
    palaceAudio.playWrong();
    setWrongAnswers((w) => w + 1);
    setScore((s) => {
      const next = applyScorePenalty(s, WRONG_ANSWER_PENALTY);
      scoreRef.current = next;
      return next;
    });
  }, []);

  const handleCollectOrnament = useCallback(
    (ornamentId: number) => {
      if (collectedOrnamentsRef.current[ornamentId]) return;
      const next = [...collectedOrnamentsRef.current];
      next[ornamentId] = true;
      collectedOrnamentsRef.current = next;
      setCollectedOrnaments(next);

      const nextScore = scoreRef.current + ORNAMENT_BONUS_POINTS;
      scoreRef.current = nextScore;
      setScore(nextScore);

      const totalFound = next.filter(Boolean).length;
      const ornDef = HIDDEN_ORNAMENTS[ornamentId];

      const newly = checkMidRunAchievements({
        score: nextScore,
        collectedOrnaments: next,
      });
      if (newly.length > 0) {
        const title =
          ACHIEVEMENTS.find((a) => a.id === newly[0])?.title ?? 'אספן אוצרות שושן';
        showToast(`🏆 הישג נפתח: ${title}! (+${ORNAMENT_BONUS_POINTS} נק׳)`);
        return;
      }

      showToast(
        `מצאתם קישוט נסתר: ${ornDef.name}! (${totalFound}/${TOTAL_ORNAMENTS}) +${ORNAMENT_BONUS_POINTS} נק׳`
      );
    },
    [checkMidRunAchievements, showToast]
  );

  const handleSecretDoorOpened = useCallback(() => {
    secretRoomFoundRef.current = true;
    setNearSecretButton(false);

    const newly = checkMidRunAchievements({ secretRoomFound: true });
    if (newly.length > 0) {
      const title =
        ACHIEVEMENTS.find((a) => a.id === newly[0])?.title ?? 'מגלה חדר הסתרים';
      showToast(`🏆 הישג נפתח: ${title}! הדלת הסודית בקיר נפתחה — היכנסו לגלות את האוצר!`);
    } else {
      showToast('לחצתם על כפתור הזהב! דלת הסתרים בקיר נפתחה — היכנסו לגלות את האוצר!');
    }
  }, [checkMidRunAchievements, showToast]);

  const handleCollectSecretTreasure = useCallback(() => {
    const bonus = SECRET_ROOM.treasureBonusPoints;
    const nextScore = scoreRef.current + bonus;
    scoreRef.current = nextScore;
    setScore(nextScore);

    const newly = checkMidRunAchievements({ score: nextScore });
    if (newly.length > 0) {
      const title = ACHIEVEMENTS.find((a) => a.id === newly[0])?.title ?? 'צייד אוצרות שושן';
      showToast(`🏆 הישג נפתח: ${title}! מצאתם את ${SECRET_ROOM.treasureName} (+${bonus} נק׳)`);
    } else {
      showToast(`אוצר חדר הסתרים! מצאתם את ${SECRET_ROOM.treasureName} (+${bonus} נק׳)`);
    }
  }, [checkMidRunAchievements, showToast]);

  const handleRiddleSolved = useCallback(
    (wrongOnThisRiddle: number) => {
      const scrollId = activeRiddleScrollId;
      if (scrollId === null) return;

      palaceAudio.playCorrect();
      const delta = calculateRiddleSolveDelta(difficultyRef.current, wrongOnThisRiddle);
      const nextScore = scoreRef.current + delta;
      scoreRef.current = nextScore;
      setScore(nextScore);

      const nextSolved = [...solvedScrollsRef.current];
      nextSolved[scrollId] = true;
      solvedScrollsRef.current = nextSolved;
      setSolvedScrolls(nextSolved);

      const newly = checkMidRunAchievements({
        score: nextScore,
        solvedScrolls: nextSolved,
      });

      setActiveRiddleScrollId(null);

      // Gate-opening Purim mini-games along the 10-room journey:
      // Scroll #4 (id 3, Zone 3) -> Purim Symbol Memory Match opens Gate #4
      // Scroll #7 (id 6, Zone 6) -> Mishloach Manot Assembly opens Gate #7
      // Scroll #8 (id 7, Zone 7) -> Royal Decree Decoder opens Gate #8
      // Scroll #10 (id 9, Zone 9) -> Purim Ra'ashan (Grogger) opens Gate #10 into Throne Room
      if (scrollId === 3) {
        sceneRef.current?.collectScrollOnly(scrollId);
        setScreen('memory');
        sceneRef.current?.setMode('frozen');
        return;
      }
      if (scrollId === 6) {
        sceneRef.current?.collectScrollOnly(scrollId);
        setScreen('mishloach');
        sceneRef.current?.setMode('frozen');
        return;
      }
      if (scrollId === 7) {
        sceneRef.current?.collectScrollOnly(scrollId);
        setScreen('decree');
        sceneRef.current?.setMode('frozen');
        return;
      }
      if (scrollId === 9) {
        sceneRef.current?.collectScrollOnly(scrollId);
        setScreen('grogger');
        sceneRef.current?.setMode('frozen');
        return;
      }

      setScreen('playing');
      sceneRef.current?.setMode('playing');
      sceneRef.current?.unlockScrollAndGate(scrollId);

      if (newly.length > 0) {
        const title = ACHIEVEMENTS.find((a) => a.id === newly[0])?.title ?? 'הישג חדש';
        showToast(`🏆 הישג נפתח: ${title}! (+${delta} נק׳ — השער נפתח!)`);
      } else {
        showToast(`כל הכבוד! +${delta} נק׳ — שער הזהב נפתח!`);
      }
    },
    [activeRiddleScrollId, checkMidRunAchievements, showToast]
  );

  const completeMiniGame = useCallback(
    (miniGameKey: string, gateId: number, bonusPoints: number, baseMessage: string) => {
      miniGamesCompletedRef.current.add(miniGameKey);
      const nextScore = scoreRef.current + bonusPoints;
      scoreRef.current = nextScore;
      setScore(nextScore);

      const newly = checkMidRunAchievements({
        score: nextScore,
        miniGamesCompletedCount: miniGamesCompletedRef.current.size,
      });

      setScreen('playing');
      sceneRef.current?.setMode('playing');
      sceneRef.current?.unlockGateOnly(gateId);

      if (newly.length > 0) {
        const title = ACHIEVEMENTS.find((a) => a.id === newly[0])?.title ?? 'אלוף המשחקונים';
        showToast(`🏆 הישג נפתח: ${title}! +${bonusPoints} נק׳ — השער נפתח!`);
      } else {
        showToast(baseMessage);
      }
    },
    [checkMidRunAchievements, showToast]
  );

  const handleMemoryComplete = useCallback(
    (bonusPoints: number) => {
      completeMiniGame(
        'memory',
        3,
        bonusPoints,
        `זיכרון פורים מושלם! +${bonusPoints} נק׳ — שער אולם העמודים נפתח!`
      );
    },
    [completeMiniGame]
  );

  const handleMishloachComplete = useCallback(
    (bonusPoints: number) => {
      completeMiniGame(
        'mishloach',
        6,
        bonusPoints,
        `משלוח המנות מוכן! +${bonusPoints} נק׳ — שער אולם המשתה נפתח!`
      );
    },
    [completeMiniGame]
  );

  const handleDecreeComplete = useCallback(
    (bonusPoints: number) => {
      completeMiniGame(
        'decree',
        7,
        bonusPoints,
        `איגרת המלך נחתמה בטבעת! +${bonusPoints} נק׳ — שער חדר הסופרים נפתח!`
      );
    },
    [completeMiniGame]
  );

  const handleGroggerComplete = useCallback(
    (bonusPoints: number) => {
      completeMiniGame(
        'grogger',
        9,
        bonusPoints,
        `חותם המן נשבר! +${bonusPoints} נק׳ — שער הכס נפתח אל המלך אחשוורוש!`
      );
    },
    [completeMiniGame]
  );

  const handleSaveToLeaderboard = useCallback(
    (playerName: string) => {
      const snap = victorySnapshot;
      const result = addLeaderboardEntry(leaderboard, {
        playerName,
        score: snap?.score ?? scoreRef.current,
        elapsedSec: snap?.elapsedSec ?? elapsedSecRef.current,
        stars: snap?.stars ?? 3,
        ageTier: snap?.ageTier ?? ageTierRef.current,
        difficulty: snap?.difficulty ?? difficultyRef.current,
      });
      setLeaderboard(result.entries);
      saveLeaderboard(result.entries);
      setLastSavedEntryId(result.savedEntry.id);
      palaceAudio.playAchievementUnlock();
      return {
        overallRank: result.overallRank,
        tierRank: result.tierRank,
        entryId: result.savedEntry.id,
      };
    },
    [leaderboard, victorySnapshot]
  );

  const handleClearLeaderboard = useCallback(() => {
    clearLeaderboard();
    setLeaderboard([]);
    setLastSavedEntryId(null);
  }, []);

  const handleReachThrone = useCallback(() => {
    palaceAudio.setBackgroundMusicActive(false);
    palaceAudio.playVictoryFanfare();

    const diff = difficultyRef.current;
    const elapsed = elapsedSecRef.current;
    const ornamentsFound = collectedOrnamentsRef.current.filter(Boolean).length;
    const scrollsSolvedCount = solvedScrollsRef.current.filter(Boolean).length;
    const elevatedSolvedCount = SCROLLS.filter(
      (s) => s.elevationY > 0.5 && solvedScrollsRef.current[s.id]
    ).length;
    const bonus = calculateVictoryBonus(diff, elapsed);
    const finalScore = scoreRef.current + bonus;
    const stars = calculateStars({
      difficulty: diff,
      elapsedSec: elapsed,
      hintsUsed: hintsUsedRef.current,
      wrongAnswers: wrongAnswersRef.current,
    });

    const currentBest = recordsRef.current[diff];
    const merged = mergeBestRecord(currentBest, {
      score: finalScore,
      elapsedSec: elapsed,
      stars,
    });
    const updatedRecords: StoredRecords = {
      ...recordsRef.current,
      [diff]: merged.record,
    };
    setRecords(updatedRecords);
    saveStoredRecords(updatedRecords);

    // Evaluate and persist all 12 achievements earned on Victory!
    const achResult = evaluateRunAchievements(achievementsRef.current, {
      elapsedSec: elapsed,
      hintsUsed: hintsUsedRef.current,
      wrongAnswers: wrongAnswersRef.current,
      ornamentsCollected: ornamentsFound,
      totalOrnaments: TOTAL_ORNAMENTS,
      difficulty: diff,
      completedGame: true,
      score: finalScore,
      scrollsSolved: scrollsSolvedCount,
      secretRoomFound: secretRoomFoundRef.current,
      npcsTalkedCount: talkedNpcsRef.current.filter(Boolean).length,
      totalNpcs: TOTAL_NPCS,
      elevatedScrollsSolved: elevatedSolvedCount,
      totalElevatedScrolls: TOTAL_ELEVATED_SCROLLS,
      miniGamesCompleted: miniGamesCompletedRef.current.size,
      totalMiniGames: TOTAL_MINI_GAMES,
    });
    achievementsRef.current = achResult.updated;
    setAchievements(achResult.updated);
    saveStoredAchievements(achResult.updated);

    const allNewlyUnlocked = Array.from(
      new Set([...runNewAchievementsRef.current, ...achResult.newlyUnlocked])
    );

    scoreRef.current = finalScore;
    setScore(finalScore);
    setVictorySnapshot({
      elapsedSec: elapsed,
      score: finalScore,
      hintsUsed: hintsUsedRef.current,
      wrongAnswers: wrongAnswersRef.current,
      ornamentsCollected: ornamentsFound,
      stars,
      isNewBest: merged.isNewBest,
      ageTier: ageTierRef.current,
      difficulty: diff,
      bestScore: merged.record.bestScore,
      storedAchievements: achResult.updated,
      newlyUnlockedAchievements: allNewlyUnlocked,
    });
    setScreen('victory');
  }, []);

  // Mount Three.js WebGLRenderer ONCE inside isolated container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const palace = new PalaceScene(container, {
      onNearbyScrollChange: (id) => setNearbyScrollId(id),
      onElevatedScrollHintChange: (id) => setElevatedScrollHintId(id),
      onNearbyNpcChange: (id) => setNearbyNpcId(id),
      onNearLockedGateChange: (id) => setNearLockedGateId(id),
      onNearbySecretButtonChange: (near) => setNearSecretButton(near),
      onZoneChange: (idx) => setCurrentZoneIdx(idx),
      onRequestOpenScroll: (id) => openScrollRiddle(id),
      onRequestTalkNpc: (id) => openNpcDialogue(id),
      onCollectOrnament: (id) => handleCollectOrnament(id),
      onSecretDoorOpened: () => handleSecretDoorOpened(),
      onCollectSecretTreasure: () => handleCollectSecretTreasure(),
      onReachThrone: () => handleReachThrone(),
      onTelemetry: (telemetry: PlayerHudTelemetry) => {
        minimapRef.current?.draw(
          telemetry,
          solvedScrollsRef.current,
          collectedOrnamentsRef.current
        );
      },
    });
    sceneRef.current = palace;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startGame();
    }

    return () => {
      palaceAudio.setBackgroundMusicActive(false);
      palace.dispose();
      sceneRef.current = null;
    };
  }, [
    handleCollectOrnament,
    handleCollectSecretTreasure,
    handleReachThrone,
    handleSecretDoorOpened,
    openNpcDialogue,
    openScrollRiddle,
    startGame,
  ]);

  // 1Hz discrete timer while actively exploring or solving a riddle
  useEffect(() => {
    if (screen !== 'playing' && screen !== 'riddle' && screen !== 'dialogue') return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if (
          difficultyRef.current === 'challenge' &&
          next >= CHALLENGE_TIME_LIMIT_SEC
        ) {
          setActiveRiddleScrollId(null);
          setActiveNpcId(null);
          setScreen('timeout');
          sceneRef.current?.setMode('frozen');
          return CHALLENGE_TIME_LIMIT_SEC;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen]);

  const handleToggleMute = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    const nextMuted = palaceAudio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleToggleMusic = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    const nextEnabled = palaceAudio.toggleMusic();
    setMusicEnabled(nextEnabled);
  }, []);

  const handlePause = useCallback((e?: React.MouseEvent<HTMLButtonElement>) => {
    e?.currentTarget.blur();
    if (screenRef.current === 'playing') {
      setScreen('paused');
      sceneRef.current?.setMode('frozen');
    } else if (screenRef.current === 'paused') {
      setScreen('playing');
      sceneRef.current?.setMode('playing');
    }
  }, []);

  const handleExitToTitle = useCallback(() => {
    setActiveRiddleScrollId(null);
    setActiveNpcId(null);
    setVictorySnapshot(null);
    setScreen('title');
    sceneRef.current?.setMode('title');
  }, []);

  // Global keyboard shortcuts (Enter/Space on Title, P/Esc Pause, M SFX Mute, N Music Toggle)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showLeaderboardModal) {
        if (e.code === 'Escape') {
          e.preventDefault();
          setShowLeaderboardModal(false);
        }
        return;
      }

      if (screenRef.current === 'title') {
        if (showAchievementsModal) {
          if (e.code === 'Escape') {
            e.preventDefault();
            setShowAchievementsModal(false);
          }
          return;
        }
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startGame();
        }
        return;
      }

      // Do not intercept letter keys when user is typing a name in Victory leaderboard form
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.code === 'KeyM' && !e.repeat) {
        handleToggleMute();
        return;
      }

      if (e.code === 'KeyN' && !e.repeat) {
        handleToggleMusic();
        return;
      }

      if (
        (e.code === 'KeyP' || e.code === 'Escape') &&
        !e.repeat &&
        (screenRef.current === 'playing' || screenRef.current === 'paused')
      ) {
        e.preventDefault();
        handlePause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handlePause,
    handleToggleMusic,
    handleToggleMute,
    showAchievementsModal,
    showLeaderboardModal,
    startGame,
  ]);

  const handleTouchControl = useCallback(
    (key: keyof TouchControlsState, pressed: boolean) => {
      sceneRef.current?.setTouchControl(key, pressed);
    },
    []
  );

  const solvedCount = solvedScrolls.filter(Boolean).length;
  const ornamentsCount = collectedOrnaments.filter(Boolean).length;
  const displayTimer = getDisplayTimerSeconds(difficulty, elapsedSec);
  const isTimeLow = difficulty === 'challenge' && displayTimer <= 60;

  const activeRiddle =
    activeRiddleScrollId !== null ? runRiddles[activeRiddleScrollId] : null;
  const activeNpc = activeNpcId !== null ? PALACE_NPCS[activeNpcId] : null;
  const activeNpcRiddle = activeNpc ? runRiddles[activeNpc.zoneIndex] : null;
  const activeRiddleNpc =
    activeRiddleScrollId !== null
      ? PALACE_NPCS.find((n) => n.zoneIndex === activeRiddleScrollId) ?? null
      : null;
  const nearbyNpc = nearbyNpcId !== null ? PALACE_NPCS[nearbyNpcId] : null;
  const activeZoneTheme = getZoneTheme(currentZoneIdx);

  return (
    <div dir="rtl" className="relative h-full w-full overflow-hidden bg-[#1c120d]">
      {/* Isolated WebGL Canvas Container (never re-rendered by HUD updates) */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0 h-full w-full" />

      {/* TITLE SCREEN */}
      {screen === 'title' && (
        <TitleScreen
          ageTier={ageTier}
          onSelectAgeTier={setAgeTier}
          difficulty={difficulty}
          onSelectDifficulty={setDifficulty}
          bestRecord={records[difficulty]}
          storedAchievements={achievements}
          leaderboardCount={leaderboard.length}
          onOpenAchievements={() => setShowAchievementsModal(true)}
          onOpenLeaderboard={() => setShowLeaderboardModal(true)}
          onStart={() => startGame()}
        />
      )}

      {/* TITLE ACHIEVEMENTS CABINET MODAL */}
      {screen === 'title' && showAchievementsModal && (
        <AchievementsModal
          storedAchievements={achievements}
          onClose={() => setShowAchievementsModal(false)}
        />
      )}

      {/* IN-GAME HUD OVERLAY (>= 85% unobstructed center playfield, zero backdrop-filter) */}
      {(screen === 'playing' ||
        screen === 'riddle' ||
        screen === 'dialogue' ||
        screen === 'memory' ||
        screen === 'mishloach' ||
        screen === 'decree' ||
        screen === 'grogger' ||
        screen === 'paused') && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
          {/* Top Row: Right = Progress & Stats Cluster, Left = Utilities & Rolling Radar Mini-map */}
          <div className="flex items-start justify-between gap-2">
            {/* Top-Right RTL Status Cluster */}
            <div className="flex flex-col gap-1.5 sm:gap-2">
              <div className="grid grid-cols-2 sm:flex items-center gap-x-2.5 gap-y-0.5 sm:gap-3 rounded-xl border-2 border-[#c8963e] bg-[#21130c]/90 px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-[0_8px_22px_rgba(0,0,0,0.65)]">
                {/* Compact 10-Scroll Counter + 10-Segment Golden Progress Bar */}
                <div
                  className="flex items-center gap-1.5"
                  aria-label={`מגילות שנאספו: ${solvedCount} מתוך ${TOTAL_SCROLLS}`}
                >
                  <ScrollPipIcon collected={solvedCount > 0} />
                  <span
                    className="tabular-nums text-sm sm:text-lg font-black text-[#ffdf73]"
                    data-testid="scroll-counter"
                  >
                    {solvedCount}/{TOTAL_SCROLLS}
                  </span>
                  <div className="hidden md:flex items-center gap-0.5 mr-1">
                    {solvedScrolls.map((isCollected, i) => (
                      <span
                        key={i}
                        className={`h-2 w-2.5 rounded-xs border transition-colors ${
                          isCollected
                            ? 'border-[#fff2b2] bg-[#f5c542]'
                            : 'border-[#6d4e27] bg-[#362013]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="hidden sm:block h-5 w-px bg-[#7a5828]" />

                {/* Hidden Purim Ornaments Counter (0/10) */}
                <div
                  className="flex items-center gap-1"
                  aria-label={`קישוטים נסתרים שנאספו: ${ornamentsCount} מתוך ${TOTAL_ORNAMENTS}`}
                  title="קישוטי פורים נסתרים בארמון"
                >
                  <OrnamentGemIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span
                    className="tabular-nums text-sm sm:text-lg font-black text-[#7dd3fc]"
                    data-testid="ornament-counter"
                  >
                    {ornamentsCount}/{TOTAL_ORNAMENTS}
                  </span>
                </div>

                <div className="hidden sm:block h-5 w-px bg-[#7a5828]" />

                {/* Score */}
                <div className="flex items-baseline gap-1">
                  <span className="text-[11px] font-bold text-[#d9bc86]">ניקוד</span>
                  <span
                    className="tabular-nums text-sm sm:text-xl font-black text-[#fff3cc]"
                    data-testid="score-readout"
                  >
                    {Math.round(score)}
                  </span>
                </div>

                <div className="hidden sm:block h-5 w-px bg-[#7a5828]" />

                {/* Timer */}
                <div className="flex items-baseline gap-1">
                  <span className="text-[11px] font-bold text-[#d9bc86]">
                    {difficulty === 'challenge' ? 'נותרו' : 'זמן'}
                  </span>
                  <span
                    className={`tabular-nums text-sm sm:text-xl font-black ${
                      isTimeLow ? 'text-[#f87171]' : 'text-[#fff3cc]'
                    }`}
                    data-testid="timer-readout"
                  >
                    {formatTimer(displayTimer)}
                  </span>
                </div>
              </div>

              {/* Current Themed Shushan Palace Room Banner */}
              <div className="inline-flex w-fit flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg border border-[#a87c32] bg-[#2a1710]/88 px-2.5 sm:px-3 py-1 text-xs sm:text-sm font-extrabold text-[#f7dda0] shadow-md">
                <span style={{ color: activeZoneTheme.hudAccentHex }}>
                  {activeZoneTheme.name}
                </span>
                <span className="hidden sm:inline text-[#d8c096] font-semibold text-xs">
                  ({activeZoneTheme.subtitle})
                </span>
                {currentZoneIdx < TOTAL_SCROLLS && !solvedScrolls[currentZoneIdx] && (
                  <span className="text-[#ffd24c]">· חפשו את המגילה</span>
                )}
                {currentZoneIdx < TOTAL_SCROLLS && solvedScrolls[currentZoneIdx] && (
                  <span className="text-[#86efac]">· השער פתוח קדימה!</span>
                )}
                {currentZoneIdx === TOTAL_SCROLLS && (
                  <span className="text-[#fde047]">· גשו אל כס המלך!</span>
                )}
              </div>
            </div>

            {/* Top-Left Utilities (Music Toggle, SFX Toggle, Pause) + Rolling 2D Mini-Map */}
            <div className="flex flex-col items-end gap-2">
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleToggleMusic}
                  aria-label={musicEnabled ? 'כבה מנגינת רקע' : 'הפעל מנגינת רקע'}
                  title={musicEnabled ? 'כבה מנגינת פורים (N)' : 'הפעל מנגינת פורים (N)'}
                  data-testid="music-toggle-btn"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#c8963e] bg-[#24140d]/92 shadow-md hover:bg-[#3a2015] cursor-pointer"
                >
                  <MusicIcon enabled={musicEnabled} />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleToggleMute}
                  aria-label={muted ? 'הפעל אפקטים קוליים' : 'השתק אפקטים קוליים'}
                  title={muted ? 'הפעל אפקטים קוליים (M)' : 'השתק אפקטים קוליים (M)'}
                  data-testid="sfx-toggle-btn"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#c8963e] bg-[#24140d]/92 shadow-md hover:bg-[#3a2015] cursor-pointer"
                >
                  <SoundIcon muted={muted} />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handlePause}
                  aria-label="השהה משחק"
                  title="השהה משחק (P)"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#c8963e] bg-[#24140d]/92 shadow-md hover:bg-[#3a2015] cursor-pointer"
                >
                  <PauseIcon />
                </button>
              </div>

              <MiniMap
                ref={minimapRef}
                solvedScrolls={solvedScrolls}
                collectedOrnaments={collectedOrnaments}
                currentZoneIdx={currentZoneIdx}
              />
            </div>
          </div>

          {/* Center-Bottom Contextual Prompts & Toast + Corner Touch Controls */}
          <div className="flex items-end justify-between gap-2">
            {/* Bottom-Right On-Screen Movement & Rotation Controls */}
            <div className="flex flex-col items-start gap-2">
              <TouchControls onControlChange={handleTouchControl} />
            </div>

            {/* Bottom-Center Contextual Action Button / Guidance */}
            <div className="flex flex-col items-center gap-2 pb-1">
              {toastMessage && (
                <div
                  role="status"
                  className="rounded-xl border-2 border-[#f4c95d] bg-[#24130b]/95 px-4 py-2 text-center text-sm sm:text-base font-extrabold text-[#fff2c2] shadow-[0_10px_28px_rgba(0,0,0,0.7)]"
                >
                  {toastMessage}
                </div>
              )}

              {screen === 'playing' && nearbyScrollId !== null && (
                <button
                  type="button"
                  onClick={() => openScrollRiddle(nearbyScrollId)}
                  data-testid="open-scroll-btn"
                  className="pointer-events-auto rounded-xl border-2 border-[#fff0a8] bg-[#b52039] px-6 py-3 font-royal text-lg sm:text-xl font-black text-[#fff9e6] shadow-[0_10px_28px_rgba(143,24,46,0.75)] hover:bg-[#cc2743] active:scale-95 transition-transform cursor-pointer"
                >
                  פתח מגילה #{nearbyScrollId + 1} [E]
                </button>
              )}

              {screen === 'playing' && nearSecretButton && (
                <button
                  type="button"
                  onClick={() => sceneRef.current?.activateSecretButton()}
                  data-testid="secret-button-btn"
                  className="pointer-events-auto rounded-xl border-2 border-[#fff0a8] bg-[#9a6312] px-5 py-2.5 font-royal text-base sm:text-lg font-black text-[#fffbe6] shadow-[0_10px_24px_rgba(0,0,0,0.75)] hover:bg-[#b87718] active:scale-95 transition-transform cursor-pointer"
                >
                  🔑 לחץ על כפתור הזהב הסודי {nearbyScrollId === null ? '[E]' : ''}
                </button>
              )}

              {screen === 'playing' && nearbyNpc !== null && (
                <button
                  type="button"
                  onClick={() => openNpcDialogue(nearbyNpc.id)}
                  data-testid="talk-npc-btn"
                  className="pointer-events-auto rounded-xl border-2 border-[#f4c95d] bg-[#1e3a5f] px-5 py-2.5 font-royal text-base sm:text-lg font-black text-[#fff8dc] shadow-[0_10px_24px_rgba(0,0,0,0.72)] hover:bg-[#274b7a] active:scale-95 transition-transform cursor-pointer"
                >
                  💬 דבר עם {nearbyNpc.name}{' '}
                  {nearbyScrollId === null && !nearSecretButton ? '[E]' : ''}
                </button>
              )}

              {screen === 'playing' &&
                nearbyScrollId === null &&
                !nearSecretButton &&
                elevatedScrollHintId !== null && (
                  <div
                    role="status"
                    data-testid="elevated-scroll-hint"
                    className="rounded-xl border-2 border-[#f4c95d] bg-[#361a42]/94 px-4 py-2 text-center text-xs sm:text-sm font-extrabold text-[#fff4d4] shadow-lg"
                  >
                    המגילה נמצאת בגובה! קפצו [Space] וטפסו על הארגזים והבמה כדי להגיע אליה
                  </div>
                )}

              {screen === 'playing' &&
                nearbyScrollId === null &&
                !nearSecretButton &&
                elevatedScrollHintId === null &&
                nearbyNpc === null &&
                nearLockedGateId !== null && (
                  <div className="rounded-xl border-2 border-[#d4a246] bg-[#24130b]/92 px-4 py-2 text-center text-xs sm:text-sm font-bold text-[#fde6a4] shadow-lg">
                    שער הזהב נעול! מצאו את המגילה הזוהרת באזור זה (מסומנת בצהוב במפה)
                  </div>
                )}
            </div>

            {/* Bottom-Left Spacer balancing the center prompt */}
            <div className="hidden sm:block w-[156px]" />
          </div>
        </div>
      )}

      {/* CHARACTER NPC STORY DIALOGUE MODAL */}
      {screen === 'dialogue' && activeNpc && activeNpcRiddle && (
        <NpcDialogueModal
          npc={activeNpc}
          ageTier={ageTier}
          riddleTopic={activeNpcRiddle.topic}
          riddleClue={activeNpcRiddle.npcClue}
          scrollAlreadySolved={solvedScrolls[activeNpc.zoneIndex]}
          clueUnlocked={npcCluesUnlocked[activeNpc.zoneIndex]}
          onUnlockClue={handleUnlockNpcClue}
          onClose={handleCloseDialogue}
        />
      )}

      {/* RIDDLE PARCHMENT MODAL */}
      {screen === 'riddle' && activeRiddle && activeRiddleScrollId !== null && (
        <RiddleModal
          scrollNumber={activeRiddleScrollId + 1}
          totalScrolls={TOTAL_SCROLLS}
          zoneName={SCROLLS[activeRiddleScrollId].zoneName}
          ageTier={ageTier}
          riddle={activeRiddle}
          npcClue={
            npcCluesUnlocked[activeRiddleScrollId] && activeRiddleNpc
              ? {
                  characterName: activeRiddleNpc.name,
                  text: activeRiddle.npcClue,
                }
              : null
          }
          onUseHint={handleUseHint}
          onWrongAttempt={handleWrongAttempt}
          onSolved={handleRiddleSolved}
          onClose={handleCloseRiddle}
        />
      )}

      {/* PURIM SYMBOL MEMORY MINI-GAME TO OPEN GATE #4 */}
      {screen === 'memory' && (
        <MemoryMiniGameModal onComplete={handleMemoryComplete} />
      )}

      {/* ROYAL MISHLOACH MANOT MINI-GAME TO OPEN GATE #7 */}
      {screen === 'mishloach' && (
        <MishloachMiniGameModal onComplete={handleMishloachComplete} />
      )}

      {/* ROYAL DECREE DECODER MINI-GAME TO OPEN GATE #8 */}
      {screen === 'decree' && (
        <DecreeMiniGameModal ageTier={ageTier} onComplete={handleDecreeComplete} />
      )}

      {/* PURIM RA'ASHAN (GROGGER) MINI-GAME TO OPEN GATE #10 INTO THRONE ROOM */}
      {screen === 'grogger' && (
        <GroggerMiniGameModal onComplete={handleGroggerComplete} />
      )}

      {/* PAUSE MODAL */}
      {screen === 'paused' && (
        <PauseModal
          onResume={() => handlePause()}
          onRestart={() => startGame()}
          onExitTitle={handleExitToTitle}
        />
      )}

      {/* VICTORY MODAL WITH CLASSROOM LEADERBOARD & 12-ACHIEVEMENT PANEL */}
      {screen === 'victory' && victorySnapshot && (
        <VictoryModal
          snapshot={victorySnapshot}
          onSaveToLeaderboard={handleSaveToLeaderboard}
          onOpenLeaderboard={() => setShowLeaderboardModal(true)}
          onPlayAgain={() => startGame()}
          onExitTitle={handleExitToTitle}
        />
      )}

      {/* LOCAL CLASSROOM / FAMILY LEADERBOARD MODAL (accessible from Title & Victory) */}
      {showLeaderboardModal && (
        <LeaderboardModal
          entries={leaderboard}
          initialFilter={
            screen === 'victory' && victorySnapshot ? victorySnapshot.ageTier : 'all'
          }
          highlightEntryId={lastSavedEntryId}
          onClearAll={handleClearLeaderboard}
          onClose={() => setShowLeaderboardModal(false)}
        />
      )}

      {/* CHALLENGE MODE TIMEOUT MODAL */}
      {screen === 'timeout' && (
        <TimeoutModal
          scrollsSolved={solvedCount}
          score={score}
          onRetry={() => startGame()}
          onExitTitle={handleExitToTitle}
        />
      )}
    </div>
  );
}
