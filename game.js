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
  let moving = false;
  const positions = teamColors.map(() => 0);
  let turn = 0;
  let moved = false;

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
    teamText.append(location);
    teamLocations.push(location);
    item.append(figure, teamText);
    teams.append(item);
    return item;
  });

  function renderBoard() {
    cells.forEach((cell, index) => {
      cell.classList.toggle('current', positions[turn] === index);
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
        pieces[team].classList.toggle('active', turn === team);
      });
    });
  }

  function render() {
    renderBoard();
    teamItems.forEach((item, team) => {
      item.classList.toggle('active', turn === team);
      if (turn === team) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    turnLabel.textContent = '현재 차례 · ' + (turn + 1) + '팀';
    for (const button of numbers.children) button.disabled = moved || moving;
    next.disabled = !moved;
  }

  for (let steps = 1; steps <= 6; steps += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = steps;
    button.addEventListener('click', async () => {
      if (moving || moved) return;
      moving = true;
      landing.textContent = (turn + 1) + '팀 · ' + steps + '칸 이동';
      render();
      for (let step = 0; step < steps; step += 1) {
        positions[turn] = (positions[turn] + 1) % path.length;
        renderBoard();
        if (!reduceMotion.matches) {
          await new Promise(resolve => setTimeout(resolve, 170));
        }
      }
      moving = false;
      const position = positions[turn];
      landing.textContent = (turn + 1) + '팀 · ' + (position === 0 ? '출발 칸' : (position + 1) + '번 칸') + ' 도착';
      moved = true;
      render();
      next.focus();
    });
    numbers.append(button);
  }

  next.addEventListener('click', () => {
    turn = (turn + 1) % positions.length;
    moved = false;
    landing.textContent = (turn + 1) + '팀 차례';
    render();
    numbers.firstElementChild.focus();
  });

  measureTiles();
  new ResizeObserver(measureTiles).observe(board);
  render();
