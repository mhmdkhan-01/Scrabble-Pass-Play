/**
 * Turn helpers for pass-and-play rotation.
 * Players who have resigned (hasResigned === true) are skipped forever.
 */

/**
 * Returns only the players still actively playing (not resigned).
 * Players saved before resignation existed have no hasResigned field -> treated as active.
 */
export const getActivePlayers = (players) =>
  (players || []).filter((p) => !p.hasResigned);

/**
 * Returns the index of the next active (non-resigned) player after currentIndex,
 * wrapping around the table. Falls back to currentIndex if no active player found.
 */
export const getNextActivePlayerIndex = (players, currentIndex) => {
  if (!players || players.length === 0) return 0;
  const count = players.length;
  for (let step = 1; step <= count; step += 1) {
    const idx = (currentIndex + step) % count;
    if (!players[idx].hasResigned) {
      return idx;
    }
  }
  return currentIndex;
};

/**
 * Returns the player object that wins when only one active player remains,
 * otherwise null. The sole survivor wins regardless of score.
 */
export const getSoleSurvivor = (players) => {
  const active = getActivePlayers(players);
  return active.length === 1 ? active[0] : null;
};

/**
 * Official Scrabble pass limit:
 * - If rules.maxConsecutivePasses > 0, end after that many consecutive passes.
 * - On Auto (0), end after two full rounds of passes (activePlayers * 2:
 *   4 for 2 players, 8 for 4 players).
 */
export const getConsecutivePassThreshold = (players, rules = {}) => {
  const configuredLimit = Number(rules?.maxConsecutivePasses || 0);
  if (configuredLimit > 0) return configuredLimit;
  const activeCount = getActivePlayers(players).length;
  return Math.max(2, activeCount * 2);
};
