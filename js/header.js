/* <site-header> component: logo, all-games dropdown, main navigation, mobile menu toggle */
class SiteHeader extends HTMLElement {
  connectedCallback() {
    const path = window.location.pathname.replace(/\/+$|\.(html)$/g, '') || '/';
    const isActive = (href) => {
      const clean = href.replace(/\/+$|\.(html)$/g, '') || '/';
      return clean === path ? ' aria-current="page"' : '';
    };

    const games = [
      { href: '/', label: '17-0 NFL Draft Game', badge: 'NFL' },
      { href: '/38-0-premier-league.html', label: '38-0 Premier League', badge: 'EPL' },
      { href: '/32-0-college-basketball.html', label: '32-0 College Basketball', badge: 'NCAA' },
      { href: '/82-0-basketball-game', label: '82-0 Basketball Game', badge: 'NBA' },
      { href: '/162-0-baseball-game', label: '162-0 Baseball Game', badge: 'MLB' },
      { href: '/8-0-team.html', label: '8-0 World Cup Run', badge: 'FIFA' }
    ];

    const gamesHtml = games.map(g =>
      `<li><a href="${g.href}"${isActive(g.href)}><span>${g.label}</span><small>${g.badge}</small></a></li>`
    ).join('');

    this.innerHTML = `
      <div class="wrap hd">
        <a class="brand" href="/" aria-label="17-0 Game home">
          <img src="/images/logo.webp" width="40" height="40" alt="17-0 Game logo">
          <span>17-0 Game</span>
        </a>
        <button class="menu-btn" type="button" aria-expanded="false" aria-controls="main-nav">Menu</button>
        <nav id="main-nav" aria-label="Main">
          <ul>
            <li class="nav-drop">
              <button class="drop-btn" type="button" aria-expanded="false" aria-controls="all-games-menu">
                All Games <span class="caret" aria-hidden="true">&#9662;</span>
              </button>
              <ul class="drop-menu" id="all-games-menu">
                ${gamesHtml}
              </ul>
            </li>
            <li><a href="/#play">Play</a></li>
            <li><a href="/#how-it-works">How it works</a></li>
            <li><a href="/#strategy">Strategy</a></li>
            <li><a href="/about.html">About</a></li>
            <li><a href="/#faq">FAQ</a></li>
          </ul>
        </nav>
      </div>`;

    const btn = this.querySelector('.menu-btn');
    const nav = this.querySelector('nav');
    const dropItem = this.querySelector('.nav-drop');
    const dropBtn = this.querySelector('.drop-btn');

    const toggleNav = open => {
      nav.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
      if (!open) toggleDrop(false);
    };

    const toggleDrop = open => {
      if (!dropItem || !dropBtn) return;
      dropItem.classList.toggle('open', open);
      dropBtn.setAttribute('aria-expanded', String(open));
    };

    btn.addEventListener('click', () => toggleNav(!nav.classList.contains('open')));
    dropBtn?.addEventListener('click', e => {
      e.stopPropagation();
      toggleDrop(!dropItem.classList.contains('open'));
    });

    nav.addEventListener('click', e => {
      if (e.target.closest('.drop-menu a') || e.target.closest('nav > ul > li:not(.nav-drop) a')) {
        toggleNav(false);
      }
    });

    document.addEventListener('click', e => {
      if (!this.contains(e.target)) {
        toggleDrop(false);
      }
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        toggleDrop(false);
        toggleNav(false);
      }
    });
  }
}
if (!customElements.get('site-header')) {
  customElements.define('site-header', SiteHeader);
}
