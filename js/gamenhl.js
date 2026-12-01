/* NHL 82-0 Game: spin a team and era, draft 7 skaters + 1 goalie, simulate 82 games.
   Ratings are our own approximate peak-season scores (0-99). */
(() => {
  const SPREAD = 4.5;        // lower = favorites win more often (easier 82-0); higher = more upsets
  const REROLLS = 3;
  const FWD = ['c', 'lw', 'rw'];

  // key, label, weight in team rating
  const SLOTS = [['c', 'Center', 1.2], ['lw', 'Left wing', 1], ['rw', 'Right wing', 1], ['d', 'Defense 1', 1], ['d', 'Defense 2', 1], ['f', 'Forward 1', 0.6], ['f', 'Forward 2', 0.6], ['g', 'Goalie', 2]];

  // display name, badge key, decade, [name, position, rating] x3
  const TEAMS = [
    ['Canadiens', 'canadiens', 1950, [['Maurice Richard', 'rw', 94], ['Doug Harvey', 'd', 94], ['Jacques Plante', 'g', 93]]],
    ['Canadiens', 'canadiens', 1970, [['Guy Lafleur', 'rw', 97], ['Ken Dryden', 'g', 96], ['Larry Robinson', 'd', 93]]],
    ['Red Wings', 'redwings', 1950, [['Gordie Howe', 'rw', 98], ['Terry Sawchuk', 'g', 94], ['Ted Lindsay', 'lw', 92]]],
    ['Red Wings', 'redwings', 2000, [['Nicklas Lidstrom', 'd', 96], ['Pavel Datsyuk', 'c', 93], ['Henrik Zetterberg', 'lw', 92]]],
    ['Blackhawks', 'blackhawks', 1960, [['Bobby Hull', 'lw', 95], ['Stan Mikita', 'c', 94], ['Glenn Hall', 'g', 92]]],
    ['Blackhawks', 'blackhawks', 2010, [['Patrick Kane', 'rw', 94], ['Jonathan Toews', 'c', 93], ['Duncan Keith', 'd', 92]]],
    ['Bruins', 'bruins', 1970, [['Bobby Orr', 'd', 99], ['Phil Esposito', 'c', 96], ['Gerry Cheevers', 'g', 86]]],
    ['Bruins', 'bruins', 2020, [['David Pastrnak', 'rw', 94], ['Linus Ullmark', 'g', 92], ['Charlie McAvoy', 'd', 88]]],
    ['Flyers', 'flyers', 1970, [['Bernie Parent', 'g', 95], ['Bobby Clarke', 'c', 92], ['Bill Barber', 'lw', 90]]],
    ['Islanders', 'islanders', 1980, [['Mike Bossy', 'rw', 95], ['Bryan Trottier', 'c', 93], ['Denis Potvin', 'd', 92]]],
    ['Oilers', 'oilers', 1980, [['Wayne Gretzky', 'c', 99], ['Paul Coffey', 'd', 95], ['Grant Fuhr', 'g', 88]]],
    ['Oilers', 'oilers', 2020, [['Connor McDavid', 'c', 99], ['Leon Draisaitl', 'c', 95], ['Zach Hyman', 'lw', 84]]],
    ['Penguins', 'penguins', 1990, [['Mario Lemieux', 'c', 98], ['Jaromir Jagr', 'rw', 95], ['Tom Barrasso', 'g', 87]]],
    ['Penguins', 'penguins', 2010, [['Sidney Crosby', 'c', 98], ['Evgeni Malkin', 'c', 95], ['Kris Letang', 'd', 90]]],
    ['Sabres', 'sabres', 1990, [['Dominik Hasek', 'g', 98], ['Pat LaFontaine', 'c', 90], ['Alexander Mogilny', 'rw', 90]]],
    ['Rangers', 'rangers', 1990, [['Brian Leetch', 'd', 94], ['Mark Messier', 'c', 92], ['Mike Richter', 'g', 90]]],
    ['Stars', 'stars', 1990, [['Mike Modano', 'c', 91], ['Ed Belfour', 'g', 91], ['Sergei Zubov', 'd', 88]]],
    ['Avalanche', 'avalanche', 2000, [['Joe Sakic', 'c', 95], ['Patrick Roy', 'g', 95], ['Ray Bourque', 'd', 90]]],
    ['Avalanche', 'avalanche', 2020, [['Nathan MacKinnon', 'c', 97], ['Cale Makar', 'd', 96], ['Mikko Rantanen', 'rw', 93]]],
    ['Devils', 'devils', 2000, [['Martin Brodeur', 'g', 96], ['Scott Stevens', 'd', 92], ['Patrik Elias', 'lw', 88]]],
    ['Sharks', 'sharks', 2000, [['Joe Thornton', 'c', 94], ['Patrick Marleau', 'lw', 88], ['Evgeni Nabokov', 'g', 88]]],
    ['Capitals', 'capitals', 2010, [['Alex Ovechkin', 'lw', 96], ['Nicklas Backstrom', 'c', 90], ['John Carlson', 'd', 88]]],
    ['Kings', 'kings', 2010, [['Anze Kopitar', 'c', 92], ['Drew Doughty', 'd', 91], ['Jonathan Quick', 'g', 90]]],
    ['Lightning', 'lightning', 2020, [['Nikita Kucherov', 'rw', 96], ['Andrei Vasilevskiy', 'g', 94], ['Victor Hedman', 'd', 93]]]
  ];

  const root = document.getElementById('game');
  if (!root) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let roster, rerolls;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const img = (src, alt, size) => { const i = new Image(size, size); i.src = src; i.alt = alt; i.decoding = 'async'; return i; };
  const badge = (t, size) => img(`/images/teams/nhl-${t[1]}.webp`, `${t[0]} badge`, size);
  const label = t => `${t[0]} ${t[2]}s`;
  const picked = () => new Set(roster.filter(Boolean).map(r => r.p[0]));
  const count = () => roster.filter(Boolean).length;

  // rating lost when a player fills a slot that is not their position; Infinity = not allowed
  function pen(pos, slot) {
    if (pos === 'g' || slot === 'g') return pos === slot ? 0 : Infinity;
    if (slot === pos) return 0;
    if (slot === 'f') return pos === 'd' ? 12 : 0;
    if (pos === 'd' || slot === 'd') return 12;
    return slot === 'c' ? 5 : 3; // forwards: wing -> center costs more
  }
  const fits = p => SLOTS.some(([k], i) => !roster[i] && isFinite(pen(p[1], k)));

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your lineup');
    side.append(el('h3', '', 'Your lineup'));
    const ol = el('ol');
    SLOTS.forEach(([k, name], i) => {
      const r = roster[i];
      const li = el('li', r ? 'filled' : '');
      li.append(img(`/images/hk-${k}.webp`, '', 32), el('span', '', r ? `${r.p[0]} (${r.rating})${r.off ? ' *' : ''}` : name));
      ol.append(li);
    });
    side.append(ol);
    if (roster.some(r => r && r.off)) side.append(el('p', 'fine', '* Out of position: rating reduced'));
    grid.append(main, side);
    root.replaceChildren(grid);
  }

  function start() { roster = Array(SLOTS.length).fill(null); rerolls = REROLLS; spin(); }

  function spin() {
    if (count() >= SLOTS.length) return ready();
    const main = el('div', 'panel');
    const prog = el('progress'); prog.max = SLOTS.length; prog.value = count();
    prog.setAttribute('aria-label', 'Draft progress');
    const h = el('h3', '', `Pick ${count() + 1} of ${SLOTS.length}`); h.tabIndex = -1;
    const reel = el('p', 'reel', 'Spinning...'); reel.setAttribute('aria-live', 'polite');
    const open = SLOTS.filter((s, i) => !roster[i]).map(s => s[0].toUpperCase()).join(', ');
    main.append(prog, h, reel, el('p', 'fine', `Open spots: ${open}`));
    layout(main);
    const done = () => {
      const pool = TEAMS.filter(t => t[3].some(p => !picked().has(p[0]) && fits(p)));
      const t = pool[Math.floor(Math.random() * pool.length)];
      reel.replaceChildren(badge(t, 48), document.createTextNode(label(t)));
      main.append(cards(t));
      const acts = el('div', 'actions');
      const b = el('button', 'btn alt', `Re-spin (${rerolls} left)`); b.type = 'button'; b.disabled = rerolls < 1;
      b.addEventListener('click', () => { rerolls--; spin(); });
      acts.append(b); main.append(acts);
      h.focus();
    };
    if (reduce) return done();
    let n = 0;
    const timer = setInterval(() => {
      reel.textContent = label(TEAMS[Math.floor(Math.random() * TEAMS.length)]);
      if (++n > 11) { clearInterval(timer); done(); }
    }, 80);
  }

  function cards(t) {
    const wrap = el('div', 'cards');
    t[3].filter(p => !picked().has(p[0]) && fits(p)).forEach(p => {
      const c = el('button', 'card'); c.type = 'button';
      const info = el('span', 'info');
      info.append(el('strong', '', p[0]), el('small', '', `${p[1].toUpperCase()} · ${t[0]} ${t[2]}s`));
      c.append(badge(t, 56), info, el('span', 'ovr', p[2]));
      c.addEventListener('click', () => { place(p); spin(); });
      wrap.append(c);
    });
    return wrap;
  }

  function place(p) {
    let best = -1, bs = Infinity;
    SLOTS.forEach(([k], i) => {
      if (roster[i]) return;
      const s = pen(p[1], k);
      if (s < bs) { bs = s; best = i; }
    });
    roster[best] = { p, off: bs > 0, rating: p[2] - bs };
  }

  function teamRating() {
    let s = 0, w = 0;
    SLOTS.forEach((sl, i) => { s += roster[i].rating * sl[2]; w += sl[2]; });
    return s / w;
  }

  function ready() {
    const t = teamRating();
    const main = el('div', 'panel');
    const h = el('h3', '', 'Lineup locked in'); h.tabIndex = -1;
    main.append(h, el('p', 'big', `Team rating: ${t.toFixed(1)}`), el('p', '', 'Over 82 games you will face every kind of opponent. A loss in regulation, overtime or a shootout all count as a loss.'));
    const b = el('button', 'btn', 'Simulate 82 games'); b.type = 'button';
    b.addEventListener('click', () => season(t));
    main.append(b);
    layout(main); h.focus();
  }

  function season(t) {
    const res = [];
    for (let g = 0; g < 82; g++) {
      const o = 66 + 26 * Math.random();
      res.push(Math.random() < 1 / (1 + Math.exp(-(t - o) / SPREAD)));
    }
    const w = res.filter(Boolean).length;
    let best = 0, run = 0;
    res.forEach(r => { run = r ? run + 1 : 0; best = Math.max(best, run); });
    const firstLoss = res.indexOf(false) + 1;
    const main = el('div', 'panel');
    const h = el('h3', '', `Final record: ${w}-${82 - w}`); h.tabIndex = -1;
    const verdict = w === 82 ? 'Perfect season. 82-0 is real.'
      : w >= 66 ? 'More wins than the 65-win 2022-23 Bruins. Historic, but not perfect.'
      : w >= 55 ? 'A Presidents\' Trophy contender.'
      : w >= 44 ? 'A playoff team. Chase more star power and a better goalie.'
      : 'Back to the draw. Build around a star goalie.';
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
  main.append(el('h3', '', 'Ready to spin?'), el('p', '', 'You get 8 spins: seven skaters and a goalie. Each spin lands on a random team and era and offers its stars. Then play an 82-game season.'));
  const b = el('button', 'btn', 'Start draft'); b.type = 'button';
  b.addEventListener('click', start);
  main.append(b);
  roster = Array(SLOTS.length).fill(null);
  layout(main);
})();
