import { useCallback, useEffect, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { HubScreen } from './components/HubScreen';
import { NewGameModal } from './components/NewGameModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { StatsModal } from './components/StatsModal';
import { SudokuGame } from './components/SudokuGame';
import { ToastBanner } from './components/ToastBanner';
import type { HubGameItem } from './data/gamesCatalog';
import { ACHIEVEMENTS, evaluateNewUnlocks } from './game/achievements';
import { soundFX } from './game/audio';
import {
  clearSavedGame,
  loadAchievements,
  loadPreferences,
  loadSavedGame,
  loadStats,
  recordMatchResult,
  resetStats,
  saveAchievements,
  saveGameState,
  savePreferences,
  saveStats,
} from './game/storage';
import { createEmptyNotes, createNewBoardState, getDailyChallengeKey } from './game/sudokuEngine';
import type {
  ActiveModal,
  AppScreen,
  Difficulty,
  GameStats,
  HistorySnapshot,
  PlayerPreferences,
  RunResult,
  SavedGameState,
  SudokuBoardState,
  ToastMessage,
  UnlockedAchievement,
} from './game/types';

export default function App() {
  const [preferences, setPreferences] = useState<PlayerPreferences>(() => loadPreferences());
  const [stats, setStats] = useState<GameStats>(() => loadStats());
  const [achievements, setAchievements] = useState<UnlockedAchievement[]>(() => loadAchievements());
  const [savedGame, setSavedGame] = useState<SavedGameState | null>(() => loadSavedGame());

  const [screen, setScreen] = useState<AppScreen>('title');
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [board, setBoard] = useState<SudokuBoardState | null>(() => savedGame?.board ?? null);
  const [history, setHistory] = useState<HistorySnapshot[]>(() => savedGame?.history ?? []);
  const [future, setFuture] = useState<HistorySnapshot[]>(() => savedGame?.future ?? []);
  const [lastRunResult, setLastRunResult] = useState<RunResult | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (title: string, subtitle?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, subtitle, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Mirror screen state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  const startNewGame = useCallback(
    (difficulty: Difficulty, isDaily = false) => {
      const freshBoard = createNewBoardState(difficulty, {
        isDaily,
        mistakeLimitEnabled: preferences.mistakeLimitEnabled,
      });
      setBoard(freshBoard);
      setHistory([]);
      setFuture([]);
      setLastRunResult(null);
      setActiveModal('none');
      setScreen('playing');
      const nextSave: SavedGameState = { board: freshBoard, history: [], future: [] };
      setSavedGame(nextSave);
      saveGameState(nextSave);
      soundFX.click(preferences.muted);
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [preferences.mistakeLimitEnabled, preferences.muted]
  );

  const resumeSavedGame = useCallback(() => {
    if (!savedGame) {
      startNewGame('medium', false);
      return;
    }
    setBoard(savedGame.board);
    setHistory(savedGame.history);
    setFuture(savedGame.future);
    setLastRunResult(null);
    setActiveModal('none');
    setScreen('playing');
    soundFX.click(preferences.muted);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [savedGame, startNewGame, preferences.muted]);

  // Support ?autostart=1 to jump directly into active gameplay
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const existing = loadSavedGame();
      if (existing) {
        setBoard(existing.board);
        setHistory(existing.history);
        setFuture(existing.future);
      } else {
        const fresh = createNewBoardState('easy', {
          mistakeLimitEnabled: preferences.mistakeLimitEnabled,
        });
        setBoard(fresh);
        const saveObj = { board: fresh, history: [], future: [] };
        setSavedGame(saveObj);
        saveGameState(saveObj);
      }
      setScreen('playing');
    }
  }, [preferences.mistakeLimitEnabled]);

  // Title screen keyboard start shortcut (Enter / Space)
  useEffect(() => {
    if (screen !== 'title' || activeModal !== 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'A' || target.tagName === 'INPUT')) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        startNewGame('medium', false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeModal, startNewGame]);

  const handleTogglePreference = useCallback((key: keyof PlayerPreferences) => {
    setPreferences((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      savePreferences(next);
      return next;
    });
  }, []);

  const handleUpdateGame = useCallback(
    (
      nextBoard: SudokuBoardState,
      nextHistory: HistorySnapshot[],
      nextFuture: HistorySnapshot[],
      notesAdded = 0
    ) => {
      setBoard(nextBoard);
      setHistory(nextHistory);
      setFuture(nextFuture);
      const saveObj: SavedGameState = {
        board: nextBoard,
        history: nextHistory,
        future: nextFuture,
      };
      setSavedGame(saveObj);
      saveGameState(saveObj);

      if (notesAdded > 0) {
        setStats((prevStats) => {
          const updatedStats: GameStats = {
            ...prevStats,
            totalNotesPlaced: prevStats.totalNotesPlaced + notesAdded,
          };
          saveStats(updatedStats);
          const newly = evaluateNewUnlocks(updatedStats, achievements);
          if (newly.length > 0) {
            setAchievements((prevAch) => {
              const merged = [...prevAch, ...newly];
              saveAchievements(merged);
              return merged;
            });
            soundFX.achievement(preferences.muted);
            for (const u of newly) {
              const def = ACHIEVEMENTS.find((a) => a.id === u.id);
              if (def) {
                pushToast(`Mở khóa thành tích: ${def.title}`, def.description, 'success');
              }
            }
          }
          return updatedStats;
        });
      }
    },
    [achievements, preferences.muted, pushToast]
  );

  const handleFinishRun = useCallback(
    (finalBoard: SudokuBoardState, won: boolean, victoryBonus: number) => {
      const totalScore = won ? finalBoard.score + victoryBonus : finalBoard.score;
      const finalizedBoard: SudokuBoardState = { ...finalBoard, score: totalScore };
      setBoard(finalizedBoard);
      setScreen('gameover');
      setSavedGame(null);
      clearSavedGame();

      const { stats: updatedStats, isNewBestTime } = recordMatchResult(stats, {
        difficulty: finalBoard.difficulty,
        isDaily: finalBoard.isDaily,
        dailyKey: finalBoard.dailyKey,
        won,
        timeSeconds: finalBoard.elapsedSeconds,
        mistakes: finalBoard.mistakes,
        hintsUsed: finalBoard.hintsUsed,
        score: totalScore,
      });
      setStats(updatedStats);
      saveStats(updatedStats);

      const provisionalRun: RunResult = {
        won,
        difficulty: finalBoard.difficulty,
        isDaily: finalBoard.isDaily,
        timeSeconds: finalBoard.elapsedSeconds,
        score: totalScore,
        mistakes: finalBoard.mistakes,
        hintsUsed: finalBoard.hintsUsed,
        isNewBestTime,
        newlyUnlockedIds: [],
      };

      const newly = evaluateNewUnlocks(updatedStats, achievements, provisionalRun);
      if (newly.length > 0) {
        const merged = [...achievements, ...newly];
        setAchievements(merged);
        saveAchievements(merged);
        provisionalRun.newlyUnlockedIds = newly.map((u) => u.id);
        for (const u of newly) {
          const def = ACHIEVEMENTS.find((a) => a.id === u.id);
          if (def) {
            pushToast(`Thành tích mới: ${def.title}`, def.description, 'success');
          }
        }
      }

      setLastRunResult(provisionalRun);
      if (won) {
        soundFX.victory(preferences.muted);
      } else {
        soundFX.defeat(preferences.muted);
      }
    },
    [stats, achievements, preferences.muted, pushToast]
  );

  const handleRestartSameBoard = useCallback(() => {
    if (!board) return;
    const restarted: SudokuBoardState = {
      ...board,
      values: [...board.puzzle],
      notes: createEmptyNotes(),
      mistakes: 0,
      hintsUsed: 0,
      score: 0,
      combo: 0,
      elapsedSeconds: 0,
    };
    setBoard(restarted);
    setHistory([]);
    setFuture([]);
    setLastRunResult(null);
    setScreen('playing');
    const saveObj = { board: restarted, history: [], future: [] };
    setSavedGame(saveObj);
    saveGameState(saveObj);
    soundFX.click(preferences.muted);
  }, [board, preferences.muted]);

  const handleResetStats = useCallback(() => {
    const fresh = resetStats();
    setStats(fresh);
    pushToast('Đã đặt lại thống kê', 'Mọi số liệu Sudoku đã được đưa về 0.', 'info');
  }, [pushToast]);

  const handleSelectUpcoming = useCallback(
    (game: HubGameItem) => {
      soundFX.click(preferences.muted);
      pushToast(
        `${game.title} đang phát triển`,
        'Hiện bạn có thể chơi đầy đủ Sudoku Manga ngay trong kho game!',
        'info'
      );
    },
    [preferences.muted, pushToast]
  );

  const dailyCompleted = stats.dailyCompletedKeys.includes(getDailyChallengeKey());

  return (
    <>
      {screen === 'title' || !board ? (
        <HubScreen
          stats={stats}
          unlockedCount={achievements.length}
          totalAchievements={ACHIEVEMENTS.length}
          savedGame={savedGame}
          muted={preferences.muted}
          onStartSudoku={startNewGame}
          onResumeSudoku={resumeSavedGame}
          onOpenStats={() => setActiveModal('stats')}
          onOpenAchievements={() => setActiveModal('achievements')}
          onOpenShortcuts={() => setActiveModal('shortcuts')}
          onToggleMute={() => handleTogglePreference('muted')}
          onSelectUpcoming={handleSelectUpcoming}
        />
      ) : (
        <SudokuGame
          screen={screen}
          board={board}
          history={history}
          future={future}
          preferences={preferences}
          lastRunResult={lastRunResult}
          onUpdateGame={handleUpdateGame}
          onFinishRun={handleFinishRun}
          onPauseToggle={() => setScreen((s) => (s === 'paused' ? 'playing' : 'paused'))}
          onOpenHub={() => {
            soundFX.click(preferences.muted);
            setScreen('title');
          }}
          onOpenNewGame={() => setActiveModal('newGame')}
          onOpenShortcuts={() => setActiveModal('shortcuts')}
          onOpenAchievements={() => setActiveModal('achievements')}
          onRestartSameBoard={handleRestartSameBoard}
          onTogglePreference={handleTogglePreference}
          onNotify={pushToast}
        />
      )}

      {activeModal === 'stats' && (
        <StatsModal
          stats={stats}
          onResetStats={handleResetStats}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'achievements' && (
        <AchievementsModal
          stats={stats}
          unlocked={achievements}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'shortcuts' && (
        <ShortcutsModal onClose={() => setActiveModal('none')} />
      )}

      {activeModal === 'newGame' && (
        <NewGameModal
          currentDifficulty={board?.difficulty ?? 'medium'}
          preferences={preferences}
          dailyCompleted={dailyCompleted}
          onStartGame={startNewGame}
          onTogglePreference={handleTogglePreference}
          onClose={() => setActiveModal('none')}
        />
      )}

      <ToastBanner toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
