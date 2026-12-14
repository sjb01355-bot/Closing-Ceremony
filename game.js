  const rows = 10;
  const columns = 17;
  const path = [
    ...Array.from({length: rows - 1}, (_, index) => [index + 1, 1]),
    ...Array.from({length: columns - 1}, (_, index) => [rows, index + 1]),
    ...Array.from({length: rows - 1}, (_, index) => [rows - index, columns]),
    ...Array.from({length: columns - 1}, (_, index) => [1, columns - index])
  ];
  const teamColors = ['#c72c32', '#ba4d0c', '#806000', '#287a3b', '#155dba', '#7941ac'];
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
    const [name, color] = tileTypes[boardTiles[index]];
    cell.style.setProperty('--tile-color', color);
    plane.append(cell);

    const label = document.createElement('strong');
    label.className = 'tile-label';
    label.dataset.type = boardTiles[index];
    label.title = name;
    const number = document.createElement('span');
    number.textContent = index === 0 ? '★' : index;
    const type = document.createElement('small');
    type.textContent = index === 0 ? '출발·도착' : name;
    label.append(number,type);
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
    const identity = document.createElement('strong');
    identity.className = 'team-identity';
    identity.style.setProperty('--team-color', teamColors[team]);
    identity.textContent = (team + 1) + '팀';
    teamText.append(identity);
    const location = document.createElement('span');
    location.className = 'team-location';
    teamText.append(location);
    teamLocations.push(location);
    item.append(figure, teamText);
    teams.append(item);
    return item;
  });

  const rollEffects = {
    doubleRoll: ['더블 찬스', value => value * 2],
    luckySix: ['럭키 SIX', () => 6],
    brokenDie: ['고장 난 주사위', () => 1],
    roadblock: ['통행금지', value => value >= 4 ? value : 0]
  };

  function renderBoard() {
    const projection = document.body.matches('.spectator, .expanded') || Boolean(document.fullscreenElement);
    cells.forEach((cell, index) => {
      cell.classList.toggle('current', positions[state.turn] === index);
    });
    const occupants = path.map(() => []);
    positions.forEach((position, team) => {
      occupants[position].push(team);
      teamLocations[team].textContent = position === 0 ? '★ 출발' : position + '번 · ' + tileTypes[boardTiles[position]][0];
      if (state.teams[team].skip) teamLocations[team].textContent += ' · 1회 쉼';
      const teamState = state.teams[team];
      const rollEffect = teamState.nextRollEffect ?? (teamState.doubleRoll ? 'doubleRoll' : null);
      if (rollEffect) teamLocations[team].textContent += ' · ' + rollEffects[rollEffect][0] + ' 대기';
      if (teamState.freePass) teamLocations[team].textContent += ' · 프리패스 대기';
    });
    occupants.forEach((group, position) => {
      const { x, y, width, height } = tileGeometry[position];
      const label = labels[position];
      const occupied = group.length > 0;
      const typeLength = label.lastElementChild.textContent.length;
      const narrow = width <= 46;
      const numberWidthFactor = position === 0 ? 1.52 : 1.68;
      const numberSize = occupied
        ? Math.min(34, height * (position === 0 ? .31 : .34),
          narrow ? width * .47 : (width - 8) / (numberWidthFactor + typeLength * .48))
        : Math.min(38, width * .47, height * .49);
      const availableWidth = occupied && !narrow ? width - 8 - numberSize * numberWidthFactor : width - 6;
      const typeSize = Math.max(5, Math.min(24, height * (occupied ? .30 : .35), availableWidth / (typeLength + .1)));
      label.classList.toggle('occupied', occupied);
      label.style.setProperty('--tile-number-size', numberSize + 'px');
      label.style.setProperty('--tile-type-size', typeSize + 'px');
      place(label, x, y + (occupied ? height * .29 : 0));
      group.forEach((team, index) => {
        const grouped = group.length > 1;
        const chipColumns = Math.min(group.length, 3);
        const upperRow = index < chipColumns;
        const twoRows = group.length > chipColumns;
        const rowSize = upperRow ? chipColumns : group.length - chipColumns;
        const column = index % chipColumns;
        const chipSize = projection
          ? Math.min(width * .26, height * (twoRows ? .25 : .38))
          : Math.min(width * .24, height * (twoRows ? .245 : .35));
        const [row] = path[position];
        const pieceWidth = Math.min(width * .77, height * (row === 1 ? .46 : .64), 76);
        const pieceHeight = pieceWidth * (316 / 220);
        const pieceX = x;
        const pieceY = y - Math.min(height * .32, height / 2 - pieceHeight / 2 + (row === 1 ? 0 : height * .28));
        const offsetY = height * (twoRows ? (upperRow ? -.34 : -.08) : -.21);
        const offsetX = (column - (rowSize - 1) / 2) * chipSize * 1.12;
        const isCurrent = team === state.turn && state.phase !== 'finished';
        const piece = pieces[team];
        piece.hidden = grouped;
        piece.style.width = pieceWidth + 'px';
        place(piece, pieceX, pieceY);
        piece.classList.toggle('active', isCurrent);
        const marker = teamMarkers[team];
        marker.classList.toggle('marker-current', isCurrent);
        marker.style.setProperty('--chip-size', chipSize + 'px');
        const badgeOffset = Math.min(width / 2 - chipSize / 2, pieceWidth * .57);
        place(marker, x + (grouped ? offsetX : badgeOffset), grouped ? y + offsetY : pieceY);
        if (team === state.turn) {
          activeHalo.hidden = !isCurrent || grouped;
          activeHalo.style.width = pieceWidth * 1.16 + 'px';
          place(activeHalo, pieceX, pieceY + pieceHeight * .4);
        }
      });
    });
  }

  const card = $('card');
  const settingsDialog = $('settings');
  const results = $('results');
  const effect = $('effect');
  let applyCard;
  let cancelCard;
  let cueId = 0;
  const teamName = index => (index + 1) + '팀';
  const teamOptions = state.teams.map((_, index) => [index, teamName(index)]);

  function render() {
    renderBoard();
    teamItems.forEach((item,index) => {
      const active = index === state.turn && state.phase !== 'finished';
      item.classList.toggle('active', active);
      if (active) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    $('round').textContent = '현재 ' + state.round + '라운드';
    turnLabel.textContent = state.phase === 'finished' ? '게임 종료' :
      (state.paused ? '일시정지 · ' : '현재 차례 · ') + teamName(state.turn);
    $('start').hidden = state.started;
    $('start').disabled = !!state.paused;
    for (const button of numbers.children) button.disabled = !state.started || moving || state.paused || state.phase !== 'ready';
    next.disabled = moving || state.paused || !['done','finished'].includes(state.phase);
    next.textContent = state.phase === 'finished' ? '최종 결과' : '다음 팀';
    $('admin').disabled = moving || state.phase === 'pending';
    $('forbidden').disabled = !state.started || moving || state.paused || !['ready','done'].includes(state.phase);
    $('pause').disabled = state.phase === 'finished' || state.phase === 'pending';
    $('pause').textContent = state.paused ? '계속 진행' : '일시정지';
    $('skip').disabled = !moving && effect.hidden;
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

  async function beat(ms, keepVisible = false) {
    if (!skipAnimation && (keepVisible || !reduceMotion.matches)) await delay(ms);
    while (state.paused) await delay(100);
  }

  async function movePiece(team, destination) {
    const direction = Math.sign(destination - positions[team]);
    while (positions[team] !== destination) {
      if (state.paused) await beat(0);
      positions[team] += direction;
      if (positions[team] === path.length) positions[team] = 0;
      renderBoard();
      if (!reduceMotion.matches && !skipAnimation) {
        const token = pieces[team].hidden ? teamMarkers[team] : pieces[team];
        token.animate([
          {translate:'0 0', scale:'1.03 .96'},
          {translate:'0 -14px', scale:'.98 1.04', offset:.45},
          {translate:'0 0', scale:'1.12 .88', offset:.82},
          {translate:'0 0', scale:'1'}
        ], {duration:290});
        partyAudio.play('step');
      }
      await beat(310);
      if (destination === path.length && positions[team] === 0) break;
    }
    partyAudio.play('land');
  }

  function showDice(value, team, bonus = '') {
    const rolling = value === null;
    const result = rolling ? ' · 주사위' : ' · 주사위 ' + value;
    cue('', teamName(team) + result + bonus, 'roll', 0);
    const face = document.createElement('div');
    face.className = rolling ? 'dice-face dice-rolling' : 'dice-face';
    face.setAttribute('aria-hidden', 'true');
    if (rolling) {
      face.textContent = '?';
    } else {
      const layouts = [[5], [1,9], [1,5,9], [1,3,7,9], [1,3,5,7,9], [1,3,4,6,7,9]];
      for (const spot of layouts[value - 1]) {
        const pip = document.createElement('i');
        pip.className = 'dice-pip';
        pip.style.gridArea = (Math.floor((spot - 1) / 3) + 1) + ' / ' + ((spot - 1) % 3 + 1);
        face.append(pip);
      }
    }
    effect.firstElementChild.replaceWith(face);
  }

  async function roll(value) {
    if (moving || state.paused || state.phase !== 'ready' || !state.started) return;
    partyAudio.enable();
    checkpoint('move');
    moving = true;
    skipAnimation = false;
    const team = state.turn;
    const rollOrigin = positions[team];
    const teamState = state.teams[team];
    const effectKey = teamState.nextRollEffect ?? (teamState.doubleRoll ? 'doubleRoll' : null);
    const rollEffect = rollEffects[effectKey];
    const distance = rollEffect ? rollEffect[1](value) : value;
    const outcome = distance ? distance + '칸 이동' : '제자리';
    const bonus = rollEffect ? ' · ' + rollEffect[0] + ' · ' + outcome : '';
    const target = Math.min(path.length, rollOrigin + distance);
    render();
    if (!reduceMotion.matches) {
      showDice(null, team);
      await beat(1150);
    }
    if (!skipAnimation) {
      showDice(value, team, bonus);
      await beat(1850, true);
    }
    hideCue();
    await movePiece(team, target);
    moving = false;
    state.teams[team].position = positions[team];
    if (rollEffect) {
      delete teamState.doubleRoll;
      delete teamState.nextRollEffect;
      record(teamName(team) + ' · ' + rollEffect[0] + ' 사용 · ' + outcome);
    }
    if (distance === 0) {
      settleTile('통행금지 · 주사위 ' + value + ' · 제자리');
      return;
    }
    if (target === path.length) {
      state.winner = team;
      finishGame();
      return;
    }
    const type = boardTiles[target];
    record(teamName(team) + ' · ' + target + '번 ' + tileTypes[type][0] + ' 도착');
    state.phase = 'done';
    if (type === 'reset') {
      state.teams[team].position = positions[team] = 0;
      record(teamName(team) + ' · ' + target + '번 처음으로 · ★ 출발 칸으로 이동');
    } else if (type === 'island') {
      state.teams[team].skip = true;
      record(teamName(team) + ' · 무인도 · 다음 차례 1회 쉼');
      state.pending = {type: 'island'};
      state.phase = 'pending';
    } else if (['mission','versus','event','random'].includes(type)) {
      state.pending = {type, rollOrigin};
      state.phase = 'pending';
    }
    persist();
    render();
    if (state.pending) showPending();
    else next.focus();
  }

  function field(labelText, name, values, selected) {
    const label = document.createElement('label');
    label.textContent = labelText;
    const select = document.createElement('select');
    select.name = name;
    select.required = true;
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


  function showCard({icon, title, description = '', fields = [], confirm = '적용', cancel = '취소', apply, onCancel, flip = true}) {
    card.classList.remove('draw-card', 'draw-running');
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
    if (flip && !reduceMotion.matches) {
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
    if (card.classList.contains('draw-running')) {
      cancel?.();
      return;
    }
    card.close();
    cancel?.();
  }
  $('card-cancel').addEventListener('click', cancelCurrentCard);
  card.addEventListener('cancel', event => { event.preventDefault(); cancelCurrentCard(); });

  function settleTile(message, completed = false) {
    const pending = state.pending;
    if (completed && pending?.activity !== undefined) {
      state.playedActivities ??= [];
      const key = activityKey(pending.result ?? pending.type, pending.activity);
      if (!state.playedActivities.includes(key)) state.playedActivities.push(key);
    }
    state.pending = null;
    record(teamName(state.turn) + ' · ' + message);
    if (state.winner !== null) {
      finishGame();
      return;
    }
    state.phase = 'done';
    persist();
    render();
    next.focus();
  }

  function returnToRollOrigin(message) {
    const team = state.turn;
    const previousMove = history.findLast(entry => entry.kind === 'move');
    const origin = state.pending.rollOrigin ??
      previousMove?.state.teams[team].position;
    if (!Number.isInteger(origin) || origin < 0 || origin >= path.length) {
      settleTile(message + ' · 주사위 전 위치를 찾을 수 없음', true);
      return;
    }
    state.teams[team].position = positions[team] = origin;
    const location = origin === 0 ? '★ 출발 칸' : origin + '번 칸';
    settleTile(message + ' · 주사위 전 위치(' + location + ')로 돌아감', true);
  }

  function stepBack(team) {
    const position = Math.max(0, state.teams[team].position - 1);
    state.teams[team].position = positions[team] = position;
  }

  function drawList(candidates) {
    const list = document.createElement('ul');
    list.className = 'draw-options';
    list.setAttribute('aria-label', '추첨 후보');
    for (const [, label] of candidates) {
      const row = document.createElement('li');
      row.textContent = label;
      list.append(row);
    }
    return list;
  }

  async function presentDraw(candidates, winner, title, instructions = '') {
    const winnerIndex = candidates.findIndex(([value]) => value === winner);
    const list = drawList(candidates);
    const options = Array.from(list.children);
    moving = true;
    skipAnimation = false;
    render();
    showCard({
      icon:'🎲', title, description:'후보를 뽑고 있어요.', fields:[list],
      flip:false, cancel:'연출 넘기기', onCancel:() => { skipAnimation = true; wake?.(); }
    });
    card.classList.add('draw-card', 'draw-running');
    const delays = [58, 58, 62, 68, 75, 83, 96, 110, 129, 155, 185, 230, 295];
    for (const [step, ms] of delays.entries()) {
      if (skipAnimation || reduceMotion.matches) break;
      const active = (winnerIndex - delays.length + step + 1 + options.length * delays.length) % options.length;
      options.forEach((row,index) => row.classList.toggle('draw-active', index === active));
      centerDrawOption(list, options[active]);
      partyAudio.play('step');
      await beat(ms);
    }
    options.forEach((row,index) => {
      row.classList.remove('draw-active');
      row.classList.toggle('draw-winner', index === winnerIndex);
    });
    moving = false;
    partyAudio.play('star');
    render();
    const fields = [list];
    if (instructions) {
      const rule = document.createElement('p');
      rule.className = 'draw-instructions';
      rule.textContent = instructions;
      fields.push(rule);
    }
    showCard({
      icon:'✨', title, description:'당첨 · ' + candidates[winnerIndex][1], fields,
      flip:false, confirm:'결과 확인', cancel:'건너뛰기', apply:showPending,
      onCancel:() => settleTile('추첨 결과 건너뜀')
    });
    card.classList.add('draw-card');
    centerDrawOption(list, options[winnerIndex]);
  }

  function centerDrawOption(list, row) {
    const listBounds = list.getBoundingClientRect();
    const rowBounds = row.getBoundingClientRect();
    list.scrollTop += rowBounds.top - listBounds.top - (listBounds.height - rowBounds.height) / 2;
  }

  function drawTile(candidates) {
    const [winner] = candidates[Math.floor(Math.random() * candidates.length)];
    state.pending.result = winner;
    persist();
    return presentDraw(candidates, winner, '랜덤 칸 추첨');
  }

  function versusBanner(opponent) {
    const banner = document.createElement('div');
    banner.className = 'versus-banner';
    const teams = [state.turn, opponent];
    banner.style.setProperty('--left-team', teamColors[state.turn]);
    banner.style.setProperty('--right-team', opponent === undefined ? '#425a8a' : teamColors[opponent]);
    teams.forEach((team, index) => {
      if (index) {
        const vs = document.createElement('strong');
        vs.className = 'versus-symbol';
        vs.textContent = 'VS';
        banner.append(vs);
      }
      const figure = document.createElement('div');
      figure.className = index ? 'versus-side versus-side-right' : 'versus-side';
      if (team === undefined) {
        const question = document.createElement('span');
        question.className = 'versus-question';
        question.textContent = '?';
        question.setAttribute('aria-hidden','true');
        figure.append(question);
      } else {
        const image = document.createElement('img');
        image.src = 'party-vs-' + (team + 1) + '.webp';
        image.alt = '';
        figure.append(image);
      }
      const name = document.createElement('strong');
      name.textContent = team === undefined ? '상대 팀 미정' : teamName(team);
      figure.append(name);
      banner.append(figure);
    });
    if (opponent !== undefined) {
      const actors = [...banner.querySelectorAll('.versus-side img')];
      const symbol = banner.querySelector('.versus-symbol');
      async function playMatchup() {
        await Promise.allSettled(actors.map(actor => actor.decode()));
        if (!banner.isConnected) return;
        for (const element of [...actors, symbol]) {
          element.getAnimations().forEach(animation => animation.cancel());
        }
        if (reduceMotion.matches) {
          symbol.animate([{opacity:.55}, {opacity:1}], {duration:400});
          return;
        }
        actors.forEach((actor, index) => {
          const direction = index ? 1 : -1;
          actor.animate([
            {translate: (direction * 105) + '% 0', scale: '.76', opacity: 0},
            {translate: (direction * -10) + '% 0', scale: '1.10', opacity: 1, offset: .69},
            {translate: '0 0', scale: '1', opacity: 1}
          ], {duration:1000, easing:'cubic-bezier(.22,.7,.26,1)', fill:'backwards'});
        });
        symbol.animate([
          {scale:'.35',opacity:0}, {scale:'1.24',opacity:1,offset:.68}, {scale:'1',opacity:1}
        ], {duration:430, delay:490, easing:'ease-out', fill:'backwards'});
      }
      requestAnimationFrame(playMatchup);
    }
    return banner;
  }

  function islandArt() {
    const image = document.createElement('img');
    image.className = 'island-art';
    image.src = 'party-island.webp';
    image.alt = '야자수 아래 작은 섬에 앉아 있는 어우리';
    return image;
  }

  function chooseActivity(pending, type) {
    const used = new Set(state.playedActivities ?? []);
    const candidates = tileActivities[type]
      .map(([title], index) => [index, title])
      .filter(([index]) => !used.has(activityKey(type, index)));
    showCard({
      icon: type === 'mission' ? '🎯' : type === 'versus' ? '⚔️' : '🎁',
      title: tileTypes[type][0] + ' 추첨',
      description: candidates.length ? '남은 후보 ' + candidates.length + '개 중에서 하나를 뽑아요.'
        : '이번 게임에 남은 후보가 없어요.',
      fields: [
        ...(type === 'versus' ? [versusBanner()] : []),
        ...(candidates.length ? [drawList(candidates)] : [])
      ],
      flip: false, confirm: '추첨', cancel: candidates.length ? '건너뛰기' : '보드로 돌아가기',
      apply: candidates.length ? () => {
        const [winner] = candidates[Math.floor(Math.random() * candidates.length)];
        pending.activity = winner;
        persist();
        return presentDraw(candidates, winner, tileTypes[type][0] + ' 추첨', tileActivities[type][winner][1]);
      } : undefined,
      onCancel: () => settleTile(tileTypes[type][0] + ' 건너뜀')
    });
    if (candidates.length) card.classList.add('draw-card');
  }

  function showEvent(title, instructions, effectKey) {
    const team = state.turn;
    const opponents = teamOptions.filter(([index]) => index !== team);
    const needsOpponent = ['attack','pull','swap'].includes(effectKey);
    const diceOptions = Array.from({length: 6}, (_, index) => [index + 1, index + 1]);
    const fields = [];
    if (needsOpponent) fields.push(field('대상 팀','opponent',[['','팀 선택'], ...opponents]));
    if (effectKey === 'reverse') fields.push(field('실물 주사위 눈','dice',[['','눈 선택'], ...diceOptions]));
    showCard({icon:'🎉', title, description:instructions, fields, confirm:'효과 적용',
      apply:values => {
        const position = positions[team];
        const opponent = Number(values.get('opponent'));
        const opponentPosition = positions[opponent];
        let message = title + ' 적용';
        const placeTeam = (index, destination) => {
          state.teams[index].position = positions[index] = destination;
        };
        if (rollEffects[effectKey]) {
          state.teams[team].nextRollEffect = effectKey;
          delete state.teams[team].doubleRoll;
          message = title + ' 저장 · 다음 주사위에 자동 적용';
        } else if (effectKey === 'freePass') {
          state.teams[team].freePass = true;
          message = title + ' 저장 · 다음 미션 통과';
        } else if (effectKey === 'shortcut') {
          const destination = position + 4;
          if (destination >= path.length) state.winner = team;
          placeTeam(team, destination >= path.length ? 0 : destination);
        } else if (effectKey === 'reverse') {
          placeTeam(team, Math.max(0, position - Number(values.get('dice'))));
        } else if (effectKey === 'attack') {
          placeTeam(opponent, Math.max(0, opponentPosition - 1));
        } else if (effectKey === 'pull') {
          placeTeam(opponent, position);
        } else if (effectKey === 'swap') {
          placeTeam(team, opponentPosition);
          placeTeam(opponent, position);
        }
        if (needsOpponent) message += ' · 대상 ' + teamName(opponent);
        settleTile(message, true);
      }, onCancel:() => settleTile('이벤트 건너뜀')});
  }

  function showPending() {
    const pending = state.pending;
    if (pending.type === 'random' && !pending.result) {
      const candidates = randomTileTypes.map(type => [type, tileTypes[type][0]]);
      showCard({icon:'🎲', title:'랜덤 칸 추첨', description:'후보 중에서 하나를 뽑아요.',
        fields:[drawList(candidates)], flip:false, confirm:'추첨', apply:() => drawTile(candidates),
        onCancel:() => settleTile('랜덤 칸 건너뜀')});
      card.classList.add('draw-card');
      return;
    }
    const type = pending.result ?? pending.type;
    if (type === 'mission' && state.teams[state.turn].freePass) {
      delete state.teams[state.turn].freePass;
      settleTile('프리패스 사용 · 미션 통과');
      return;
    }
    if (tileActivities[type] && pending.activity === undefined) {
      chooseActivity(pending, type);
      return;
    }
    const [activityTitle, instructions, eventEffect] = tileActivities[type]?.[pending.activity] ?? [tileTypes[type][0], ''];
    const title = activityTitle;
    if (type === 'mission') {
      showCard({icon:'🎯', title, description:instructions,
        fields:[field('미션 결과','outcome',[['pass','성공'],['fail','실패']])],
        confirm:'결과 반영', apply:values => {
          if (values.get('outcome') === 'fail') {
            returnToRollOrigin(title + ' 실패');
          } else settleTile(title + ' 성공', true);
        }, onCancel:() => settleTile('미션 건너뜀')});
      return;
    }
    if (type === 'versus') {
      if (pending.opponent === undefined) {
        showCard({icon:'⚔️', title, description:instructions,
          fields:[versusBanner(),field('상대 팀','opponent',[['random','랜덤'],...teamOptions.filter(([index]) => index !== state.turn)])],
          confirm:'상대 확정', apply: values => {
            const selection = values.get('opponent');
            const opponents = teamOptions.filter(([index]) => index !== state.turn);
            if (selection === 'random') {
              const [winner] = opponents[Math.floor(Math.random() * opponents.length)];
              pending.opponent = winner;
              persist();
              return presentDraw(opponents, winner, 'VS 상대 팀 추첨');
            }
            pending.opponent = Number(selection);
            persist();
            showPending();
          }, onCancel:() => settleTile('VS 건너뜀')});
      } else {
        showCard({icon:'⚔️', title, description:teamName(state.turn) + ' vs ' + teamName(pending.opponent) + ' · ' + instructions,
          fields:[versusBanner(pending.opponent),
            field(teamName(state.turn) + ' 대결 결과','outcome',[['','결과 선택'],['win','승리'],['lose','패배']])],
          confirm:'결과 반영', apply:values => {
            const outcome = values.get('outcome');
            if (!outcome) { showPending(); return; }
            if (outcome === 'lose') returnToRollOrigin(title + ' 패배');
            else settleTile(title + ' 승리', true);
          },
          onCancel:() => settleTile('VS 건너뜀')});
      }
      return;
    }
    if (type === 'island') {
      state.teams[state.turn].skip = true;
      persist();
      render();
      showCard({
        icon:'🏝️', title:teamName(state.turn) + ' 무인도 도착',
        description:'다음 차례에는 주사위를 던지지 않고 한 번 쉬어요.',
        fields:[islandArt()], flip:false, confirm:'확인', cancel:'닫기',
        apply:() => settleTile('무인도 · 다음 차례 1회 쉼'),
        onCancel:() => settleTile('무인도 · 다음 차례 1회 쉼')
      });
      return;
    }
    if (type === 'event') {
      showEvent(title, instructions, eventEffect);
      return;
    }
    showCard({icon:'➖', title, description:'아무 일도 일어나지 않아요.', confirm:'확인',
      apply:() => settleTile('아무 일도 일어나지 않아요.'),
      onCancel:() => settleTile('꽝 건너뜀')});
  }

  function advanceTurn() {
    const following = (state.order.indexOf(state.turn) + 1) % state.order.length;
    if (following === 0) state.round += 1;
    state.turn = state.order[following];
    state.phase = 'ready';
    if (state.teams[state.turn].skip) {
      state.teams[state.turn].skip = false;
      state.phase = 'done';
      record(teamName(state.turn) + ' · 무인도 차례 쉬기');
      cue('🏝️', teamName(state.turn) + ' 한 번 쉬기');
    } else {
      record(teamName(state.turn) + ' 차례');
    }
    persist();
    render();
    if (state.phase === 'done') next.focus();
    else numbers.firstElementChild.focus();
  }

  function finishGame() {
    state.phase = 'finished';
    state.paused = false;
    record(state.winner === null ? '게임 종료' : teamName(state.winner) + ' ★ 도착 · 우승!');
    persist();
    render();
    partyAudio.play('win');
    showResults();
  }

  function showResults() {
    const winner = state.winner;
    $('results-title').textContent = winner === null ? '게임 종료' : '👑 ' + teamName(winner) + ' 우승!';
    const podium = $('podium');
    podium.replaceChildren();
    if (winner !== null) {
      const slot = document.createElement('div');
      slot.className = 'podium-slot';
      slot.dataset.rank = '1';
      const figure = document.createElement('img');
      figure.src = 'party-decor-jump.webp';
      figure.className = 'winner-figure';
      figure.alt = '';
      const label = document.createElement('strong');
      label.textContent = '★ 가장 먼저 도착';
      const crown = document.createElement('span');
      crown.className = 'winner-crown';
      crown.setAttribute('aria-hidden','true');
      crown.textContent = '👑';
      slot.append(crown, figure, label);
      const confetti = document.createElement('div');
      confetti.className = 'winner-confetti';
      confetti.setAttribute('aria-hidden','true');
      for (let index = 0; index < 24; index++) {
        const strip = document.createElement('span');
        strip.style.setProperty('--x', (index % 12 - 5.5) * 7 + '%');
        strip.style.setProperty('--twist', index * 42 + 'deg');
        strip.style.setProperty('--delay', index % 7 * 35 + 'ms');
        strip.style.backgroundColor = teamColors[index % teamColors.length];
        confetti.append(strip);
      }
      podium.append(confetti,slot);
    }
    results.showModal();
  }

  function undo(kind) {
    const index = history.findLastIndex(entry => entry.kind === kind);
    if (index < 0) return;
    const played = state.playedActivities ?? [];
    state = history[index].state;
    state.playedActivities = [...new Set([...(state.playedActivities ?? []), ...played])];
    history = history.slice(0,index);
    positions = state.teams.map(team => team.position);
    settingsDialog.close();
    record(kind === 'turn' ? '이전 차례 복구 · ' + teamName(state.turn) : '이전 이동 취소');
    persist();
    render();
    if (state.pending) showPending();
  }

  function showSettings() {
    const form = $('settings-form');
    form.elements.order.value = state.order.map(team => team + 1).join(', ');
    form.elements.order.disabled = state.started;
    for (const name of ['music','sound']) form.elements[name].value = state.settings[name];
    form.elements.muted.checked = state.settings.muted;
    $('corrections').querySelector('[data-admin="move"]').disabled = !history.some(entry => entry.kind === 'move');
    $('corrections').querySelector('[data-admin="turn"]').disabled = !history.some(entry => entry.kind === 'turn');
    for (const action of ['edit','finish']) $('corrections').querySelector('[data-admin="'+action+'"]').disabled = state.phase === 'finished';
    settingsDialog.showModal();
  }

  $('settings-form').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    if (!state.started) {
      const order = values.get('order').trim().split(/[\s,]+/).map(value => Number(value)-1);
      if (order.length !== 6 || new Set(order).size !== 6 || order.some(team => !Number.isInteger(team) || team < 0 || team > 5)) {
        const control = form.elements.order;
        control.setCustomValidity('1~6팀을 중복 없이 한 번씩 적어 주세요.');
        control.reportValidity();
        control.setCustomValidity('');
        return;
      }
      state.order = order;
      state.turn = order[0];
    }
    Object.assign(state.settings,{music:Number(values.get('music')),sound:Number(values.get('sound')),muted:values.has('muted')});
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
    if (action === 'edit') {
      showCard({icon:'🛠️',title:'팀 위치·차례 수정',
        fields:[field('이동할 팀','team',teamOptions,state.turn),
          input('이동할 칸 · ★는 0','position',{type:'number',min:0,max:boardTiles.length - 1,value:positions[state.turn]}),
          field('현재 차례','turn',teamOptions,state.turn)],
        apply:values => {
          checkpoint('turn');
          const team = Number(values.get('team'));
          state.teams[team].position = positions[team] = Number(values.get('position'));
          state.turn = Number(values.get('turn'));
          record(teamName(team) + ' 위치·차례 수정');
          persist();
          render();
        }});
    } else if (action === 'log') {
      const log = document.createElement('ol');
      log.className = 'history';
      for (const entry of [...state.log].reverse()) {
        const line = document.createElement('li');
        line.textContent = entry;
        log.append(line);
      }
      showCard({icon:'📋',title:'진행 기록',description:state.log.length ? '' : '아직 기록이 없습니다.',fields:[log],cancel:'닫기'});
    } else if (action === 'reset') {
      showCard({icon:'↺',title:'게임을 초기화할까요?',description:'위치와 진행 기록이 초기화됩니다.',
        confirm:'초기화',apply:() => {
          state = newParty(state.settings);
          history = [];
          positions = state.teams.map(team => team.position);
          landing.textContent = '모든 팀이 출발 칸에 있어요';
          persist();
          render();
        }});
    } else if (action === 'finish') {
      showCard({icon:'🏁',title:'게임을 종료할까요?',description:'★에 도착하기 전에 종료하면 우승 팀은 정해지지 않아요.',
        confirm:'종료',apply:finishGame});
    }
  });

  $('help').addEventListener('click', () => $('instructions').showModal());
  $('instructions-close').addEventListener('click', () => $('instructions').close());
  if (!$('board-poster')) {
    const image = document.createElement('img');
    image.id = 'board-poster';
    image.alt = '양장복 파티 행사 포스터';
    image.hidden = true;
    plane.querySelector('.stage').append(image);
  }
  if (!$('poster-file')) {
    const fields = document.createElement('fieldset');
    fields.className = 'poster-settings';
    fields.innerHTML = `<legend>중앙 포스터</legend>
      <label>이미지 선택<input id="poster-file" type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"></label>
      <p id="poster-status" role="status">선택하면 바로 적용돼요. 이 브라우저에 저장됩니다.</p>
      <button id="poster-remove" type="button" hidden>기존 배경으로 돌아가기</button>`;
    $('corrections').before(fields);
  }

  const poster = $('board-poster');
  const posterFile = $('poster-file');
  const posterStatus = $('poster-status');
  const posterRemove = $('poster-remove');
  const posterStorage = 'yangjangbok-center-poster';

  async function posterMime(file) {
    const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if ([137,80,78,71,13,10,26,10].every((value, index) => bytes[index] === value)) return 'image/png';
    if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
    if (String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
        String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') return 'image/webp';
    throw Error('Unsupported poster image');
  }

  async function applyPoster(source) {
    const preview = new Image();
    preview.src = source;
    await preview.decode();
    poster.src = source;
    poster.hidden = false;
    posterRemove.hidden = false;
    board.classList.add('has-poster');
  }

  async function readPoster(file) {
    const mime = await posterMime(file);
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file.slice(0, file.size, mime));
    });
    if (file.size <= 1400000) return data;
    const image = new Image();
    image.src = data;
    await image.decode();
    const scale = Math.min(1, 1920 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', .9);
  }

  posterFile.addEventListener('change', async () => {
    const file = posterFile.files[0];
    if (!file) return;
    posterFile.disabled = posterRemove.disabled = true;
    posterStatus.textContent = '포스터를 불러오는 중이에요.';
    try {
      const source = await readPoster(file);
      await applyPoster(source);
      try {
        localStorage.setItem(posterStorage, source);
        posterStatus.textContent = '포스터를 적용하고 이 브라우저에 저장했어요.';
      } catch {
        posterStatus.textContent = '이 화면에 적용했어요. 브라우저 저장이 차단되어 새로고침 후에는 다시 선택해야 해요.';
      }
    } catch {
      posterStatus.textContent = '이미지를 열 수 없어요. PNG, JPG 또는 WebP 파일을 선택해 주세요.';
    } finally {
      posterFile.value = '';
      posterFile.disabled = posterRemove.disabled = false;
    }
  });

  posterRemove.addEventListener('click', () => {
    try {
      localStorage.removeItem(posterStorage);
    } catch {
      posterStatus.textContent = '저장된 포스터를 지울 수 없어요. 브라우저 사이트 설정을 확인해 주세요.';
      return;
    }
    poster.hidden = true;
    poster.removeAttribute('src');
    posterRemove.hidden = true;
    board.classList.remove('has-poster');
    posterStatus.textContent = '기존 배경으로 돌아왔어요.';
  });

  try {
    const savedPoster = localStorage.getItem(posterStorage);
    if (savedPoster && /^data:image\/(png|jpeg|webp);base64,/.test(savedPoster)) {
      posterFile.disabled = true;
      applyPoster(savedPoster).then(
        () => { posterStatus.textContent = '이 브라우저에 저장한 포스터가 적용돼 있어요.'; },
        () => { posterStatus.textContent = '저장된 포스터를 열 수 없어요. 파일을 다시 선택해 주세요.'; }
      ).finally(() => { posterFile.disabled = false; });
    }
  } catch { /* The board still works when storage is unavailable. */ }

  $('settings-close').addEventListener('click', () => settingsDialog.close());
  $('close-results').addEventListener('click', () => results.close());
  $('forbidden').addEventListener('click', () => {
    showCard({icon:'💬',title:'금지어 벌칙',description:'금지어를 말한 팀을 한 칸 뒤로 이동시켜요.',
      fields:[field('해당 팀','team',teamOptions,state.turn)],confirm:'한 칸 뒤로',
      apply:values => {
        const team = Number(values.get('team'));
        checkpoint('move');
        stepBack(team);
        record(teamName(team) + ' · 금지어 벌칙');
        persist();
        render();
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
    measureTiles();
  });
  function updateFullscreen() {
    const full = Boolean(document.fullscreenElement) || document.body.classList.contains('expanded');
    $('fullscreen').textContent = full ? '전체 화면 해제' : '전체 화면';
    $('fullscreen').setAttribute('aria-pressed', String(full));
    measureTiles();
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
    state.turn = state.order[0];
    record('게임 시작 · ' + teamName(state.turn) + ' 차례');
    cue('🎉', 'START', 'start');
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
    if (state.phase === 'finished') { showResults(); return; }
    if (state.phase !== 'done' || moving || state.paused) return;
    checkpoint('turn');
    advanceTurn();
  });

  measureTiles();
  new ResizeObserver(measureTiles).observe(board);
  if (state.log.length) landing.textContent = state.log.at(-1);
  $('storage-status').textContent = restored.error;
  render();
  if (state.pending) showPending();
  if (state.phase === 'finished') showResults();
