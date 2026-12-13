import { BOARD_MULTIPLIERS } from '../constants/boardLayout';

const getMultiplierValue = (rules, key, fallback) => {
  const parsed = Number(rules?.[key]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

/**
 * Scores a single formed word.
 * Premium-square bonuses follow the (editable) rules:
 * - premiumSquaresEnabled=false  -> no bonuses at all
 * - firstCoverOnly=true (default) -> bonuses only on tiles placed this turn
 * - firstCoverOnly=false          -> bonuses apply to any tile on a premium square
 * DL/TL/DW/TW values come from rules.multiplierDL/TL/DW/TW (defaults 2/3/2/3).
 */
export const scoreSingleWord = (wordObj, rules = {}) => {
  const premiumEnabled = rules.premiumSquaresEnabled !== false;
  const firstCoverOnly = rules.firstCoverOnly !== false;
  const letterMultipliers = {
    DL: getMultiplierValue(rules, 'multiplierDL', 2),
    TL: getMultiplierValue(rules, 'multiplierTL', 3),
  };
  const wordMultipliers = {
    DW: getMultiplierValue(rules, 'multiplierDW', 2),
    TW: getMultiplierValue(rules, 'multiplierTW', 3),
  };

  let letterSum = 0;
  let wordMultiplier = 1;

  wordObj.cells.forEach(({ row, col, tile }) => {
    const basePoints = Number(tile.points || 0);
    const bonusType = BOARD_MULTIPLIERS[row][col];
    const applyPremium =
      premiumEnabled &&
      bonusType &&
      (!firstCoverOnly || tile.isNew === true);

    if (applyPremium && letterMultipliers[bonusType]) {
      letterSum += basePoints * letterMultipliers[bonusType];
    } else {
      letterSum += basePoints;
    }

    if (applyPremium && wordMultipliers[bonusType]) {
      wordMultiplier *= wordMultipliers[bonusType];
    }
  });

  return letterSum * wordMultiplier;
};

/**
 * Scores a full turn: every formed word (main + cross-words), plus the
 * full-rack bingo bonus. When isFirstMove is true, the word total is scaled
 * by rules.firstMoveMultiplier (default 1 = no change).
 */
export const calculateTurnScore = (
  formedWords,
  placementsCount,
  rules,
  isFirstMove = false
) => {
  let wordTotal = 0;
  let bestWordEntry = null;

  (formedWords || []).forEach((wordObj) => {
    const points = scoreSingleWord(wordObj, rules);
    wordTotal += points;

    if (!bestWordEntry || points > bestWordEntry.points) {
      bestWordEntry = {
        word: wordObj.word,
        points,
        row: wordObj.cells[0]?.row ?? 0,
        col: wordObj.cells[0]?.col ?? 0,
        isHorizontal: wordObj.isHorizontal,
      };
    }
  });

  const firstMoveMultiplier = getMultiplierValue(
    rules,
    'firstMoveMultiplier',
    1
  );
  const scaledWordTotal =
    isFirstMove && firstMoveMultiplier > 1
      ? Math.round(wordTotal * firstMoveMultiplier)
      : wordTotal;

  let bingoApplied = false;
  let bingoPoints = 0;
  if (placementsCount >= Number(rules?.rackSize || 7)) {
    bingoApplied = true;
    bingoPoints = Number(rules?.bingoBonus || 0);
  }

  return {
    totalPoints: scaledWordTotal + bingoPoints,
    primaryWord: formedWords?.[0]?.word || '',
    bestWordEntry,
    bingoApplied,
  };
};
