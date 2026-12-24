import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eraser,
  Keyboard,
  Lightbulb,
  Pause,
  Pencil,
  Play,
  Redo2,
  RotateCcw,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { ACHIEVEMENTS } from '../game/achievements';
import { soundFX } from '../game/audio';
import {
  calculateMoveScore,
  calculateVictoryBonus,
  clearPeerNotes,
  computeAllCandidates,
  countRemainingDigits,
  findConflicts,
  findSmartHint,
  formatTime,
  getBox,
  getCol,
  getCompletedUnitsForMove,
  getRow,
  isBoardSolved,
  snapshotBoard,
} from '../game/sudokuEngine';
import {
  DIFFICULTY_META,
  type AppScreen,
  type HistorySnapshot,
  type PlayerPreferences,
  type RunResult,
  type SmartHint,
  type SudokuBoardState,
} from '../game/types';
import { MistakeSocket } from './ComicIcons';

interface SudokuGameProps {
  screen: AppScreen;
  board: SudokuBoardState;
  history: HistorySnapshot[];
  future: HistorySnapshot[];
  preferences: PlayerPreferences;
  lastRunResult: RunResult | null;
  onUpdateGame: (
    board: SudokuBoardState,
    history: HistorySnapshot[],
    future: HistorySnapshot[],
    notesAdded?: number
  ) => void;
  onFinishRun: (
    finalBoard: SudokuBoardState,
    won: boolean,
    victoryBonus: number
  ) => void;
  onPauseToggle: () => void;
  onOpenHub: () => void;
  onOpenNewGame: () => void;
  onOpenShortcuts: () => void;
  onOpenAchievements: () => void;
  onRestartSameBoard: () => void;
  onTogglePreference: (key: keyof PlayerPreferences) => void;
  onNotify: (title: string, subtitle?: string, tone?: 'accent' | 'success' | 'warning' | 'info') => void;
}

export function SudokuGame({
  screen,
  board,
  history,
  future,
  preferences,
  lastRunResult,
  onUpdateGame,
  onFinishRun,
  onPauseToggle,
  onOpenHub,
  onOpenNewGame,
  onOpenShortcuts,
  onOpenAchievements,
  onRestartSameBoard,
  onTogglePreference,
  onNotify,
}: SudokuGameProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(() => {
    const firstEmpty = board.values.findIndex((v) => v === 0);
    return firstEmpty >= 0 ? firstEmpty : 0;
  });
  const [noteMode, setNoteMode] = useState(false);
  const [activeDigit, setActiveDigit] = useState<number>(1);
  const [activeHint, setActiveHint] = useState<SmartHint | null>(null);
  const [flashIndices, setFlashIndices] = useState<Set<number>>(new Set());
  const [shakeIndex, setShakeIndex] = useState<number | null>(null);
  const [popIndex, setPopIndex] = useState<number | null>(null);

  const boardRef = useRef(board);
  boardRef.current = board;
  const historyRef = useRef(history);
  historyRef.current = history;
  const futureRef = useRef(future);
  futureRef.current = future;
  const screenRef = useRef(screen);
  screenRef.current = screen;

  // Timer tick (only runs while actively playing)
  useEffect(() => {
    if (screen !== 'playing') return;
    const id = window.setInterval(() => {
      const curr = boardRef.current;
      if (screenRef.current !== 'playing') return;
      onUpdateGame(
        { ...curr, elapsedSeconds: curr.elapsedSeconds + 1 },
        historyRef.current,
        futureRef.current
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, onUpdateGame]);

  // Clear transient animations quickly
  useEffect(() => {
    if (popIndex === null) return;
    const t = window.setTimeout(() => setPopIndex(null), 200);
    return () => window.clearTimeout(t);
  }, [popIndex]);

  useEffect(() => {
    if (shakeIndex === null) return;
    const t = window.setTimeout(() => setShakeIndex(null), 260);
    return () => window.clearTimeout(t);
  }, [shakeIndex]);

  useEffect(() => {
    if (flashIndices.size === 0) return;
    const t = window.setTimeout(() => setFlashIndices(new Set()), 360);
    return () => window.clearTimeout(t);
  }, [flashIndices]);

  const conflicts = useMemo(
    () => findConflicts(board.values, board.solution),
    [board.values, board.solution]
  );

  const remainingDigits = useMemo(
    () => countRemainingDigits(board.values, board.solution),
    [board.values, board.solution]
  );

  const selectedValue = selectedIndex !== null ? board.values[selectedIndex] : 0;
  const highlightTargetDigit = preferences.fastInputMode
    ? activeDigit
    : selectedValue !== 0
      ? selectedValue
      : 0;

  const isPaused = screen === 'paused';
  const isGameOver = screen === 'gameover';
  const diffMeta = DIFFICULTY_META[board.difficulty];

  const handlePlaceDigit = useCallback(
    (targetIdx: number, digit: number, forceNote = false) => {
      if (screen !== 'playing') return;
      if (board.puzzle[targetIdx] !== 0) {
        // Clue cell: still highlight same digit on click
        soundFX.select(preferences.muted);
        return;
      }

      const useNote = forceNote || noteMode;
      const snap = snapshotBoard(board);
      const nextHistory = [...history, snap].slice(-80);

      if (useNote) {
        if (board.values[targetIdx] !== 0) return;
        const currNotes = board.notes[targetIdx];
        const exists = currNotes.includes(digit);
        const updatedCellNotes = exists
          ? currNotes.filter((n) => n !== digit)
          : [...currNotes, digit].sort((a, b) => a - b);
        const nextNotes = board.notes.map((n, i) => (i === targetIdx ? updatedCellNotes : n));
        soundFX.note(preferences.muted);
        setPopIndex(targetIdx);
        onUpdateGame(
          {
            ...board,
            notes: nextNotes,
            notesUsedCount: exists ? board.notesUsedCount : board.notesUsedCount + 1,
          },
          nextHistory,
          [],
          exists ? 0 : 1
        );
        return;
      }

      // If same value already placed, erase it
      if (board.values[targetIdx] === digit) {
        const nextValues = [...board.values];
        nextValues[targetIdx] = 0;
        soundFX.erase(preferences.muted);
        onUpdateGame({ ...board, values: nextValues }, nextHistory, []);
        return;
      }

      const nextValues = [...board.values];
      nextValues[targetIdx] = digit;
      const isCorrect = board.solution[targetIdx] === digit;

      if (!isCorrect) {
        const nextMistakes = board.mistakes + 1;
        soundFX.mistake(preferences.muted);
        setShakeIndex(targetIdx);
        const nextBoard: SudokuBoardState = {
          ...board,
          values: nextValues,
          mistakes: nextMistakes,
          combo: 0,
        };
        if (preferences.mistakeLimitEnabled && nextMistakes >= board.maxMistakes) {
          onFinishRun(nextBoard, false, 0);
        } else {
          onUpdateGame(nextBoard, nextHistory, []);
          if (preferences.mistakeLimitEnabled) {
            onNotify(
              `Sai mất rồi! (${nextMistakes}/${board.maxMistakes})`,
              `Ô hàng ${getRow(targetIdx) + 1}, cột ${getCol(targetIdx) + 1} chưa khớp với đáp án.`,
              'accent'
            );
          }
        }
        return;
      }

      // Correct placement!
      const nextCombo = board.combo + 1;
      const usedHintHere = activeHint?.index === targetIdx && activeHint?.value === digit;
      const movePoints = calculateMoveScore(board.difficulty, nextCombo, usedHintHere);
      const nextNotes = preferences.autoRemoveNotes
        ? clearPeerNotes(board.notes, targetIdx, digit)
        : board.notes.map((n, i) => (i === targetIdx ? [] : n));

      if (usedHintHere) {
        setActiveHint(null);
      }

      const units = getCompletedUnitsForMove(nextValues, board.solution, targetIdx);
      if (units.completedIndices.length > 0) {
        soundFX.unitComplete(preferences.muted);
        setFlashIndices(new Set(units.completedIndices));
      } else {
        soundFX.place(preferences.muted, nextCombo);
      }
      setPopIndex(targetIdx);

      const nextBoard: SudokuBoardState = {
        ...board,
        values: nextValues,
        notes: nextNotes,
        combo: nextCombo,
        score: board.score + movePoints,
      };

      if (isBoardSolved(nextValues, board.solution)) {
        const bonus = calculateVictoryBonus(
          nextBoard.difficulty,
          nextBoard.elapsedSeconds,
          nextBoard.mistakes,
          nextBoard.hintsUsed
        );
        onFinishRun(nextBoard, true, bonus);
      } else {
        onUpdateGame(nextBoard, nextHistory, []);
      }
    },
    [
      screen,
      board,
      noteMode,
      history,
      preferences.muted,
      preferences.autoRemoveNotes,
      preferences.mistakeLimitEnabled,
      activeHint,
      onUpdateGame,
      onFinishRun,
      onNotify,
    ]
  );

  const handleErase = useCallback(() => {
    if (screen !== 'playing' || selectedIndex === null) return;
    if (board.puzzle[selectedIndex] !== 0) return;
    if (board.values[selectedIndex] === 0 && board.notes[selectedIndex].length === 0) return;

    const snap = snapshotBoard(board);
    const nextValues = [...board.values];
    nextValues[selectedIndex] = 0;
    const nextNotes = board.notes.map((n, i) => (i === selectedIndex ? [] : n));
    soundFX.erase(preferences.muted);
    onUpdateGame(
      { ...board, values: nextValues, notes: nextNotes },
      [...history, snap].slice(-80),
      []
    );
  }, [screen, selectedIndex, board, history, preferences.muted, onUpdateGame]);

  const handleUndo = useCallback(() => {
    if (screen !== 'playing' || history.length === 0) return;
    const prev = history[history.length - 1];
    const currSnap = snapshotBoard(board);
    soundFX.click(preferences.muted);
    onUpdateGame(
      {
        ...board,
        values: prev.values,
        notes: prev.notes,
        mistakes: prev.mistakes,
        score: prev.score,
        combo: prev.combo,
      },
      history.slice(0, -1),
      [currSnap, ...future].slice(0, 80)
    );
  }, [screen, history, future, board, preferences.muted, onUpdateGame]);

  const handleRedo = useCallback(() => {
    if (screen !== 'playing' || future.length === 0) return;
    const next = future[0];
    const currSnap = snapshotBoard(board);
    soundFX.click(preferences.muted);
    onUpdateGame(
      {
        ...board,
        values: next.values,
        notes: next.notes,
        mistakes: next.mistakes,
        score: next.score,
        combo: next.combo,
      },
      [...history, currSnap].slice(-80),
      future.slice(1)
    );
  }, [screen, history, future, board, preferences.muted, onUpdateGame]);

  const handleHint = useCallback(() => {
    if (screen !== 'playing') return;
    const hint = findSmartHint(board.values, board.solution);
    if (!hint) return;

    // First press highlights cell and explains technique; second press on same hint applies value!
    if (activeHint && activeHint.index === hint.index) {
      setSelectedIndex(hint.index);
      const snap = snapshotBoard(board);
      const nextValues = [...board.values];
      nextValues[hint.index] = hint.value;
      const nextNotes = preferences.autoRemoveNotes
        ? clearPeerNotes(board.notes, hint.index, hint.value)
        : board.notes.map((n, i) => (i === hint.index ? [] : n));
      const movePoints = calculateMoveScore(board.difficulty, 1, true);
      const nextBoard: SudokuBoardState = {
        ...board,
        values: nextValues,
        notes: nextNotes,
        hintsUsed: board.hintsUsed + 1,
        score: board.score + movePoints,
        combo: 0,
      };
      setActiveHint(null);
      setPopIndex(hint.index);
      soundFX.place(preferences.muted, 1);

      if (isBoardSolved(nextValues, board.solution)) {
        const bonus = calculateVictoryBonus(
          nextBoard.difficulty,
          nextBoard.elapsedSeconds,
          nextBoard.mistakes,
          nextBoard.hintsUsed
        );
        onFinishRun(nextBoard, true, bonus);
      } else {
        onUpdateGame(nextBoard, [...history, snap].slice(-80), []);
      }
      return;
    }

    soundFX.hint(preferences.muted);
    setSelectedIndex(hint.index);
    setActiveHint(hint);
    onUpdateGame({ ...board, hintsUsed: board.hintsUsed + 1 }, history, future);
  }, [
    screen,
    board,
    activeHint,
    history,
    future,
    preferences.autoRemoveNotes,
    preferences.muted,
    onUpdateGame,
    onFinishRun,
  ]);

  const handleAutoNotes = useCallback(() => {
    if (screen !== 'playing') return;
    const snap = snapshotBoard(board);
    const computed = computeAllCandidates(board.values);
    const nextNotes = board.notes.map((existing, i) => {
      if (board.values[i] !== 0) return [];
      return computed[i].length > 0 ? computed[i] : existing;
    });
    soundFX.note(preferences.muted);
    onUpdateGame(
      { ...board, notes: nextNotes },
      [...history, snap].slice(-80),
      []
    );
    onNotify('Đã điền ghi chú tự động', 'Mọi ô trống đã hiển thị các ứng viên hợp lệ.', 'info');
  }, [screen, board, history, preferences.muted, onUpdateGame, onNotify]);

  // Global keyboard shortcuts for playing state
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key;
      const lower = key.toLowerCase();

      if (key === '?' || lower === 'k') {
        e.preventDefault();
        onOpenShortcuts();
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        onTogglePreference('muted');
        return;
      }
      if (lower === 'p' || key === 'Escape') {
        if (screen === 'playing' || screen === 'paused') {
          e.preventDefault();
          onPauseToggle();
        }
        return;
      }
      if (lower === 'r' && screen === 'playing') {
        e.preventDefault();
        onOpenNewGame();
        return;
      }

      if (screen !== 'playing') return;

      // Arrow & WASD navigation
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key) || ['w', 'a', 's', 'd'].includes(lower)) {
        e.preventDefault();
        const curr = selectedIndex ?? 40;
        let r = getRow(curr);
        let c = getCol(curr);
        if (key === 'ArrowUp' || lower === 'w') r = (r + 8) % 9;
        if (key === 'ArrowDown' || lower === 's') r = (r + 1) % 9;
        if (key === 'ArrowLeft' || lower === 'a') c = (c + 8) % 9;
        if (key === 'ArrowRight' || lower === 'd') c = (c + 1) % 9;
        setSelectedIndex(r * 9 + c);
        soundFX.select(preferences.muted);
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && lower === 'z' && e.shiftKey) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (((e.ctrlKey || e.metaKey) && lower === 'z') || (!e.ctrlKey && !e.metaKey && lower === 'z')) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (((e.ctrlKey || e.metaKey) && lower === 'y') || (!e.ctrlKey && !e.metaKey && lower === 'y')) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Modes & Tools
      if (lower === 'n') {
        e.preventDefault();
        setNoteMode((v) => !v);
        soundFX.click(preferences.muted);
        return;
      }
      if (lower === 'f') {
        e.preventDefault();
        onTogglePreference('fastInputMode');
        soundFX.click(preferences.muted);
        return;
      }
      if (lower === 'h') {
        e.preventDefault();
        handleHint();
        return;
      }

      // Erase
      if (key === 'Backspace' || key === 'Delete' || key === '0') {
        e.preventDefault();
        handleErase();
        return;
      }

      // Number input (1-9), Shift+1-9 forces note mode
      if (/^[1-9]$/.test(key)) {
        e.preventDefault();
        const digit = Number(key);
        setActiveDigit(digit);
        if (selectedIndex !== null) {
          handlePlaceDigit(selectedIndex, digit, e.shiftKey);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    selectedIndex,
    preferences.muted,
    onOpenShortcuts,
    onTogglePreference,
    onPauseToggle,
    onOpenNewGame,
    handleUndo,
    handleRedo,
    handleHint,
    handleErase,
    handlePlaceDigit,
  ]);

  const handleCellClick = (index: number) => {
    if (screen !== 'playing') return;
    setSelectedIndex(index);

    if (preferences.fastInputMode && board.puzzle[index] === 0) {
      if (remainingDigits[activeDigit] > 0 || noteMode) {
        handlePlaceDigit(index, activeDigit);
        return;
      }
    }
    const val = board.values[index];
    if (val !== 0) {
      setActiveDigit(val);
    }
    soundFX.select(preferences.muted);
  };

  const handleDigitPadClick = (digit: number) => {
    if (screen !== 'playing') return;
    setActiveDigit(digit);
    if (preferences.fastInputMode) {
      soundFX.select(preferences.muted);
      return;
    }
    if (selectedIndex !== null) {
      handlePlaceDigit(selectedIndex, digit);
    }
  };

  const selectedRow = selectedIndex !== null ? getRow(selectedIndex) : -1;
  const selectedCol = selectedIndex !== null ? getCol(selectedIndex) : -1;
  const selectedBox = selectedIndex !== null ? getBox(selectedIndex) : -1;

  const progressFilled = board.values.filter((v, i) => v === board.solution[i]).length;
  const progressPct = Math.round((progressFilled / 81) * 100);

  return (
    <div className="min-h-screen lg:h-screen manga-paper-bg text-[#14141F] flex flex-col overflow-x-hidden lg:overflow-hidden">
      {/* Compact Perimeter Game HUD Bar */}
      <header className="w-full max-w-6xl mx-auto px-3 sm:px-6 pt-3 pb-2 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenHub();
            }}
            aria-label="Về kho game"
            className="comic-btn bg-[#FFFDF7] px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Kho Game</span>
          </button>

          <div className="hidden sm:block min-w-0 pl-1">
            <p className="font-display text-base sm:text-lg font-extrabold leading-none truncate">
              Sudoku · {diffMeta.label}
              {board.isDaily ? ' · Hằng ngày' : ''}
            </p>
            <p className="text-[11px] font-semibold text-[#4B4F63] mt-0.5 font-num whitespace-nowrap">
              Tiến độ {progressFilled}/81 ({progressPct}%)
            </p>
          </div>
        </div>

        {/* Right HUD Readouts & Utility Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Score readout */}
          <div className="hidden md:flex flex-col items-end pr-1">
            <span className="text-[10px] font-bold text-[#4B4F63] leading-none">ĐIỂM</span>
            <span className="font-num text-base font-bold leading-tight">
              {board.score.toLocaleString('vi-VN')}
            </span>
          </div>

          {/* Mistake pips */}
          <div
            className="flex items-center gap-1 bg-[#FFFDF7] border-2 border-[#14141F] rounded-lg px-2 py-1 shadow-[2px_2px_0px_#14141F]"
            aria-label={`Số lỗi ${board.mistakes}/${preferences.mistakeLimitEnabled ? board.maxMistakes : 'không giới hạn'}`}
          >
            {preferences.mistakeLimitEnabled ? (
              Array.from({ length: board.maxMistakes }, (_, i) => (
                <MistakeSocket key={i} filled={i < board.maxMistakes - board.mistakes} />
              ))
            ) : (
              <span className="text-[11px] font-extrabold text-[#14141F] whitespace-nowrap font-num">
                Lỗi: {board.mistakes}
              </span>
            )}
          </div>

          {/* Timer */}
          <div className="bg-[#FFF4CC] border-2 border-[#14141F] rounded-lg px-2.5 py-1 shadow-[2px_2px_0px_#14141F] flex items-center">
            <span className="font-num text-sm sm:text-base font-bold text-[#14141F]" data-testid="game-timer">
              {formatTime(board.elapsedSeconds)}
            </span>
          </div>

          {/* Utility Icon Buttons */}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePreference('muted');
            }}
            aria-label={preferences.muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            title="Âm thanh (M)"
            className="comic-btn bg-[#FFFDF7] p-2 rounded-lg shrink-0"
          >
            {preferences.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShortcuts();
            }}
            aria-label="Mở bảng phím tắt"
            title="Phím tắt (?)"
            className="hidden sm:inline-flex comic-btn bg-[#FFFDF7] p-2 rounded-lg shrink-0"
          >
            <Keyboard className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPauseToggle();
            }}
            aria-label={isPaused ? 'Tiếp tục ván đấu' : 'Tạm dừng ván đấu'}
            title="Tạm dừng (P / Esc)"
            className="comic-btn bg-[#2B3A67] text-[#FFFDF7] p-2 rounded-lg shrink-0"
          >
            {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile-only clean status line below HUD bar (zero clipping/truncation) */}
      <div className="sm:hidden w-full px-3 pb-2 flex items-center justify-between text-xs font-semibold text-[#4B4F63]">
        <span className="font-bold text-[#14141F]">
          Sudoku · {diffMeta.label}
          {board.isDaily ? ' · Hằng ngày' : ''}
        </span>
        <span className="font-num">
          {progressFilled}/81 ({progressPct}%) · {board.score.toLocaleString('vi-VN')}đ
        </span>
      </div>

      {/* Main Playfield Spread (Board Left + Control/Digit Dock Right on Desktop; Stacked on Mobile) */}
      <main className="w-full max-w-6xl mx-auto px-3 sm:px-6 pb-4 sm:pb-6 flex-1 min-h-0 flex flex-col lg:flex-row items-center lg:items-stretch justify-start lg:justify-center gap-3 lg:gap-7">
        {/* Left: Crisp 9x9 Manga-Inked Sudoku Board */}
        <div className="lg:flex-1 min-w-0 w-full flex items-center justify-center">
          <div className="relative w-full max-w-[390px] sm:max-w-[460px] lg:max-w-[min(78vh,560px)] aspect-square">
            <div
              className="comic-panel-lg w-full h-full grid grid-cols-9 grid-rows-9 bg-[#FFFDF7] rounded-lg overflow-hidden select-none"
              role="grid"
              aria-label="Bàn cờ Sudoku 9×9"
              data-testid="sudoku-board"
            >
              {board.values.map((val, idx) => {
                const r = getRow(idx);
                const c = getCol(idx);
                const b = getBox(idx);
                const isGiven = board.puzzle[idx] !== 0;
                const isSelected = idx === selectedIndex;
                const isPeer =
                  selectedIndex !== null &&
                  !isSelected &&
                  (r === selectedRow || c === selectedCol || b === selectedBox);
                const isSameDigit =
                  preferences.highlightSameDigits &&
                  highlightTargetDigit !== 0 &&
                  val === highlightTargetDigit &&
                  !isSelected;
                const isConflict = conflicts.has(idx) && !isGiven;
                const isHintTarget = activeHint?.index === idx;
                const isHintRelated = activeHint?.relatedIndices.includes(idx) && !isHintTarget;
                const isFlashing = flashIndices.has(idx);
                const isShaking = shakeIndex === idx;
                const isPopping = popIndex === idx;

                // Thick 3x3 box dividers
                const borderR =
                  c === 8
                    ? ''
                    : c === 2 || c === 5
                      ? 'border-r-[3px] border-r-[#14141F]'
                      : 'border-r border-r-[#C7BFA8]';
                const borderB =
                  r === 8
                    ? ''
                    : r === 2 || r === 5
                      ? 'border-b-[3px] border-b-[#14141F]'
                      : 'border-b border-b-[#C7BFA8]';

                let bgClass = 'bg-[#FFFDF7]';
                if (isFlashing) bgClass = 'bg-[#FFF4CC]';
                else if (isConflict) bgClass = 'bg-[#FDE8EA] conflict-hatch';
                else if (isHintTarget) bgClass = 'bg-[#FFF4CC]';
                else if (isSelected) bgClass = 'bg-[#F4B400]/45';
                else if (isSameDigit) bgClass = 'bg-[#E6EBF7]';
                else if (isHintRelated) bgClass = 'bg-[#FFF4CC]/45';
                else if (isPeer) bgClass = 'bg-[#F3ECDC]/75';

                const textClass = isConflict
                  ? 'text-[#E63946] font-extrabold'
                  : isGiven
                    ? 'text-[#14141F] font-extrabold'
                    : 'text-[#2B3A67] font-bold';

                const cellNotes = board.notes[idx];

                return (
                  <button
                    key={idx}
                    type="button"
                    role="gridcell"
                    data-cell-index={idx}
                    aria-selected={isSelected}
                    aria-label={`Hàng ${r + 1} cột ${c + 1}${val ? `, số ${val}` : ', trống'}${isGiven ? ', ô cố định' : ''}${isConflict ? ', bị trùng hoặc sai' : ''}`}
                    onClick={() => handleCellClick(idx)}
                    className={`relative flex items-center justify-center w-full h-full ${borderR} ${borderB} ${bgClass} ${textClass} transition-colors duration-100 cursor-pointer focus-visible:z-20 focus-visible:outline-[3px] focus-visible:outline-[#E63946] focus-visible:-outline-offset-2 ${
                      isSelected ? 'ring-[3px] ring-inset ring-[#14141F] z-10' : ''
                    } ${isHintTarget ? 'ring-[3px] ring-inset ring-[#E63946] z-10' : ''} ${
                      isShaking ? 'anim-shake' : isFlashing ? 'anim-flash' : isPopping ? 'anim-pop' : ''
                    }`}
                  >
                    {val !== 0 ? (
                      <span
                        className="tabular-nums leading-none"
                        style={{ fontSize: 'clamp(1.15rem, 3.1vw, 2rem)' }}
                      >
                        {val}
                      </span>
                    ) : cellNotes.length > 0 ? (
                      <span className="grid grid-cols-3 grid-rows-3 w-full h-full p-[1px] pointer-events-none">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                          <span
                            key={n}
                            className={`flex items-center justify-center font-num text-[8px] sm:text-[10px] leading-none ${
                              cellNotes.includes(n)
                                ? highlightTargetDigit === n
                                  ? 'text-[#E63946] font-bold'
                                  : 'text-[#4B4F63] font-semibold'
                                : 'opacity-0'
                            }`}
                          >
                            {n}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Pause Shutter Overlay — hides board numbers to prevent cheating */}
            {isPaused && (
              <div className="absolute inset-0 z-30 comic-panel-lg rounded-lg bg-[#FBF7EE] manga-halftone-accent flex flex-col items-center justify-center p-6 text-center gap-4">
                <div className="anim-modal space-y-2">
                  <p className="text-xs font-extrabold text-[#E63946]">ĐÃ TẠM DỪNG</p>
                  <h2 className="font-display text-3xl font-extrabold text-[#14141F]">
                    Nghỉ Tay Chút Nhé!
                  </h2>
                  <p className="text-sm text-[#4B4F63] font-num">
                    Thời gian: {formatTime(board.elapsedSeconds)} · Tiến độ {progressFilled}/81
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onPauseToggle}
                    className="comic-btn bg-[#E63946] text-[#FFFDF7] px-5 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center gap-2"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Tiếp tục
                  </button>
                  <button
                    type="button"
                    onClick={onRestartSameBoard}
                    className="comic-btn bg-[#FFF4CC] text-[#14141F] px-4 py-2.5 rounded-xl text-sm font-extrabold inline-flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    Chơi lại
                  </button>
                  <button
                    type="button"
                    onClick={onOpenHub}
                    className="comic-btn bg-[#FFFDF7] text-[#14141F] px-4 py-2.5 rounded-xl text-sm font-extrabold"
                  >
                    Về Kho Game
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Unified Control Dock, Digit Pad & Smart Hint Panel */}
        <aside className="w-full max-w-[460px] lg:max-w-[330px] xl:max-w-[360px] shrink-0 flex flex-col justify-center gap-3">
          {/* Smart Hint Comic Caption Bubble (only when active) */}
          {activeHint && (
            <div className="anim-pop comic-panel-sm rounded-xl bg-[#FFF4CC] p-3 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#B45309] inline-flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5" />
                  {activeHint.title}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveHint(null)}
                  className="text-[11px] font-bold text-[#4B4F63] hover:text-[#14141F] cursor-pointer"
                >
                  Ẩn
                </button>
              </div>
              <p className="text-xs text-[#14141F] leading-relaxed">{activeHint.explanation}</p>
              <button
                type="button"
                onClick={handleHint}
                className="comic-btn self-start mt-0.5 px-3 py-1 bg-[#E63946] text-[#FFFDF7] rounded-lg text-xs font-extrabold"
              >
                Điền số {activeHint.value} vào ô này
              </button>
            </div>
          )}

          {/* Primary Action Row */}
          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0 || screen !== 'playing'}
              aria-label="Hoàn tác (Z)"
              className="comic-btn bg-[#FFFDF7] rounded-xl py-2.5 px-1 flex flex-col items-center gap-1 text-[11px] font-extrabold text-[#14141F] min-h-[54px]"
            >
              <Undo2 className="w-4 h-4" />
              <span>Hoàn tác</span>
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={future.length === 0 || screen !== 'playing'}
              aria-label="Làm lại (Y)"
              className="comic-btn bg-[#FFFDF7] rounded-xl py-2.5 px-1 flex flex-col items-center gap-1 text-[11px] font-extrabold text-[#14141F] min-h-[54px]"
            >
              <Redo2 className="w-4 h-4" />
              <span>Làm lại</span>
            </button>

            <button
              type="button"
              onClick={handleErase}
              disabled={screen !== 'playing'}
              aria-label="Xóa ô (Backspace)"
              className="comic-btn bg-[#FFFDF7] rounded-xl py-2.5 px-1 flex flex-col items-center gap-1 text-[11px] font-extrabold text-[#14141F] min-h-[54px]"
            >
              <Eraser className="w-4 h-4" />
              <span>Xóa</span>
            </button>

            <button
              type="button"
              onClick={handleHint}
              disabled={screen !== 'playing'}
              aria-label="Gợi ý thông minh (H)"
              className="comic-btn bg-[#FFF4CC] rounded-xl py-2.5 px-1 flex flex-col items-center gap-1 text-[11px] font-extrabold text-[#14141F] min-h-[54px]"
            >
              <Lightbulb className="w-4 h-4 text-[#B45309]" />
              <span>Gợi ý</span>
            </button>
          </div>

          {/* Mode Toggle Row */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={screen !== 'playing'}
              onClick={() => {
                setNoteMode((v) => !v);
                soundFX.click(preferences.muted);
              }}
              aria-pressed={noteMode}
              className={`comic-btn rounded-xl py-2 px-2 flex items-center justify-center gap-1.5 text-xs font-extrabold min-h-[42px] ${
                noteMode ? 'bg-[#2B3A67] text-[#FFFDF7]' : 'bg-[#FFFDF7] text-[#14141F]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">Ghi chú</span>
            </button>

            <button
              type="button"
              disabled={screen !== 'playing'}
              onClick={() => {
                onTogglePreference('fastInputMode');
                soundFX.click(preferences.muted);
              }}
              aria-pressed={preferences.fastInputMode}
              className={`comic-btn rounded-xl py-2 px-2 flex items-center justify-center gap-1.5 text-xs font-extrabold min-h-[42px] ${
                preferences.fastInputMode
                  ? 'bg-[#E63946] text-[#FFFDF7]'
                  : 'bg-[#FFFDF7] text-[#14141F]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">Nhập nhanh</span>
            </button>

            <button
              type="button"
              onClick={handleAutoNotes}
              disabled={screen !== 'playing'}
              className="comic-btn bg-[#FFFDF7] text-[#14141F] rounded-xl py-2 px-2 flex items-center justify-center gap-1.5 text-xs font-extrabold min-h-[42px]"
              title="Tự động điền tất cả ứng viên hợp lệ vào ô trống"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#2B3A67] shrink-0" />
              <span className="whitespace-nowrap">Tự ghi</span>
            </button>
          </div>

          {/* Number Keypad (3x3 thumb-friendly grid on BOTH mobile and desktop) */}
          <div className="grid grid-cols-3 gap-2 lg:gap-2.5">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
              const left = remainingDigits[digit];
              const isDone = left === 0;
              const isActive =
                (preferences.fastInputMode && activeDigit === digit) ||
                (!preferences.fastInputMode && highlightTargetDigit === digit);

              return (
                <button
                  key={digit}
                  type="button"
                  disabled={screen !== 'playing' || (isDone && !noteMode)}
                  onClick={() => handleDigitPadClick(digit)}
                  aria-label={`Số ${digit}, còn ${left} ô`}
                  className={`comic-btn rounded-xl py-2 lg:py-3 flex items-center justify-center gap-2 lg:flex-col lg:gap-0 min-h-[48px] lg:min-h-[60px] ${
                    isDone
                      ? 'bg-[#F3ECDC] text-[#4B4F63]/50'
                      : isActive
                        ? 'bg-[#2B3A67] text-[#FFFDF7]'
                        : 'bg-[#FFFDF7] text-[#14141F]'
                  }`}
                >
                  <span className="tabular-nums text-xl lg:text-2xl font-extrabold leading-none">
                    {digit}
                  </span>
                  <span
                    className={`font-num text-[11px] font-bold leading-none lg:mt-1 ${
                      isActive && !isDone ? 'text-[#FFF4CC]' : 'text-[#4B4F63]'
                    }`}
                  >
                    {isDone ? 'Xong' : `Còn ${left}`}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Secondary Utility Footer in Dock */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={onOpenNewGame}
              className="comic-btn flex-1 bg-[#FFFDF7] text-[#14141F] py-2.5 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Ván mới (R)
            </button>

            <button
              type="button"
              onClick={onOpenShortcuts}
              className="sm:hidden comic-btn bg-[#FFFDF7] text-[#14141F] py-2.5 px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Keyboard className="w-3.5 h-3.5" />
              Mẹo
            </button>
          </div>

          <p className="hidden lg:block text-[11px] text-[#4B4F63] text-center font-medium">
            Phím mũi tên/WASD di chuyển · Shift+1–9 ghi chú nhanh · P tạm dừng · ? phím tắt
          </p>
        </aside>
      </main>

      {/* Victory / Defeat Status Modal */}
      {isGameOver && lastRunResult && (
        <div
          className="fixed inset-0 z-[85] bg-[#14141F]/65 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lastRunResult.won ? 'Chúc mừng chiến thắng' : 'Ván đấu kết thúc'}
        >
          <div className="anim-modal comic-panel-lg rounded-2xl w-full max-w-md overflow-hidden bg-[#FFFDF7] relative">
            {/* Speedline header banner */}
            <div
              className={`relative px-6 py-6 text-center border-b-[3px] border-[#14141F] ${
                lastRunResult.won ? 'bg-[#FFF4CC] manga-speedlines' : 'bg-[#FDE8EA]'
              }`}
            >
              <p className="text-xs font-extrabold text-[#14141F] tracking-wide">
                {lastRunResult.won ? 'HOÀN THÀNH XUẤT SẮC' : 'KẾT THÚC VÁN ĐẤU'}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#14141F] mt-1">
                {lastRunResult.won ? 'Chiến Thắng!' : 'Hết Lượt Thử!'}
              </h2>
              <p className="text-sm font-semibold text-[#2B3A67] mt-1">
                {DIFFICULTY_META[lastRunResult.difficulty].label}
                {lastRunResult.isDaily ? ' · Thử thách hằng ngày' : ''}
                {lastRunResult.isNewBestTime ? ' · Kỷ lục thời gian mới!' : ''}
              </p>
            </div>

            <div className="p-5 space-y-4">
              {/* Mastery Metrics */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="comic-panel-sm rounded-lg p-2.5 bg-[#FFFDF7]">
                  <p className="text-[11px] font-bold text-[#4B4F63]">Thời gian</p>
                  <p className="font-num text-lg font-bold text-[#14141F] mt-0.5">
                    {formatTime(lastRunResult.timeSeconds)}
                  </p>
                </div>
                <div className="comic-panel-sm rounded-lg p-2.5 bg-[#FFFDF7]">
                  <p className="text-[11px] font-bold text-[#4B4F63]">Điểm số</p>
                  <p className="font-num text-lg font-bold text-[#E63946] mt-0.5">
                    {lastRunResult.score.toLocaleString('vi-VN')}
                  </p>
                </div>
                <div className="comic-panel-sm rounded-lg p-2.5 bg-[#FFFDF7]">
                  <p className="text-[11px] font-bold text-[#4B4F63]">Lỗi / Gợi ý</p>
                  <p className="font-num text-lg font-bold text-[#2B3A67] mt-0.5">
                    {lastRunResult.mistakes}/{lastRunResult.hintsUsed}
                  </p>
                </div>
              </div>

              {/* Newly Unlocked Achievements */}
              {lastRunResult.newlyUnlockedIds.length > 0 && (
                <div className="bg-[#E3F6EE] border-2 border-[#14141F] rounded-lg p-3 space-y-1.5">
                  <p className="text-xs font-extrabold text-[#1F9D6E] inline-flex items-center gap-1.5">
                    <Trophy className="w-4 h-4" />
                    Vừa mở khóa {lastRunResult.newlyUnlockedIds.length} thành tích mới!
                  </p>
                  <p className="text-xs font-semibold text-[#14141F]">
                    {lastRunResult.newlyUnlockedIds
                      .map((id) => ACHIEVEMENTS.find((a) => a.id === id)?.title ?? id)
                      .join(' · ')}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  data-start="true"
                  onClick={onOpenNewGame}
                  className="comic-btn flex-1 bg-[#E63946] text-[#FFFDF7] py-3 px-4 rounded-xl text-sm font-extrabold"
                >
                  Chơi ván mới
                </button>
                {lastRunResult.newlyUnlockedIds.length > 0 && (
                  <button
                    type="button"
                    onClick={onOpenAchievements}
                    className="comic-btn bg-[#FFF4CC] text-[#14141F] py-3 px-4 rounded-xl text-sm font-extrabold"
                  >
                    Thành tích
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenHub}
                  className="comic-btn bg-[#FFFDF7] text-[#14141F] py-3 px-4 rounded-xl text-sm font-extrabold"
                >
                  Về Kho Game
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
