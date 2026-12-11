export const DEFAULT_TILE_DISTRIBUTION = [
  { letter: 'A', points: 1, quantity: 9 },
  { letter: 'B', points: 3, quantity: 2 },
  { letter: 'C', points: 3, quantity: 2 },
  { letter: 'D', points: 2, quantity: 4 },
  { letter: 'E', points: 1, quantity: 12 },
  { letter: 'F', points: 4, quantity: 2 },
  { letter: 'G', points: 2, quantity: 3 },
  { letter: 'H', points: 4, quantity: 2 },
  { letter: 'I', points: 1, quantity: 9 },
  { letter: 'J', points: 8, quantity: 1 },
  { letter: 'K', points: 5, quantity: 1 },
  { letter: 'L', points: 1, quantity: 4 },
  { letter: 'M', points: 3, quantity: 2 },
  { letter: 'N', points: 1, quantity: 6 },
  { letter: 'O', points: 1, quantity: 8 },
  { letter: 'P', points: 3, quantity: 2 },
  { letter: 'Q', points: 10, quantity: 1 },
  { letter: 'R', points: 1, quantity: 6 },
  { letter: 'S', points: 1, quantity: 4 },
  { letter: 'T', points: 1, quantity: 6 },
  { letter: 'U', points: 1, quantity: 4 },
  { letter: 'V', points: 4, quantity: 2 },
  { letter: 'W', points: 4, quantity: 2 },
  { letter: 'X', points: 8, quantity: 1 },
  { letter: 'Y', points: 4, quantity: 2 },
  { letter: 'Z', points: 10, quantity: 1 },
  { letter: 'BLANK', points: 0, quantity: 2 },
];

export const DEFAULT_GAME_RULES = {
  ruleSetName: 'Standard English',
  sourceLabel: 'Source: Hasbro · Standard English rules',
  rackSize: 7,
  bingoBonus: 50,
  allowExchange: true,
  allowExchangeMinBag: 7,
  mustCoverCenterOnFirstMove: true,
  levels: [1, 2, 3, 4, 5, 6, 7, 8],
  tiles: DEFAULT_TILE_DISTRIBUTION,
};

export const getTotalTilesCount = (tiles = DEFAULT_TILE_DISTRIBUTION) =>
  tiles.reduce((sum, item) => sum + Number(item.quantity || 0), 0);