import { BOARD_MULTIPLIERS } from '../constants/boardLayout';

/**
 * Scores a single formed word, applying DL/TL/DW/TW multipliers ONLY on squares
 * newly covered during the current turn (tile.isNew === true).
 */
export const scoreSingleWord = (wordObj) => {
  let letterSum = 0;
  let wordMultiplier = 1;

  wordObj.cells.forEach(({ row, col, tile }) => {
    const basePoints = Number(tile.points || 0);
    if (tile.isNew) {
      const bonus = BOARD_MULTIPLIERS[row][col];
      if (bonus === 'DL') {
        letterSum += basePoints * 2;
      } else if (bonus === 'TL') {
        letterSum += basePoints * 3;
      } else {
        letterSum += basePoints;
        if (bonus === 'DW') wordMultiplier *= 2;
        if (bonus === 'TW') wordMultiplier *= 3;
      }
    } else {
      letterSum += basePoints;
    }
  });

  return letterSum * wordMultiplier;
};

/**
 * Calculates total turn points across all formed words + bingo bonus if all rack tiles used.
 * Also returns the primary word label & highest-scoring single word for the WordPreviewBar and Summary stats.
 */
export const calculateTurnScore = (formedWords, placementsCount, rules) => {
  if (!formedWords || formedWords.length === 0) {
    return {
      totalPoints: 0,
      primaryWord: '',
      bestWordEntry: null,
      bingoApplied: false,
    };
  }

  let totalPoints = 0;
  let bestWordEntry = null;

  formedWords.forEach((wObj) => {
    const pts = scoreSingleWord(wObj);
    totalPoints += pts;
    if (!bestWordEntry || pts > bestWordEntry.points) {
      bestWordEntry = { word: wObj.word, points: pts };
    }
  });

  const rackSize = Number(rules.rackSize || 7);
  const bingoBonus = Number(rules.bingoBonus || 50);
  const bingoApplied = placementsCount >= rackSize;

  if (bingoApplied) {
    totalPoints += bingoBonus;
  }

  return {
    totalPoints,
    primaryWord: formedWords[0].word,
    bestWordEntry,
    bingoApplied,
  };
};