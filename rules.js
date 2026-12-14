const defaultMiniGames = [
  {title: '초성 퀴즈', description: '제시된 초성에 맞는 단어를 가장 먼저 맞혀요.'},
  {title: '몸으로 말해요', description: '팀원이 몸짓으로 표현한 제시어를 맞혀요.'},
  {title: '노래 한 소절', description: '짧게 들려주는 노래의 제목을 맞혀요.'},
  {title: '기억력 챌린지', description: '잠깐 본 그림이나 물건을 최대한 많이 기억해요.'},
  {title: '이구동성', description: '진행자의 질문에 팀원이 같은 답을 말하면 점수를 얻어요.'},
  {title: '박수 리듬', description: '진행자가 들려준 리듬을 정확하게 따라 해요.'}
];

function miniGameKey(title) {
  return title.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('ko');
}

function availableMiniGames(state) {
  const played = new Set(state.playedMiniGames ?? []);
  return (state.settings.miniGames ?? defaultMiniGames).filter(game => !played.has(miniGameKey(game.title)));
}

const tileTypes = {
  normal: ['일반', '', ''], coin: ['코인', '🪙', '#ffda72'],
  penalty: ['벌칙', '💣', '#f7a393'], event: ['이벤트', '❔', '#bcb6ff'],
  star: ['스타', '⭐', '#fce483'], mini: ['미니게임', '🎮', '#99e0d5'],
  item: ['아이템', '🎁', '#f1aed8']
};
const eventDefaults = [
  ['luck', '어우리의 행운', '코인 획득', '🪙', 10],
  ['back', '긴급 업무 발생', '뒤로 이동', '💼', 2],
  ['coffee', '커피 타임', '선택한 팀과 코인 획득', '☕', 3],
  ['swap', '인사이동', '무작위 팀과 위치 교환', '🔀', 0],
  ['ahead', '칼퇴근 찬스', '앞으로 이동', '🚀', 3],
  ['work', '팀워크 보너스', '팀 미션 성공 시 스타 획득', '🤝', 1]
];
const items = {
  mushroom: ['🍄', '황금 버섯', '실물 주사위 결과에 3칸 추가'],
  double: ['🎲', '더블 주사위', '실물 주사위 결과를 두 번 입력'],
  warp: ['🌀', '워프 토관', '무작위 팀과 위치 교환'],
  shield: ['🌟', '무적 스타', '벌칙을 한 번 방어']
};

function newParty(settings) {
  const tiles = Array(30).fill('normal');
  for (const [number, type] of [[3,'coin'], [5,'event'], [8,'item'], [11,'penalty'],
    [14,'star'], [17,'mini'], [20,'event'], [23,'coin'], [26,'item'], [29,'penalty']]) {
    tiles[number - 1] = type;
  }
  return {
    version: 1, turn: 0, round: 1, phase: 'ready', pending: null,
    playedMiniGames: [], bonus: 0, double: false, firstRoll: null, paused: false, started: false,
    settings: settings ?? {
      rounds: 4, chain: false, items: true, miniGames: defaultMiniGames, music: 0, sound: 45, muted: false, tiles,
      events: eventDefaults.map(([id, title, description, , amount]) => ({id, title, description, amount, weight: 1}))
    },
    teams: Array.from({length: 6}, () => ({position: 0, stars: 0, coins: 0, items: [], shield: false})),
    log: []
  };
}

function standings(teams) {
  const sorted = teams.map((team, index) => ({...team, index})).sort((a,b) => b.stars - a.stars || b.coins - a.coins);
  let rank = 1;
  return sorted.map((team, index) => {
    const previous = sorted[index - 1];
    if (previous && (previous.stars !== team.stars || previous.coins !== team.coins)) rank = index + 1;
    return {...team, rank};
  });
}

function drawEvent(events, random = Math.random) {
  const eligible = events.filter(event => event.weight > 0);
  let ticket = random() * eligible.reduce((total, event) => total + event.weight, 0);
  return eligible.find(event => (ticket -= event.weight) < 0) ?? eligible.at(-1);
}

function wrap(position, steps) {
  return ((position + steps) % 30 + 30) % 30;
}

function swapTeam(teams, actor, random = Math.random) {
  const index = Math.floor(random() * (teams.length - 1));
  const target = index >= actor ? index + 1 : index;
  [teams[actor].position, teams[target].position] = [teams[target].position, teams[actor].position];
  return target;
}
