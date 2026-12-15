/* 8-0 World Cup Tournament Simulator: build an all-time national team, then simulate an 8-match run. */
(() => {
  const SPREAD = 2.5;
  const TOTAL_GAMES = 8;
  const TARGET_LABEL = '8–0';

  // key, label, weight in national squad rating
  const POS = [
    ['st', 'Striker / Forward', 1.8],
    ['winger', 'Wide Attacker', 1.3],
    ['mid', 'Midfield Maestro', 1.6],
    ['def', 'Defensive Anchor', 1.5],
    ['gk', 'Goalkeeper', 1.1]
  ];

  // name, nation/era, tournament year, rating
  const PLAYERS = {
    st: [
      ['Ronaldo Nazario', 'BRA', 2002, 99],
      ['Pele', 'BRA', 1970, 99],
      ['Lionel Messi', 'ARG', 2022, 99],
      ['Kylian Mbappe', 'FRA', 2022, 97],
      ['Miroslav Klose', 'GER', 2014, 95],
      ['Paolo Rossi', 'ITA', 1982, 95]
    ],
    winger: [
      ['Jairzinho', 'BRA', 1970, 97],
      ['Arjen Robben', 'NED', 2014, 96],
      ['Angel Di Maria', 'ARG', 2022, 95],
      ['Lukas Podolski', 'GER', 2006, 92],
      ['Gareth Bale', 'WAL', 2022, 92],
      ['Hristo Stoichkov', 'BUL', 1994, 95]
    ],
    mid: [
      ['Zinedine Zidane', 'FRA', 1998, 99],
      ['Diego Maradona', 'ARG', 1986, 99],
      ['Andres Iniesta', 'ESP', 2010, 98],
      ['Luka Modric', 'CRO', 2018, 97],
      ['Lothar Matthaus', 'GER', 1990, 97],
      ['Xavi Hernandez', 'ESP', 2010, 97]
    ],
    def: [
      ['Franz Beckenbauer', 'FRG', 1974, 99],
      ['Fabio Cannavaro', 'ITA', 2006, 98],
      ['Sergio Ramos', 'ESP', 2010, 97],
      ['Carlos Alberto', 'BRA', 1970, 97],
      ['Philipp Lahm', 'GER', 2014, 97],
      ['Lilian Thuram', 'FRA', 1998, 96]
    ],
    gk: [
      ['Iker Casillas', 'ESP', 2010, 98],
      ['Gianluigi Buffon', 'ITA', 2006, 98],
      ['Manuel Neuer', 'GER', 2014, 98],
      ['Lev Yashin', 'URS', 1966, 97],
      ['Emiliano Martinez', 'ARG', 2022, 95],
      ['Gordon Banks', 'ENG', 1970, 96]
    ]
  };

  // opponents: international squad/era, strength
  const OPP = [
    ['1970 Brazil World Cup XI', 99],
    ['2010 Spain Dynasty', 98],
    ['2014 Germany Champions', 97],
    ['1998 France World Cup Side', 96],
    ['2022 Argentina Champions', 96],
    ['1986 Argentina Contender', 95],
    ['1990 West Germany Squad', 94],
    ['1958 Brazil World Cup XI', 96],
    ['1982 Brazil Selecao', 95],
    ['2018 France Champions', 96],
    ['2006 Italy Champions', 94],
    ['1966 England Champions', 92],
    ['1974 Netherlands Total Football', 95],
    ['2012 Spain Euro-World Core', 97],
    ['1994 Brazil Champions', 93],
    ['2022 Croatia Semi-Finalists', 91],
    ['2010 Netherlands Finalists', 92],
    ['2002 Brazil Champions', 95],
    ['1978 Argentina Champions', 91],
    ['2014 Netherlands Contender', 91]
  ];

  const root = document.getElementById('game');
  if (!root) return;

  let picks = [], round = 0, simTimer = null;
  let muted = localStorage.getItem('8_0_muted') === '1';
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
      tone(ovr >= 98 ? 660 : 440, 'sine', 0.18, 0.08, 0.05);
    },
    win: () => {
      tone(523.25, 'triangle', 0.12, 0.06);
      tone(659.25, 'triangle', 0.15, 0.06, 0.055);
    },
    loss: () => {
      tone(190, 'sawtooth', 0.24, 0.075);
      tone(145, 'sawtooth', 0.28, 0.075, 0.1);
    },
    perfect: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 'triangle', 0.38, 0.11, i * 0.11));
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
      localStorage.setItem('8_0_muted', muted ? '1' : '0');
      btn.textContent = muted ? 'Sound: Off' : 'Sound: On';
      btn.setAttribute('aria-pressed', String(!muted));
      if (!muted) tone(520, 'sine', 0.1, 0.06);
    });
    return btn;
  }

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your all-time national team');

    const head = el('div', 'roster-head');
    head.append(el('h3', '', 'National team'), soundButton());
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
    main.append(el('h3', '', 'Ready to build an all-time national team?'));
    main.append(el('p', '', `Make ${POS.length} picks from international legends across eras, then simulate an ${TOTAL_GAMES}-match World Cup run. Win every single match to go ${TARGET_LABEL}.`));
    const b = el('button', 'btn', 'Build national team');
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
        el('small', '', `${p[1]} '${String(p[2]).slice(-2)}`)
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
    const h = el('h3', '', 'National team complete');
    h.tabIndex = -1;
    const badge = t >= 97.5 ? 'Golden Generation' : t >= 95.5 ? 'Tournament Favorite' : 'Dark Horse';
    main.append(h, el('p', 'big', `Squad rating: ${t.toFixed(1)} · ${badge}`));
    main.append(el('p', '', `Your ${TOTAL_GAMES}-match tournament route pairs your all-time national team against storied international squads.`));
    const b = el('button', 'btn', `Simulate ${TOTAL_GAMES}-match run`);
    b.type = 'button';
    b.addEventListener('click', () => season(t));
    main.append(b);
    layout(main);
    h.focus();
  }

  function season(t) {
    clearInterval(simTimer);
    const games = shuffle(OPP).slice(0, TOTAL_GAMES).map(([name, o]) => {
      const win = Math.random() < 1 / (1 + Math.exp(-(t - o) / SPREAD));
      const hi = win ? 2 + Math.floor(Math.random() * 4) : 1 + Math.floor(Math.random() * 2);
      const lo = win ? Math.floor(Math.random() * Math.min(hi, 3)) : hi + 1 + Math.floor(Math.random() * 2);
      const upset = !win && (t - o >= 2.5);
      return { name, oppOvr: o, win, upset, score: `${hi}-${lo}` };
    });

    const main = el('div', 'panel');
    const tickerBar = el('div', 'ticker-head');
    const h = el('h3', '', 'Simulating Tournament: 0–0');
    h.tabIndex = -1;
    const skipBtn = el('button', 'skip-btn', 'Skip to Final');
    skipBtn.type = 'button';
    tickerBar.append(h, skipBtn);

    const statusLine = el('p', 'big', 'Tournament kickoff underway...');
    const ul = el('ul', 'games');
    const actions = el('div', 'sim-actions');

    main.append(tickerBar, statusLine, ul, actions);
    layout(main);
    h.focus();

    let idx = 0, wins = 0, losses = 0, finished = false;

    function stageLabel(i) {
      if (i < 3) return `Group M${i + 1}`;
      if (i === 3) return 'Round of 16';
      if (i === 4) return 'Quarterfinal';
      if (i === 5) return 'Semifinal';
      if (i === 6) return 'Final Qualifier';
      return 'World Final';
    }

    function renderWeek(g, i, playSound) {
      if (g.win) {
        wins++;
        if (playSound) sfx.win();
      } else {
        losses++;
        if (playSound) sfx.loss();
      }
      const li = el('li', g.win ? 'win' : 'loss');
      const label = el('span', '', `${stageLabel(i)}: vs ${g.name}`);
      if (g.upset) {
        label.append(' ', el('em', 'upset-tag', 'UPSET'));
      }
      li.append(
        img(`/images/${g.win ? 'w' : 'l'}.webp`, g.win ? 'Win' : 'Loss', 28),
        label,
        el('b', '', g.score)
      );
      ul.append(li);
      h.textContent = `Live Run: ${wins}–${losses}`;
    }

    function finishSeason() {
      if (finished) return;
      finished = true;
      clearInterval(simTimer);
      skipBtn.remove();

      h.textContent = `Final run: ${wins}–${losses}`;
      const verdict = wins === TOTAL_GAMES
        ? `${TARGET_LABEL} WORLD CUP PERFECT RUN! Your all-time national team conquered the globe.`
        : wins >= 7
          ? 'So close to immortal glory. One knockout slip ended the 8-0 run.'
          : wins >= 5
            ? 'Deep tournament run, though a tough rival stopped perfection.'
            : 'Back to the draft room. Prioritize clinical finishers and midfield control.';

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
        const text = `I went ${wins}-${losses} (${t.toFixed(1)} OVR, led by ${star}) in the 8-0 World Cup Tournament Game! https://17-0game.github.io/8-0-team.html`;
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
      }, 150);
    }
  }

  intro();
})();
