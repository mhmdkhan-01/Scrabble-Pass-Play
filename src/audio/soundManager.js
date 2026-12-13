import { Image } from 'react-native';
import Sound from 'react-native-sound';

Sound.setCategory('Playback');

const SOUND_SOURCES = {
  tilePlace: require('../assets/audio/tile_place.wav'),
  wordSubmit: require('../assets/audio/word_submit.wav'),
  invalidMove: require('../assets/audio/invalid_move.wav'),
  turnPass: require('../assets/audio/turn_pass.wav'),
  gameWin: require('../assets/audio/game_win.wav'),
};

const players = {};
let soundEnabled = true;

export const setSoundEnabled = (enabled) => {
  soundEnabled = Boolean(enabled);
};

const playPlayer = (player) => {
  player.stop(() => {
    player.setCurrentTime(0);
    player.play();
  });
};

const getPlayer = (name) => {
  if (players[name]) return players[name];
  const source = SOUND_SOURCES[name];
  if (!source) return null;

  const resolved = Image.resolveAssetSource(source);
  const uri = resolved?.uri;
  if (!uri || typeof uri !== 'string') return null;

  const basePath = uri.startsWith('http') ? undefined : Sound.MAIN_BUNDLE;

  const player = new Sound(uri, basePath, (error) => {
    player.isLoaded = !error;
    if (!error && player.pendingPlay) {
      player.pendingPlay = false;
      playPlayer(player);
    }
  });
  player.isLoaded = false;
  player.pendingPlay = false;
  players[name] = player;
  return player;
};

export const playSound = (name) => {
  if (!soundEnabled) return;
  try {
    const player = getPlayer(name);
    if (!player) return;

    if (player.isLoaded) {
      playPlayer(player);
    } else {
      player.pendingPlay = true;
    }
  } catch {
    // Ignore audio errors so sound never interrupts gameplay
  }
};
