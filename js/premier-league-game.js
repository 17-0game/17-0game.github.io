/* 38-0 Premier League Invincibles Simulator: draft 11 starting spots (4-3-3), then simulate 38 matchweeks. */
(() => {
  const SPREAD = 2.5;
  const TOTAL_GAMES = 38;
  const TARGET_LABEL = '38–0';

  // key, label, weight in squad rating
  const POS = [
    ['st', 'Striker (ST)', 1.8],
    ['lw', 'Left Winger (LW)', 1.2],
    ['rw', 'Right Winger (RW)', 1.2],
    ['cm', 'Central Midfield (CM)', 1.5],
    ['cdm', 'Defensive Midfield (CDM)', 1.2],
    ['cb', 'Centre-Back (CB)', 1.5],
    ['fb', 'Full-Backs (LB / RB)', 1.0],
    ['gk', 'Goalkeeper (GK)', 1.1]
  ];

  // name, club, season, rating
  const PLAYERS = {
    st: [
      ['Thierry Henry', 'ARS', 2004, 99],
      ['Erling Haaland', 'MCI', 2023, 98],
      ['Alan Shearer', 'NEW', 1996, 97],
      ['Sergio Aguero', 'MCI', 2012, 97],
      ['Luis Suarez', 'LIV', 2014, 97],
      ['Wayne Rooney', 'MUN', 2010, 95]
    ],
    lw: [
      ['Cristiano Ronaldo', 'MUN', 2008, 99],
      ['Eden Hazard', 'CHE', 2017, 96],
      ['Robert Pires', 'ARS', 2004, 95],
      ['Sadio Mane', 'LIV', 2019, 95],
      ['Raheem Sterling', 'MCI', 2018, 93],
      ['Son Heung-min', 'TOT', 2022, 94]
    ],
    rw: [
      ['Mohamed Salah', 'LIV', 2018, 98],
      ['Gareth Bale', 'TOT', 2013, 96],
      ['Freddie Ljungberg', 'ARS', 2002, 93],
      ['Riyad Mahrez', 'LEI', 2016, 94],
      ['Bukayo Saka', 'ARS', 2024, 93],
      ['Arjen Robben', 'CHE', 2005, 92]
    ],
    cm: [
      ['Kevin De Bruyne', 'MCI', 2020, 99],
      ['Steven Gerrard', 'LIV', 2009, 97],
      ['Frank Lampard', 'CHE', 2010, 97],
      ['Paul Scholes', 'MUN', 2007, 96],
      ['Yaya Toure', 'MCI', 2014, 96],
      ['Luka Modric', 'TOT', 2011, 93]
    ],
    cdm: [
      ['Patrick Vieira', 'ARS', 2004, 98],
      ['Roy Keane', 'MUN', 1999, 98],
      ['Rodri', 'MCI', 2024, 98],
      ['N\'Golo Kante', 'CHE', 2017, 97],
      ['Claude Makelele', 'CHE', 2005, 95],
      ['Fernandinho', 'MCI', 2018, 93]
    ],
    cb: [
      ['Virgil van Dijk', 'LIV', 2019, 98],
      ['Rio Ferdinand', 'MUN', 2008, 97],
      ['John Terry', 'CHE', 2005, 97],
      ['Vincent Kompany', 'MCI', 2012, 96],
      ['Sol Campbell', 'ARS', 2004, 96],
      ['Tony Adams', 'ARS', 1998, 94]
    ],
    fb: [
      ['Ashley Cole', 'ARS', 2004, 97],
      ['Gary Neville', 'MUN', 1999, 94],
      ['Trent Alexander-Arnold', 'LIV', 2020, 95],
      ['Andy Robertson', 'LIV', 2019, 94],
      ['Kyle Walker', 'MCI', 2023, 94],
      ['Denis Irwin', 'MUN', 1994, 93]
    ],
    gk: [
      ['Peter Schmeichel', 'MUN', 1993, 98],
      ['Petr Cech', 'CHE', 2005, 97],
      ['Alisson Becker', 'LIV', 2019, 96],
      ['Edwin van der Sar', 'MUN', 2008, 96],
      ['David Seaman', 'ARS', 1998, 94],
      ['Ederson', 'MCI', 2019, 93]
    ]
  };

  // opponents: club-season, strength
  const OPP = [
    ['2017-18 Man City (100 pts)', 99],
    ['2003-04 Arsenal (Invincibles)', 98],
    ['2019-20 Liverpool (99 pts)', 98],
    ['2004-05 Chelsea (15 GA)', 97],
    ['2022-23 Man City (Treble)', 97],
    ['1998-99 Man United (Treble)', 96],
    ['2007-08 Man United', 95],
    ['2018-19 Liverpool (97 pts)', 96],
    ['2020-21 Man City', 95],
    ['2016-17 Chelsea', 94],
    ['1994-95 Blackburn Rovers', 93],
    ['2015-16 Leicester City', 92],
    ['2011-12 Man City', 94],
    ['2009-10 Chelsea', 94],
    ['2023-24 Arsenal', 94],
    ['2013-14 Liverpool', 92],
    ['2001-02 Arsenal', 94],
    ['1995-96 Newcastle United', 91],
    ['2021-22 Tottenham Hotspur', 89],
    ['2012-13 Man United', 92],
    ['2005-06 Chelsea', 93],
    ['2014-15 Chelsea', 92],
    ['2018-19 Tottenham Hotspur', 90],
    ['2024-25 Liverpool', 95],
    ['2006-07 Man United', 94],
    ['1997-98 Arsenal', 93],
    ['2010-11 Man United', 92],
    ['2022-23 Newcastle United', 90],
    ['2002-03 Arsenal', 92],
    ['2016-17 Tottenham Hotspur', 91]
  ];

  const root = document.getElementById('game');
  if (!root) return;

  let picks = [], round = 0, simTimer = null;
  let muted = localStorage.getItem('38_0_muted') === '1';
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
      tone(220, 'triangle', 0.12, 0.1);
      tone(ovr >= 97 ? 660 : 440, 'sine', 0.18, 0.08, 0.05);
    },
    win: () => {
      tone(523.25, 'triangle', 0.1, 0.055);
      tone(659.25, 'triangle', 0.12, 0.055, 0.045);
    },
    loss: () => {
      tone(185, 'sawtooth', 0.22, 0.07);
      tone(140, 'sawtooth', 0.26, 0.07, 0.09);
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
      localStorage.setItem('38_0_muted', muted ? '1' : '0');
      btn.textContent = muted ? 'Sound: Off' : 'Sound: On';
      btn.setAttribute('aria-pressed', String(!muted));
      if (!muted) tone(520, 'sine', 0.1, 0.06);
    });
    return btn;
  }

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your Invincibles XI');

    const head = el('div', 'roster-head');
    head.append(el('h3', '', 'Your starting XI'), soundButton());
    side.append(head);

    const liveOvr = rating(true);
    const meter = el('div', 'live-ovr');
    meter.append(
      el('span', '', 'Squad Rating'),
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
    main.append(el('h3', '', 'Ready to build an Invincibles XI?'));
    main.append(el('p', '', `You get ${POS.length} draft rounds to shape your spine and key roles. Every pick shows three Premier League legends from random clubs and seasons. Win all ${TOTAL_GAMES} matches for 114 points.`));
    const b = el('button', 'btn', 'Start 38-0 draft');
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

    const h = el('h3', '', `Round ${round + 1} of ${POS.length}: ${label}`);
    h.tabIndex = -1;

    const cards = el('div', 'cards');
    shuffle(PLAYERS[k]).slice(0, 3).forEach(p => {
      const isElite = p[3] >= 98;
      const c = el('button', isElite ? 'card elite' : 'card');
      c.type = 'button';
      const info = el('span', 'info');
      info.append(
        el('strong', '', p[0]),
        el('small', '', `${p[1]} ${p[2]}-${String((p[2] + 1) % 100).padStart(2, '0')}`)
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
    const h = el('h3', '', 'Squad locked in');
    h.tabIndex = -1;
    const badge = t >= 97 ? 'Invincible Dynasty' : t >= 95 ? 'Title Contender' : 'Challenger XI';
    main.append(h, el('p', 'big', `Team rating: ${t.toFixed(1)} · ${badge}`));
    main.append(el('p', '', `Your ${TOTAL_GAMES}-match Premier League schedule features historic title winners and tough road tests. Every win earns 3 points toward 114.`));
    const b = el('button', 'btn', `Simulate ${TOTAL_GAMES} matches`);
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
      const hi = win ? 2 + Math.floor(Math.random() * 4) : 1 + Math.floor(Math.random() * 3);
      const lo = win ? Math.floor(Math.random() * Math.min(hi, 3)) : hi + 1 + Math.floor(Math.random() * 2);
      const upset = !win && (t - o >= 2.5);
      return { name, oppOvr: o, win, upset, score: `${hi}-${lo}` };
    });

    const main = el('div', 'panel');
    const tickerBar = el('div', 'ticker-head');
    const h = el('h3', '', 'Simulating Matchweeks: 0–0');
    h.tabIndex = -1;
    const skipBtn = el('button', 'skip-btn', 'Skip to Final');
    skipBtn.type = 'button';
    tickerBar.append(h, skipBtn);

    const statusLine = el('p', 'big', 'Kickoff underway...');
    const ul = el('ul', 'games');
    const actions = el('div', 'sim-actions');

    main.append(tickerBar, statusLine, ul, actions);
    layout(main);
    h.focus();

    let idx = 0, wins = 0, dropped = 0, finished = false;

    function renderWeek(g, i, playSound) {
      if (g.win) {
        wins++;
        if (playSound) sfx.win();
      } else {
        dropped++;
        if (playSound) sfx.loss();
      }
      const li = el('li', g.win ? 'win' : 'loss');
      const label = el('span', '', `MW ${i + 1}: vs ${g.name}`);
      if (g.upset) {
        label.append(' ', el('em', 'upset-tag', 'UPSET'));
      }
      li.append(
        img(`/images/${g.win ? 'w' : 'l'}.webp`, g.win ? 'Win' : 'Dropped point', 28),
        label,
        el('b', '', g.score)
      );
      ul.append(li);
      h.textContent = `Live Record: ${wins}–${dropped} (${wins * 3} pts)`;
    }

    function finishSeason() {
      if (finished) return;
      finished = true;
      clearInterval(simTimer);
      skipBtn.remove();

      const pts = wins * 3;
      h.textContent = `Final record: ${wins}–${dropped} (${pts} pts)`;
      const verdict = wins === TOTAL_GAMES
        ? `${TARGET_LABEL} PREMIER LEAGUE PERFECTION! 114 points achieved.`
        : wins >= 34
          ? 'Centurion-level dominance, yet perfection slipped away.'
          : wins >= 26
            ? 'Invincibles-style grit, though dropped points cost the 38-0 mark.'
            : 'Back to the drawing board. Stack clinical forwards and spine leaders.';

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
        const star = picks[0] ? picks[0].p[0] : '';
        const text = `I finished ${wins}-${dropped} (${pts} pts, ${t.toFixed(1)} OVR, led by ${star}) in the 38-0 Premier League Game! https://17-0game.github.io/38-0-premier-league.html`;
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
      }, 85);
    }
  }

  intro();
})();
