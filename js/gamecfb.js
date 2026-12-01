/* 16-0 College Football: draft 9 position groups of college legends, then play
   12 regular-season games, a conference title game and the College Football Playoff.
   Ratings are our own approximate peak-season scores (0-99). */
(() => {
  const SPREAD = 5;   // lower = favorites win more often (easier 16-0); higher = more upsets

  // key, label, weight in team rating
  const POS = [
    ['qb', 'Quarterback', 2], ['rb', 'Running back', 1], ['wr', 'Wide receiver', 1.2],
    ['te', 'Tight end', 0.6], ['ol', 'Offensive line', 1.2], ['dl', 'Defensive line', 1.4],
    ['lb', 'Linebacker', 0.9], ['cb', 'Cornerback', 1], ['s', 'Safety', 0.7]
  ];

  const SCH = { alabama: 'Alabama', auburn: 'Auburn', texas: 'Texas', florida: 'Florida', georgia: 'Georgia', ohiostate: 'Ohio State', okstate: 'Oklahoma State', usc: 'USC', miami: 'Miami', lsu: 'LSU', nebraska: 'Nebraska', pitt: 'Pitt', clemson: 'Clemson', oklahoma: 'Oklahoma', michigan: 'Michigan', notredame: 'Notre Dame', ucla: 'UCLA', wisconsin: 'Wisconsin', unc: 'North Carolina', olemiss: 'Ole Miss', bc: 'Boston College', illinois: 'Illinois', tennessee: 'Tennessee', fsu: 'Florida State', texastech: 'Texas Tech', gatech: 'Georgia Tech', marshall: 'Marshall', cal: 'Cal', maryland: 'Maryland', arizona: 'Arizona' };

  // name, school key, season, rating
  const PLAYERS = {
    qb: [['Joe Burrow', 'lsu', 2019, 99], ['Cam Newton', 'auburn', 2010, 97], ['Vince Young', 'texas', 2005, 96], ['Tim Tebow', 'florida', 2007, 96], ['Kyler Murray', 'oklahoma', 2018, 95], ['Deshaun Watson', 'clemson', 2016, 93]],
    rb: [['Barry Sanders', 'okstate', 1988, 99], ['Bo Jackson', 'auburn', 1985, 97], ['Herschel Walker', 'georgia', 1982, 97], ['Earl Campbell', 'texas', 1977, 96], ['Reggie Bush', 'usc', 2005, 96], ['Tony Dorsett', 'pitt', 1976, 95]],
    wr: [['Randy Moss', 'marshall', 1997, 98], ['Ja\'Marr Chase', 'lsu', 2019, 97], ['DeVonta Smith', 'alabama', 2020, 97], ['Calvin Johnson', 'gatech', 2006, 96], ['Larry Fitzgerald', 'pitt', 2003, 96], ['Michael Crabtree', 'texastech', 2008, 93]],
    te: [['Brock Bowers', 'georgia', 2022, 97], ['Kellen Winslow Jr.', 'miami', 2003, 93], ['Jeremy Shockey', 'miami', 2001, 92], ['Tony Gonzalez', 'cal', 1996, 91], ['Vernon Davis', 'maryland', 2005, 90], ['Rob Gronkowski', 'arizona', 2008, 88]],
    ol: [['Orlando Pace', 'ohiostate', 1996, 98], ['Jonathan Ogden', 'ucla', 1995, 96], ['Anthony Munoz', 'usc', 1979, 96], ['Quenton Nelson', 'notredame', 2017, 95], ['Joe Thomas', 'wisconsin', 2006, 95], ['Jake Long', 'michigan', 2007, 94]],
    dl: [['Ndamukong Suh', 'nebraska', 2009, 99], ['Aaron Donald', 'pitt', 2013, 98], ['Chase Young', 'ohiostate', 2019, 97], ['Julius Peppers', 'unc', 2001, 97], ['Lee Roy Selmon', 'oklahoma', 1975, 96], ['Joey Bosa', 'ohiostate', 2014, 95]],
    lb: [['Lawrence Taylor', 'unc', 1980, 97], ['Luke Kuechly', 'bc', 2011, 96], ['Dick Butkus', 'illinois', 1964, 96], ['Derrick Thomas', 'alabama', 1988, 95], ['Patrick Willis', 'olemiss', 2006, 94], ['Ray Lewis', 'miami', 1995, 94]],
    cb: [['Charles Woodson', 'michigan', 1997, 98], ['Deion Sanders', 'fsu', 1988, 97], ['Patrick Peterson', 'lsu', 2010, 96], ['Champ Bailey', 'georgia', 1998, 95], ['Jalen Ramsey', 'fsu', 2015, 94], ['Terrell Buckley', 'fsu', 1991, 91]],
    s: [['Ed Reed', 'miami', 2001, 97], ['Sean Taylor', 'miami', 2003, 96], ['Troy Polamalu', 'usc', 2002, 94], ['Ronnie Lott', 'usc', 1980, 94], ['Kenny Easley', 'ucla', 1980, 93], ['Jamal Adams', 'lsu', 2016, 92]]
  };

  const root = document.getElementById('game');
  if (!root) return;
  let picks = [], round = 0;

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const shuffle = a => [...a].sort(() => Math.random() - 0.5);
  const img = (src, alt, size) => { const i = new Image(size, size); i.src = src; i.alt = alt; i.decoding = 'async'; return i; };
  const badge = (key, size) => img(`/images/teams/cfb-${key}.webp`, `${SCH[key]} badge`, size);

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your roster');
    side.append(el('h3', '', 'Your roster'));
    const ol = el('ol');
    POS.forEach(([k, label], i) => {
      const li = el('li', picks[i] ? 'filled' : '');
      li.append(img(`/images/pos-${k}.webp`, '', 32), el('span', '', picks[i] ? `${picks[i].p[0]} (${picks[i].p[3]})` : label));
      ol.append(li);
    });
    side.append(ol);
    grid.append(main, side);
    root.replaceChildren(grid);
  }

  function intro() {
    const main = el('div', 'panel');
    main.append(el('h3', '', 'Ready to build a champion?'), el('p', '', 'You get 9 picks, one for each position group. Each pick offers three college legends from random schools and eras. Then play 12 games, a conference title game and the College Football Playoff.'));
    const b = el('button', 'btn', 'Start draft'); b.type = 'button';
    b.addEventListener('click', () => { picks = []; round = 0; draft(); });
    main.append(b);
    layout(main);
  }

  function draft() {
    if (round >= POS.length) return ready();
    const [k, label] = POS[round];
    const main = el('div', 'panel');
    const prog = el('progress'); prog.max = POS.length; prog.value = round;
    prog.setAttribute('aria-label', 'Draft progress');
    const h = el('h3', '', `Pick ${round + 1} of ${POS.length}: ${label}`); h.tabIndex = -1;
    const cards = el('div', 'cards');
    shuffle(PLAYERS[k]).slice(0, 3).forEach(p => {
      const c = el('button', 'card'); c.type = 'button';
      const info = el('span', 'info');
      info.append(el('strong', '', p[0]), el('small', '', `${k.toUpperCase()} · ${SCH[p[1]]} ${p[2]} (${Math.floor(p[2] / 10) * 10}s)`));
      c.append(badge(p[1], 56), info, el('span', 'ovr', p[3]));
      c.addEventListener('click', () => { picks.push({ k, p }); round++; draft(); root.querySelector('h3').focus(); });
      cards.append(c);
    });
    main.append(prog, h, cards);
    layout(main);
  }

  function rating() {
    let s = 0, w = 0;
    POS.forEach(([, , wt], i) => { s += picks[i].p[3] * wt; w += wt; });
    return s / w;
  }

  function ready() {
    const t = rating();
    const main = el('div', 'panel');
    const h = el('h3', '', 'Roster complete'); h.tabIndex = -1;
    main.append(h, el('p', 'big', `Team rating: ${t.toFixed(1)}`), el('p', '', 'A perfect season is 16 wins: 12 regular-season games, the conference title game and three playoff games after a first-round bye.'));
    const b = el('button', 'btn', 'Play the season'); b.type = 'button';
    b.addEventListener('click', () => season(t));
    main.append(b);
    layout(main); h.focus();
  }

  function season(t) {
    const keys = Object.keys(SCH);
    const log = [];
    let w = 0, l = 0, alive = true, champion = false, note = '';
    const game = (stage, strong) => {
      const opp = keys[Math.floor(Math.random() * keys.length)];
      const o = strong ? 84 + 12 * Math.random() : 50 + 42 * Math.random();
      const win = Math.random() < 1 / (1 + Math.exp(-(t - o) / SPREAD));
      const hi = 24 + Math.floor(Math.random() * 22), lo = 3 + Math.floor(Math.random() * Math.min(hi - 3, 24));
      log.push({ stage, opp, win, score: win ? `${hi}-${lo}` : `${lo}-${hi}` });
      win ? w++ : l++;
      return win;
    };
    for (let i = 1; i <= 12; i++) game(`Wk ${i}`, false);
    if (w < 10) { alive = false; note = 'Missed the playoff. Ten wins are usually needed to get a shot.'; }
    if (alive) game('Conf. title', true);
    if (alive && l > 2) { alive = false; note = 'Left out of the playoff field with three losses.'; }
    if (alive) {
      const bye = l <= 1;
      const rounds = (bye ? [] : ['CFP 1st rd']).concat(['CFP quarterfinal', 'CFP semifinal', 'National title']);
      for (const r of rounds) {
        if (!game(r, true)) { alive = false; note = `Eliminated in the ${r === 'National title' ? 'national championship game' : r.replace('CFP ', '')}.`; break; }
      }
      if (alive) { champion = true; note = 'National champions!'; }
    }
    const perfect = champion && l === 0;
    const main = el('div', 'panel');
    const h = el('h3', '', `${perfect ? 'Perfect season' : champion ? 'National champions' : 'Season over'}: ${w}-${l}`); h.tabIndex = -1;
    const verdict = perfect ? 'A flawless 16-0 national championship. Legendary.' : champion ? `You won the title despite ${l} ${l === 1 ? 'loss' : 'losses'}. So close to perfect.` : note;
    const ul = el('ul', 'games');
    log.forEach(g => {
      const li = el('li', g.win ? 'win' : 'loss');
      li.append(img(`/images/${g.win ? 'w' : 'l'}.webp`, g.win ? 'Win' : 'Loss', 28), badge(g.opp, 24), el('span', '', `${g.stage}: vs ${SCH[g.opp]}`), el('b', '', g.score));
      ul.append(li);
    });
    const again = el('button', 'btn', 'Draft again'); again.type = 'button';
    again.addEventListener('click', () => { picks = []; round = 0; draft(); root.querySelector('h3').focus(); });
    main.append(h, el('p', 'big', verdict), ul, again);
    layout(main); h.focus();
  }

  intro();
})();
