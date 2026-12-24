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

  // Styles for the shared header pieces (pages provide the colour variables).
  const css = document.createElement('style');
  css.textContent = `.hs{display:flex;gap:6px;margin-top:8px;max-width:440px;width:100%}.hs input{flex:1;min-width:0;font:inherit;font-size:16px;min-height:40px;padding:0 14px;border-radius:99px;border:1.5px solid var(--line);background:var(--card);color:var(--ink)}
  .hs button{min-height:40px;padding:0 16px;border-radius:99px;border:0;background:var(--save);color:#fff;font:inherit;font-weight:700;font-size:14px;cursor:pointer}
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
    const box = document.getElementById('acct'); if (!box) return;
    const u = TSIAuth.user();
    if (!u) { box.innerHTML = '<a href="account.html#login">Log in</a><a class="pri" href="account.html#signup">Sign up</a>'; return; }
    const lab = u.lab ? TSIAuth.lab(u.lab) : null;
    box.innerHTML = `<span class="who">Signed in as <b>${esc(u.name)}</b>${lab ? ` · <a href="community.html#lab-${esc(lab.id)}" style="border:0;padding:0;min-height:0;color:var(--save)">${esc(lab.name)}</a>${u.labStatus === 'pending' ? ' (request pending)' : ''}` : ''}</span>${lab ? '' : '<a href="account.html#lab">Set up your lab</a>'}<button type="button" id="logout">Log out</button>`;
    document.getElementById('logout').onclick = () => { TSIAuth.logOut(); location.reload(); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
})();
