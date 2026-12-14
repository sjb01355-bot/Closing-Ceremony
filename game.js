  const rows = 8;
  const columns = 9;
  const sides = [
    Array.from({ length: columns - 1 }, (_, index) => [rows, columns - index]),
    Array.from({ length: rows - 1 }, (_, index) => [rows - index, 1]),
    Array.from({ length: columns - 1 }, (_, index) => [1, index + 1]),
    Array.from({ length: rows - 1 }, (_, index) => [index + 1, columns])
  ];
  const path = sides.flat();
  const teamColors = ['#c72c32', '#ba4d0c', '#806000', '#287a3b', '#155dba', '#7941ac'];
  const edgeColors = ['#e4b979', '#a6c490', '#a8c6d8', '#d2aac0'];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const restored = readParty();
  let state = restored.state;
  let history = restored.history;
  let positions = state.teams.map(team => team.position);
  let moving = false;
  let skipAnimation = false;
  let wake;
  const $ = id => document.getElementById(id);

  const board = document.querySelector('.board');
  const plane = document.querySelector('.plane');
  plane.style.setProperty('--rows', rows);
  plane.style.setProperty('--columns', columns);
  const teams = document.querySelector('.teams');
  const numbers = document.querySelector('.numbers');
  const next = document.querySelector('#next');
  const landing = document.querySelector('#landing');
  const turnLabel = document.querySelector('#turn');

  function place(element, x, y) {
    element.style.left = x + 'px';
    element.style.top = y + 'px';
  }

  const labels = [];
  const cells = path.map(([row, column], index) => {
    const cell = document.createElement('div');
    cell.className = index === 0 ? 'cell start' : 'cell';
    cell.style.gridArea = row + ' / ' + column;
    cell.style.setProperty('--edge', edgeColors[sides.findIndex(side => side.includes(path[index]))]);
    plane.append(cell);

    const label = document.createElement('strong');
    label.className = 'tile-label';
    label.textContent = index === 0 ? '출발' : String(index + 1).padStart(2, '0');
    board.append(label);
    labels.push(label);
    return cell;
  });

  let tileGeometry = [];
  function measureTiles() {
    const boardRect = board.getBoundingClientRect();
    tileGeometry = cells.map(cell => {
      const { left, top, width, height } = cell.getBoundingClientRect();
      return {
        x: left - boardRect.left - board.clientLeft + width / 2,
        y: top - boardRect.top - board.clientTop + height / 2,
        width, height
      };
    });
    renderBoard();
  }

  const pieces = positions.map((_, team) => {
    const piece = document.createElement('img');
    piece.className = 'piece';
    piece.src = 'party-piece-' + (team + 1) + '.webp';
    piece.alt = (team + 1) + '팀 말';
    board.append(piece);
    return piece;
  });

  const teamLocations = [];
  const teamScores = [];
  const activeHalo = document.createElement('span');
  activeHalo.className = 'active-halo';
  activeHalo.setAttribute('aria-hidden', 'true');
  board.append(activeHalo);
  const teamMarkers = pieces.map((_, team) => {
    const marker = document.createElement('span');
    marker.className = 'team-marker';
    marker.textContent = team + 1;
    marker.style.background = teamColors[team];
    marker.setAttribute('aria-hidden', 'true');
    board.append(marker);
    return marker;
  });
  const teamItems = positions.map((_, team) => {
    const item = document.createElement('li');
    const figure = document.createElement('span');
    figure.className = 'team-figure';
    const preview = pieces[team].cloneNode();
    preview.alt = '';
    figure.append(preview);
    const teamText = document.createElement('span');
    teamText.textContent = (team + 1) + '팀';
    const location = document.createElement('span');
    location.className = 'team-location';
    const score = document.createElement('span');
    score.className = 'team-score';
    teamText.append(location, score);
    teamScores.push(score);
    teamLocations.push(location);
    item.append(figure, teamText);
    teams.append(item);
    return item;
  });

  function renderBoard() {
    cells.forEach((cell, index) => {
      cell.classList.toggle('current', positions[state.turn] === index);
    });
    const occupants = path.map(() => []);
    positions.forEach((position, team) => {
      occupants[position].push(team);
      teamLocations[team].textContent = position === 0 ? '출발' : (position + 1) + '번 칸';
    });
    occupants.forEach((group, position) => {
      const { x, y, width, height } = tileGeometry[position];
      const label = labels[position];
      label.classList.toggle('occupied', group.length > 0);
      place(label, x, y + (group.length ? height * .34 : 0));
      group.forEach((team, index) => {
        const columns = Math.min(group.length, 3);
        const upperRow = index < columns;
        const twoRows = group.length > columns;
        const rowSize = upperRow ? columns : group.length - columns;
        const column = index % columns;
        const pieceWidth = group.length === 1
          ? height * .33
          : Math.min(width * .135, height * (position === 0 ? .165 : .14));
        const offsetY = height * (twoRows ? (upperRow ? -.15 : .065) : -.10);
        const tile = cells[position];
        const slope = (tile.offsetWidth - tile.offsetHeight) / (tile.offsetWidth + tile.offsetHeight);
        const offsetX = (column - (rowSize - 1) / 2) * pieceWidth * 1.13
          + offsetY * slope * 1.5;
        pieces[team].style.width = pieceWidth + 'px';
        place(pieces[team], x + offsetX, y + offsetY);
        pieces[team].classList.toggle('active', state.turn === team);
        const marker = teamMarkers[team];
        marker.hidden = false;
        marker.classList.toggle('marker-current', team === state.turn);
        if (team === state.turn) {
          activeHalo.style.width = pieceWidth * 1.15 + 'px';
          activeHalo.hidden = state.phase === 'finished';
          place(activeHalo, x + offsetX, y + offsetY + pieceWidth * .58);
        }
        place(marker, x + offsetX, y + offsetY - pieceWidth * .77);
        marker.style.fontSize = Math.max(5, pieceWidth * .33) + 'px';
      });
    });
  }

  const card = $('card');
  const settingsDialog = $('settings');
  const results = $('results');
  const effect = $('effect');
  const hostButtons = ['item','mini','event','admin'].map($);
  let applyCard;
  let cancelCard;
  let cueId = 0;
  const locationName = position => position === 0 ? '출발' : (position + 1) + '번 칸';
  const teamName = index => (index + 1) + '팀';
  const current = () => state.teams[state.turn];

  function render() {
    renderBoard();
    const ranks = standings(state.teams);
    for (const {index, rank, stars, coins, items: inventory, shield} of ranks) {
      const item = teamItems[index];
      item.classList.toggle('active', index === state.turn && state.phase !== 'finished');
      if (index === state.turn) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
      const icons = inventory.map(key => items[key][0]).join(' ');
      teamScores[index].textContent = rank + '위 · ⭐ ' + stars + ' · 🪙 ' + coins +
        (icons || shield ? ' · ' + [icons, shield ? '🛡️' : ''].filter(Boolean).join(' ') : '');
      teamScores[index].title = inventory.map(key => items[key][1]).join(', ') + (shield ? ' · 무적 스타 활성' : '');
    }
    state.settings.tiles.forEach((type, index) => {
      const [name, icon, color] = tileTypes[type];
      cells[index].style.removeProperty('--tile-color');
      if (color) cells[index].style.setProperty('--tile-color', color);
      labels[index].textContent = index === 0 ? '출발' : (icon ? icon + ' ' : '') + String(index + 1).padStart(2, '0');
      labels[index].title = name;
    });
    $('round').textContent = state.round + ' / ' + state.settings.rounds + ' 라운드 · 남은 ' + Math.max(0, state.settings.rounds - state.round);
    $('progress').max = state.settings.rounds * 6;
    $('progress').value = state.phase === 'finished' ? $('progress').max :
      (state.round - 1) * 6 + state.turn + Number(state.phase === 'done');
    turnLabel.textContent = state.phase === 'finished' ? '게임 종료' :
      (state.paused ? '일시정지 · ' : '현재 차례 · ') + teamName(state.turn);
    $('start').hidden = state.started;
    $('start').disabled = state.paused;
    for (const button of numbers.children) button.disabled = !state.started || moving || state.paused || state.phase !== 'ready';
    $('roll-label').textContent = state.firstRoll === null ? '실물 주사위에 나온 숫자' : '두 번째 실물 주사위 숫자 · 첫 번째 ' + state.firstRoll;
    next.disabled = moving || state.paused || !['done','finished'].includes(state.phase);
    next.textContent = state.phase === 'finished' || (state.turn === 5 && state.round === state.settings.rounds) ? '최종 결과' : '다음 팀';
    const busy = moving || state.phase === 'pending' || state.paused || !state.started || state.phase === 'finished';
    hostButtons.forEach(button => { button.disabled = busy && button.id !== 'admin'; });
    $('admin').disabled = moving || state.phase === 'pending';
    $('pause').disabled = state.phase === 'finished' || state.phase === 'pending';
    $('pause').textContent = state.paused ? '계속 진행' : '일시정지';
    $('skip').disabled = !moving && effect.hidden;
    $('item').disabled ||= !state.settings.items || state.phase !== 'ready' || state.firstRoll !== null || !current().items.length;
    partyAudio.update(state.settings);
  }

  function persist() {
    $('storage-status').textContent = writeParty(state, history);
  }

  function checkpoint(kind) {
    history.push({kind, state: structuredClone(state)});
    if (history.length > 30) history.shift();
  }

  function record(message) {
    state.log.push(state.round + 'R · ' + message);
    state.log = state.log.slice(-200);
    landing.textContent = message;
  }

  function cue(icon, message, type = 'event', duration = 1000) {
    const id = ++cueId;
    effect.textContent = '';
    const symbol = document.createElement('span');
    symbol.textContent = icon;
    const title = document.createElement('strong');
    title.textContent = message;
    effect.append(symbol, title);
    effect.dataset.type = type;
    effect.hidden = false;
    effect.getAnimations().forEach(animation => animation.cancel());
    if (type !== 'roulette' && !reduceMotion.matches && !skipAnimation) {
      effect.animate([{opacity: 0, scale: .76}, {opacity: 1, scale: 1.05}, {opacity: 1, scale: 1}], {duration: 300});
    }
    partyAudio.play(type);
    $('skip').disabled = false;
    if (duration) setTimeout(() => { if (id === cueId) hideCue(); }, duration);
  }

  function hideCue() {
    cueId += 1;
    effect.hidden = true;
    $('skip').disabled = !moving;
  }

  function delay(ms) {
    return new Promise(resolve => {
      const timer = setTimeout(done, ms);
      function done() {
        clearTimeout(timer);
        wake = undefined;
        resolve();
      }
      wake = done;
    });
  }

  async function beat(ms) {
    if (!skipAnimation && !reduceMotion.matches) await delay(ms);
    while (state.paused) await delay(100);
  }

  async function movePiece(team, steps) {
    for (let i = 0; i < Math.abs(steps); i++) {
      if (state.paused) await beat(0);
      positions[team] = wrap(positions[team], Math.sign(steps));
      renderBoard();
      if (!reduceMotion.matches && !skipAnimation) {
        pieces[team].animate([{translate: '0 0'}, {translate: '0 -14px'}, {translate: '0 0'}], {duration: 155});
        partyAudio.play('step');
      }
      await beat(165);
    }
    if (!skipAnimation && !reduceMotion.matches) {
      pieces[team].animate([{scale: '1'}, {scale: '1.18 .84'}, {scale: '1'}], {duration: 200});
      partyAudio.play('land');
    }
  }

  function prepareTile(position, depth = 0) {
    const type = state.settings.tiles[position];
    let pending = {type, position, depth, nextPhase: 'done'};
    if (type === 'event') {
      const event = drawEvent(state.settings.events);
      if (!event) pending = null;
      else pending = {...pending, type: 'random', event};
    }
    if (type === 'item') {
      const keys = Object.keys(items);
      pending.item = keys[Math.floor(Math.random() * keys.length)];
    }
    if (type === 'normal' || (type === 'item' && !state.settings.items)) return null;
    return pending;
  }

  function setPending(pending, fallback = 'done') {
    state.pending = pending;
    state.phase = pending ? 'pending' : fallback;
  }

  function finishPending(pending, message) {
    setPending(null, pending.nextPhase);
    record(message);
    persist();
    render();
  }

  async function roll(value) {
    if (moving || state.paused || state.phase !== 'ready' || !state.started) return;
    partyAudio.enable();
    checkpoint('move');
    moving = true;
    skipAnimation = false;
    const team = state.turn;
    const first = state.firstRoll;
    const steps = value + (first ?? 0) + state.bonus;
    render();
    cue('🎲', teamName(team) + ' 주사위', 'roll', 0);
    await beat(350);
    cue(String(value), '실물 주사위 ' + value, 'roll', 0);
    await beat(380);
    hideCue();
    if (state.double && first === null) {
      state.firstRoll = value;
      record(teamName(team) + ' · 첫 번째 주사위 ' + value);
    } else {
      await movePiece(team, steps);
      state.teams[team].position = positions[team];
      state.bonus = 0;
      state.double = false;
      state.firstRoll = null;
      setPending(prepareTile(positions[team]));
      record(teamName(team) + ' · ' + steps + '칸 이동 · ' + locationName(positions[team]) + ' 도착');
    }
    moving = false;
    persist();
    render();
    if (state.pending) showPending();
    else if (state.phase === 'done') next.focus();
    else numbers.firstElementChild.focus();
  }

  function field(labelText, name, values, selected) {
    const label = document.createElement('label');
    label.textContent = labelText;
    const select = document.createElement('select');
    select.name = name;
    for (const [value, text] of values) {
      const option = new Option(text, value);
      select.add(option);
    }
    if (selected !== undefined) select.value = selected;
    label.append(select);
    return label;
  }

  function input(labelText, name, options = {}) {
    const label = document.createElement('label');
    label.textContent = labelText;
    const element = document.createElement('input');
    element.name = name;
    Object.assign(element, {required: true, ...options});
    label.append(element);
    return label;
  }

  const teamOptions = state.teams.map((_, index) => [index, teamName(index)]);

  function showCard({icon, title, description = '', fields = [], confirm = '적용', cancel = '취소', apply, onCancel}) {
    $('card-icon').textContent = icon;
    $('card-title').textContent = title;
    $('card-description').textContent = description;
    $('card-fields').replaceChildren(...fields);
    $('card-confirm').textContent = confirm;
    $('card-cancel').textContent = cancel;
    $('card-confirm').hidden = !apply;
    applyCard = apply;
    cancelCard = onCancel;
    if (!card.open) card.showModal();
    if (!reduceMotion.matches) {
      card.animate([{transform: 'perspective(700px) rotateY(-65deg)', opacity: .4},
        {transform: 'perspective(700px) rotateY(0)', opacity: 1}], {duration: 260});
    }
  }

  $('card-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!applyCard) return;
    const values = new FormData(event.currentTarget);
    partyAudio.enable();
    const apply = applyCard;
    card.close();
    apply(values);
  });

  function cancelCurrentCard() {
    const cancel = cancelCard;
    card.close();
    cancel?.();
  }
  $('card-cancel').addEventListener('click', cancelCurrentCard);
  card.addEventListener('cancel', event => { event.preventDefault(); cancelCurrentCard(); });

  function award(team, reward, amount) {
    if (reward === 'stars') team.stars += amount;
    if (reward === 'coins') team.coins = Math.max(0, team.coins + amount);
    if (reward === 'move') team.position = wrap(team.position, amount);
  }

  function outranked(before) {
    const previous = before.find(team => team.rank === 1 && (team.stars || team.coins));
    const leaders = standings(state.teams).filter(team => team.rank === 1);
    return previous && leaders.length === 1 && leaders[0].index !== previous.index ? teamName(leaders[0].index) : '';
  }

  async function resolvePending(choice) {
    const pending = state.pending;
    const team = current();
    const before = standings(state.teams);
    const type = pending.type;
    const id = pending.event?.id;
    const amount = eventAmount(pending.event);
    let steps = 0;
    let icon = '✨';
    let audio = type;
    let message = teamName(state.turn) + ' · ';
    if ((type === 'penalty' || id === 'back') && team.shield) {
      team.shield = false;
      message += '무적 스타로 벌칙 방어';
      audio = 'item';
    } else if (type === 'coin' || id === 'luck') {
      const coins = type === 'coin' ? 5 : amount;
      award(team, 'coins', coins);
      icon = '🪙'; audio = 'coin'; message += '코인 +' + coins;
    } else if (type === 'star' || (id === 'work' && choice === 'yes')) {
      const stars = type === 'star' ? 1 : amount;
      award(team, 'stars', stars);
      icon = '⭐'; audio = 'star'; message += '스타 +' + stars;
    } else if (type === 'penalty' && choice === 'coins') {
      award(team, 'coins', -3);
      icon = '💣'; audio = 'penalty'; message += '코인 최대 3개 차감';
    } else if (type === 'penalty' || id === 'back' || id === 'ahead') {
      steps = id === 'ahead' ? amount : -(id === 'back' ? amount : 2);
      icon = steps > 0 ? '🚀' : '💣'; audio = steps > 0 ? 'event' : 'penalty';
      message += (steps > 0 ? '앞으로 ' : '뒤로 ') + Math.abs(steps) + '칸';
    } else if (id === 'coffee') {
      award(team, 'coins', amount);
      award(state.teams[Number(choice)], 'coins', amount);
      icon = '☕'; audio = 'coin'; message += teamName(Number(choice)) + '과 코인 +' + amount + '씩';
    } else if (id === 'swap') {
      const target = swapTeam(state.teams, state.turn);
      icon = '🔀'; message += teamName(target) + '과 위치 교환';
    } else if (id === 'work') {
      message += '팀 미션 미완료';
    } else if (type === 'item') {
      if (team.items.length < 2) {
        team.items.push(pending.item);
        icon = items[pending.item][0]; message += items[pending.item][1] + ' 획득';
      } else message += '아이템 보유 한도 2개';
    }
    if (steps) {
      moving = true;
      skipAnimation = false;
      render();
      await movePiece(state.turn, steps);
      team.position = positions[state.turn];
      moving = false;
    }
    positions = state.teams.map(entry => entry.position);
    const chained = steps && state.settings.chain && pending.depth < 3
      ? prepareTile(team.position, pending.depth + 1) : null;
    setPending(chained, pending.nextPhase);
    if (chained) chained.nextPhase = pending.nextPhase;
    record(message);
    persist();
    render();
    const leader = outranked(before);
    cue(leader ? '🏆' : icon, leader ? leader + ' 선두 역전!' : message, leader ? 'reverse' : audio);
    if (audio === 'penalty' && !reduceMotion.matches) board.animate([
      {transform:'translateX(0)'}, {transform:'translateX(5px)'}, {transform:'translateX(-5px)'}, {transform:'translateX(0)'}
    ], {duration: 220});
    if (chained) showPending();
    else if (state.phase === 'done') next.focus();
  }

  function eventAmount(event) {
    return event?.amount ?? eventDefaults.find(([id]) => id === event?.id)?.[4] ?? 0;
  }

  function showPending() {
    const pending = state.pending;
    if (pending.type === 'mini' || pending.type === 'mini-manual') {
      showMini(pending);
      return;
    }
    const tile = tileTypes[pending.type] ?? tileTypes.event;
    const event = pending.event;
    const icon = eventDefaults.find(([id]) => id === event?.id)?.[3] ?? tile[1];
    const fields = [];
    if (event?.id === 'coffee') fields.push(field('함께할 팀', 'choice', teamOptions.filter(([i]) => i !== state.turn)));
    if (event?.id === 'work') fields.push(field('현장 미션 결과', 'choice', [['yes', '성공'], ['no', '미완료']]));
    if (pending.type === 'penalty') fields.push(field('벌칙 선택', 'choice', [['coins','코인 최대 3개 차감'], ['back','뒤로 2칸']]));
    const descriptions = {coin: '코인 5개 획득', star: '스타 1개 획득', penalty: '진행자가 벌칙을 선택합니다.',
      item: items[pending.item]?.[1] ?? ''};
    partyAudio.play('event');
    showCard({
      icon, title: event?.title ?? tile[0] + ' 칸',
      description: event
        ? event.description + (event.id === 'swap' ? '' : ' · 수량 ' + eventAmount(event))
        : descriptions[pending.type], fields,
      apply: values => resolvePending(values.get('choice')),
      onCancel: () => finishPending(pending, '이벤트 취소 · ' + teamName(state.turn))
    });
  }
  async function drawMini(pending, candidates) {
    const winner = candidates[Math.floor(Math.random() * candidates.length)];
    pending.mini = {...winner, started: false};
    persist();
    partyAudio.enable();
    moving = true;
    skipAnimation = false;
    render();
    const delays = [65, 65, 70, 75, 85, 95, 115, 140, 180, 220, 270];
    const offset = Math.floor(Math.random() * candidates.length);
    for (let index = 0; index < delays.length && !skipAnimation && !reduceMotion.matches && candidates.length > 1; index++) {
      const entry = candidates[(index + offset) % candidates.length];
      cue('🎮', entry.title, 'roulette', 0);
      await beat(delays[index]);
    }
    moving = false;
    hideCue();
    render();
    if (!reduceMotion.matches && !skipAnimation) partyAudio.play('star');
    showMini(pending);
  }

  async function startMini(pending) {
    const key = miniGameKey(pending.mini.title);
    state.playedMiniGames ??= [];
    if (!state.playedMiniGames.includes(key)) state.playedMiniGames.push(key);
    pending.mini.started = true;
    record('미니게임 시작 · ' + pending.mini.title);
    persist();
    moving = true;
    skipAnimation = false;
    render();
    for (const number of [3, 2, 1]) {
      if (skipAnimation) break;
      cue(String(number), pending.mini.title, 'mini', 0);
      await beat(650);
    }
    moving = false;
    hideCue();
    render();
    showMini(pending);
  }

  function showMini(pending) {
    const cancel = () => finishPending(pending, '미니게임 취소');
    if (!pending.mini) {
      const candidates = availableMiniGames(state);
      const hasCandidates = candidates.length > 0;
      showCard({icon:'🎮', title:'미니게임 뽑기',
        description:hasCandidates ? '남은 ' + candidates.length + '개 중 하나를 뽑아요.'
          : '남은 미니게임이 없어요. 진행 설정에서 새 후보를 추가할 수 있습니다.',
        confirm:'랜덤 추첨', cancel:hasCandidates ? '취소' : '보드로 돌아가기',
        apply:hasCandidates ? () => drawMini(pending, candidates) : undefined, onCancel:cancel});
      return;
    }
    if (pending.mini.started === false) {
      showCard({icon:'🎉', title:'당첨 · ' + pending.mini.title, description:pending.mini.description,
        confirm:'게임 시작', apply:() => startMini(pending), onCancel:cancel});
      return;
    }
    const options = [['', '선택 안 함'], ...teamOptions];
    showCard({icon:'🎮', title:pending.mini.title, description:pending.mini.description,
      fields: [field('1위', 'first', teamOptions), field('2위', 'second', options),
        field('3위', 'third', options), field('보상 종류', 'reward', [['coins','코인'],['stars','스타'],['move','추가 이동']]),
        ...[1,2,3].map((rank,index) => input(rank + '위 보상','amount'+index,{type:'number',min:0,max:30,value:[3,2,1][index]}))],
      confirm:'결과 저장', apply: values => {
        const winners = ['first','second','third'].map(key => values.get(key)).filter(value => value !== '');
        if (new Set(winners).size !== winners.length) {
          showMini(pending);
          $('card-description').textContent = '순위마다 다른 팀을 선택해 주세요.';
          return;
        }
        const before = standings(state.teams);
        ['first','second','third'].forEach((key,index) => {
          const winner = values.get(key);
          if (winner !== '') award(state.teams[Number(winner)], values.get('reward'), Number(values.get('amount'+index)));
        });
        positions = state.teams.map(team => team.position);
        finishPending(pending, pending.mini.title + ' · 1위 ' + teamName(Number(winners[0])));
        const leader = outranked(before);
        cue(leader ? '🏆' : '🎮', leader ? leader + ' 선두 역전!' : '미니게임 보상 지급', leader ? 'reverse' : 'mini');
      }, onCancel: () => finishPending(pending, '미니게임 취소')});
  }

  function manualPending(pending) {
    if (moving || state.paused || !['ready','done'].includes(state.phase)) return;
    checkpoint('move');
    pending.nextPhase = state.phase;
    setPending(pending);
    persist();
    render();
    showPending();
  }

  function undo(kind) {
    const index = history.findLastIndex(entry => entry.kind === kind);
    if (index < 0) return;
    const played = state.playedMiniGames ?? [];
    state = history[index].state;
    state.playedMiniGames = [...new Set([...(state.playedMiniGames ?? []), ...played])];
    history = history.slice(0,index);
    positions = state.teams.map(team => team.position);
    settingsDialog.close();
    record(kind === 'turn' ? '이전 차례 복구 · ' + teamName(state.turn) : '이전 이동과 보상 취소');
    persist();
    render();
  }

  function showSettings() {
    const form = $('settings-form');
    for (const name of ['rounds','music','sound']) form.elements[name].value = state.settings[name];
    for (const name of ['chain','items','muted']) form.elements[name].checked = state.settings[name];
    form.elements.miniGames.value = (state.settings.miniGames ?? defaultMiniGames)
      .map(({title,description}) => description ? title + ' | ' + description : title).join('\n');
    $('mini-pool-status').textContent = '남은 후보 ' + availableMiniGames(state).length + '개 · 시작한 미니게임은 다시 나오지 않아요.';
    $('tile-settings').replaceChildren(...state.settings.tiles.slice(1).map((type,index) =>
      field((index + 2) + '번 칸', 'tile'+(index + 1), Object.entries(tileTypes).map(([key,[label,icon]]) => [key, icon + ' ' + label]), type)));
    $('event-settings').replaceChildren(...state.settings.events.map((event,index) => {
      const row = document.createElement('fieldset');
      const title = document.createElement('legend');
      title.textContent = eventDefaults[index][1];
      row.append(title, input('이름','eventTitle'+index,{value:event.title,maxLength:40}),
        input('설명','eventDescription'+index,{value:event.description,maxLength:100}),
        input('가중치','eventWeight'+index,{type:'number',min:0,max:100,value:event.weight}));
      if (event.id !== 'swap') row.append(input('이동 칸 수 또는 보상 수량','eventAmount'+index,
        {type:'number',min:1,max:30,value:eventAmount(event)}));
      return row;
    }));
    $('corrections').querySelector('[data-admin="move"]').disabled = !history.some(entry => entry.kind === 'move');
    $('corrections').querySelector('[data-admin="turn"]').disabled = !history.some(entry => entry.kind === 'turn');
    $('corrections').querySelector('[data-admin="finish"]').disabled = state.phase === 'finished';
    $('corrections').querySelector('[data-admin="edit"]').disabled = state.phase === 'finished';
    settingsDialog.showModal();
  }

  function editTeam(teamIndex) {
    const team = state.teams[teamIndex];
    showCard({icon:'🛠️', title:teamName(teamIndex) + ' 진행 상태 수정',
      fields: [input('위치 · 출발은 1','position',{type:'number',min:1,max:30,value:team.position+1}),
        input('스타','stars',{type:'number',min:0,max:999,value:team.stars}),
        input('코인','coins',{type:'number',min:0,max:9999,value:team.coins}),
        input('현재 라운드','round',{type:'number',min:1,max:state.settings.rounds,value:state.round}),
        field('현재 차례','turn',teamOptions,state.turn),
        field('차례 단계','phase',[['ready','주사위 입력 전'],['done','다음 팀으로 넘기기']],state.phase)],
      apply: values => {
        checkpoint('turn');
        for (const key of ['stars','coins']) team[key] = Number(values.get(key));
        team.position = Number(values.get('position')) - 1;
        positions = state.teams.map(entry => entry.position);
        state.round = Number(values.get('round'));
        state.turn = Number(values.get('turn'));
        state.phase = values.get('phase');
        state.bonus = 0;
        state.double = false;
        state.firstRoll = null;
        record(teamName(teamIndex) + ' 진행 상태 수정');
        persist();
        render();
      }});
  }

  function finishGame() {
    state.phase = 'finished';
    state.paused = false;
    record('게임 종료');
    persist();
    render();
    showResults(true);
  }

  function showResults(celebrate) {
    const ranks = standings(state.teams);
    const winners = ranks.filter(team => team.rank === 1);
    $('results-title').textContent = winners.map(team => teamName(team.index)).join(' · ') +
      (winners.length === 1 ? ' 우승!' : ' 공동 우승!');
    const podium = ranks.filter(team => team.rank <= 3);
    $('podium').replaceChildren(...podium.map(({index,rank}) => {
      const slot = document.createElement('div');
      slot.className = 'podium-slot';
      slot.dataset.rank = rank;
      const figure = document.createElement('img');
      figure.src = pieces[index].src;
      figure.alt = '';
      const label = document.createElement('strong');
      label.textContent = (rank === 1 ? '👑 ' : '') + rank + '위 · ' + teamName(index);
      slot.append(figure, label);
      return slot;
    }));
    $('final-ranks').replaceChildren(...ranks.map(({index,rank,stars,coins}) => {
      const line = document.createElement('li');
      line.textContent = rank + '위 · ' + teamName(index) + ' · 스타 ' + stars + ' · 코인 ' + coins;
      return line;
    }));
    results.showModal();
    if (celebrate) {
      partyAudio.play('win');
      if (!reduceMotion.matches) {
        for (let i=0; i<20; i++) {
          const confetti = document.createElement('i');
          confetti.className = 'confetti';
          confetti.style.background = teamColors[i % 6];
          results.append(confetti);
          confetti.animate([{transform:'translate(0,0) rotate(0deg)'}, {
            transform:'translate(' + ((i%10-4.5)*48) + 'px,' + (i<10 ? -160 : 180) + 'px) rotate(300deg)', opacity:0
          }], {duration:950}).finished.then(() => confetti.remove(), () => confetti.remove());
        }
      }
    }
  }

  $('save-result').addEventListener('click', async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 790;
    const context = canvas.getContext('2d');
    const ranks = standings(state.teams);
    context.fillStyle = '#e7f7ff';
    context.fillRect(0,0,1200,790);
    context.fillStyle = '#153a59';
    context.textAlign = 'center';
    context.font = 'bold 57px sans-serif';
    context.fillText('양장복 파티 · 최종 순위',600,82);
    context.font = 'bold 37px sans-serif';
    context.fillText($('results-title').textContent, 600, 139, 1100);
    await Promise.all(pieces.map(piece => piece.decode().catch(() => {})));
    ranks.forEach(({index,rank,stars,coins}, i) => {
      const y = 215 + i * 87;
      if (pieces[index].naturalWidth) context.drawImage(pieces[index], 218, y-40, 43, 62);
      context.textAlign = 'left';
      context.fillStyle = teamColors[index];
      context.font = 'bold 37px sans-serif';
      context.fillText(rank+'위 · '+teamName(index),287,y);
      context.fillStyle = '#153a59';
      context.font = '32px sans-serif';
      context.fillText('스타 '+stars+'    코인 '+coins,560,y);
    });
    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = '양장복-파티-최종-순위.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url),1000);
    });
  });

  $('close-results').addEventListener('click', () => results.close());
  $('settings-close').addEventListener('click', () => settingsDialog.close());
  $('settings-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const rounds = Number(values.get('rounds'));
    if (rounds < state.round) {
      const element = form.elements.rounds;
      element.setCustomValidity('현재 라운드보다 작을 수 없습니다.');
      element.reportValidity();
      element.setCustomValidity('');
      return;
    }
    const miniGames = [];
    const titles = new Set();
    for (const line of values.get('miniGames').split(/\r?\n/)) {
      const [titleText, ...descriptionParts] = line.split('|');
      const title = titleText.trim();
      const key = miniGameKey(title);
      if (!title || titles.has(key)) continue;
      titles.add(key);
      miniGames.push({title, description:descriptionParts.join('|').trim()});
    }
    const config = state.settings;
    config.miniGames = miniGames;
    Object.assign(config,{rounds, chain:values.has('chain'), items:values.has('items'), muted:values.has('muted'),
      music:Number(values.get('music')), sound:Number(values.get('sound'))});
    config.tiles = config.tiles.map((type,index) => index ? values.get('tile'+index) : type);
    config.events = config.events.map((event,index) => ({id:event.id,title:values.get('eventTitle'+index),
      description:values.get('eventDescription'+index),weight:Number(values.get('eventWeight'+index)),
      amount:Number(values.get('eventAmount'+index))}));
    settingsDialog.close();
    partyAudio.enable();
    persist();
    render();
  });

  $('corrections').addEventListener('click', event => {
    const action = event.target.dataset.admin;
    if (!action) return;
    if (action === 'move' || action === 'turn') { undo(action); return; }
    settingsDialog.close();
    if (action === 'edit') showCard({icon:'🛠️',title:'수정할 팀',fields:[field('팀','team',teamOptions,state.turn)],
      confirm:'다음', apply: values => editTeam(Number(values.get('team')))});
    if (action === 'log') {
      const log = document.createElement('ol');
      log.className = 'history';
      for (const entry of [...state.log].reverse()) {
        const line = document.createElement('li');
        line.textContent = entry;
        log.append(line);
      }
      showCard({icon:'📋',title:'진행 기록',description:state.log.length ? '' : '아직 기록이 없습니다.', fields:[log],cancel:'닫기'});
    }
    if (action === 'reset') showCard({icon:'↺',title:'게임을 초기화할까요?',description:'위치, 점수와 진행 기록이 초기화됩니다.',
      confirm:'초기화', apply: () => {
        state = newParty(state.settings);
        history = [];
        positions = state.teams.map(team => team.position);
        landing.textContent = '모든 팀이 출발 칸에 있어요';
        persist();
        render();
      }});
    if (action === 'finish') showCard({icon:'🏁',title:'게임을 종료할까요?',description:'현재 점수로 최종 순위를 표시합니다.',
      confirm:'종료 및 순위 표시', apply: finishGame});
  });

  $('item').addEventListener('click', () => {
    const team = current();
    showCard({icon:'🎁', title:teamName(state.turn) + ' 아이템',
      fields:[field('사용할 아이템','item',team.items.map((key,index) => [index,items[key][0]+' '+items[key][1]+' · '+items[key][2]]))],
      confirm:'사용', apply: values => {
        const index = Number(values.get('item'));
        const key = team.items[index];
        if ((key === 'double' && state.double) || (key === 'shield' && team.shield)) {
          cue(items[key][0], '이미 적용 중인 아이템입니다.');
          return;
        }
        checkpoint('move');
        team.items.splice(index,1);
        if (key === 'mushroom') state.bonus += 3;
        if (key === 'double') state.double = true;
        if (key === 'shield') team.shield = true;
        if (key === 'warp') swapTeam(state.teams,state.turn);
        positions = state.teams.map(entry => entry.position);
        record(teamName(state.turn)+' · '+items[key][1]+' 사용');
        cue(items[key][0],items[key][1],'item');
        persist();
        render();
      }});
  });

  $('mini').addEventListener('click', () => manualPending({type:'mini-manual',depth:0}));
  $('event').addEventListener('click', () => {
    showCard({icon:'❔',title:'이벤트 수동 실행',fields:[field('이벤트','event',
      [['random','가중치로 추첨'], ...state.settings.events.map(event => [event.id,event.title])])],
      confirm:'카드 열기',apply: values => {
        const selection = values.get('event');
        const event = selection === 'random' ? drawEvent(state.settings.events) : state.settings.events.find(entry => entry.id === selection);
        if (event) manualPending({type:'random', event, depth:0});
        else cue('❔','가중치가 0보다 큰 이벤트가 없습니다.');
      }});
  });

  $('admin').addEventListener('click', showSettings);
  $('audio').addEventListener('click', () => {
    if (moving || state.phase === 'pending') return;
    partyAudio.enable();
    showSettings();
    $('settings-form').elements.music.focus();
  });
  $('screen').addEventListener('click', () => {
    const enabled = document.body.classList.toggle('spectator');
    $('screen').setAttribute('aria-pressed', String(enabled));
    $('screen').textContent = enabled ? '진행자 모드' : '송출 모드';
  });
  function updateFullscreen() {
    const full = Boolean(document.fullscreenElement) || document.body.classList.contains('expanded');
    $('fullscreen').textContent = full ? '전체 화면 해제' : '전체 화면';
    $('fullscreen').setAttribute('aria-pressed', String(full));
  }

  $('fullscreen').addEventListener('click', async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    } else if (document.body.classList.contains('expanded')) {
      document.body.classList.remove('expanded');
    } else {
      document.body.classList.add('expanded');
      updateFullscreen();
      try {
        await document.documentElement.requestFullscreen();
        document.body.classList.remove('expanded');
      } catch { /* Expanded mode also works in an Apps Script frame. */ }
    }
    updateFullscreen();
  });
  document.addEventListener('fullscreenchange', updateFullscreen);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector('dialog[open]')) {
      document.body.classList.remove('expanded');
      updateFullscreen();
    }
  });
  $('pause').addEventListener('click', () => {
    state.paused = !state.paused;
    if (!moving) persist();
    if (!state.paused) wake?.();
    render();
  });
  $('skip').addEventListener('click', () => {
    skipAnimation = true;
    wake?.();
    hideCue();
  });
  $('start').addEventListener('click', () => {
    partyAudio.enable();
    state.started = true;
    record('게임 시작 · 1팀 차례');
    cue('🎉','START','start');
    if (state.settings.rounds === 1) {
      const startingRound = state.round;
      setTimeout(() => {
        if (!moving && state.phase === 'ready' && state.round === startingRound && state.turn === 0) {
          cue('🏁','FINAL ROUND','final');
        }
      }, 1000);
    }
    for (const piece of pieces) {
      if (!reduceMotion.matches) piece.animate([{opacity:0, scale:.5},{opacity:1, scale:1}],{duration:420});
    }
    persist();
    render();
  });

  for (let value=1; value<=6; value++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = value;
    button.addEventListener('click', () => roll(value));
    numbers.append(button);
  }
  next.addEventListener('click', () => {
    if (state.phase === 'finished') { showResults(false); return; }
    if (state.phase !== 'done' || moving || state.paused) return;
    checkpoint('turn');
    if (state.turn === 5 && state.round >= state.settings.rounds) { finishGame(); return; }
    state.turn = (state.turn + 1) % 6;
    if (state.turn === 0) state.round += 1;
    state.phase = 'ready';
    record(teamName(state.turn) + ' 차례');
    if (state.turn === 0 && state.round === state.settings.rounds) cue('🏁','FINAL ROUND','final',1500);
    else cue('▶',teamName(state.turn) + ' 차례','event',650);
    persist();
    render();
    numbers.firstElementChild.focus();
  });

  measureTiles();
  new ResizeObserver(measureTiles).observe(board);
  if (state.log.length) landing.textContent = state.log.at(-1);
  $('storage-status').textContent = restored.error;
  render();
  if (state.pending) showPending();
  if (state.phase === 'finished') showResults(false);
