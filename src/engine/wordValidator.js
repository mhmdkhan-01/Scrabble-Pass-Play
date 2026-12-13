import { BOARD_SIZE, CENTER_COORD } from '../constants/boardLayout';
import { isWordValidForLevel } from '../database/dictionaryRepository';

/**
 * Checks whether the board currently has zero locked tiles from previous turns.
 */
export const isBoardEmpty = (board) => {
  for (let r = 0; r < BOARD_SIZE; r += 1) {
    for (let c = 0; c < BOARD_SIZE; c += 1) {
      if (board[r][c] !== null) return false;
    }
  }
  return true;
};

/**
 * Extracts a contiguous word along a row or column passing through (startRow, startCol)
 * using the merged board (locked tiles + pending placements).
 */
const extractContiguousWord = (mergedBoard, startRow, startCol, isHorizontal) => {
  let r = startRow;
  let c = startCol;

  // Walk backward to the start of the contiguous sequence
  while (
    (isHorizontal ? c - 1 >= 0 : r - 1 >= 0) &&
    mergedBoard[isHorizontal ? r : r - 1][isHorizontal ? c - 1 : c] !== null
  ) {
    if (isHorizontal) c -= 1;
    else r -= 1;
  }

  const cells = [];
  let word = '';

  while (
    r < BOARD_SIZE &&
    c < BOARD_SIZE &&
    mergedBoard[r][c] !== null
  ) {
    const cellTile = mergedBoard[r][c];
    word += cellTile.letter.toUpperCase();
    cells.push({
      row: r,
      col: c,
      tile: cellTile,
    });
    if (isHorizontal) c += 1;
    else r += 1;
  }

  return { word, cells, isHorizontal };
};

/**
 * Validates geometry & connectivity of pending placements on the 15x15 board,
 * and returns all newly formed words (main word + perpendicular cross-words).
 *
 * @param {Array<Array<Object|null>>} lockedBoard - Committed board state
 * @param {Array<{row: number, col: number, tile: Object}>} placements - Pending tiles placed this turn
 * @param {Object} rules - Active rules config
 */
export const analyzeBoardMove = (lockedBoard, placements, rules) => {
  if (!placements || placements.length === 0) {
    return {
      isValidGeometry: false,
      error: 'Place at least one tile on the board.',
      formedWords: [],
    };
  }

  // Merge locked board with current turn placements
  const mergedBoard = lockedBoard.map((row) => [...row]);
  const placementMap = new Map();

  for (let i = 0; i < placements.length; i += 1) {
    const p = placements[i];
    if (mergedBoard[p.row][p.col] !== null) {
      return {
        isValidGeometry: false,
        error: 'Cannot place a tile on an occupied square.',
        formedWords: [],
      };
    }
    mergedBoard[p.row][p.col] = { ...p.tile, isNew: true };
    placementMap.set(`${p.row},${p.col}`, true);
  }

  const firstMove = isBoardEmpty(lockedBoard);

  // 1. First move: must cover the configured starting square (default center)
  const startSquare = rules.startSquare || CENTER_COORD;
  if (firstMove) {
    const coversStart = placements.some(
      (p) => p.row === startSquare.row && p.col === startSquare.col
    );
    if (!coversStart) {
      return {
        isValidGeometry: false,
        error: `First word must cover the starting square (row ${
          startSquare.row + 1
        }, column ${startSquare.col + 1}).`,
        formedWords: [],
      };
    }
  }

  // 2. Single row or single column alignment check
  const rows = placements.map((p) => p.row);
  const cols = placements.map((p) => p.col);
  const sameRow = rows.every((r) => r === rows[0]);
  const sameCol = cols.every((c) => c === cols[0]);

  if (!sameRow && !sameCol) {
    return {
      isValidGeometry: false,
      error: 'Tiles must be placed in a single row or column.',
      formedWords: [],
    };
  }

  // Determine primary axis (if 1 tile placed, infer from neighbor orientation)
  let isHorizontal = sameRow;
  if (placements.length === 1) {
    const { row, col } = placements[0];
    const hasLeftOrRight =
      (col > 0 && mergedBoard[row][col - 1] !== null) ||
      (col < BOARD_SIZE - 1 && mergedBoard[row][col + 1] !== null);
    const hasUpOrDown =
      (row > 0 && mergedBoard[row - 1][col] !== null) ||
      (row < BOARD_SIZE - 1 && mergedBoard[row + 1][col] !== null);

    if (!hasLeftOrRight && hasUpOrDown) {
      isHorizontal = false;
    }
  }

  // 3. Contiguity check (no empty gaps between min and max placed coordinates)
  if (isHorizontal) {
    const row = rows[0];
    const minCol = Math.min(...cols);
    const maxCol = Math.max(...cols);
    for (let c = minCol; c <= maxCol; c += 1) {
      if (mergedBoard[row][c] === null) {
        return {
          isValidGeometry: false,
          error: 'Tiles cannot have empty gaps between them.',
          formedWords: [],
        };
      }
    }
  } else {
    const col = cols[0];
    const minRow = Math.min(...rows);
    const maxRow = Math.max(...rows);
    for (let r = minRow; r <= maxRow; r += 1) {
      if (mergedBoard[r][col] === null) {
        return {
          isValidGeometry: false,
          error: 'Tiles cannot have empty gaps between them.',
          formedWords: [],
        };
      }
    }
  }

  // 4. Connectivity to existing locked tiles (for all turns after the first)
  if (!firstMove) {
    const touchesExisting = placements.some(({ row, col }) => {
      const neighbors = [
        [row - 1, col],
        [row + 1, col],
        [row, col - 1],
        [row, col + 1],
      ];
      return neighbors.some(
        ([nr, nc]) =>
          nr >= 0 &&
          nr < BOARD_SIZE &&
          nc >= 0 &&
          nc < BOARD_SIZE &&
          lockedBoard[nr][nc] !== null
      );
    });

    if (!touchesExisting) {
      return {
        isValidGeometry: false,
        error: 'New tiles must connect to existing words on the board.',
        formedWords: [],
      };
    }
  }

  // 5. Collect primary word and all perpendicular cross-words (length >= min word length)
  const minWordLength = Math.max(2, Number(rules.minWordLength ?? 2));
  const formedWords = [];
  const mainWordObj = extractContiguousWord(
    mergedBoard,
    placements[0].row,
    placements[0].col,
    isHorizontal
  );

  if (mainWordObj.word.length >= minWordLength) {
    formedWords.push(mainWordObj);
  }

  placements.forEach(({ row, col }) => {
    const crossWordObj = extractContiguousWord(
      mergedBoard,
      row,
      col,
      !isHorizontal
    );
    if (crossWordObj.word.length >= minWordLength) {
      formedWords.push(crossWordObj);
    }
  });

  if (formedWords.length === 0) {
    return {
      isValidGeometry: false,
      error: `Words must be at least ${minWordLength} letters long.`,
      formedWords: [],
    };
  }

  return {
    isValidGeometry: true,
    error: null,
    formedWords,
  };
};

/**
 * Full turn validation including offline SQLite dictionary lookup for the match Level.
 */
export const validateTurnSubmission = async (
  lockedBoard,
  placements,
  rules,
  level
) => {
  const analysis = analyzeBoardMove(lockedBoard, placements, rules);
  if (!analysis.isValidGeometry) {
    return {
      isValid: false,
      errorTitle: 'Invalid placement',
      errorMessage: analysis.error,
      formedWords: [],
    };
  }

  for (let i = 0; i < analysis.formedWords.length; i += 1) {
    const candidate = analysis.formedWords[i].word;
    const exists = await isWordValidForLevel(level, candidate);
    if (!exists) {
      return {
        isValid: false,
        errorTitle: 'Not in dictionary',
        errorMessage: `"${candidate}" is not valid for Level ${level}. Undo or try another word.`,
        formedWords: analysis.formedWords,
      };
    }
  }

  return {
    isValid: true,
    errorTitle: null,
    errorMessage: null,
    formedWords: analysis.formedWords,
  };
};