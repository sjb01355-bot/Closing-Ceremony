const tileTypes = {
  start: ['★ 출발·도착', '#fff7df'],
  mission: ['미션', '#ffd4b4'],
  versus: ['VS', '#bdebdc'],
  event: ['이벤트', '#a7ddfc'],
  rest: ['휴식', '#ffe996'],
  random: ['랜덤', '#fffdf2'],
  island: ['무인도', '#f6989c'],
  reset: ['처음으로', '#f6989c'],
  blank: ['꽝', '#fffdf2']
};

const boardTiles = [
  'start',
  'mission', 'versus', 'mission', 'event', 'mission', 'rest', 'mission', 'random', 'versus', 'mission',
  'event', 'mission', 'versus', 'mission', 'mission', 'rest', 'event', 'mission', 'versus', 'mission',
  'random', 'mission', 'event', 'mission', 'island', 'versus', 'mission', 'rest', 'mission', 'event',
  'mission', 'versus', 'mission', 'random', 'mission', 'event', 'rest', 'mission', 'versus', 'mission',
  'event', 'mission', 'versus', 'mission', 'rest', 'event', 'mission', 'mission', 'reset',
];

function newParty(settings = {music: 0, sound: 45, muted: false}) {
  return {
    version: 2, turn: 0, order: [0, 1, 2, 3, 4, 5], round: 1,
    phase: 'ready', pending: null, winner: null, paused: false, started: false,
    settings, playedActivities: [], teams: Array.from({length: 6}, () => ({position: 0, skip: false})), log: []
  };
}

const randomTileTypes = ['mission', 'versus', 'event', 'island', 'blank'];

const tileActivities = {
  mission: [
    ['인간 초시계', '눈을 감고 정확히 10초가 됐다고 생각할 때 손을 들어요. 오차가 2초 이내인 사람이 5명 이상이면 성공이에요.'],
    ['상식 퀴즈', '랜덤으로 출제되는 상식 퀴즈의 정답을 맞혀요.'],
    ['공 옮기기', '제한 시간 안에 오른쪽 접시의 공을 왼쪽 접시로 옮겨요.'],
    ['책 펼쳐서 사람 수 맞히기', '준비된 동화책 중 한 권을 골라요. 사회자가 제시한 숫자보다 사람이 더 많이 그려진 페이지를 무작위로 펼치면 성공이에요.'],
    ['제기차기', '제한 시간 동안 목표 횟수만큼 제기를 차요. 시간과 횟수는 현장에서 안내해요.'],
    ['컬러 연상 퀴즈', '화면에 뜨는 색을 보고 연상되는 것을 맞혀요.'],
    ['앗 숨은 그림 찾기', '겹쳐진 사진을 보고 어떤 그림이 숨어 있는지 맞혀요.'],
    ['기억력 테스트', '화면에 제시된 그림 9개를 3초간 봐요. 팀원이 차례대로 그림을 하나씩, 앞사람과 겹치지 않게 말해요.'],
    ['양궁·공 던지기', '팀원 5명이 함께 현장에서 제시한 목표 점수를 넘겨요.'],
    ['탁구공 골인', '8명이 한 번씩 탁구공을 던져 컵에 4개 이상 넣어요.'],
    ['초성 릴레이', '주어진 초성에 해당하는 단어를 8명이 중복 없이 하나씩 말해요.'],
    ['빨대 낚시', '빨대로 종이 조각을 흡입해 옆 접시로 옮겨요.'],
    ['주사위 빙고', '8명이 돌아가며 주사위를 굴려 8회 이내에 1~6이 모두 나오게 해요.'],
    ['행운의 합계', '8명이 주사위를 굴려 나온 눈의 합을 30 이상으로 만들어요.'],
    ['한 글자씩 말해요', '8명이 한 글자씩 이어 말해 자연스러운 문장을 완성해요.'],
    ['거꾸로 말해요', '진행자가 제시한 단어를 8명이 각각 거꾸로 읽어요.']
  ],
  versus: [
    ['배드민턴 랠리', '팀에서 나이가 가장 어린 사람과 가장 많은 사람이 한 조를 이뤄 30초간 배드민턴 랠리를 해요.'],
    ['컵으로 탑 쌓기', '제한 시간 동안 컵으로 더 높은 탑을 쌓은 팀이 이겨요.'],
    ['8대8 가위바위보', '양 팀이 1대1로 대결해 더 많이 이긴 팀이 승리해요.'],
    ['종이컵 뒤집기', '테이블에 두 팀의 종이컵을 섞어 놓아요. 제한 시간 안에 컵을 자기 팀 방향으로 더 많이 뒤집은 팀이 이겨요.'],
    ['신발 컬링', '발로 신발을 밀어 목표선에 더 가깝게 보낸 팀이 이겨요.'],
    ['이구동성', '6명이 한 글자씩 동시에 외쳐요. 실제로 외치는 사람은 4명이고, 2명은 페이크예요. 상대 팀이 무슨 단어인지 맞혀요.']
  ],
  event: [
    ['더블 찬스', '이 팀의 다음 주사위 눈을 입력하면 자동으로 2배만큼 이동해요.', 'doubleRoll'],
    ['럭키 SIX', '다음 주사위 결과를 6으로 고정해요.', 'luckySix'],
    ['프리패스', '다음에 미션 칸에 도착하면 미션 없이 통과해요.', 'freePass'],
    ['지름길 발견!', '현재 위치에서 앞으로 4칸 이동해요.', 'shortcut'],
    ['고장 난 주사위', '다음 주사위 결과를 1로 고정해요.', 'brokenDie'],
    ['역주행', '주사위를 굴려 나온 수만큼 뒤로 이동해요.', 'reverse'],
    ['통행금지', '다음 턴에 주사위가 4 이상 나와야 이동해요. 4 미만이면 제자리에 있어요.', 'roadblock'],
    ['공격', '자신을 제외한 다른 팀 한 곳을 골라 한 칸 뒤로 이동시켜요.', 'attack'],
    ['끌기 찬스', '원하는 다른 팀 한 곳을 자신이 있는 칸으로 데려와요.', 'pull'],
    ['자리 교환', '원하는 다른 팀 한 곳을 골라 서로 위치를 바꿔요.', 'swap']
  ]
};

function activityKey(type, index) {
  return type + ':' + index;
}
