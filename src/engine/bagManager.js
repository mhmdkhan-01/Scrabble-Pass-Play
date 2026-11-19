export const createShuffledBag = (tilesConfig) => {
  const bag = [];
  let uid = 1;

  tilesConfig.forEach((entry) => {
    const qty = Number(entry.quantity || 0);
    for (let i = 0; i < qty; i += 1) {
      bag.push({
        id: `tile_${entry.letter}_${uid}`,
        letter: entry.letter === 'BLANK' ? '' : entry.letter,
        isBlank: entry.letter === 'BLANK',
        points: Number(entry.points || 0),
      });
      uid += 1;
    }
  });

  return shuffleArray(bag);
};

export const shuffleArray = (items) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const drawTilesFromBag = (bag, count) => {
  const nextBag = [...bag];
  const drawn = nextBag.splice(0, Math.min(count, nextBag.length));
  return { drawn, remainingBag: nextBag };
};

export const exchangeRackTiles = (bag, rack, selectedTileIds) => {
  const keptTiles = [];
  const returnedTiles = [];

  rack.forEach((tile) => {
    if (selectedTileIds.includes(tile.id)) {
      // Reset blank tile assigned letter if returned to bag
      returnedTiles.push(tile.isBlank ? { ...tile, letter: '' } : tile);
    } else {
      keptTiles.push(tile);
    }
  });

  const { drawn, remainingBag } = drawTilesFromBag(bag, returnedTiles.length);
  const finalBag = shuffleArray([...remainingBag, ...returnedTiles]);
  const finalRack = [...keptTiles, ...drawn];

  return { finalRack, finalBag };
};