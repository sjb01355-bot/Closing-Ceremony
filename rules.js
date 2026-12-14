const tileTypes = {
  start: ['★ 출발·도착', '#fff7df'],
  mission: ['미션', '#e9daf1'],
  versus: ['VS', '#bdebdc'],
  event: ['이벤트', '#dce4f7'],
  rest: ['휴식', '#ffe996'],
  random: ['랜덤', '#fffdf2'],
  island: ['무인도', '#f6989c'],
  reset: ['처음으로', '#f6989c'],
  blank: ['꽝', '#fffdf2']
};

const boardTiles = [
  'start',
  'mission', 'versus', 'mission', 'event', 'mission', 'rest',
  'mission', 'random', 'versus', 'mission', 'event', 'rest',
  'mission', 'versus', 'mission', 'mission', 'event', 'island',
  'mission', 'event', 'mission', 'versus', 'rest', 'mission',
  'versus', 'mission', 'random', 'event', 'mission', 'versus',
  'mission', 'rest', 'mission', 'mission', 'reset'
];

function newParty(settings = {music: 0, sound: 45, muted: false}) {
  return {
    version: 2, turn: 0, order: [0, 1, 2, 3, 4, 5], round: 1,
    phase: 'ready', pending: null, winner: null, paused: false, started: false,
    settings, teams: Array.from({length: 6}, () => ({position: 0, skip: false})), log: []
  };
}

function randomTile() {
  const pool = ['mission', 'versus', 'event', 'island', 'blank'];
  return pool[Math.floor(Math.random() * pool.length)];
}
