const partyStorage = 'yangjangbok-party-v1';

function readParty() {
  try {
    const raw = localStorage.getItem(partyStorage);
    if(!raw) return {state: newParty(), history: [], error: ''};
    const value = JSON.parse(raw);
    const state = value.state;
    if (state?.version !== 1 || state.teams?.length !== 6 ||
        state.settings?.tiles?.length !== 30 || !Array.isArray(state.settings.events) ||
        !['ready', 'pending', 'done', 'finished'].includes(state.phase) ||
        (state.phase === 'pending' && !state.pending)) throw Error('invalid data');
    return {state, history: Array.isArray(value.history) ? value.history : [], error: ''};
  } catch {
    return {state: newParty(), history: [], error: '이전 저장을 읽을 수 없어 새 게임을 열었습니다.'};
  }
}

function writeParty(state, history) {
  try {
    localStorage.setItem(partyStorage, JSON.stringify({state, history}));
    return '';
  } catch {
    return '자동 저장을 사용할 수 없습니다. 이 탭을 유지해 주세요.';
  }
}
