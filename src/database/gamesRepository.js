import { getDBConnection } from './db';

const mapRowToGame = (row) => ({
  id: row.id,
  status: row.status,
  level: row.level,
  playerCount: row.player_count,
  currentRound: row.current_round,
  currentTurnIndex: row.current_turn_index,
  timeLimitMinutes: row.time_limit_minutes,
  durationSeconds: row.duration_seconds,
  totalTurns: row.total_turns,
  wordsPlayed: row.words_played,
  consecutivePasses: Number(row.consecutive_passes || 0),
  winnerId: row.winner_id || null,
  board: JSON.parse(row.board_json),
  bag: JSON.parse(row.bag_json),
  players: JSON.parse(row.players_json),
  rulesSnapshot: JSON.parse(row.rules_snapshot_json),
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const saveMatch = async (match) => {
  const db = await getDBConnection();
  const now = Date.now();
  await db.executeSql(
    `INSERT OR REPLACE INTO games (
      id, status, level, player_count, current_round, current_turn_index,
      time_limit_minutes, duration_seconds, total_turns, words_played,
      consecutive_passes, winner_id,
      board_json, bag_json, players_json, rules_snapshot_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    [
      match.id,
      match.status,
      match.level,
      match.playerCount,
      match.currentRound,
      match.currentTurnIndex,
      match.timeLimitMinutes || 0,
      match.durationSeconds || 0,
      match.totalTurns || 0,
      match.wordsPlayed || 0,
      match.consecutivePasses || 0,
      match.winnerId || null,
      JSON.stringify(match.board),
      JSON.stringify(match.bag),
      JSON.stringify(match.players),
      JSON.stringify(match.rulesSnapshot),
      match.createdAt || now,
      now,
    ]
  );
};

export const getMatchById = async (id) => {
  const db = await getDBConnection();
  const [results] = await db.executeSql('SELECT * FROM games WHERE id = ?;', [
    id,
  ]);
  if (results.rows.length === 0) return null;
  return mapRowToGame(results.rows.item(0));
};

export const getAllMatches = async () => {
  const db = await getDBConnection();
  const [results] = await db.executeSql(
    'SELECT * FROM games ORDER BY updated_at DESC;'
  );
  const matches = [];
  for (let i = 0; i < results.rows.length; i += 1) {
    matches.push(mapRowToGame(results.rows.item(i)));
  }
  return matches;
};

export const clearAllMatches = async () => {
  const db = await getDBConnection();
  await db.executeSql('DELETE FROM games;');
};