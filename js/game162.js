/* 162-0 Baseball Game: spin a franchise and decade, draft a 9-man lineup, simulate 162 games.
   Player strength is an approximate peak-season OPS+ (100 = league average, adjusted for era and park). */
(() => {
  const SPREAD = 12;   // lower = favorites win more often (easier 162-0); higher = more upsets
  const REROLLS = 3;
  const OF = ['lf', 'cf', 'rf'];

  const SLOTS = [['c', 'Catcher'], ['1b', 'First base'], ['2b', 'Second base'], ['3b', 'Third base'], ['ss', 'Shortstop'], ['lf', 'Left field'], ['cf', 'Center field'], ['rf', 'Right field'], ['dh', 'Designated hitter']];

  // display name, badge key, decade, [name, position, OPS+] x3
  const TEAMS = [
    ['Yankees', 'yankees', 1920, [['Babe Ruth', 'rf', 255], ['Lou Gehrig', '1b', 220], ['Tony Lazzeri', '2b', 125]]],
    ['Yankees', 'yankees', 1950, [['Mickey Mantle', 'cf', 210], ['Yogi Berra', 'c', 135], ['Gil McDougald', '3b', 118]]],
    ['Yankees', 'yankees', 2020, [['Aaron Judge', 'rf', 207], ['Juan Soto', 'lf', 175], ['Giancarlo Stanton', 'dh', 140]]],
    ['Red Sox', 'redsox', 1940, [['Ted Williams', 'lf', 235], ['Bobby Doerr', '2b', 135], ['Johnny Pesky', 'ss', 115]]],
    ['Red Sox', 'redsox', 2010, [['Mookie Betts', 'rf', 185], ['David Ortiz', 'dh', 160], ['Dustin Pedroia', '2b', 122]]],
    ['Giants', 'giants', 1960, [['Willie Mays', 'cf', 190], ['Willie McCovey', '1b', 209], ['Orlando Cepeda', '1b', 160]]],
    ['Giants', 'giants', 2000, [['Barry Bonds', 'lf', 259], ['Jeff Kent', '2b', 135], ['Rich Aurilia', 'ss', 125]]],
    ['Braves', 'braves', 1960, [['Hank Aaron', 'rf', 177], ['Eddie Mathews', '3b', 140], ['Joe Torre', 'c', 135]]],
    ['Reds', 'reds', 1970, [['Johnny Bench', 'c', 150], ['Joe Morgan', '2b', 180], ['Pete Rose', 'lf', 145]]],
    ['Royals', 'royals', 1980, [['George Brett', '3b', 203], ['Bo Jackson', 'lf', 125], ['Willie Wilson', 'cf', 115]]],
    ['Cardinals', 'cardinals', 1940, [['Stan Musial', 'lf', 190], ['Enos Slaughter', 'rf', 145], ['Marty Marion', 'ss', 100]]],
    ['Cardinals', 'cardinals', 2000, [['Albert Pujols', '1b', 190], ['Jim Edmonds', 'cf', 150], ['Scott Rolen', '3b', 140]]],
    ['Phillies', 'phillies', 1980, [['Mike Schmidt', '3b', 195], ['Von Hayes', 'rf', 118], ['Garry Maddox', 'cf', 100]]],
    ['Orioles', 'orioles', 1990, [['Cal Ripken Jr.', 'ss', 160], ['Brady Anderson', 'cf', 140], ['Roberto Alomar', '2b', 138]]],
    ['Indians', 'indians', 1990, [['Albert Belle', 'lf', 170], ['Manny Ramirez', 'rf', 170], ['Kenny Lofton', 'cf', 130]]],
    ['Mariners', 'mariners', 1990, [['Edgar Martinez', 'dh', 185], ['Alex Rodriguez', 'ss', 160], ['Ken Griffey Jr.', 'cf', 150]]],
    ['White Sox', 'whitesox', 1990, [['Frank Thomas', '1b', 212], ['Robin Ventura', '3b', 125], ['Tim Raines', 'lf', 115]]],
    ['Astros', 'astros', 1990, [['Jeff Bagwell', '1b', 200], ['Craig Biggio', '2b', 140], ['Derek Bell', 'rf', 115]]],
    ['Angels', 'angels', 2020, [['Mike Trout', 'cf', 190], ['Shohei Ohtani', 'dh', 184], ['Taylor Ward', 'lf', 125]]],
    ['Dodgers', 'dodgers', 1950, [['Duke Snider', 'cf', 160], ['Jackie Robinson', '2b', 150], ['Roy Campanella', 'c', 148]]],
    ['Pirates', 'pirates', 1900, [['Honus Wagner', 'ss', 205], ['Fred Clarke', 'lf', 130], ['Tommy Leach', '3b', 115]]],
    ['Tigers', 'tigers', 1910, [['Ty Cobb', 'cf', 190], ['Sam Crawford', 'rf', 150], ['Bobby Veach', 'lf', 130]]],
    ['Tigers', 'tigers', 1930, [['Hank Greenberg', '1b', 170], ['Charlie Gehringer', '2b', 140], ['Mickey Cochrane', 'c', 120]]],
    ['Cubs', 'cubs', 1930, [['Hack Wilson', 'cf', 177], ['Gabby Hartnett', 'c', 145], ['Billy Herman', '2b', 120]]],
    ['Rangers', 'rangers', 1990, [['Juan Gonzalez', 'rf', 150], ['Rafael Palmeiro', '1b', 140], ['Ivan Rodriguez', 'c', 125]]]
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
  const badge = (t, size) => img(`/images/teams/mlb-${t[1]}.webp`, `${t[0]} badge`, size);
  const label = t => `${t[0]} ${t[2]}s`;
  const picked = () => new Set(roster.filter(Boolean).map(r => r.p[0]));
  const count = () => roster.filter(Boolean).length;
  const pen = (pos, slot) => slot === pos || slot === 'dh' ? 0 : (OF.includes(pos) && OF.includes(slot)) ? 4 : pos === 'dh' ? 5 : 10;

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your lineup');
    side.append(el('h3', '', 'Your lineup'));
    const ol = el('ol');
    SLOTS.forEach(([k, name], i) => {
      const r = roster[i];
      const li = el('li', r ? 'filled' : '');
      li.append(img(`/images/bb-${k}.webp`, '', 32), el('span', '', r ? `${r.p[0]} (${r.rating})${r.off ? ' *' : ''}` : name));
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
      const pool = TEAMS.filter(t => t[3].some(p => !picked().has(p[0])));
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
    t[3].filter(p => !picked().has(p[0])).forEach(p => {
      const c = el('button', 'card'); c.type = 'button';
      const info = el('span', 'info');
      info.append(el('strong', '', p[0]), el('small', '', `${p[1].toUpperCase()} · ${t[0]} ${t[2]}s · OPS+`));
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
      const s = pen(p[1], k) + (k === 'dh' && p[1] !== 'dh' ? 0.5 : 0);
      if (s < bs) { bs = s; best = i; }
    });
    const penalty = pen(p[1], SLOTS[best][0]);
    roster[best] = { p, off: penalty > 0, rating: p[2] - penalty };
  }

  const teamRating = () => roster.reduce((s, r) => s + r.rating, 0) / roster.length;

  function ready() {
    const t = teamRating();
    const main = el('div', 'panel');
    const h = el('h3', '', 'Lineup locked in'); h.tabIndex = -1;
    main.append(h, el('p', 'big', `Lineup OPS+: ${t.toFixed(0)}`), el('p', '', 'Over 162 games your lineup faces everything from mediocre arms to ace-level pitching nights. Every game can be lost.'));
    const b = el('button', 'btn', 'Simulate 162 games'); b.type = 'button';
    b.addEventListener('click', () => season(t));
    main.append(b);
    layout(main); h.focus();
  }

  function season(t) {
    const res = [];
    for (let g = 0; g < 162; g++) {
      const o = 85 + 50 * Math.random(); // opposing pitching strength that night
      res.push(Math.random() < 1 / (1 + Math.exp(-(t - o) / SPREAD)));
    }
    const w = res.filter(Boolean).length;
    let best = 0, run = 0;
    res.forEach(r => { run = r ? run + 1 : 0; best = Math.max(best, run); });
    const firstLoss = res.indexOf(false) + 1;
    const main = el('div', 'panel');
    const h = el('h3', '', `Final record: ${w}-${162 - w}`); h.tabIndex = -1;
    const verdict = w === 162 ? 'Perfect season. 162-0 is real.'
      : w >= 117 ? 'Better than the 116-win 2001 Mariners. Historic, but not perfect.'
      : w >= 100 ? 'A 100-win powerhouse.'
      : w >= 88 ? 'A playoff team. Chase more elite bats.'
      : 'Back to the draft. Stack the middle of the order.';
    const stats = el('div', 'stats');
    [['Longest win streak', best], ['First loss', firstLoss ? `Game ${firstLoss}` : 'None'], ['Lineup OPS+', t.toFixed(0)]].forEach(([k, v]) => {
      const d = el('div'); d.append(el('b', '', v), el('span', '', k)); stats.append(d);
    });
    const grid = el('div', 'grid162');
    res.forEach((r, i) => grid.append(img(`/images/${r ? 'w' : 'l'}.webp`, `Game ${i + 1}: ${r ? 'win' : 'loss'}`, 18)));
    const again = el('button', 'btn', 'Draft again'); again.type = 'button';
    again.addEventListener('click', start);
    main.append(h, el('p', 'big', verdict), stats, grid, again);
    layout(main); h.focus();
  }

  const main = el('div', 'panel');
  main.append(el('h3', '', 'Ready to spin?'), el('p', '', 'You get 9 spins. Each spin lands on a random franchise and decade and offers its best hitters. Fill every spot in your lineup, then play 162 games.'));
  const b = el('button', 'btn', 'Start draft'); b.type = 'button';
  b.addEventListener('click', start);
  main.append(b);
  roster = Array(SLOTS.length).fill(null);
  layout(main);
})();
