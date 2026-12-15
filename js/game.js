/* 17-0 Game: draft 9 position groups, then simulate a 17-game season with live ticker, Web Audio SFX & confetti. */
(() => {
  const SPREAD = 2.6; // lower = favorites win more often (easier 17-0); higher = more upsets

  // key, label, weight in team rating
  const POS = [
    ['qb', 'Quarterback', 2], ['rb', 'Running back', 1], ['wr', 'Wide receiver', 1.2],
    ['te', 'Tight end', 0.6], ['ol', 'Offensive line', 1.2], ['dl', 'Defensive line', 1.4],
    ['lb', 'Linebacker', 0.9], ['cb', 'Cornerback', 1], ['s', 'Safety', 0.7]
  ];

  // name, team, season, rating
  const PLAYERS = {
    qb: [['Tom Brady', 'NE', 2007, 99], ['Peyton Manning', 'DEN', 2013, 98], ['Joe Montana', 'SF', 1989, 97], ['Dan Marino', 'MIA', 1984, 96], ['Kurt Warner', 'STL', 1999, 94], ['Johnny Unitas', 'BAL', 1964, 93]],
    rb: [['Jim Brown', 'CLE', 1963, 98], ['Barry Sanders', 'DET', 1997, 97], ['Adrian Peterson', 'MIN', 2012, 97], ['Emmitt Smith', 'DAL', 1995, 96], ['Walter Payton', 'CHI', 1977, 96], ['Marshall Faulk', 'STL', 1999, 95]],
    wr: [['Jerry Rice', 'SF', 1995, 99], ['Randy Moss', 'NE', 2007, 98], ['Calvin Johnson', 'DET', 2012, 97], ['Justin Jefferson', 'MIN', 2022, 96], ['Larry Fitzgerald', 'ARI', 2008, 95], ['Terrell Owens', 'PHI', 2004, 94]],
    te: [['Rob Gronkowski', 'NE', 2011, 97], ['Travis Kelce', 'KC', 2022, 96], ['Tony Gonzalez', 'KC', 2004, 94], ['Kellen Winslow', 'SD', 1981, 93], ['Shannon Sharpe', 'DEN', 1996, 92], ['Mike Ditka', 'CHI', 1963, 88]],
    ol: [['Anthony Munoz', 'CIN', 1988, 98], ['Jonathan Ogden', 'BAL', 2000, 97], ['Orlando Pace', 'STL', 2000, 96], ['Larry Allen', 'DAL', 1998, 96], ['Joe Thomas', 'CLE', 2010, 95], ['Zack Martin', 'DAL', 2016, 94]],
    dl: [['Aaron Donald', 'LAR', 2018, 99], ['Reggie White', 'PHI', 1987, 98], ['J.J. Watt', 'HOU', 2012, 98], ['Deacon Jones', 'LAR', 1967, 96], ['Bruce Smith', 'BUF', 1990, 95], ['Michael Strahan', 'NYG', 2001, 94]],
    lb: [['Lawrence Taylor', 'NYG', 1986, 99], ['Ray Lewis', 'BAL', 2000, 97], ['Dick Butkus', 'CHI', 1969, 96], ['Von Miller', 'DEN', 2015, 95], ['Derrick Thomas', 'KC', 1990, 94], ['Brian Urlacher', 'CHI', 2005, 93]],
    cb: [['Darrelle Revis', 'NYJ', 2009, 98], ['Deion Sanders', 'DAL', 1994, 97], ['Champ Bailey', 'DEN', 2006, 95], ['Rod Woodson', 'PIT', 1993, 94], ['Nnamdi Asomugha', 'OAK', 2010, 93], ['Jalen Ramsey', 'LAR', 2019, 90]],
    s: [['Ed Reed', 'BAL', 2008, 97], ['Ronnie Lott', 'SF', 1989, 96], ['Troy Polamalu', 'PIT', 2010, 96], ['Brian Dawkins', 'PHI', 2004, 94], ['Kenny Easley', 'SEA', 1984, 93], ['Steve Atwater', 'DEN', 1991, 92]]
  };

  // opponents: team-season, strength
  const OPP = [['1972 Dolphins', 98], ['1985 Bears', 97], ['2007 Patriots', 97], ['1984 49ers', 96], ['1989 49ers', 96], ['1978 Steelers', 95], ['1991 Redskins', 95], ['1996 Packers', 94], ['1992 Cowboys', 94], ['2001 Rams', 94], ['2011 Packers', 94], ['2013 Seahawks', 93], ['2015 Panthers', 93], ['1999 Rams', 93], ['1998 Broncos', 93], ['2019 Ravens', 92], ['2018 Chiefs', 92], ['2022 Eagles', 92], ['2009 Saints', 92], ['2004 Eagles', 91], ['1977 Cowboys', 90], ['2010 Steelers', 90], ['1993 Bills', 90], ['1968 Jets', 88], ['2012 Ravens', 88], ['1980 Raiders', 87], ['2000 Giants', 86], ['2017 Jaguars', 85], ['1995 Chargers', 85], ['2008 Cardinals', 84]];

  const root = document.getElementById('game');
  if (!root) return;

  let picks = [], round = 0, simTimer = null;
  let muted = localStorage.getItem('17_0_muted') === '1';
  let audioCtx = null;

  /* --- Zero-Dependency Web Audio Stadium Synthesizer --- */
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
      tone(523.25, 'triangle', 0.11, 0.06);
      tone(659.25, 'triangle', 0.14, 0.06, 0.05);
    },
    loss: () => {
      tone(190, 'sawtooth', 0.22, 0.07);
      tone(145, 'sawtooth', 0.28, 0.07, 0.09);
    },
    perfect: () => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 'triangle', 0.35, 0.1, i * 0.1));
    }
  };

  /* --- Confetti Burst for 17-0 Undefeated Finish --- */
  function launchConfetti() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'confetti-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();

    const colors = ['#ffc72c', '#28a766', '#ffffff', '#ffd866'];
    const pieces = Array.from({ length: 110 }, () => ({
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
      if (++frame < 190) requestAnimationFrame(step);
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
      localStorage.setItem('17_0_muted', muted ? '1' : '0');
      btn.textContent = muted ? 'Sound: Off' : 'Sound: On';
      btn.setAttribute('aria-pressed', String(!muted));
      if (!muted) tone(520, 'sine', 0.1, 0.06);
    });
    return btn;
  }

  function layout(main) {
    const grid = el('div', 'game-grid');
    const side = el('aside', 'roster');
    side.setAttribute('aria-label', 'Your roster');

    const head = el('div', 'roster-head');
    head.append(el('h3', '', 'Your roster'), soundButton());
    side.append(head);

    const liveOvr = rating(true);
    const meter = el('div', 'live-ovr');
    meter.append(
      el('span', '', 'Live Team Rating'),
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
    main.append(el('h3', '', 'Ready to draft?'));
    main.append(el('p', '', 'You get 9 picks, one for each position group. Every pick offers three players from random teams and eras. Choose well: a 17-0 season leaves no room for a weak spot.'));
    const b = el('button', 'btn', 'Start draft');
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
        el('small', '', `${p[1]} ${p[2]} (${Math.floor(p[2] / 10) * 10}s)`)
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
    const h = el('h3', '', 'Roster complete');
    h.tabIndex = -1;
    const badge = t >= 96.5 ? 'Championship Juggernaut' : t >= 95 ? 'Contender' : 'Underdog';
    main.append(h, el('p', 'big', `Team rating: ${t.toFixed(1)} · ${badge}`));
    main.append(el('p', '', 'Your 17 opponents are random great, good and middling team-seasons from NFL history. Kick off to simulate week by week.'));
    const b = el('button', 'btn', 'Simulate 17 games');
    b.type = 'button';
    b.addEventListener('click', () => season(t));
    main.append(b);
    layout(main);
    h.focus();
  }

  function season(t) {
    clearInterval(simTimer);
    const games = shuffle(OPP).slice(0, 17).map(([name, o]) => {
      const win = Math.random() < 1 / (1 + Math.exp(-(t - o) / SPREAD));
      const hi = 20 + Math.floor(Math.random() * 26);
      const lo = 3 + Math.floor(Math.random() * Math.min(hi - 3, 21));
      const upset = !win && (t - o >= 2.5);
      return { name, oppOvr: o, win, upset, score: win ? `${hi}-${lo}` : `${lo}-${hi}` };
    });

    const main = el('div', 'panel');
    const tickerBar = el('div', 'ticker-head');
    const h = el('h3', '', 'Simulating Season: 0–0');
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
      const label = el('span', '', `Wk ${i + 1}: vs ${g.name}`);
      if (g.upset) {
        const tag = el('em', 'upset-tag', 'UPSET');
        label.append(' ', tag);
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

      h.textContent = `Final record: ${wins}–${17 - wins}`;
      const verdict = wins === 17
        ? '17–0 UNDEFEATED! You built an immortal NFL dynasty.'
        : wins >= 15
          ? 'So close. One bad Sunday kept you from perfection.'
          : wins >= 12
            ? 'A playoff juggernaut, but not an undefeated one.'
            : 'Back to the draft room. Prioritise quarterback and the lines.';

      statusLine.textContent = verdict;
      if (wins === 17) {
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
        const qb = picks[0] ? picks[0].p[0] : '';
        const text = `I went ${wins}-${17 - wins} (${t.toFixed(1)} OVR, led by ${qb}) in the 17-0 Game! Can you go undefeated? https://17-0game.github.io/`;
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
      }, 115);
    }
  }

  intro();
})();
