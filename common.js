// Science Inspect: shared header pieces (search under the logo, account button) and demo accounts.
// Demo accounts live only in this browser's localStorage and never store a password.
// When the real backend (Supabase + ORCID sign-in) arrives, only this file's TSIAuth functions change.
(function () {
  const K = { acc: 'tsi-accounts', ses: 'tsi-session', labs: 'tsi-labs' };
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'lab';

  // Sample labs shown to everyone (fictional), plus labs created in this browser.
  const SAMPLE_LABS = [
    { id: 'okafor', name: 'Okafor Lab', inst: 'Harbor University School of Medicine', pi: 'Dr. Ama Okafor', areas: ['Mitochondrial dynamics', 'Retinal ganglion cells', 'iPSC models'], sample: true },
    { id: 'lindqvist', name: 'Lindqvist Lab', inst: 'Northfield Institute', pi: 'Prof. Erik Lindqvist', areas: ['Organelle contacts', 'Cryo-ET'], sample: true },
    { id: 'ramos', name: 'Ramos Lab', inst: 'Harbor University', pi: 'Dr. Luis Ramos', areas: ['Microglia', 'Neuroinflammation'], sample: true },
  ];

  const TSIAuth = {
    user() { const e = get(K.ses, null); return e ? (get(K.acc, {})[e] || null) : null; },
    signUp(u) {
      const acc = get(K.acc, {}), email = u.email.trim().toLowerCase();
      if (acc[email]) throw new Error('An account with that email already exists here. Log in instead.');
      acc[email] = { name: u.name.trim(), email, role: u.role, inst: u.inst.trim(), orcid: (u.orcid || '').trim(), lab: null, labStatus: null, joined: new Date().toISOString().slice(0, 10) };
      set(K.acc, acc); set(K.ses, email); return acc[email];
    },
    logIn(email) {
      const acc = get(K.acc, {}), e = email.trim().toLowerCase();
      if (!acc[e]) throw new Error('No account with that email in this browser. Sign up first.');
      set(K.ses, e); return acc[e];
    },
    logOut() { try { localStorage.removeItem(K.ses); } catch (e) {} },
    update(patch) { const acc = get(K.acc, {}), e = get(K.ses, null); if (!e || !acc[e]) return null; Object.assign(acc[e], patch); set(K.acc, acc); return acc[e]; },
    labs() { return [...SAMPLE_LABS, ...get(K.labs, [])]; },
    lab(id) { return TSIAuth.labs().find(l => l.id === id) || null; },
    createLab(l) {
      const u = TSIAuth.user(); if (!u) throw new Error('Log in first.');
      const mine = get(K.labs, []);
      let id = slug(l.name); while (TSIAuth.lab(id)) id += '-2';
      const lab = { id, name: l.name.trim(), inst: l.inst.trim(), pi: l.pi.trim(), areas: l.areas.split(',').map(s => s.trim()).filter(Boolean).slice(0, 6), blurb: l.blurb.trim(), owner: u.email, members: [u.email], requests: [], created: new Date().toISOString().slice(0, 10) };
      mine.push(lab); set(K.labs, mine); TSIAuth.update({ lab: id, labStatus: 'admin' }); return lab;
    },
    joinLab(id) {
      const u = TSIAuth.user(); if (!u) throw new Error('Log in first.');
      const mine = get(K.labs, []), lab = mine.find(l => l.id === id);
      if (lab && !lab.requests.includes(u.email) && !lab.members.includes(u.email)) { lab.requests.push(u.email); set(K.labs, mine); }
      TSIAuth.update({ lab: id, labStatus: 'pending' });
    },
    approve(labId, email) {
      const mine = get(K.labs, []), lab = mine.find(l => l.id === labId); if (!lab) return;
      lab.requests = lab.requests.filter(e => e !== email); if (!lab.members.includes(email)) lab.members.push(email); set(K.labs, mine);
      const acc = get(K.acc, {}); if (acc[email]) { acc[email].labStatus = 'member'; set(K.acc, acc); }
    },
    account(email) { return get(K.acc, {})[email] || null; },
    esc, slug,
  };
  window.TSIAuth = TSIAuth;

  // ---------- Themes: Ink, or Sunrise (light) / Midnight (dark); mode auto, light or dark ----------
  const TH = { pal: 'tsi-palette', mode: 'tsi-mode' };
  function applyTheme() {
    const pal = get(TH.pal, 'ink'), mode = get(TH.mode, 'auto'), root = document.documentElement;
    root.dataset.palette = pal === 'sunrise' ? 'sunrise' : 'ink';
    if (mode === 'light' || mode === 'dark') root.dataset.theme = mode; else delete root.dataset.theme;
  }
  applyTheme();
  const themeCss = document.createElement('style');
  themeCss.textContent = `:root{--on-save:light-dark(#ffffff,#0d0e14)}
  :root[data-palette=sunrise]{--bg:light-dark(#ffffff,#0b0b12);--card:light-dark(#ffffff,#16151f);--ink:light-dark(#1a1530,#ecebf7);--mute:light-dark(#5f5a75,#a7a3bd);--line:light-dark(#ece9f3,#262438);--soft:light-dark(#f6f4fb,#1d1b2a);--save:light-dark(#c2410c,#ff9f43);--on-save:light-dark(#ffffff,#0b0b12);--read:light-dark(#3b2fc9,#a59bff);--ok:light-dark(#0f7a63,#4fd39a)}
  :root[data-palette=sunrise] body{font-family:'Plus Jakarta Sans',Archivo,system-ui,sans-serif}
  .theme{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--mute)}.theme select{font:inherit;font-size:13px;min-height:32px;padding:0 8px;border-radius:99px;border:1px solid var(--line);background:var(--card);color:var(--ink)}
  .stories{display:flex;gap:14px;overflow-x:auto;padding:4px 2px 10px;margin-bottom:6px;scrollbar-width:none}.stories a{flex:none;width:64px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:var(--ink);text-decoration:none;text-align:center;line-height:1.2}
  .stories .ring{width:56px;height:56px;border-radius:50%;padding:2.5px;background:var(--save)}.stories .ring.seen{background:var(--line)}.stories .ring span{display:grid;place-items:center;width:100%;height:100%;border-radius:50%;border:2.5px solid var(--bg);box-sizing:border-box;color:#fff;font-weight:700;font-size:14px}
  nav.main a svg{display:none}
  @media (max-width:640px){
    nav.main{position:fixed;left:0;right:0;bottom:0;z-index:30;margin:0!important;padding:6px 4px calc(8px + env(safe-area-inset-bottom))!important;background:var(--card);border-top:1px solid var(--line);border-bottom:0!important;justify-content:space-around;overflow:visible}
    nav.main a{flex:1 1 0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px!important;font-size:11px!important;border:0!important;margin:0!important;min-height:48px}
    nav.main a svg{display:block}nav.main a[aria-current=page]{color:var(--save)!important}
    body{padding-bottom:84px}
    .acct{gap:6px}.acct a{min-height:36px;padding:0 10px;font-size:13px}.acct a:not(.pri){border:0;padding:0 4px;text-decoration:underline}.theme select{max-width:128px;min-height:36px}.hs{margin-top:6px}
  }
  html{scrollbar-width:none}html::-webkit-scrollbar,body::-webkit-scrollbar,.snav::-webkit-scrollbar,nav.tabs::-webkit-scrollbar{display:none}.snav,nav.tabs{scrollbar-width:none}
  .snav{position:fixed;top:0;left:0;bottom:0;z-index:40;width:236px;display:flex;flex-direction:column;gap:4px;padding:22px 14px 18px;background:var(--card);border-right:1px solid var(--line);overflow-y:auto}
  .snav .slogo{font:800 22px/1.1 Archivo,system-ui,sans-serif;font-stretch:118%;letter-spacing:-.01em;color:var(--ink);text-decoration:none;padding:0 10px 14px}
  .snav a.si,.snav button.si{display:flex;align-items:center;gap:12px;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:12px;background:none;color:var(--ink);font:inherit;font-weight:600;font-size:15px;text-decoration:none;text-align:left;cursor:pointer}
  .snav .si:hover{background:var(--soft)}.snav .si[aria-current=page]{background:var(--soft);color:var(--save)}
  .snav .si svg{flex:none}.snav .chev{margin-left:auto;transition:transform .2s}.snav button[aria-expanded=true] .chev{transform:rotate(90deg)}
  .snav .sub{display:flex;flex-direction:column;gap:2px;margin:2px 0 4px 22px;padding-left:12px;border-left:2px solid var(--line)}.snav .sub[hidden]{display:none}
  .snav .sub a{display:flex;align-items:center;min-height:38px;padding:0 10px;border-radius:10px;color:var(--mute);text-decoration:none;font-size:14px;font-weight:600}.snav .sub a:hover{background:var(--soft);color:var(--ink)}.snav .sub a[aria-current=page]{color:var(--save);background:var(--soft)}
  .snav .sfoot{margin-top:auto;padding:14px 6px 0;border-top:1px solid var(--line)}.snav .acct{flex-direction:column;align-items:stretch;gap:8px}.snav .acct a,.snav .acct button{justify-content:center}.snav .acct .who{padding:0 4px}
  .snav .theme{flex-wrap:nowrap;gap:8px}.snav .theme label{display:flex;flex:1;font-size:0}.snav .theme select{flex:1;width:100%;max-width:none;font-size:13px}
  .menuBtn{display:none;flex:none;width:42px;height:42px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer;place-items:center}
  .sideShade{display:none}
  @media (min-width:900px){
    body.has-side{padding-left:236px}body.has-side nav.main,body.has-side nav.sub,body.has-side header h1,body.has-side header .menuBtn{display:none!important}
    body.has-side header{align-items:center}body.has-side header .hs{margin-top:0}
    body.has-side header,body.has-side main,body.has-side .view,body.has-side .wrap{max-width:1640px;padding-left:clamp(24px,3vw,56px);padding-right:clamp(24px,3vw,56px)}
    body.has-side header{padding-top:24px;padding-bottom:12px}body.has-side header .hs{max-width:640px}body.has-side header .hs input,body.has-side header .hs button{min-height:46px}
    body.has-side main{gap:clamp(24px,3.5vw,64px)}body.has-side .deck{height:clamp(420px,calc(100vh - 340px),660px)}
    body.has-side .wrap{grid-template-columns:minmax(0,1fr) 360px}
  }
  @media (min-width:1280px){
    body.has-side .card{padding:30px 32px}body.has-side .card h2{font-size:clamp(26px,2vw,34px)}body.has-side .stories a{width:76px;font-size:12px}body.has-side .stories .ring{width:66px;height:66px}
  }
  @media (max-width:899px){
    .snav{transform:translateX(-105%);transition:transform .22s ease;box-shadow:0 0 40px rgb(0 0 0 / .25);width:min(280px,84vw)}
    body.side-open .snav{transform:none}body.side-open .sideShade{display:block;position:fixed;inset:0;z-index:39;background:rgb(0 0 0 / .35)}
    body.has-side .menuBtn{display:grid}body.has-side header h1{display:flex;align-items:center;gap:10px}
  }
`;
  document.head.appendChild(themeCss);
  // Plus Jakarta Sans for the Sunrise/Midnight theme
  const font = document.createElement('link'); font.rel = 'stylesheet'; font.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap'; document.head.appendChild(font);
  TSIAuth.theme = { get: () => ({ palette: get(TH.pal, 'ink'), mode: get(TH.mode, 'auto') }), set(p, m) { if (p) set(TH.pal, p); if (m) set(TH.mode, m); applyTheme(); } };

  const ICONS = {
    feed: '<rect x="5" y="3" width="14" height="18" rx="2"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    connections: '<circle cx="6" cy="12" r="3"/><circle cx="18" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M8.6 10.6l6.8-3.2M8.6 13.4l6.8 3.2"/>',
    library: '<path d="M6 3h12v18l-6-4-6 4z"/>',
    community: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 010 7"/>',
  };

  // Styles for the shared header pieces (pages provide the colour variables).
  const css = document.createElement('style');
  css.textContent = `.hs{display:flex;gap:6px;margin-top:8px;max-width:440px;width:100%}.hs input{flex:1;min-width:0;font:inherit;font-size:16px;min-height:40px;padding:0 14px;border-radius:99px;border:1.5px solid var(--line);background:var(--card);color:var(--ink)}
  .hs button{min-height:40px;padding:0 16px;border-radius:99px;border:0;background:var(--save);color:var(--on-save);font:inherit;font-weight:700;font-size:14px;cursor:pointer}
  .acct{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.acct a{min-height:38px;display:inline-flex;align-items:center;padding:0 14px;border-radius:99px;border:1px solid var(--line);text-decoration:none;color:var(--ink);font-weight:600;font-size:14px}
  .acct a.pri{background:var(--ink);color:var(--bg);border-color:var(--ink)}.acct .who{font-size:14px;color:var(--mute)}.acct .who b{color:var(--ink)}
  .acct button{min-height:38px;padding:0 12px;border:0;background:none;color:var(--mute);text-decoration:underline;font:inherit;font-size:14px;cursor:pointer}`;
  document.head.appendChild(css);

  function wire() {
    // Search under the logo: on the app page it runs in place, elsewhere it opens the app's search.
    document.querySelectorAll('form.hs').forEach(f => {
      f.addEventListener('submit', e => {
        e.preventDefault();
        const q = f.querySelector('input').value.trim(); if (q.length < 2) { f.querySelector('input').focus(); return; }
        if (window.TSISearch) window.TSISearch(q); else location.href = 'app.html?q=' + encodeURIComponent(q) + '#search';
      });
    });
    // icons for the main tabs (shown as a bottom tab bar on phones)
    document.querySelectorAll('nav.main a').forEach(a => {
      const k = a.textContent.trim().toLowerCase();
      if (ICONS[k] && !a.querySelector('svg')) a.insertAdjacentHTML('afterbegin', `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`);
    });
    buildSide();
    // lab and people "stories" strip, where a page asks for it
    document.querySelectorAll('[data-stories]').forEach(TSIAuth.stories);
    const box = document.getElementById('acct'); if (!box) return;
    const t = TSIAuth.theme.get();
    const themeUI = `<div class="theme"><label>Theme <select id="thPal" aria-label="Colour theme"><option value="ink"${t.palette === 'ink' ? ' selected' : ''}>Ink</option><option value="sunrise"${t.palette === 'sunrise' ? ' selected' : ''}>Sunrise</option></select></label><select id="thMode" aria-label="Light or dark mode"><option value="auto"${t.mode === 'auto' ? ' selected' : ''}>Auto</option><option value="light"${t.mode === 'light' ? ' selected' : ''}>Light</option><option value="dark"${t.mode === 'dark' ? ' selected' : ''}>Dark</option></select></div>`;
    const u = TSIAuth.user();
    if (!u) box.innerHTML = themeUI + '<a href="account.html#login">Log in</a><a class="pri" href="account.html#signup">Sign up</a>';
    else {
      const lab = u.lab ? TSIAuth.lab(u.lab) : null;
      box.innerHTML = themeUI + `<span class="who">Signed in as <b>${esc(u.name)}</b>${lab ? ` · <a href="community.html#lab-${esc(lab.id)}" style="border:0;padding:0;min-height:0;color:var(--save)">${esc(lab.name)}</a>${u.labStatus === 'pending' ? ' (request pending)' : ''}` : ''}</span>${lab ? '' : '<a href="account.html#lab">Set up your lab</a>'}<button type="button" id="logout">Log out</button>`;
      document.getElementById('logout').onclick = () => { TSIAuth.logOut(); location.reload(); };
    }
    document.getElementById('thPal').onchange = e => { TSIAuth.theme.set(e.target.value, null); if (window.TSIThemeChanged) window.TSIThemeChanged(); };
    document.getElementById('thMode').onchange = e => { TSIAuth.theme.set(null, e.target.value); if (window.TSIThemeChanged) window.TSIThemeChanged(); };
  }
  // Left sidebar: logo, sections, Community (collapsible), theme and account.
  // Wide screens: always shown. Narrow screens: opens from the menu button in the header.
  function buildSide() {
    const main = document.querySelector('nav.main'); if (!main || document.querySelector('.snav')) return;
    const subNav = document.querySelector('nav.sub');
    const svg = k => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[k]}</svg>`;
    const u = TSIAuth.user(), myLab = u && u.lab ? u.lab : 'okafor';
    const subs = subNav ? [...subNav.querySelectorAll('a')].map(a => [a.getAttribute('href'), a.textContent.trim()])
      : [['community.html#feed', 'Posts'], ['community.html#lab-' + myLab, 'Lab page'], ['community.html#p-you', 'Your profile'], ['community.html#tree', 'Research family tree']];
    const onComm = !!subNav, KEY = 'tsi-comm-open';
    const open = onComm || get(KEY, false);
    let html = `<a class="slogo" href="index.html">Science Inspect</a><nav aria-label="Sections">`;
    main.querySelectorAll('a').forEach(a => {
      const k = a.textContent.trim().toLowerCase();
      if (k === 'community') return;
      html += `<a class="si" data-mirror="${esc(a.getAttribute('href'))}" href="${esc(a.getAttribute('href'))}">${svg(k)}${esc(a.textContent.trim())}</a>`;
    });
    html += `<button type="button" class="si" id="commBtn" aria-expanded="${open}" aria-controls="commSub">${svg('community')}Community<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>`
      + `<div class="sub" id="commSub"${open ? '' : ' hidden'}>` + subs.map(([h, t]) => `<a data-mirror-sub="${esc(t)}" href="${esc(h)}">${esc(t)}</a>`).join('') + `</div></nav><div class="sfoot"></div>`;
    const side = document.createElement('aside'); side.className = 'snav'; side.id = 'snav'; side.innerHTML = html;
    const shade = document.createElement('div'); shade.className = 'sideShade';
    document.body.prepend(shade); document.body.prepend(side); document.body.classList.add('has-side');
    // account and theme controls live at the bottom of the sidebar
    const acct = document.getElementById('acct'); if (acct) side.querySelector('.sfoot').appendChild(acct);
    const btn = side.querySelector('#commBtn'), sub = side.querySelector('#commSub');
    btn.onclick = () => { const o = btn.getAttribute('aria-expanded') !== 'true'; btn.setAttribute('aria-expanded', o); sub.hidden = !o; set(KEY, o); };
    // menu button for narrow screens
    const h1 = document.querySelector('header h1');
    if (h1) {
      const m = document.createElement('button'); m.type = 'button'; m.className = 'menuBtn'; m.setAttribute('aria-label', 'Open menu'); m.setAttribute('aria-controls', 'snav');
      m.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
      h1.prepend(m);
      const close = () => document.body.classList.remove('side-open');
      m.onclick = e => { e.preventDefault(); document.body.classList.add('side-open'); side.querySelector('a,button').focus(); };
      shade.onclick = close; side.addEventListener('click', e => { if (e.target.closest('a')) close(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    }
    // keep the sidebar's current page in step with the page's own tabs
    const sync = () => {
      side.querySelectorAll('[data-mirror]').forEach(a => { const t = main.querySelector(`a[href="${a.dataset.mirror}"]`); t && t.hasAttribute('aria-current') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
      if (subNav) side.querySelectorAll('[data-mirror-sub]').forEach(a => { const t = [...subNav.querySelectorAll('a')].find(x => x.textContent.trim() === a.dataset.mirrorSub); if (!t) return; a.setAttribute('href', t.getAttribute('href')); t.hasAttribute('aria-current') ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    };
    const mo = new MutationObserver(sync); mo.observe(main, { subtree: true, attributes: true }); if (subNav) mo.observe(subNav, { subtree: true, attributes: true });
    sync();
  }
  const COLS = ['#3b2fc9', '#0f7a63', '#8a3fb0', '#b0611a', '#2f6690', '#a3361a'];
  TSIAuth.stories = el => {
    const u = TSIAuth.user(), labs = TSIAuth.labs();
    const mine = u && u.lab ? labs.filter(l => l.id === u.lab) : [];
    const list = [...mine, ...labs.filter(l => !mine.includes(l))].slice(0, 8);
    const ini = s => String(s).replace(/^(Dr\.|Prof\.)\s*/, '').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    el.innerHTML = list.map((l, i) => `<a href="community.html#lab-${esc(l.id)}" title="${esc(l.name)}"><span class="ring${i < 3 ? '' : ' seen'}"><span style="background:${COLS[i % COLS.length]}">${esc(ini(l.name))}</span></span>${esc(l.name.replace(/ Lab$/, '').slice(0, 14))}</a>`).join('')
      + `<a href="community.html#feed"><span class="ring seen"><span style="background:#5f5a75">+</span></span>Updates</a>`;
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
