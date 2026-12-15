/* 32-0 College Basketball Simulator: draft starting 5 positions, then simulate 32 matchups. */
(() => {
  const SPREAD = 2.55;
  const TOTAL_GAMES = 32;
  const TARGET_LABEL = '32–0';

  // key, label, weight in lineup rating
  const POS = [
    ['pg', 'Point Guard (PG)', 1.5],
    ['sg', 'Shooting Guard (SG)', 1.2],
    ['sf', 'Small Forward (SF)', 1.1],
    ['pf', 'Power Forward (PF)', 1.1],
    ['c', 'Center (C)', 1.4]
  ];

  // name, school, season, rating
  const PLAYERS = {
    pg: [
      ['Pete Maravich', 'LSU', 1970, 99],
      ['Magic Johnson', 'MSU', 1979, 98],
      ['Jalen Brunson', 'VIL', 2018, 96],
      ['Kemba Walker', 'UCONN', 2011, 96],
      ['Chris Paul', 'WAKE', 2005, 95],
      ['Caitlin Clark', 'IOWA', 2024, 98]
    ],
    sg: [
      ['Stephen Curry', 'DAV', 2008, 98],
      ['Ray Allen', 'UCONN', 1996, 96],
      ['JJ Redick', 'DUKE', 2006, 95],
      ['Richard Hamilton', 'UCONN', 1999, 95],
      ['Buddy Hield', 'OU', 2016, 94],
      ['Dwyane Wade', 'MARQ', 2003, 96]
    ],
    sf: [
      ['Larry Bird', 'INSU', 1979, 99],
      ['Kevin Durant', 'TEX', 2007, 98],
      ['Carmelo Anthony', 'SYR', 2003, 97],
      ['Grant Hill', 'DUKE', 1994, 96],
      ['Breanna Stewart', 'UCONN', 2016, 99],
      ['James Worthy', 'UNC', 1982, 95]
    ],
    pf: [
      ['Tim Duncan', 'WAKE', 1997, 98],
      ['Zion Williamson', 'DUKE', 2019, 97],
      ['Anthony Davis', 'UK', 2012, 97],
      ['Christian Laettner', 'DUKE', 1992, 95],
      ['Tyler Hansbrough', 'UNC', 2008, 94],
      ['Maya Moore', 'UCONN', 2011, 98]
    ],
    c: [
      ['Lew Alcindor', 'UCLA', 1969, 99],
      ['Bill Walton', 'UCLA', 1973, 99],
      ['Patrick Ewing', 'GTWN', 1984, 97],
      ['Hakeem Olajuwon', 'HOU', 1983, 97],
      ['David Robinson', 'NAVY', 1987, 96],
      ['Shaquille O\'Neal', 'LSU', 1992, 97]
    ]
  };

  // opponents: program/season archetype, strength
  const OPP = [
    ['1972-73 UCLA Bruins (30-0)', 99],
    ['1975-76 Indiana Hoosiers (32-0)', 98],
    ['2011-12 Kentucky Wildcats', 97],
    ['1995-96 UConn Huskies', 97],
    ['2023-24 UConn Huskies', 97],
    ['2008-09 North Carolina Tar Heels', 96],
    ['1991-92 Duke Blue Devils', 96],
    ['2014-15 Kentucky Wildcats (38-0 run)', 96],
    ['1981-82 North Carolina Tar Heels', 95],
    ['2000-01 Duke Blue Devils', 95],
    ['2017-18 Villanova Wildcats', 95],
    ['2020-21 Gonzaga Bulldogs', 94],
    ['1984-85 Georgetown Hoyas', 94],
    ['2003-04 UConn Huskies', 94],
    ['2015-16 Villanova Wildcats', 93],
    ['1998-99 Duke Blue Devils', 94],
    ['2018-19 Virginia Cavaliers', 93],
    ['2007-08 Kansas Jayhawks', 93],
    ['1982-83 NC State Wolfpack', 91],
    ['2010-11 Butler Bulldogs', 90],
    ['2022-23 FAU Owls', 89],
    ['2012-13 Wichita State Shockers', 91],
    ['2005-06 George Mason Patriots', 89],
    ['1989-90 UNLV Runnin\' Rebels', 95],
    ['2016-17 Gonzaga Bulldogs', 92],
    ['2019-20 Baylor Bears', 92],
    ['1994-95 Arkansas Razorbacks', 92],
    ['2002-03 Syracuse Orange', 91],
    ['2013-14 UConn Huskies', 90],
    ['1978-79 Michigan State Spartans', 93]
  ];

  const root = document.getElementById('game');
  if (!root) return;

  let picks = [], round = 0, simTimer = null;
  let muted = localStorage.getItem('32_0_muted') === '1';
  let audioCtx = null;

  function tone(freq, type, dur, vol = 0.08, delay = 0) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t = audioCtx.currentTime + delay;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (_) {}
  }

  const sfx = {
    pick: (ovr) => {
      tone(240, 'triangle', 0.12, 0.1);
      tone(ovr >= 98 ? 680 : 460, 'sine', 0.18, 0.08, 0.05);
    },
    win: () => {
      tone(523.25, 'triangle', 0.1, 0.055);
      tone(659.25, 'triangle', 0.12, 0.055, 0.045);
    },
    loss: () => {
      tone(180, 'sawtooth', 0.22, 0.07);
      tone(135, 'sawtooth', 0.26, 0.07, 0.09);
    },
    perfect: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 'triangle', 0.35, 0.1, i * 0.1));
    }
  };

  function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();

    const colors = ['#ffc72c', '#28a766', '#ffffff', '#ffd866'];
    const pieces = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      w: 7 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      vx: (Math.random() - 0.5) * 4,
      vy: 2.5 + Math.random() * 4.5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.18,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frame = 0;
    function step() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (++frame < 200) requestAnimationFrame(step);
      else canvas.remove();
    }
    requestAnimationFrame(step);
  }

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const shuffle = a => [...a].sort(() => Math.random() - 0.5);
  const img = (src, alt, size) => {
    const i = new Image(size, size);
    i.src = src; i.alt = alt; i.decoding = 'async';
    return i;
  };

  function rating(partial = false) {
    let sum = 0, w = 0;
    POS.forEach(([, , wt], i) => {
      if (picks[i]) { sum += picks[i].p[3] * wt; w += wt; }
    });
    if (!w) return partial ? null : 0;
    return sum / w;
  }

  function soundButton() {
    const btn = el('button', 'mute-btn', muted ? 'Sound: Off' : 'Sound: On');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(!muted));
    btn.addEventListener('click', () => {
      muted = !muted;
      localStorage.setItem('32_0_muted', muted ? '1' : '0');
      btn.textContent = muted ? 'Sound: Off' : 'Sound: On';
      btn.setAttribute('aria-pressed', String(!muted));
      if (!muted) tone(520, 'sine', 0.1, 0.06);
    });
    return btn;
  }

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your starting five');

    const head = el('div', 'roster-head');
    head.append(el('h3', '', 'Starting five'), soundButton());
    side.append(head);

    const liveOvr = rating(true);
    const meter = el('div', 'live-ovr');
    meter.append(
      el('span', '', 'Lineup Rating'),
      el('strong', '', liveOvr ? liveOvr.toFixed(1) : '—')
    );
    side.append(meter);

    const ol = el('ol');
    POS.forEach(([k, label], i) => {
      const p = picks[i];
      const isLatest = p && i === picks.length - 1;
      const li = el('li', p ? (isLatest ? 'filled pop' : 'filled') : '');
      li.append(img(`/images/pos-${k}.webp`, '', 32));
      li.append(el('span', '', p ? `${p.p[0]} (${p.p[3]})` : label));
      ol.append(li);
    });
    side.append(ol);
    grid.append(main, side);
    root.replaceChildren(grid);
  }

  function intro() {
    clearInterval(simTimer);
    const main = el('div', 'panel');
    main.append(el('h3', '', 'Ready for a 32-0 run?'));
    main.append(el('p', '', `Draft ${POS.length} college basketball icons across key floor positions from random eras. Survive all ${TOTAL_GAMES} matchups without a single loss to complete a college basketball perfect season.`));
    const b = el('button', 'btn', 'Start 32-0 draft');
    b.type = 'button';
    b.addEventListener('click', () => { picks = []; round = 0; draft(); });
    main.append(b);
    layout(main);
  }

  function draft() {
    clearInterval(simTimer);
    if (round >= POS.length) return ready();
    const [k, label] = POS[round];
    const main = el('div', 'panel');
    const prog = el('progress');
    prog.max = POS.length; prog.value = round;
    prog.setAttribute('aria-label', 'Draft progress');

    const h = el('h3', '', `Pick ${round + 1} of ${POS.length}: ${label}`);
    h.tabIndex = -1;

    const cards = el('div', 'cards');
    shuffle(PLAYERS[k]).slice(0, 3).forEach(p => {
      const isElite = p[3] >= 98;
      const c = el('button', isElite ? 'card elite' : 'card');
      c.type = 'button';
      const info = el('span', 'info');
      info.append(
        el('strong', '', p[0]),
        el('small', '', `${p[1]} '${String(p[2]).slice(-2)} (${Math.floor(p[2] / 10) * 10}s)`)
      );
      c.append(img(`/images/pos-${k}.webp`, label, 56), info, el('span', 'ovr', p[3]));
      c.addEventListener('click', () => {
        sfx.pick(p[3]);
        picks.push({ k, p });
        round++;
        draft();
        const nextH = root.querySelector('h3');
        if (nextH) nextH.focus();
      });
      cards.append(c);
    });
    main.append(prog, h, cards);
    layout(main);
  }

  function ready() {
    const t = rating();
    const main = el('div', 'panel');
    const h = el('h3', '', 'Starting five set');
    h.tabIndex = -1;
    const badge = t >= 97.5 ? 'Blueblood Juggernaut' : t >= 95.5 ? 'Top-Seed Contender' : 'Road Underdog';
    main.append(h, el('p', 'big', `Lineup rating: ${t.toFixed(1)} · ${badge}`));
    main.append(el('p', '', `Your ${TOTAL_GAMES}-game slate tests your five against iconic college basketball programs and road spoilers.`));
    const b = el('button', 'btn', `Simulate ${TOTAL_GAMES} games`);
    b.type = 'button';
    b.addEventListener('click', () => season(t));
    main.append(b);
    layout(main);
    h.focus();
  }

  function season(t) {
    clearInterval(simTimer);
    const pool = [...OPP, ...shuffle(OPP)].slice(0, TOTAL_GAMES);
    const games = pool.map(([name, o]) => {
      const win = Math.random() < 1 / (1 + Math.exp(-(t - o) / SPREAD));
      const hi = win ? 74 + Math.floor(Math.random() * 22) : 61 + Math.floor(Math.random() * 18);
      const lo = win ? Math.max(52, hi - (3 + Math.floor(Math.random() * 16))) : hi + 2 + Math.floor(Math.random() * 12);
      const upset = !win && (t - o >= 2.5);
      return { name, oppOvr: o, win, upset, score: `${hi}-${lo}` };
    });

    const main = el('div', 'panel');
    const tickerBar = el('div', 'ticker-head');
    const h = el('h3', '', 'Simulating Slate: 0–0');
    h.tabIndex = -1;
    const skipBtn = el('button', 'skip-btn', 'Skip to Final');
    skipBtn.type = 'button';
    tickerBar.append(h, skipBtn);

    const statusLine = el('p', 'big', 'Tip-off underway...');
    const ul = el('ul', 'games');
    const actions = el('div', 'sim-actions');

    main.append(tickerBar, statusLine, ul, actions);
    layout(main);
    h.focus();

    let idx = 0, wins = 0, losses = 0, finished = false;

    function renderWeek(g, i, playSound) {
      if (g.win) {
        wins++;
        if (playSound) sfx.win();
      } else {
        losses++;
        if (playSound) sfx.loss();
      }
      const li = el('li', g.win ? 'win' : 'loss');
      const label = el('span', '', `Game ${i + 1}: vs ${g.name}`);
      if (g.upset) {
        label.append(' ', el('em', 'upset-tag', 'UPSET'));
      }
      li.append(
        img(`/images/${g.win ? 'w' : 'l'}.webp`, g.win ? 'Win' : 'Loss', 28),
        label,
        el('b', '', g.score)
      );
      ul.append(li);
      h.textContent = `Live Record: ${wins}–${losses}`;
    }

    function finishSeason() {
      if (finished) return;
      finished = true;
      clearInterval(simTimer);
      skipBtn.remove();

      h.textContent = `Final record: ${wins}–${losses}`;
      const verdict = wins === TOTAL_GAMES
        ? `${TARGET_LABEL} COLLEGE BASKETBALL PERFECT SEASON! Untouchable on the hardwood.`
        : wins >= 30
          ? 'Historic run, yet one tough night spoiled the 32-0 dream.'
          : wins >= 25
            ? 'A top-seed tourney squad, but not an undefeated 32-0.'
            : 'Back to the film room. Balance playmaking, scoring, and paint defense.';

      statusLine.textContent = verdict;
      if (wins === TOTAL_GAMES) {
        statusLine.classList.add('champion-banner');
        sfx.perfect();
        launchConfetti();
      }

      const again = el('button', 'btn', 'Draft again');
      again.type = 'button';
      again.addEventListener('click', () => {
        picks = []; round = 0; draft();
        const nextH = root.querySelector('h3');
        if (nextH) nextH.focus();
      });

      const share = el('button', 'btn btn-secondary', 'Copy record');
      share.type = 'button';
      share.addEventListener('click', () => {
        const pg = picks[0] ? picks[0].p[0] : '';
        const text = `I finished ${wins}-${losses} (${t.toFixed(1)} OVR, led by ${pg}) in the 32-0 College Basketball Simulator! https://17-0game.github.io/32-0-college-basketball.html`;
        navigator.clipboard?.writeText(text).then(() => {
          share.textContent = 'Copied!';
          setTimeout(() => { share.textContent = 'Copy record'; }, 2000);
        });
      });

      actions.append(again, share);
    }

    skipBtn.addEventListener('click', () => {
      clearInterval(simTimer);
      while (idx < games.length) {
        renderWeek(games[idx], idx, false);
        idx++;
      }
      finishSeason();
    });

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      while (idx < games.length) {
        renderWeek(games[idx], idx, false);
        idx++;
      }
      finishSeason();
    } else {
      simTimer = setInterval(() => {
        if (idx < games.length) {
          renderWeek(games[idx], idx, true);
          idx++;
        } else {
          finishSeason();
        }
      }, 90);
    }
  }

  intro();
})();
