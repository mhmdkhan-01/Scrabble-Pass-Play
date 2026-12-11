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
