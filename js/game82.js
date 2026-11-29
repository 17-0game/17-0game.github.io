/* 82-0 Basketball Game: spin teams and eras, draft 8 players, simulate 82 games. */
(() => {
  const SPREAD = 3.5;        // lower = favorites win more often (easier 82-0)
  const OFF_POS_PENALTY = 5; // rating lost when a player plays out of position
  const REROLLS = 3;

  const SLOTS = [['pg', 'Point guard', 1.2], ['sg', 'Shooting guard', 1], ['sf', 'Small forward', 1], ['pf', 'Power forward', 1], ['c', 'Center', 1.2], ['b', 'Bench 1', 0.4], ['b', 'Bench 2', 0.4], ['b', 'Bench 3', 0.4]];

  // team, season, [name, position, rating] x3
  const TEAMS = [
    ['Bulls', 1996, [['Michael Jordan', 'sg', 99], ['Scottie Pippen', 'sf', 94], ['Dennis Rodman', 'pf', 90]]],
    ['Lakers', 1987, [['Magic Johnson', 'pg', 98], ['Kareem Abdul-Jabbar', 'c', 95], ['James Worthy', 'sf', 91]]],
    ['Celtics', 1986, [['Larry Bird', 'sf', 98], ['Kevin McHale', 'pf', 94], ['Robert Parish', 'c', 91]]],
    ['Warriors', 2016, [['Stephen Curry', 'pg', 99], ['Klay Thompson', 'sg', 93], ['Draymond Green', 'pf', 92]]],
    ['Spurs', 2003, [['Tim Duncan', 'pf', 97], ['David Robinson', 'c', 92], ['Tony Parker', 'pg', 90]]],
    ['Lakers', 2001, [['Shaquille O\'Neal', 'c', 99], ['Kobe Bryant', 'sg', 96], ['Horace Grant', 'pf', 82]]],
    ['76ers', 1983, [['Moses Malone', 'c', 96], ['Julius Erving', 'sf', 95], ['Maurice Cheeks', 'pg', 88]]],
    ['Pistons', 1989, [['Isiah Thomas', 'pg', 94], ['Joe Dumars', 'sg', 90], ['Bill Laimbeer', 'c', 86]]],
    ['Heat', 2013, [['LeBron James', 'sf', 99], ['Dwyane Wade', 'sg', 92], ['Chris Bosh', 'pf', 88]]],
    ['Rockets', 1994, [['Hakeem Olajuwon', 'c', 98], ['Clyde Drexler', 'sg', 91], ['Kenny Smith', 'pg', 80]]],
    ['Jazz', 1998, [['Karl Malone', 'pf', 96], ['John Stockton', 'pg', 94], ['Jeff Hornacek', 'sg', 82]]],
    ['Celtics', 1965, [['Bill Russell', 'c', 98], ['John Havlicek', 'sf', 93], ['Sam Jones', 'sg', 91]]],
    ['Lakers', 1972, [['Wilt Chamberlain', 'c', 98], ['Jerry West', 'sg', 96], ['Gail Goodrich', 'sg', 88]]],
    ['Bucks', 1971, [['Kareem Abdul-Jabbar', 'c', 98], ['Oscar Robertson', 'pg', 94], ['Bob Dandridge', 'sf', 85]]],
    ['Knicks', 1970, [['Walt Frazier', 'pg', 93], ['Willis Reed', 'c', 92], ['Dave DeBusschere', 'pf', 88]]],
    ['Nuggets', 2023, [['Nikola Jokic', 'c', 98], ['Jamal Murray', 'pg', 88], ['Michael Porter Jr.', 'sf', 85]]],
    ['Suns', 2005, [['Steve Nash', 'pg', 95], ['Amar\'e Stoudemire', 'pf', 92], ['Shawn Marion', 'sf', 90]]],
    ['Mavericks', 2011, [['Dirk Nowitzki', 'pf', 96], ['Jason Kidd', 'pg', 84], ['Jason Terry', 'sg', 82]]],
    ['Celtics', 2008, [['Kevin Garnett', 'pf', 95], ['Paul Pierce', 'sf', 92], ['Ray Allen', 'sg', 90]]],
    ['Bucks', 2021, [['Giannis Antetokounmpo', 'pf', 98], ['Khris Middleton', 'sf', 88], ['Jrue Holiday', 'pg', 88]]]
  ];

  const root = document.getElementById('game');
  if (!root) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let roster, rerolls, offer, spinning;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const img = (src, alt, size) => { const i = new Image(size, size); i.src = src; i.alt = alt; i.decoding = 'async'; return i; };
  const label = t => `${t[0]} ${t[1]} (${Math.floor(t[1] / 10) * 10}s)`;
  const picked = () => new Set(roster.filter(Boolean).map(r => r.p[0]));
  const count = () => roster.filter(Boolean).length;

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your roster');
    side.append(el('h3', '', 'Your roster'));
    const ol = el('ol');
    SLOTS.forEach(([k, name], i) => {
      const r = roster[i];
      const li = el('li', r ? 'filled' : '');
      li.append(img(`/images/pos-${k}.webp`, '', 32), el('span', '', r ? `${r.p[0]} (${r.rating})${r.off ? ' *' : ''}` : name));
      ol.append(li);
    });
    side.append(ol);
    if (roster.some(r => r && r.off)) side.append(el('p', 'fine', '* Out of position: −' + OFF_POS_PENALTY + ' rating'));
    grid.append(main, side);
    root.replaceChildren(grid);
  }

  function start() { roster = Array(SLOTS.length).fill(null); rerolls = REROLLS; offer = null; spin(true); }

  function view(msg) {
    const main = el('div', 'panel');
    const prog = el('progress'); prog.max = SLOTS.length; prog.value = count();
    prog.setAttribute('aria-label', 'Draft progress');
    const h = el('h3', '', `Pick ${count() + 1} of ${SLOTS.length}`); h.tabIndex = -1;
    const reel = el('p', 'reel', msg); reel.id = 'reel'; reel.setAttribute('aria-live', 'polite');
    main.append(prog, h, reel);
    return { main, reel };
  }

  function spin(first) {
    if (count() >= SLOTS.length) return ready();
    const { main, reel } = view('Spinning...');
    layout(main);
    const done = () => {
      const open = TEAMS.filter(t => t[2].some(p => !picked().has(p[0])));
      offer = open[Math.floor(Math.random() * open.length)];
      reel.textContent = label(offer);
      main.append(cards(offer));
      const acts = el('div', 'actions');
      const b = el('button', 'btn alt', `Re-spin (${rerolls} left)`); b.type = 'button'; b.disabled = rerolls < 1;
      b.addEventListener('click', () => { rerolls--; spin(); });
      acts.append(b); main.append(acts);
      main.querySelector('h3').focus();
    };
    if (reduce) return done();
    let n = 0;
    const t = setInterval(() => {
      reel.textContent = label(TEAMS[Math.floor(Math.random() * TEAMS.length)]);
      if (++n > 11) { clearInterval(t); done(); }
    }, 80);
  }

  function cards(t) {
    const wrap = el('div', 'cards');
    t[2].filter(p => !picked().has(p[0])).forEach(p => {
      const c = el('button', 'card'); c.type = 'button';
      const info = el('span', 'info');
      info.append(el('strong', '', p[0]), el('small', '', p[1].toUpperCase()));
      c.append(img(`/images/pos-${p[1]}.webp`, p[1].toUpperCase(), 56), info, el('span', 'ovr', p[2]));
      c.addEventListener('click', () => { place(p); spin(); });
      wrap.append(c);
    });
    return wrap;
  }

  function place(p) {
    let i = SLOTS.findIndex((s, k) => !roster[k] && s[0] === p[1]);
    let off = false;
    if (i < 0) i = SLOTS.findIndex((s, k) => !roster[k] && s[0] === 'b');
    if (i < 0) { i = roster.findIndex(r => !r); off = true; }
    roster[i] = { p, off, rating: p[2] - (off ? OFF_POS_PENALTY : 0) };
  }

  function teamRating() {
    let s = 0, w = 0;
    SLOTS.forEach((sl, i) => { s += roster[i].rating * sl[2]; w += sl[2]; });
    return s / w;
  }

  function ready() {
    const t = teamRating();
    const main = el('div', 'panel');
    const h = el('h3', '', 'Roster complete'); h.tabIndex = -1;
    main.append(h, el('p', 'big', `Team rating: ${t.toFixed(1)}`), el('p', '', 'Over 82 games you will face teams of every strength, from lottery-bound squads to contenders.'));
    const b = el('button', 'btn', 'Simulate 82 games'); b.type = 'button';
    b.addEventListener('click', () => season(t));
    main.append(b);
    layout(main); h.focus();
  }

  function season(t) {
    const res = [];
    for (let g = 0; g < 82; g++) {
      const o = 62 + 28 * Math.random();
      res.push(Math.random() < 1 / (1 + Math.exp(-(t - o) / SPREAD)));
    }
    const w = res.filter(Boolean).length;
    let best = 0, run = 0;
    res.forEach(r => { run = r ? run + 1 : 0; best = Math.max(best, run); });
    const firstLoss = res.indexOf(false) + 1;
    const main = el('div', 'panel');
    const h = el('h3', '', `Final record: ${w}-${82 - w}`); h.tabIndex = -1;
    const verdict = w === 82 ? 'Perfect season. 82-0 is real.'
      : w >= 74 ? 'Better than the 73-9 Warriors, but not perfect.'
      : w >= 65 ? 'A juggernaut, and a title favorite.'
      : w >= 50 ? 'A playoff team. Chase more star power.'
      : 'Back to the draw. Stack your starting five.';
    const stats = el('div', 'stats');
    [['Longest win streak', best], ['First loss', firstLoss ? `Game ${firstLoss}` : 'None'], ['Team rating', t.toFixed(1)]].forEach(([k, v]) => {
      const d = el('div'); d.append(el('b', '', v), el('span', '', k)); stats.append(d);
    });
    const grid = el('div', 'grid82');
    res.forEach((r, i) => grid.append(img(`/images/${r ? 'w' : 'l'}.webp`, `Game ${i + 1}: ${r ? 'win' : 'loss'}`, 24)));
    const again = el('button', 'btn', 'Draft again'); again.type = 'button';
    again.addEventListener('click', start);
    main.append(h, el('p', 'big', verdict), stats, grid, again);
    layout(main); h.focus();
  }

  const main = el('div', 'panel');
  main.append(el('h3', '', 'Ready to spin?'), el('p', '', 'You get 8 spins. Each spin lands on a random team and era and offers its stars. Fill a starting five and three bench spots, then play 82 games.'));
  const b = el('button', 'btn', 'Start draft'); b.type = 'button';
  b.addEventListener('click', start);
  main.append(b);
  roster = Array(SLOTS.length).fill(null);
  layout(main);
})();
