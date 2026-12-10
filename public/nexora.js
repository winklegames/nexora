/* Nexora — browser shell around the Rammerhead proxy.
 * Every proxied page lives in an iframe on this origin, so the shell can read its URL/title,
 * catch new-window requests (links, forms, window.open) and keep them as tabs. */
(function () {
    'use strict';

    /* ================= helpers ================= */
    const $ = (s, r) => (r || document).querySelector(s);
    const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
    const NS = 'http://www.w3.org/2000/svg';

    function append(el, kids) {
        for (const k of kids.flat(Infinity)) {
            if (k == null || k === false) continue;
            el.append(k.nodeType ? k : document.createTextNode(String(k)));
        }
    }
    function h(tag, props) {
        const el = document.createElement(tag);
        for (const k in props || {}) {
            const v = props[k];
            if (v == null || v === false) continue;
            if (k === 'class') el.className = v;
            else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
            else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
            else el.setAttribute(k, v === true ? '' : v);
        }
        append(el, Array.prototype.slice.call(arguments, 2));
        return el;
    }

    const ICONS = {
        'arrow-left': ['M19 12H5', 'm12 19-7-7 7-7'],
        'arrow-right': ['M5 12h14', 'm12 5 7 7-7 7'],
        'rotate-cw': ['M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8', 'M21 3v5h-5'],
        'rotate-ccw': ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'],
        house: ['M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8', 'M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
        copy: ['r:8,8,14,14,2', 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'],
        wifi: ['M12 20h.01', 'M2 8.82a15 15 0 0 1 20 0', 'M5 12.859a10 10 0 0 1 14 0', 'M8.5 16.429a5 5 0 0 1 7 0'],
        code: ['m18 16 4-4-4-4', 'm6 8-4 4 4 4', 'm14.5 4-5 16'],
        ellipsis: ['f:12,12,1', 'f:19,12,1', 'f:5,12,1'],
        x: ['M18 6 6 18', 'm6 6 12 12'],
        plus: ['M5 12h14', 'M12 5v14'],
        lock: ['r:3,11,18,11,2', 'M7 11V7a5 5 0 0 1 10 0v4'],
        unlock: ['r:3,11,18,11,2', 'M7 11V7a5 5 0 0 1 9.9-1'],
        globe: ['c:12,12,10', 'M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20', 'M2 12h20'],
        layers: ['m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z', 'M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12', 'M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17'],
        history: ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5', 'M12 7v5l4 2'],
        download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'm7 10 5 5 5-5', 'M12 15V3'],
        inspect: ['M3 7V5a2 2 0 0 1 2-2h2', 'M17 3h2a2 2 0 0 1 2 2v2', 'M21 17v2a2 2 0 0 1-2 2h-2', 'M7 21H5a2 2 0 0 1-2-2v-2', 'c:12,12,3', 'm16 16-1.9-1.9'],
        sun: ['c:12,12,4', 'M12 2v2', 'M12 20v2', 'm4.93 4.93 1.41 1.41', 'm17.66 17.66 1.41 1.41', 'M2 12h2', 'M20 12h2', 'm6.34 17.66-1.41 1.41', 'm19.07 4.93-1.41 1.41'],
        moon: ['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z'],
        settings: ['M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z', 'c:12,12,3'],
        info: ['c:12,12,10', 'M12 16v-4', 'M12 8h.01'],
        'eye-off': ['M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49', 'M14.084 14.158a3 3 0 0 1-4.242-4.242', 'M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143', 'm2 2 20 20'],
        search: ['c:11,11,8', 'm21 21-4.3-4.3'],
        trash: ['M3 6h18', 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6', 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2', 'M10 11v6', 'M14 11v6'],
        check: ['M20 6 9 17l-5-5'],
        pulse: ['M22 12h-4l-3 9L9 3l-3 9H2']
    };
    function icon(name, size) {
        size = size || 18;
        const svg = document.createElementNS(NS, 'svg');
        const set = (el, o) => { for (const k in o) el.setAttribute(k, o[k]); return el; };
        set(svg, { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
        for (const d of ICONS[name] || ICONS.globe) {
            let el;
            if (d.indexOf('c:') === 0) { const p = d.slice(2).split(','); el = set(document.createElementNS(NS, 'circle'), { cx: p[0], cy: p[1], r: p[2] }); }
            else if (d.indexOf('f:') === 0) { const p = d.slice(2).split(','); el = set(document.createElementNS(NS, 'circle'), { cx: p[0], cy: p[1], r: p[2], fill: 'currentColor' }); }
            else if (d.indexOf('r:') === 0) { const p = d.slice(2).split(','); el = set(document.createElementNS(NS, 'rect'), { x: p[0], y: p[1], width: p[2], height: p[3], rx: p[4] }); }
            else el = set(document.createElementNS(NS, 'path'), { d: d });
            svg.appendChild(el);
        }
        return svg;
    }
    function logo(size) {
        size = size || 28;
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('width', size); svg.setAttribute('height', size);
        svg.innerHTML = '<rect width="32" height="32" rx="8" fill="#f4f4f4"/><path d="M9 23V9l14 14V9" fill="none" stroke="#111" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="25" cy="7" r="2.6" style="fill:var(--accent)"/>';
        return svg;
    }

    const store = {
        get(k, d) { try { const v = localStorage.getItem('nexora.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
        set(k, v) { try { localStorage.setItem('nexora.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } },
        del(k) { try { localStorage.removeItem('nexora.' + k); } catch (e) { /* storage blocked */ } }
    };

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const ago = (t) => {
        const s = Math.max(0, (Date.now() - t) / 1000);
        if (s < 60) return 'just now';
        if (s < 3600) return Math.floor(s / 60) + 'm ago';
        if (s < 86400) return Math.floor(s / 3600) + 'h ago';
        return Math.floor(s / 86400) + 'd ago';
    };
    function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ''); } catch (e) { return u || ''; } }
    function originOf(u) { try { return new URL(u).origin; } catch (e) { return ''; } }
    function clip(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

    /* ================= settings ================= */
    const ACCENTS = { orange: '#e8682a', blue: '#4f7df3', green: '#3fb27f', yellow: '#e9a63b', red: '#e5484d', gray: '#9b9b9b' };
    const ENGINES = {
        brave: { name: 'Brave', url: 'https://search.brave.com/search?q=' },
        duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
        google: { name: 'Google', url: 'https://www.google.com/search?q=' },
        bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' }
    };
    const DEFAULTS = {
        theme: 'dark', accent: 'orange', animations: true, density: 'comfortable',
        search: 'brave', homepage: 'nexora://home', linkMode: 'tab', popupBlock: false, restore: true,
        saveHistory: true, shuffle: true, httpProxy: '', devButton: true
    };
    const settings = Object.assign({}, DEFAULTS, store.get('settings', {}));
    const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function applySettings() {
        const root = document.documentElement;
        const dark = settings.theme === 'dark' || (settings.theme === 'system' && (!mq || mq.matches));
        root.dataset.theme = dark ? 'dark' : 'light';
        root.style.setProperty('--accent', ACCENTS[settings.accent] || ACCENTS.orange);
        root.dataset.anim = settings.animations ? 'on' : 'off';
        root.dataset.density = settings.density;
        const meta = $('meta[name=theme-color]');
        if (meta) meta.content = dark ? '#0a0a0a' : '#fafafa';
        const dev = $('#devbtn'); if (dev) dev.hidden = !settings.devButton;
    }
    function setSetting(k, v) {
        settings[k] = v;
        store.set('settings', settings);
        applySettings();
        if (k === 'theme') syncMenuTheme();
    }
    if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (settings.theme === 'system') applySettings(); });

    /* ================= server + sessions ================= */
    const state = {
        pwd: store.get('pwd', ''), needPwd: false, sid: null, psid: null, dicts: {}, cacheTag: null,
        tabs: [], activeId: null, net: { state: 'ok', ms: 0, at: 0 }, devOpen: false, devTab: 'console', booted: false
    };

    async function call(path, params) {
        const u = new URL(path, location.origin);
        for (const k in params || {}) if (params[k] != null) u.searchParams.set(k, params[k]);
        if (state.pwd) u.searchParams.set('pwd', state.pwd);
        const t0 = performance.now();
        const r = await fetch(u.pathname + u.search, { cache: 'no-store' });
        const text = await r.text();
        return { ok: r.ok, status: r.status, text: text, ms: performance.now() - t0, headers: r.headers };
    }
    async function newSession() {
        const r = await call('/newsession');
        if (!r.ok) throw Object.assign(new Error('newsession failed (' + r.status + ')'), { status: r.status });
        return r.text.trim();
    }
    async function configureSession(sid) {
        const p = { id: sid, enableShuffling: settings.shuffle ? '1' : '0' };
        if (settings.httpProxy) p.httpProxy = settings.httpProxy;
        const r = await call('/editsession', p);
        if (!r.ok || r.text !== 'Success') throw Object.assign(new Error('editsession failed (' + r.status + ')'), { status: r.status });
        const d = await call('/api/dictionary', { id: sid });
        let dict = null;
        try { dict = JSON.parse(d.text); } catch (e) { dict = null; }
        state.dicts[sid] = typeof dict === 'string' && dict ? dict : null;
        const tag = d.headers.get('x-cache-tag');
        if (tag) state.cacheTag = tag;
    }
    async function ensureMain() {
        const np = await call('/needpassword');
        state.needPwd = np.text === 'true';
        let err = '';
        for (;;) {
            if (state.needPwd && !state.pwd) state.pwd = await askPassword(err);
            try {
                let sid = store.get('session', null);
                if (sid) {
                    const ex = await call('/sessionexists', { id: sid });
                    if (ex.text !== 'exists') sid = null;
                }
                if (!sid) sid = await newSession();
                await configureSession(sid);
                store.set('session', sid);
                state.sid = sid;
                if (state.needPwd) store.set('pwd', state.pwd);
                return;
            } catch (e) {
                if (state.needPwd && (e.status === 403 || e.status === 401)) {
                    state.pwd = ''; store.del('pwd'); err = 'That password was not accepted.';
                } else throw e;
            }
        }
    }
    async function ensurePrivate() {
        if (state.psid) return state.psid;
        const sid = await newSession();
        await configureSession(sid);
        state.psid = sid;
        return sid;
    }
    function maybeEndPrivate() {
        if (state.psid && !state.tabs.some((t) => t.private)) {
            const sid = state.psid;
            state.psid = null;
            call('/deletesession', { id: sid }).catch(() => {});
        }
    }
    async function resetMainSession() {
        const old = state.sid;
        const sid = await newSession();
        await configureSession(sid);
        state.sid = sid; store.set('session', sid);
        if (old) call('/deletesession', { id: old }).catch(() => {});
        for (const t of state.tabs) if (!t.private) { t.sid = sid; if (t.frame && !isInternal(curUrl(t))) { t.frameUrl = null; present(t, { force: true }); } }
        return sid;
    }

    /* ---- url shuffling (same algorithm as the server) ---- */
    const BASE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz~-';
    const IND = '_rhs';
    const mod = (n, m) => ((n % m) + m) % m;
    function shuffle(dict, str) {
        if (str.indexOf(IND) === 0) return str;
        let out = '';
        for (let i = 0; i < str.length; i++) {
            const c = str.charAt(i), idx = BASE.indexOf(c);
            if (c === '%' && str.length - i >= 3) { out += c; out += str.charAt(++i); out += str.charAt(++i); }
            else if (idx === -1) out += c;
            else out += dict.charAt(mod(idx + i, BASE.length));
        }
        return IND + out;
    }
    function unshuffle(dict, str) {
        if (str.indexOf(IND) !== 0) return str;
        str = str.slice(IND.length);
        let out = '';
        for (let i = 0; i < str.length; i++) {
            const c = str.charAt(i), idx = dict.indexOf(c);
            if (c === '%' && str.length - i >= 3) { out += c; out += str.charAt(++i); out += str.charAt(++i); }
            else if (idx === -1) out += c;
            else out += BASE.charAt(mod(idx - i, BASE.length));
        }
        return out;
    }
    const stripTag = (u) => u.replace(/!v[0-9a-f]{6}(?=[?#]|$)/, '');

    function proxyUrl(dest, sid) {
        const d = state.dicts[sid];
        return '/' + sid + '/' + (d ? shuffle(d, dest) : dest);
    }
    // proxied location -> { sid, dest } or null when it isn't one of ours
    function fromProxy(href) {
        if (typeof href !== 'string' || href.indexOf(location.origin + '/') !== 0) return null;
        const m = /^\/([0-9a-f]{32})\/([^]+)$/i.exec(href.slice(location.origin.length));
        if (!m) return null;
        let rest = stripTag(m[2]);
        const d = state.dicts[m[1]];
        if (d && rest.indexOf(IND) === 0) rest = stripTag(unshuffle(d, rest));
        if (!/^[a-z][a-z0-9+.-]*:/i.test(rest)) return null;
        return { sid: m[1], dest: rest };
    }

    /* ================= url input ================= */
    const isInternal = (u) => /^nexora:\/\//i.test(u || '');
    const pageName = (u) => (u || '').replace(/^nexora:\/\//i, '').split(/[/?#]/)[0].toLowerCase();
    function searchUrl(q) { return (ENGINES[settings.search] || ENGINES.brave).url + encodeURIComponent(q); }
    function resolveInput(raw) {
        const s = (raw || '').trim();
        if (!s) return null;
        if (/^nexora:\/\//i.test(s)) return 'nexora://' + pageName(s);
        if (/^about:blank$/i.test(s)) return 'about:blank';
        if (/^https?:\/\//i.test(s)) { try { return new URL(s).href; } catch (e) { return searchUrl(s); } }
        if (!/\s/.test(s)) {
            const hostish = /^localhost(:\d+)?([/?#]|$)/i.test(s) || /^\d{1,3}(\.\d{1,3}){3}(:\d+)?([/?#]|$)/.test(s);
            const domain = /^[^\s/?#:@]+\.[^\s/?#:@.]{2,}(:\d+)?([/?#].*)?$/.test(s);
            if (hostish || domain) { try { return new URL((hostish ? 'http://' : 'https://') + s).href; } catch (e) { /* fall through to search */ } }
        }
        return searchUrl(s);
    }
    const homeUrl = () => resolveInput(settings.homepage) || 'nexora://home';

    /* ================= toasts + dialogs ================= */
    const layer = () => $('#layer');
    function toast(msg, action) {
        $$('.toast').forEach((t) => t.remove());
        const t = h('div', { class: 'toast', role: 'status' }, h('span', null, msg));
        if (action) t.append(h('button', { class: 'btn', onclick: () => { t.remove(); action.fn(); } }, action.label));
        layer().append(t);
        setTimeout(() => t.remove(), action ? 9000 : 3200);
    }
    function dialog(build) {
        return new Promise((resolve) => {
            const scrim = h('div', { class: 'scrim dim' });
            const done = (v) => { scrim.remove(); resolve(v); };
            const box = build(done);
            scrim.append(box);
            layer().append(scrim);
            const inp = $('input', box); if (inp) setTimeout(() => inp.focus(), 30);
        });
    }
    function confirmDialog(title, text, okLabel, danger) {
        return dialog((done) => h('div', { class: 'modal', role: 'dialog' },
            h('h3', null, title), h('p', null, text),
            h('div', { class: 'actions' },
                h('button', { class: 'btn', onclick: () => done(false) }, 'Cancel'),
                h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick: () => done(true) }, okLabel || 'OK'))));
    }
    function askPassword(err) {
        return dialog((done) => {
            const input = h('input', { type: 'password', placeholder: 'Password', autocomplete: 'current-password' });
            const go = () => { if (input.value) done(input.value); };
            input.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
            return h('div', { class: 'modal unlock' },
                h('div', { class: 'logo' }, logo(44)),
                h('h3', null, 'Unlock Nexora'),
                h('p', null, 'This server asks for a password before it creates a browsing session.'),
                input, h('div', { class: 'err' }, err || ''),
                h('div', { class: 'actions' }, h('button', { class: 'btn primary', onclick: go }, 'Continue')));
        });
    }

    /* ================= history + downloads ================= */
    let historyList = store.get('history', []);
    let downloads = store.get('downloads', []);
    function saveHistoryList() { store.set('history', historyList.slice(0, 600)); }
    function recordVisit(tab, url, title) {
        if (tab.private || !settings.saveHistory || !/^https?:/i.test(url)) return;
        const top = historyList[0];
        if (top && top.url === url) { if (title) top.title = title; top.t = Date.now(); }
        else historyList.unshift({ url: url, title: title || hostOf(url), t: Date.now() });
        if (historyList.length > 600) historyList.length = 600;
        saveHistoryList();
    }
    function logDownload(name, url) {
        downloads.unshift({ name: name || 'download', url: url, t: Date.now() });
        downloads.length = Math.min(downloads.length, 100);
        store.set('downloads', downloads);
    }

    /* ================= tabs ================= */
    let uid = 0;
    const KEYWORDS = new Set(['_self', '_top', '_parent', '_blank']);
    const byId = (id) => state.tabs.find((t) => t.id === id);
    const activeTab = () => byId(state.activeId);
    const curUrl = (t) => (t.hist[t.i] ? t.hist[t.i].url : '');
    const INTERNAL = {
        home: { title: 'New Tab', icon: 'house' }, settings: { title: 'Settings', icon: 'settings' },
        history: { title: 'History', icon: 'history' }, downloads: { title: 'Downloads', icon: 'download' },
        tabs: { title: 'Tabs', icon: 'layers' }, about: { title: 'About Nexora', icon: 'info' },
        diagnostics: { title: 'Diagnostics', icon: 'inspect' }
    };

    function createTab(o) {
        o = o || {};
        const tab = {
            id: ++uid, sid: o.sid || state.sid, private: !!o.private, hist: [], i: -1,
            title: '', favicon: null, faviconSrc: null, loading: false, frame: null, frameUrl: null,
            doc: null, docStart: 0, awaitDoc: false, awaitSince: 0, scriptOpened: !!o.scriptOpened,
            opener: o.opener || null, logs: [], seen: new WeakSet(), hooks: new WeakMap(), mainWin: null,
            name: 'nxf' + uid, histDoc: null, lazy: false, pollN: 0, flagged: null
        };
        tab.pane = h('div', { class: 'pane', 'data-id': tab.id }, h('div', { class: 'internal' }));
        tab.el = buildTabEl(tab);
        let at = state.tabs.length;
        if (o.opener && state.tabs.indexOf(o.opener) >= 0) {
            at = state.tabs.indexOf(o.opener) + 1;
            while (at < state.tabs.length && state.tabs[at].opener === o.opener) at++;
        }
        state.tabs.splice(at, 0, tab);
        const strip = $('#tabs');
        strip.insertBefore(tab.el, strip.children[at] || null);
        $('#viewport').append(tab.pane);
        const url = o.url || homeUrl();
        if (o.lazy && !isInternal(url)) {
            tab.hist.push({ url: url }); tab.i = 0; tab.lazy = true; tab.title = o.title || '';
            syncTab(tab);
        } else navTo(tab, url);
        if (o.active !== false) activate(tab.id);
        scheduleSave();
        return tab;
    }

    function buildTabEl(tab) {
        const el = h('div', {
            class: 'tab enter' + (tab.private ? ' priv' : ''), role: 'tab',
            onclick: () => activate(tab.id),
            onauxclick: (ev) => { if (ev.button === 1) { ev.preventDefault(); closeTab(tab); } }
        },
            h('span', { class: 'tab-ico' }),
            h('span', { class: 'tab-title' }, 'New Tab'),
            h('button', { class: 'tab-close', title: 'Close tab', 'aria-label': 'Close tab', onclick: (ev) => { ev.stopPropagation(); closeTab(tab); } }, icon('x', 15)));
        setTimeout(() => el.classList.remove('enter'), 400);
        return el;
    }

    function navTo(tab, url, o) {
        o = o || {};
        if (!url) return;
        const cur = tab.hist[tab.i];
        if (o.replace && cur) cur.url = url;
        else {
            tab.hist.splice(tab.i + 1);
            tab.hist.push({ url: url });
            if (tab.hist.length > 100) tab.hist.shift();
            tab.i = tab.hist.length - 1;
        }
        tab.lazy = false;
        tab.title = '';
        present(tab, { force: true });
    }
    function go(tab, d) {
        const j = tab.i + d;
        if (j < 0 || j >= tab.hist.length) return;
        tab.i = j;
        tab.lazy = false;
        tab.title = '';
        present(tab, { replaceLoad: true });
    }
    function present(tab, o) {
        o = o || {};
        const e = tab.hist[tab.i];
        if (!e) return;
        if (isInternal(e.url)) {
            tab.pane.dataset.mode = 'internal';
            tab.loading = false; tab.faviconSrc = null;
            renderInternal(tab, e.url);
        } else {
            ensureFrame(tab);
            tab.pane.dataset.mode = 'web';
            if (o.force || tab.frameUrl !== e.url) loadFrame(tab, e.url, o.replaceLoad);
        }
        syncTab(tab);
        if (tab.id === state.activeId) { syncChrome(); refreshDev(); }
        scheduleSave();
    }
    function ensureFrame(tab) {
        if (tab.frame) return;
        const f = h('iframe', {
            class: 'page', name: tab.name, title: 'page',
            allow: 'autoplay; fullscreen; clipboard-read; clipboard-write; encrypted-media; picture-in-picture; geolocation; microphone; camera'
        });
        f.setAttribute('allowfullscreen', '');
        tab.frame = f;
        tab.pane.append(f);
    }
    function loadFrame(tab, dest, replace) {
        tab.frameUrl = dest;
        if (dest === 'about:blank') { tab.awaitDoc = false; tab.loading = false; return; }
        tab.awaitDoc = true; tab.awaitSince = Date.now(); tab.loading = true;
        const src = proxyUrl(dest, tab.sid);
        if (replace) {
            try { tab.frame.contentWindow.location.replace(src); return; } catch (e) { /* fall back to src */ }
        }
        tab.frame.src = src;
    }

    function activate(id) {
        const tab = byId(id);
        if (!tab) return;
        state.activeId = id;
        for (const t of state.tabs) {
            t.pane.classList.toggle('active', t === tab);
            t.el.classList.toggle('active', t === tab);
            t.el.setAttribute('aria-selected', t === tab ? 'true' : 'false');
        }
        if (tab.lazy) { tab.lazy = false; present(tab, { force: true }); }
        try { tab.el.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) { /* old browsers */ }
        closeMenus();
        syncChrome();
        refreshDev();
        scheduleSave();
    }
    function closeTab(tab) {
        const idx = state.tabs.indexOf(tab);
        if (idx < 0) return;
        const wasActive = tab.id === state.activeId;
        state.tabs.splice(idx, 1);
        try { if (tab.frame) tab.frame.src = 'about:blank'; } catch (e) { /* ignore */ }
        tab.el.remove(); tab.pane.remove();
        for (const t of state.tabs) if (t.opener === tab) t.opener = null;
        if (!state.tabs.length) { createTab({ url: homeUrl() }); maybeEndPrivate(); return; }
        if (wasActive) {
            const next = (tab.opener && state.tabs.indexOf(tab.opener) >= 0) ? tab.opener : (state.tabs[idx] || state.tabs[idx - 1]);
            activate(next.id);
        }
        maybeEndPrivate();
        scheduleSave();
    }
    function openPage(name) {
        const url = 'nexora://' + name;
        const ex = state.tabs.find((t) => curUrl(t) === url);
        if (ex) activate(ex.id);
        else {
            const t = activeTab();
            if (t && !t.private && curUrl(t) === 'nexora://home' && t.hist.length === 1) navTo(t, url);
            else createTab({ url: url, opener: t, sid: t ? t.sid : state.sid, private: t ? t.private : false });
        }
    }
    async function newPrivate() {
        try {
            const sid = await ensurePrivate();
            createTab({ url: 'nexora://home', sid: sid, private: true });
        } catch (e) { toast('Could not start a private session: ' + e.message); }
    }

    /* ---- per-tab sync ---- */
    function tabIcon(tab) {
        const url = curUrl(tab);
        if (tab.loading && !isInternal(url)) return h('i', { class: 'spin' });
        if (isInternal(url)) return icon(tab.private && pageName(url) === 'home' ? 'eye-off' : (INTERNAL[pageName(url)] || INTERNAL.home).icon, 17);
        if (tab.faviconSrc) {
            const img = h('img', { alt: '', src: tab.faviconSrc, referrerpolicy: 'no-referrer' });
            img.addEventListener('error', () => { tab.faviconSrc = null; syncTab(tab); });
            return img;
        }
        return icon(tab.private ? 'eye-off' : 'globe', 17);
    }
    function tabTitle(tab) {
        const url = curUrl(tab);
        if (isInternal(url)) return (INTERNAL[pageName(url)] || { title: 'Nexora' }).title;
        return tab.title || (url === 'about:blank' ? 'New Tab' : hostOf(url));
    }
    function syncTab(tab) {
        const title = tabTitle(tab);
        const ico = $('.tab-ico', tab.el);
        const sig = (tab.loading ? 'L' : '') + (tab.faviconSrc || '') + curUrl(tab) + tab.private;
        if (tab._sig !== sig) { tab._sig = sig; ico.replaceChildren(tabIcon(tab)); }
        const t = $('.tab-title', tab.el);
        if (t.textContent !== title) t.textContent = title;
        tab.el.title = title + (isInternal(curUrl(tab)) ? '' : '\n' + curUrl(tab));
        if (tab.id === state.activeId) document.title = title + ' — Nexora';
    }
    function displayUrl(url) {
        if (isInternal(url) || url === 'about:blank') return url;
        try { const u = new URL(url); return u.host + (u.pathname === '/' && !u.search && !u.hash ? '' : u.pathname) + u.search + u.hash; } catch (e) { return url; }
    }
    function syncChrome() {
        const tab = activeTab();
        if (!tab) return;
        const url = curUrl(tab);
        const addr = $('#address');
        if (document.activeElement !== addr) addr.value = isInternal(url) && pageName(url) === 'home' && tab.hist.length === 1 ? '' : displayUrl(url);
        const si = $('#siteicon');
        si.className = '';
        let ic;
        if (isInternal(url)) ic = icon((INTERNAL[pageName(url)] || INTERNAL.home).icon, 17);
        else if (/^https:/i.test(url)) { ic = icon('lock', 16); si.className = 'muted'; }
        else if (/^http:/i.test(url)) { ic = icon('unlock', 16); si.className = 'muted'; si.title = 'Not secure'; }
        else { ic = icon('globe', 16); si.className = 'muted'; }
        si.replaceChildren(ic);
        $('#back').disabled = tab.i <= 0;
        $('#forward').disabled = tab.i >= tab.hist.length - 1;
        const rl = $('#reload');
        const want = tab.loading ? 'x' : 'rotate-cw';
        if (rl.dataset.ic !== want) { rl.dataset.ic = want; rl.replaceChildren(icon(want, 18)); rl.title = tab.loading ? 'Stop' : 'Reload (Alt+R)'; }
        $('#progress').classList.toggle('on', !!tab.loading && !isInternal(url));
        $('#devbtn').classList.toggle('on', state.devOpen);
        syncTab(tab);
    }

    /* ---- polling: the heart of "tabs stay in the browser" ---- */
    function pollTab(tab, background) {
        const f = tab.frame;
        if (!f || tab.pane.dataset.mode !== 'web') return;
        let w, doc, href;
        try { w = f.contentWindow; doc = w && w.document; href = w && w.location.href; } catch (e) { return; }
        if (!doc) return;

        if (tab.awaitDoc && Date.now() - tab.awaitSince > 30000) {
            // the navigation never produced a page (a download, or it hung): keep what the frame still shows
            tab.awaitDoc = false; tab.loading = false;
            const p0 = fromProxy(href);
            if (p0) { tab.frameUrl = p0.dest; const e = tab.hist[tab.i]; if (e) e.url = p0.dest; }
            syncTab(tab); if (!background) syncChrome();
            return;
        }
        let wasAwaiting = false, newDoc = false;
        if (doc !== tab.doc) {
            // the initial about:blank before a navigation commits is not the page yet
            if (href === 'about:blank' && tab.awaitDoc) return;
            newDoc = true; wasAwaiting = tab.awaitDoc;
            tab.doc = doc; tab.docStart = Date.now(); tab.awaitDoc = false;
            tab.titleSeen = null; tab.faviconKey = null; tab.flagged = null;
        }
        if (tab.awaitDoc && !newDoc) return; // still showing the old page while the new one loads
        tab.mainWin = w;
        installAll(tab, w, 0);

        let changed = false;
        const p = fromProxy(href);
        if (p && p.dest !== tab.frameUrl) { onUrlChange(tab, p.dest, newDoc, wasAwaiting); changed = true; }

        const rs = doc.readyState;
        const loading = tab.frameUrl === 'about:blank' ? false : rs !== 'complete';
        if (loading !== tab.loading) { tab.loading = loading; changed = true; }

        let title = '';
        try { title = (doc.title || '').trim(); } catch (e) { /* ignore */ }
        if (title !== tab.titleSeen) { tab.titleSeen = title; tab.title = title; changed = true; if (tab.histDoc === doc) recordVisit(tab, tab.frameUrl, title); }

        if (rs !== 'loading') {
            let key = '';
            try {
                const link = doc.querySelector('link[rel~="icon" i]') || doc.querySelector('link[rel="shortcut icon" i]');
                key = link ? link.href : (tab.frameUrl && /^https?:/i.test(tab.frameUrl) ? originOf(tab.frameUrl) + '/favicon.ico' : '');
            } catch (e) { key = ''; }
            if (key !== tab.faviconKey) {
                tab.faviconKey = key;
                tab.faviconSrc = key && /^https?:/i.test(key) ? proxyUrl(key, tab.sid) : null;
                changed = true;
            }
        }
        if (rs === 'complete' && tab.histDoc !== doc) {
            tab.histDoc = doc;
            recordVisit(tab, tab.frameUrl, title);
            checkServerNotice(tab, doc);
        }
        if (changed) { syncTab(tab); if (!background) syncChrome(); scheduleSave(); }
    }
    function onUrlChange(tab, dest, newDoc, wasAwaiting) {
        tab.frameUrl = dest;
        const e = tab.hist[tab.i];
        let replace;
        if (wasAwaiting) replace = true;                                   // a redirect of a navigation we started
        else if (e && e.url === 'about:blank') replace = true;             // a script-opened blank tab got its page
        else if (newDoc) replace = false;                                  // a link/form/location change inside the page
        else replace = tab.loading || Date.now() - tab.docStart < 1200;    // pushState/replaceState: early ones are rewrites
        if (e && !isInternal(e.url) && replace) e.url = dest;
        else {
            tab.hist.splice(tab.i + 1);
            tab.hist.push({ url: dest });
            if (tab.hist.length > 100) tab.hist.shift();
            tab.i = tab.hist.length - 1;
        }
    }
    function checkServerNotice(tab, doc) {
        try {
            const b = doc.body;
            const txt = b && b.children.length <= 1 ? (b.textContent || '').trim() : '';
            if (/^Sessions must come from the same IP/.test(txt) && tab.flagged !== doc) {
                tab.flagged = doc;
                toast('This session belongs to a different network.', { label: 'Start a new session', fn: () => resetMainSession().then(() => toast('New session started')).catch((e) => toast(e.message)) });
            }
        } catch (e) { /* ignore */ }
    }

    /* ---- hooks inside the proxied pages ---- */
    function installAll(tab, w, depth) {
        install(tab, w);
        if (depth >= 2) return;
        let n = 0;
        try { n = w.frames.length; } catch (e) { n = 0; }
        for (let i = 0; i < n; i++) {
            try { const sw = w.frames[i]; if (sw && sw.document) installAll(tab, sw, depth + 1); } catch (e) { /* cross-origin frame */ }
        }
    }
    function install(tab, w) {
        let doc;
        try { doc = w.document; } catch (e) { return; }
        if (!doc) return;
        if (!tab.seen.has(doc)) {
            tab.seen.add(doc);
            const on = (t, fn) => doc.addEventListener(t, fn, true);
            on('click', (e) => onLinkClick(tab, w, e));
            on('auxclick', (e) => onLinkClick(tab, w, e));
            on('submit', (e) => onFormSubmit(tab, w, e));
            on('keydown', (e) => shortcut(e));
            on('pointerdown', () => closeMenus());
            patchConsole(tab, w);
        }
        let hk = tab.hooks.get(w);
        if (!hk) { hk = makeHooks(tab, w); tab.hooks.set(w, hk); }
        // hammerhead installs its own window.open during page start-up, so keep ours on top
        try { if (w.open !== hk.open) w.open = hk.open; } catch (e) { /* ignore */ }
        try { if (tab.scriptOpened && w.close !== hk.close) w.close = hk.close; } catch (e) { /* ignore */ }
    }
    function baseOf(tab, w) {
        try { const p = fromProxy(w.location.href); if (p) return p.dest; } catch (e) { /* ignore */ }
        return tab.frameUrl || 'about:blank';
    }
    function destOf(tab, w, href) {
        if (!href) return null;
        const p = fromProxy(href);
        if (p) return p.dest;
        try { return new URL(href, baseOf(tab, w)).href; } catch (e) { return null; }
    }
    function hasNamedFrame(w, name) {
        try { if (w.name === name) return true; return !!w.frames[name]; } catch (e) { return false; }
    }
    function openFrom(tab, dest, mode) {
        if (mode === 'same') navTo(tab, dest);
        else createTab({ url: dest, opener: tab, sid: tab.sid, private: tab.private, active: mode !== 'bg' });
    }
    function onLinkClick(tab, w, e) {
        if (e.type === 'auxclick' ? e.button !== 1 : e.button !== 0) return;
        const t = e.target;
        if (e.type === 'click' && t && t.closest) {
            const sb = t.closest('button, input');
            const ty = sb && (sb.getAttribute('type') || (sb.tagName === 'BUTTON' ? 'submit' : '')).toLowerCase();
            if (sb && sb.form && (ty === 'submit' || ty === 'image') && redirectForm(tab, w, sb.form, sb, e)) return;
        }
        const a = t && t.closest ? t.closest('a[href], area[href]') : null;
        if (!a) return;
        const dest = destOf(tab, w, a.href);
        if (!dest) return;
        if (a.hasAttribute('download')) { logDownload(a.getAttribute('download') || dest.split('/').pop().split('?')[0], dest); return; }
        if (!/^https?:/i.test(dest)) return;
        let target = (a.getAttribute('target') || '').trim().toLowerCase();
        if (!target) { try { const b = w.document.querySelector('base[target]'); if (b) target = (b.getAttribute('target') || '').trim().toLowerCase(); } catch (er) { /* ignore */ } }
        let mode = null;
        if (e.type === 'auxclick' || e.ctrlKey || e.metaKey) mode = 'bg';
        else if (e.shiftKey) mode = 'fg';
        else if (target === '_blank' || (target && !KEYWORDS.has(target) && !hasNamedFrame(w, target))) mode = settings.linkMode === 'same' ? 'same' : 'fg';
        else if (target === '_top' || (target === '_parent' && w === tab.mainWin)) mode = 'same';
        if (!mode) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        openFrom(tab, dest, mode);
    }
    // forms that want another window are pointed at a tab's frame instead
    const nativeSet = Element.prototype.setAttribute, nativeGet = Element.prototype.getAttribute, nativeHas = Element.prototype.hasAttribute, nativeRemove = Element.prototype.removeAttribute;
    function onFormSubmit(tab, w, e) {
        const form = e.target;
        if (!form || form.tagName !== 'FORM') return;
        redirectForm(tab, w, form, e.submitter, e);
    }
    // returns true when the submission was taken over
    function redirectForm(tab, w, form, submitter, e) {
        if (form.checkValidity && !form.checkValidity()) return false;
        const sub = submitter && nativeHas.call(submitter, 'formtarget') ? submitter : null;
        const el = sub || form, attr = sub ? 'formtarget' : 'target';
        let t = (nativeHas.call(el, attr) ? nativeGet.call(el, attr) : (form.getAttribute('target') || '')).trim().toLowerCase();
        if (!t) { try { const b = w.document.querySelector('base[target]'); if (b) t = (b.getAttribute('target') || '').trim().toLowerCase(); } catch (er) { /* ignore */ } }
        let targetName = null;
        if (t === '_blank' || (t && !KEYWORDS.has(t) && !hasNamedFrame(w, t))) {
            if (settings.linkMode === 'same') targetName = tab.name;
            else { const nt = createTab({ url: 'about:blank', opener: tab, sid: tab.sid, private: tab.private, active: true }); targetName = nt.name; }
        } else if (t === '_top' || (t === '_parent' && w === tab.mainWin)) targetName = tab.name;
        if (!targetName) return false;
        // hammerhead re-targets forms itself, so submit an equivalent form from the shell into the tab's frame
        e.preventDefault();
        e.stopImmediatePropagation();
        try {
            const action = nativeHas.call(form, 'action') ? nativeGet.call(form, 'action') : '';
            const sf = document.createElement('form');
            sf.method = (nativeGet.call(form, 'method') || 'get').toLowerCase() === 'post' ? 'post' : 'get';
            sf.action = action || form.ownerDocument.location.href;
            sf.target = targetName;
            sf.hidden = true;
            const enc = nativeGet.call(form, 'enctype');
            if (enc && sf.method === 'post') sf.enctype = enc;
            const fd = new w.FormData(form);
            if (submitter && submitter.name) fd.append(submitter.name, submitter.value || '');
            fd.forEach((v, k) => {
                const inp = document.createElement('input');
                inp.type = 'hidden'; inp.name = k; inp.value = typeof v === 'string' ? v : (v && v.name) || '';
                sf.append(inp);
            });
            document.body.append(sf);
            sf.submit();
            sf.remove();
        } catch (er) { toast('Could not submit that form in a new tab'); }
        return true;
    }
    function makeHooks(tab, w) {
        const open = function (url, target) {
            try {
                const t = String(target == null || target === '' ? '_blank' : target).toLowerCase();
                let dest = null;
                if (url != null && String(url) !== '' && String(url) !== 'about:blank') {
                    dest = destOf(tab, w, String(url));
                    if (!dest || !/^https?:/i.test(dest)) return null;
                }
                if (settings.popupBlock && !(w.navigator.userActivation && w.navigator.userActivation.isActive)) { toast('Blocked a pop-up'); return null; }
                if (t === '_self' || t === '_top' || (t === '_parent' && w === tab.mainWin)) { if (dest) navTo(tab, dest); return w; }
                if (t !== '_blank' && t !== '_parent' && hasNamedFrame(w, t)) {
                    const fw = w.frames[t];
                    if (fw && dest) fw.location.replace(proxyUrl(dest, tab.sid));
                    return fw || w;
                }
                if (settings.linkMode === 'same' && dest) { navTo(tab, dest); return w; }
                const nt = createTab({ url: dest || 'about:blank', opener: tab, sid: tab.sid, private: tab.private, active: true, scriptOpened: true });
                return nt.frame ? nt.frame.contentWindow : null;
            } catch (err) { return null; }
        };
        const close = function () { if (tab.scriptOpened) closeTab(tab); };
        return { open: open, close: close };
    }
    function fmt(v) {
        if (typeof v === 'string') return v;
        if (v instanceof Error) return v.stack || v.message;
        if (v && typeof v === 'object' && typeof v.message === 'string' && typeof v.name === 'string') return v.name + ': ' + v.message;
        try { const s = JSON.stringify(v); return s === undefined ? String(v) : clip(s, 400); } catch (e) { try { return String(v); } catch (er) { return '[object]'; } }
    }
    function pushLog(tab, level, args) {
        const text = Array.prototype.map.call(args, fmt).join(' ');
        tab.logs.push({ level: level, text: clip(text, 1500), t: Date.now() });
        if (tab.logs.length > 400) tab.logs.shift();
        if (state.devOpen && state.devTab === 'console' && tab.id === state.activeId) appendLog(tab.logs[tab.logs.length - 1]);
    }
    function patchConsole(tab, w) {
        try {
            const c = w.console;
            ['log', 'info', 'warn', 'error', 'debug'].forEach((k) => {
                const o = c[k];
                if (typeof o !== 'function') return;
                c[k] = function () { try { pushLog(tab, k, arguments); } catch (e) { /* ignore */ } return o.apply(this, arguments); };
            });
            w.addEventListener('error', (ev) => pushLog(tab, 'error', [(ev.message || 'Error') + (ev.filename ? ' (' + ev.lineno + ')' : '')]));
            w.addEventListener('unhandledrejection', (ev) => pushLog(tab, 'error', ['Unhandled rejection: ' + fmt(ev.reason)]));
        } catch (e) { /* ignore */ }
    }

    let pollCount = 0;
    setInterval(() => {
        pollCount++;
        for (const t of state.tabs) {
            const isActive = t.id === state.activeId;
            if (!isActive && pollCount % 4) continue;
            try { pollTab(t, !isActive); } catch (e) { /* a page mid-navigation can throw */ }
        }
    }, 200);

    /* ---- persistence of open tabs ---- */
    let saveT = 0;
    function scheduleSave() {
        clearTimeout(saveT);
        saveT = setTimeout(saveTabs, 500);
    }
    function saveTabs() {
        if (!state.booted) return;
        const list = state.tabs.filter((t) => !t.private);
        const a = activeTab();
        store.set('tabs', { list: list.map((t) => ({ url: curUrl(t), title: t.title })), active: a && !a.private ? list.indexOf(a) : 0 });
    }

    function settleAwait(tab) {
        tab.awaitDoc = false; tab.loading = false;
        try {
            const p = fromProxy(tab.frame.contentWindow.location.href);
            if (p) { tab.frameUrl = p.dest; const e = tab.hist[tab.i]; if (e) e.url = p.dest; }
        } catch (e) { /* ignore */ }
    }

    /* ================= chrome: toolbar, omnibox, menu ================= */
    function newTab() {
        const t = activeTab();
        createTab({ url: homeUrl(), sid: t && t.private ? t.sid : state.sid, private: !!(t && t.private), opener: t });
    }
    function reloadTab(tab) {
        if (!tab) return;
        const u = curUrl(tab);
        if (isInternal(u)) return rerender(tab);
        if (tab.loading) {
            try { tab.frame.contentWindow.stop(); } catch (e) { /* ignore */ }
            settleAwait(tab); syncChrome();
            return;
        }
        try { tab.frame.contentWindow.location.reload(); } catch (e) { present(tab, { force: true, replaceLoad: true }); }
    }
    function syncMenuTheme() { /* the menu is rebuilt on open */ }

    let menuEl = null, menuScrim = null;
    function closeMenus() {
        if (menuEl) { menuEl.remove(); menuScrim.remove(); menuEl = menuScrim = null; $('#menubtn').classList.remove('open'); }
    }
    function toggleMenu() {
        if (menuEl) return closeMenus();
        hideSuggest();
        const dark = document.documentElement.dataset.theme === 'dark';
        const item = (ic, label, kb, fn) => h('button', { class: 'mi', role: 'menuitem', onclick: () => { closeMenus(); fn(); } },
            icon(ic, 18), h('span', null, label), kb ? h('span', { class: 'kb' }, kb) : null);
        menuScrim = h('div', { class: 'scrim', onpointerdown: closeMenus });
        menuEl = h('div', { class: 'menu', role: 'menu' },
            h('div', { class: 'mlabel' }, 'Session'),
            item('plus', 'New tab', '⌥T', newTab),
            item('eye-off', 'New private session', '⇧⌥N', newPrivate),
            h('div', { class: 'sep' }),
            item('layers', 'Tabs', '', () => openPage('tabs')),
            item('history', 'History', '⌥H', () => openPage('history')),
            item('download', 'Downloads', '', () => openPage('downloads')),
            h('div', { class: 'sep' }),
            item('code', 'Developer tools', 'F12', () => toggleDev()),
            item('inspect', 'Inspect & diagnostics', '', () => openPage('diagnostics')),
            item(dark ? 'sun' : 'moon', dark ? 'Light theme' : 'Dark theme', '', () => setSetting('theme', dark ? 'light' : 'dark')),
            h('div', { class: 'sep' }),
            item('settings', 'Settings', '⌥,', () => openPage('settings')),
            item('info', 'About Nexora', '', () => openPage('about')),
            h('div', { class: 'mfoot' }, 'search · ' + settings.search));
        layer().append(menuScrim, menuEl);
        $('#menubtn').classList.add('open');
    }

    /* ---- omnibox ---- */
    const address = () => $('#address');
    let sugItems = [], sugSel = -1;
    function hideSuggest() { const b = $('#suggest'); if (b) { b.hidden = true; b.replaceChildren(); } sugItems = []; sugSel = -1; }
    function updateSuggest() {
        const q = address().value.trim();
        const box = $('#suggest');
        if (!q) return hideSuggest();
        const first = resolveInput(q);
        const isSearch = first && first.indexOf((ENGINES[settings.search] || ENGINES.brave).url) === 0 && !/^https?:\/\//i.test(q);
        sugItems = [{ url: first, title: q, sub: isSearch ? 'Search ' + (ENGINES[settings.search] || ENGINES.brave).name : displayUrl(first), ic: isSearch ? 'search' : 'globe' }];
        const t = activeTab();
        if (!(t && t.private)) {
            const ql = q.toLowerCase(), seen = new Set([first]);
            for (const e of historyList) {
                if (sugItems.length >= 6) break;
                if (seen.has(e.url)) continue;
                if (e.url.toLowerCase().indexOf(ql) >= 0 || (e.title || '').toLowerCase().indexOf(ql) >= 0) { seen.add(e.url); sugItems.push({ url: e.url, title: e.title || hostOf(e.url), sub: displayUrl(e.url), ic: 'history' }); }
            }
        }
        sugSel = -1;
        box.replaceChildren(...sugItems.map((s, i) => h('div', { class: 'sug', onpointerdown: (ev) => { ev.preventDefault(); submitAddress(s.url); } },
            icon(s.ic, 16), h('span', { class: 'st' }, clip(s.title, 60)), h('span', { class: 'su' }, s.sub))));
        box.hidden = false;
    }
    function markSug() { $$('.sug').forEach((el, i) => el.classList.toggle('sel', i === sugSel)); }
    function submitAddress(v) {
        const url = resolveInput(v);
        hideSuggest();
        address().blur();
        const t = activeTab();
        if (url && t) navTo(t, url);
        else syncChrome();
    }

    function setupChrome() {
        $('#brand').append(logo(26));
        $('#newtab').append(icon('plus', 18));
        $('#back').append(icon('arrow-left', 18));
        $('#forward').append(icon('arrow-right', 18));
        $('#reload').append(icon('rotate-cw', 18));
        $('#home').append(icon('house', 18));
        $('#copyurl').append(icon('copy', 16));
        $('#net').prepend(icon('wifi', 18));
        $('#devbtn').append(icon('code', 18));
        $('#menubtn').append(icon('ellipsis', 18));

        $('#brand').onclick = newTab;
        $('#newtab').onclick = newTab;
        $('#back').onclick = () => { const t = activeTab(); if (t) go(t, -1); };
        $('#forward').onclick = () => { const t = activeTab(); if (t) go(t, 1); };
        $('#reload').onclick = () => reloadTab(activeTab());
        $('#home').onclick = () => { const t = activeTab(); if (t) navTo(t, homeUrl()); };
        $('#menubtn').onclick = toggleMenu;
        $('#devbtn').onclick = () => toggleDev();
        $('#net').onclick = () => openPage('diagnostics');
        $('#copyurl').onclick = () => {
            const t = activeTab(); if (!t) return;
            const u = curUrl(t);
            const done = () => { const b = $('#copyurl'); b.replaceChildren(icon('check', 16)); setTimeout(() => b.replaceChildren(icon('copy', 16)), 1100); };
            copyText(u).then(done);
        };
        $('#tabstrip').addEventListener('dblclick', (e) => { if (e.target.id === 'tabstrip' || e.target.id === 'tabs') newTab(); });

        const a = address();
        a.addEventListener('focus', () => {
            const t = activeTab();
            if (t) { const u = curUrl(t); a.value = (isInternal(u) && pageName(u) === 'home') || u === 'about:blank' ? '' : u; }
            setTimeout(() => a.select(), 0);
        });
        a.addEventListener('blur', () => { setTimeout(hideSuggest, 100); syncChrome(); });
        a.addEventListener('input', updateSuggest);
        a.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); submitAddress(sugSel >= 0 && sugItems[sugSel] ? sugItems[sugSel].url : a.value); }
            else if (e.key === 'Escape') { hideSuggest(); a.blur(); }
            else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && sugItems.length) {
                e.preventDefault();
                sugSel = (sugSel + (e.key === 'ArrowDown' ? 1 : -1) + sugItems.length + 1) % (sugItems.length + 1);
                if (sugSel === sugItems.length) sugSel = -1;
                markSug();
            }
        });
    }
    function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
        return Promise.resolve(legacyCopy(text));
    }
    function legacyCopy(text) {
        const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } });
        ta.value = text; document.body.append(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) { /* ignore */ }
        ta.remove();
    }

    /* ---- keyboard ---- */
    function shortcut(e) {
        const c = e.code;
        const alt = e.altKey && !e.ctrlKey && !e.metaKey;
        const t = activeTab();
        let handled = true;
        if (c === 'F12') toggleDev();
        else if (alt && c === 'KeyN' && e.shiftKey) newPrivate();
        else if (alt && !e.shiftKey && c === 'KeyT') newTab();
        else if (alt && c === 'KeyW') { if (t) closeTab(t); }
        else if (alt && c === 'KeyH') openPage('history');
        else if (alt && c === 'Comma') openPage('settings');
        else if (alt && c === 'KeyL') { address().focus(); }
        else if (alt && c === 'KeyR') reloadTab(t);
        else if (alt && c === 'ArrowLeft') { if (t) go(t, -1); }
        else if (alt && c === 'ArrowRight') { if (t) go(t, 1); }
        else if (alt && /^Digit[1-9]$/.test(c)) { const n = state.tabs[Number(c.slice(5)) - 1]; if (n) activate(n.id); }
        else if ((e.ctrlKey || e.metaKey) && !e.altKey && c === 'KeyL') address().focus();
        else handled = false;
        if (handled) { e.preventDefault(); e.stopPropagation(); }
        return handled;
    }

    /* ---- connection light ---- */
    async function pingNet() {
        try {
            const r = await call('/needpassword');
            state.net = { state: r.ms > 1500 ? 'slow' : 'ok', ms: Math.round(r.ms), at: Date.now() };
        } catch (e) { state.net = { state: 'down', ms: 0, at: Date.now() }; }
        const n = $('#net');
        n.dataset.state = state.net.state;
        n.title = state.net.state === 'down' ? 'Proxy server unreachable' : 'Proxy server ' + state.net.ms + ' ms';
    }

    /* ================= internal pages ================= */
    function renderInternal(tab, url) {
        const host = $('.internal', tab.pane);
        const build = PAGES[pageName(url)] || pageUnknown;
        host.onscroll = null;
        host.replaceChildren(build(tab, url, host));
        host.scrollTop = 0;
    }
    function rerender(tab) {
        const host = $('.internal', tab.pane), st = host.scrollTop;
        renderInternal(tab, curUrl(tab));
        host.scrollTop = st;
    }
    const crumb = (name) => h('div', { class: 'crumb' }, icon((INTERNAL[name] || INTERNAL.home).icon, 16), 'nexora://' + name);
    const pageHead = (title, extra) => h('div', { class: 'page-head' }, h('h1', null, title), extra || null);
    const row = (t, d, ctl) => h('div', { class: 'row' }, h('div', null, h('div', { class: 't' }, t), d ? h('div', { class: 'd' }, d) : null), h('div', { class: 'ctl' }, ctl));
    const favBox = (u) => h('div', { class: 'fav' }, (hostOf(u)[0] || '?').toUpperCase());

    const SITES = [
        { name: 'Google', url: 'https://www.google.com/', letter: 'G', color: '#4285f4' },
        { name: 'YouTube', url: 'https://www.youtube.com/', letter: 'Y', color: '#e53935' },
        { name: 'Wikipedia', url: 'https://www.wikipedia.org/', letter: 'W', color: '#555' },
        { name: 'GitHub', url: 'https://github.com/', letter: 'G', color: '#6e5494' },
        { name: 'Reddit', url: 'https://www.reddit.com/', letter: 'R', color: '#ff5700' },
        { name: 'DuckDuckGo', url: 'https://duckduckgo.com/', letter: 'D', color: '#de5833' },
        { name: 'Brave', url: 'https://search.brave.com/', letter: 'B', color: '#fb542b' }
    ];

    function pageHome(tab) {
        const eng = ENGINES[settings.search] || ENGINES.brave;
        const input = h('input', { type: 'text', placeholder: 'Search ' + eng.name + ' or enter address', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', enterkeyhint: 'go' });
        input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && input.value.trim()) navTo(tab, resolveInput(input.value)); });
        const tiles = SITES.map((s) => h('a', { class: 'tile', href: '#', onclick: (e) => { e.preventDefault(); navTo(tab, s.url); } },
            h('span', { class: 'badge', style: { background: s.color } }, s.letter), h('small', null, s.name)));
        const recent = tab.private ? [] : historyList.slice(0, 5);
        setTimeout(() => { if (tab.id === state.activeId && tab.pane.dataset.mode === 'internal' && window.matchMedia('(pointer: fine)').matches) input.focus(); }, 60);
        return h('div', { class: 'home' },
            h('div', { class: 'mark' }, logo(52), h('span', null, 'Nexora')),
            tab.private ? h('p', { class: 'engine', style: { marginTop: '-14px', marginBottom: '22px' } }, 'PRIVATE SESSION · COOKIES AND HISTORY ARE DISCARDED WHEN THE LAST PRIVATE TAB CLOSES') : null,
            h('div', { class: 'search' }, icon('search', 20), input),
            h('div', { class: 'engine' }, 'SEARCH · ' + eng.name.toUpperCase()),
            h('div', { class: 'tiles' }, tiles),
            recent.length ? h('div', { class: 'recent' }, h('h4', null, 'Recent'),
                h('div', { class: 'list' }, recent.map((e) => h('div', { class: 'item', onclick: () => navTo(tab, e.url) }, favBox(e.url),
                    h('div', { class: 'meta' }, h('b', null, e.title), h('span', null, displayUrl(e.url))), h('span', { class: 'when' }, ago(e.t)))))) : null);
    }

    function pageSettings(tab, url, host) {
        const rr = () => rerender(tab);
        const seg = (opts, val, fn) => h('div', { class: 'seg' }, opts.map((o) => h('button', { class: o[0] === val ? 'on' : '', onclick: () => { fn(o[0]); rr(); } }, o[1])));
        const toggle = (val, fn) => h('button', { class: 'toggle' + (val ? ' on' : ''), role: 'switch', 'aria-checked': String(!!val), onclick: () => { fn(!val); rr(); } });
        const swatches = h('div', { class: 'swatches' }, Object.keys(ACCENTS).map((k) => h('button', {
            class: 'sw' + (settings.accent === k ? ' on' : ''), title: k, 'aria-label': k + ' accent', style: { background: ACCENTS[k] },
            onclick: () => { setSetting('accent', k); rr(); }
        })));
        const engineSel = h('select', { class: 'sel', onchange: (e) => { setSetting('search', e.target.value); rr(); } },
            Object.keys(ENGINES).map((k) => h('option', { value: k, selected: settings.search === k }, ENGINES[k].name)));
        const home = h('input', { class: 'txt', value: settings.homepage, spellcheck: 'false', autocapitalize: 'off' });
        const saveHome = () => { const v = resolveInput(home.value) || 'nexora://home'; setSetting('homepage', v === 'nexora://home' ? v : v); home.value = v; };
        home.addEventListener('change', saveHome);
        home.addEventListener('keydown', (e) => { if (e.key === 'Enter') { saveHome(); home.blur(); } });
        const proxy = h('input', { class: 'txt', value: settings.httpProxy, placeholder: 'http://user:pass@host:port', spellcheck: 'false', autocapitalize: 'off' });
        const applyProxy = async () => {
            setSetting('httpProxy', proxy.value.trim());
            await applySessionSettings();
            toast(settings.httpProxy ? 'Upstream proxy applied' : 'Upstream proxy cleared');
        };
        const applySessionSettings = async () => {
            try {
                for (const sid of [state.sid, state.psid]) if (sid) await configureSession(sid);
                for (const t of state.tabs) if (t.frame && !isInternal(curUrl(t))) { t.frameUrl = null; present(t, { force: true, replaceLoad: true }); }
            } catch (e) { toast('Could not update the session: ' + e.message); }
        };

        const secs = {};
        const sec = (id, label, rows) => (secs[id] = h('section', { class: 'sec', id: 'sec-' + id }, h('div', { class: 'sec-label' }, label), h('div', { class: 'card' }, rows)));
        const body = h('div', null,
            sec('appearance', 'Appearance', [
                row('Theme', 'Dark by default. System follows your OS.', seg([['dark', 'Dark'], ['light', 'Light'], ['system', 'System']], settings.theme, (v) => setSetting('theme', v))),
                row('Accent color', 'Used for focus, progress and active tab.', swatches),
                row('Interface animations', 'Transitions and entrance motion across the browser UI.', toggle(settings.animations, (v) => setSetting('animations', v))),
                row('Density', 'Compact trims the tab strip and toolbar height.', seg([['comfortable', 'Comfortable'], ['compact', 'Compact']], settings.density, (v) => setSetting('density', v)))
            ]),
            sec('privacy', 'Privacy', [
                row('Browsing history', 'Remove every page recorded in this session.', h('button', { class: 'btn', onclick: () => { historyList = []; saveHistoryList(); toast('History cleared'); rr(); } }, icon('trash', 16), 'Clear history')),
                row('Cookies and site data', 'Signs you out of sites and removes local storage, IndexedDB and caches.', h('button', { class: 'btn', onclick: async () => {
                    if (!(await confirmDialog('Clear cookies and site data?', 'You will be signed out of every site. A fresh proxy session replaces the current one.', 'Clear data', true))) return;
                    try { await resetMainSession(); toast('Site data cleared'); } catch (e) { toast('Failed: ' + e.message); }
                } }, icon('trash', 16), 'Clear site data')),
                row('Save browsing history', 'Private tabs never save history.', toggle(settings.saveHistory, (v) => setSetting('saveHistory', v))),
                row('URL shuffling', 'Scrambles page addresses sent through the proxy so they are harder to filter.', toggle(settings.shuffle, (v) => { setSetting('shuffle', v); applySessionSettings(); }))
            ]),
            sec('browser', 'Browser', [
                row('Search engine', 'Used for the address bar and the new tab page.', engineSel),
                row('Homepage', 'Opens with the Home button and in new tabs.', home),
                row('Links that open new windows', 'Always stays inside Nexora. Choose whether they get their own tab.', seg([['tab', 'New tab'], ['same', 'Same tab']], settings.linkMode, (v) => setSetting('linkMode', v))),
                row('Block pop-ups', 'Ignore window.open calls that were not caused by a click or tap.', toggle(settings.popupBlock, (v) => setSetting('popupBlock', v))),
                row('Restore tabs on startup', 'Reopen the tabs from last time. Private tabs are never restored.', toggle(settings.restore, (v) => setSetting('restore', v))),
                row('Upstream HTTP proxy', 'Optional. The proxy server connects to sites through this proxy.', [proxy, h('button', { class: 'btn', onclick: applyProxy }, 'Apply')])
            ]),
            sec('developer', 'Developer', [
                row('Developer tools button', 'Show the </> button in the toolbar. F12 always works.', toggle(settings.devButton, (v) => setSetting('devButton', v))),
                row('Session ID', 'The proxy session that holds this browser’s cookies.', [h('span', { class: 'pill' }, state.sid ? state.sid.slice(0, 8) + '…' : 'none'), h('button', { class: 'btn', onclick: () => copyText(state.sid || '').then(() => toast('Session ID copied')) }, icon('copy', 15), 'Copy')]),
                row('Diagnostics', 'Server latency, session state and per-tab checks.', h('button', { class: 'btn', onclick: () => openPage('diagnostics') }, icon('inspect', 16), 'Open')),
                state.needPwd ? row('Server password', 'Stored on this device only.', h('button', { class: 'btn', onclick: () => { store.del('pwd'); state.pwd = ''; toast('Password forgotten. You will be asked again next launch.'); } }, 'Forget password')) : null
            ]));
        const names = [['appearance', 'Appearance'], ['privacy', 'Privacy'], ['browser', 'Browser'], ['developer', 'Developer']];
        const nav = h('nav', { class: 'sidenav' }, names.map((n) => h('a', { 'data-s': n[0], class: n[0] === 'appearance' ? 'on' : '', onclick: () => secs[n[0]].scrollIntoView({ behavior: settings.animations ? 'smooth' : 'auto', block: 'start' }) }, n[1])));
        host.onscroll = () => {
            let cur = 'appearance';
            for (const n of names) if (secs[n[0]].getBoundingClientRect().top - host.getBoundingClientRect().top < 120) cur = n[0];
            $$('a', nav).forEach((a) => a.classList.toggle('on', a.dataset.s === cur));
        };
        return h('div', { class: 'page-wrap' }, crumb('settings'),
            pageHead('Settings', h('button', { class: 'btn', onclick: async () => {
                if (!(await confirmDialog('Reset all settings?', 'Appearance, search and browser options go back to their defaults. Your history and sessions are kept.', 'Reset', true))) return;
                for (const k in DEFAULTS) settings[k] = DEFAULTS[k];
                store.set('settings', settings); applySettings(); await applySessionSettings(); rr();
            } }, icon('rotate-ccw', 16), 'Reset all')),
            h('div', { class: 'cols' }, nav, body));
    }

    function pageHistory(tab) {
        const list = h('div', { class: 'list' });
        const search = h('input', { class: 'txt', placeholder: 'Search history', spellcheck: 'false' });
        const draw = () => {
            const q = search.value.trim().toLowerCase();
            const items = historyList.filter((e) => !q || e.url.toLowerCase().indexOf(q) >= 0 || (e.title || '').toLowerCase().indexOf(q) >= 0).slice(0, 300);
            list.replaceChildren(...(items.length ? items.map((e) => h('div', { class: 'item', onclick: () => navTo(tab, e.url) }, favBox(e.url),
                h('div', { class: 'meta' }, h('b', null, e.title || hostOf(e.url)), h('span', null, displayUrl(e.url))),
                h('span', { class: 'when' }, ago(e.t)),
                h('button', { class: 'ibtn small', title: 'Remove', onclick: (ev) => { ev.stopPropagation(); historyList = historyList.filter((x) => x !== e); saveHistoryList(); draw(); } }, icon('x', 15))))
                : [h('div', { class: 'empty' }, icon('history', 32), q ? 'Nothing matches that search.' : 'No history yet. Pages you visit show up here.')]));
        };
        search.addEventListener('input', draw);
        draw();
        return h('div', { class: 'page-wrap' }, crumb('history'),
            pageHead('History', h('button', { class: 'btn', onclick: () => { historyList = []; saveHistoryList(); draw(); } }, icon('trash', 16), 'Clear all')),
            h('div', { class: 'toolrow' }, search), h('div', { class: 'card', style: { padding: '8px' } }, list));
    }
    function pageDownloads(tab) {
        const items = downloads.map((d) => h('div', { class: 'item', onclick: () => navTo(tab, d.url) }, favBox(d.url),
            h('div', { class: 'meta' }, h('b', null, d.name), h('span', null, displayUrl(d.url))), h('span', { class: 'when' }, ago(d.t))));
        return h('div', { class: 'page-wrap' }, crumb('downloads'),
            pageHead('Downloads', downloads.length ? h('button', { class: 'btn', onclick: () => { downloads = []; store.set('downloads', downloads); rerender(tab); } }, icon('trash', 16), 'Clear') : null),
            h('div', { class: 'card', style: { padding: '8px' } }, h('div', { class: 'list' },
                items.length ? items : h('div', { class: 'empty' }, icon('download', 32), 'No downloads yet. Files are saved by your device; links that start a download are listed here.'))));
    }
    function pageTabs(tab) {
        const cards = state.tabs.map((t) => h('div', { class: 'tcard' + (t === tab ? ' cur' : ''), onclick: () => { if (t !== tab) activate(t.id); } },
            h('b', null, (t.private ? '◐ ' : '') + tabTitle(t)), h('span', null, isInternal(curUrl(t)) ? curUrl(t) : displayUrl(curUrl(t))),
            t === tab ? null : h('button', { class: 'ibtn small x', title: 'Close', onclick: (ev) => { ev.stopPropagation(); closeTab(t); if (state.tabs.indexOf(tab) >= 0) rerender(tab); } }, icon('x', 15))));
        return h('div', { class: 'page-wrap' }, crumb('tabs'),
            pageHead('Tabs', h('button', { class: 'btn primary', onclick: newTab }, icon('plus', 16), 'New tab')),
            h('div', { class: 'tabgrid' }, cards));
    }
    function pageAbout() {
        return h('div', { class: 'page-wrap' }, crumb('about'), pageHead('About Nexora'),
            h('div', { class: 'about-logo' }, logo(56), h('div', null, h('div', { style: { fontSize: '22px', fontWeight: 600 } }, 'Nexora'), h('div', { class: 'mono', style: { color: 'var(--muted)', marginTop: '4px' } }, 'browser shell · v1.0'))),
            h('div', { class: 'card' }, h('div', { class: 'kv' },
                h('div', null, 'Engine'), h('div', null, 'Rammerhead 1.3.1 (testcafe-hammerhead)'),
                h('div', null, 'Tabs'), h('div', null, 'Every tab is a frame on this page; links, forms and window.open stay inside Nexora.'),
                h('div', null, 'Search'), h('div', null, (ENGINES[settings.search] || ENGINES.brave).name),
                h('div', null, 'Classic launcher'), h('div', null, '/classic.html'))));
    }
    function pageUnknown(tab, url) {
        return h('div', { class: 'page-wrap' }, crumb('home'), pageHead('Page not found'),
            h('div', { class: 'empty' }, icon('info', 32), url + ' is not a Nexora page.'));
    }
    function pageDiagnostics(tab) {
        const root = h('div', { class: 'page-wrap' });
        const run = async () => {
            const kv = [];
            const add = (k, v, cls) => kv.push(h('div', null, k), h('div', { class: cls || '' }, v));
            let ping = null;
            try { ping = await call('/needpassword'); } catch (e) { ping = null; }
            add('Server', ping ? 'reachable · ' + Math.round(ping.ms) + ' ms' : 'unreachable', ping ? 'ok' : 'bad');
            add('Password', state.needPwd ? 'required' + (state.pwd ? ' (saved)' : '') : 'not required');
            let exists = '—';
            if (ping && state.sid) { try { exists = (await call('/sessionexists', { id: state.sid })).text; } catch (e) { exists = 'error'; } }
            add('Session', state.sid ? state.sid.slice(0, 6) + '…' + state.sid.slice(-4) + ' · ' + exists : 'none', exists === 'exists' ? 'ok' : 'warnc');
            add('URL shuffling', state.dicts[state.sid] ? 'active' : 'off');
            add('Upstream proxy', settings.httpProxy ? 'configured' : 'none');
            add('Private session', state.psid ? 'active' : 'none');
            add('Tabs', String(state.tabs.length));
            for (const t of state.tabs) {
                if (isInternal(curUrl(t)) && !t.frame) { add('#' + t.id + ' ' + tabTitle(t), 'internal page'); continue; }
                let info = clip(curUrl(t), 90);
                let cls = '';
                try {
                    const w = t.frame && t.frame.contentWindow, hk = w && t.hooks.get(w);
                    const eng = !!(w && (w['%is-hammerhead%'] || w['%hammerhead%']));
                    info += '\nengine ' + (eng ? 'loaded' : 'not detected') + ' · new-window hook ' + (hk && w.open === hk.open ? 'on' : 'off') + ' · ' + (w.document.readyState);
                    cls = hk && w.open === hk.open ? 'ok' : 'warnc';
                } catch (e) { info += '\nframe not readable'; cls = 'bad'; }
                add('#' + t.id + ' ' + clip(tabTitle(t), 22), h('span', { style: { whiteSpace: 'pre-wrap' } }, info), cls);
            }
            add('Browser', navigator.userAgent);
            add('Viewport', innerWidth + '×' + innerHeight + ' @' + devicePixelRatio + 'x' + (navigator.standalone ? ' · standalone' : ''));
            add('Navigation API', 'navigation' in window ? 'yes' : 'no');
            add('Storage', (() => { try { localStorage.setItem('nexora.t', '1'); localStorage.removeItem('nexora.t'); return 'ok'; } catch (e) { return 'blocked'; } })());
            const report = kv.map((n, i) => (i % 2 ? n.textContent : n.textContent + ':')).join(' ').replace(/ ([A-Z][^:]{2,22}:)/g, '\n$1');
            root.replaceChildren(crumb('diagnostics'), pageHead('Diagnostics', h('div', { class: 'ctl' },
                h('button', { class: 'btn', onclick: () => copyText(report).then(() => toast('Report copied')) }, icon('copy', 15), 'Copy report'),
                h('button', { class: 'btn', onclick: () => { root.style.opacity = '.5'; run().then(() => { root.style.opacity = ''; }); } }, icon('rotate-cw', 15), 'Re-run'))),
                h('div', { class: 'card' }, h('div', { class: 'kv' }, kv)));
        };
        root.append(crumb('diagnostics'), pageHead('Diagnostics'), h('div', { class: 'empty' }, 'Running checks…'));
        run();
        return root;
    }
    const PAGES = { home: pageHome, settings: pageSettings, history: pageHistory, downloads: pageDownloads, tabs: pageTabs, about: pageAbout, diagnostics: pageDiagnostics };

    /* ================= developer tools ================= */
    function toggleDev(force) {
        state.devOpen = force == null ? !state.devOpen : force;
        renderDev();
        syncChrome();
    }
    function refreshDev() { if (state.devOpen) renderDev(); }
    function webWin() {
        const t = activeTab();
        if (!t || !t.frame || t.pane.dataset.mode !== 'web') return null;
        try { return t.frame.contentWindow && t.frame.contentWindow.document ? t.frame.contentWindow : null; } catch (e) { return null; }
    }
    function renderDev() {
        const dt = $('#devtools');
        dt.hidden = !state.devOpen;
        clearHl();
        if (!state.devOpen) return;
        const grip = h('div', { class: 'grip' });
        grip.addEventListener('pointerdown', (e) => {
            const sy = e.clientY, sh = dt.offsetHeight;
            grip.setPointerCapture(e.pointerId);
            const mv = (ev) => { dt.style.height = Math.max(120, Math.min(innerHeight - 180, sh - (ev.clientY - sy))) + 'px'; };
            const up = () => { grip.removeEventListener('pointermove', mv); grip.removeEventListener('pointerup', up); };
            grip.addEventListener('pointermove', mv); grip.addEventListener('pointerup', up);
        });
        const head = h('div', { class: 'dhead' },
            ['console', 'elements', 'network', 'storage'].map((n) => h('button', { class: 'dtab' + (state.devTab === n ? ' on' : ''), onclick: () => { state.devTab = n; renderDev(); } }, n[0].toUpperCase() + n.slice(1))),
            h('span', { class: 'dsp' }),
            h('button', { class: 'ibtn small', title: 'Refresh', onclick: () => renderDevBody() }, icon('rotate-cw', 15)),
            h('button', { class: 'ibtn small', title: 'Close', onclick: () => toggleDev(false) }, icon('x', 16)));
        const body = h('div', { class: 'dbody', id: 'dbody' });
        dt.replaceChildren(grip, head, body);
        if (state.devTab === 'console') {
            const inp = h('input', { placeholder: 'Run JavaScript in this page', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' });
            const hist = []; let hi = 0;
            inp.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && inp.value.trim()) { hist.push(inp.value); hi = hist.length; runConsole(inp.value); inp.value = ''; }
                else if (e.key === 'ArrowUp' && hist.length) { hi = Math.max(0, hi - 1); inp.value = hist[hi]; }
                else if (e.key === 'ArrowDown' && hist.length) { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; }
            });
            dt.append(h('div', { class: 'cinput' }, h('span', null, '›'), inp));
        }
        renderDevBody();
    }
    function appendLog(l) {
        const b = $('#dbody');
        if (!b || state.devTab !== 'console') return;
        const near = b.scrollHeight - b.scrollTop - b.clientHeight < 40;
        b.append(h('div', { class: 'logline ' + l.level }, h('span', { class: 'pfx' }, l.level === 'in' ? '›' : l.level === 'out' ? '←' : ''), l.text));
        if (near) b.scrollTop = b.scrollHeight;
    }
    function runConsole(code) {
        const tab = activeTab(), w = webWin();
        if (!tab || !w) return toast('Open a web page first');
        pushLog(tab, 'in', [code]);
        try {
            const r = w.eval(code);
            pushLog(tab, 'out', [typeof r === 'function' ? String(r) : r === undefined ? 'undefined' : r]);
        } catch (e) { pushLog(tab, 'error', [e && e.message ? e.name + ': ' + e.message : String(e)]); }
    }
    function renderDevBody() {
        const b = $('#dbody'), tab = activeTab();
        if (!b || !tab) return;
        const w = webWin();
        b.replaceChildren();
        if (!w && state.devTab !== 'console') { b.append(h('div', { class: 'dnote' }, 'Open a web page in this tab to inspect it.')); return; }
        if (state.devTab === 'console') {
            if (!tab.logs.length) b.append(h('div', { class: 'dnote' }, 'Console output from the page appears here.'));
            tab.logs.forEach(appendLog);
            b.scrollTop = b.scrollHeight;
        } else if (state.devTab === 'elements') {
            const walk = (node, depth) => {
                const wrap = h('div', { class: 'tnode' });
                if (node.nodeType === 3) {
                    const t = (node.nodeValue || '').trim();
                    if (t) wrap.append(h('div', { class: 'tl' }, h('span', { class: 'car' }), h('span', { class: 'tx' }, clip(t, 100))));
                    return t ? wrap : null;
                }
                if (node.nodeType !== 1) return null;
                const tag = node.tagName.toLowerCase();
                const attrs = Array.prototype.filter.call(node.attributes, (a) => a.name.indexOf('hammerhead') < 0 && a.name.indexOf('data-rh') < 0).slice(0, 6);
                const open = h('span', null, h('span', { class: 'tg' }, '<' + tag), attrs.map((a) => h('span', null, ' ', h('span', { class: 'at' }, a.name), '=', h('span', { class: 'av' }, '"' + clip(a.value, 50) + '"'))), h('span', { class: 'tg' }, '>'));
                const kids = /^(script|style|noscript)$/.test(tag) ? [] : Array.prototype.filter.call(node.childNodes, (c) => c.nodeType === 1 || (c.nodeType === 3 && (c.nodeValue || '').trim()));
                const car = h('span', { class: 'car' }, kids.length ? '▸' : '');
                const line = h('div', { class: 'tl', onmouseenter: () => highlight(node), onmouseleave: clearHl }, car, open);
                const holder = h('div', { hidden: true });
                let built = false;
                line.addEventListener('click', () => {
                    if (!kids.length) return;
                    if (!built) { built = true; kids.slice(0, 300).forEach((c) => { const n = walk(c, depth + 1); if (n) holder.append(n); }); }
                    holder.hidden = !holder.hidden; car.textContent = holder.hidden ? '▸' : '▾';
                });
                wrap.append(line, holder);
                if (depth === 0) setTimeout(() => line.click(), 0);
                return wrap;
            };
            try { b.append(walk(w.document.documentElement, 0)); } catch (e) { b.append(h('div', { class: 'dnote' }, 'Cannot read this document.')); }
        } else if (state.devTab === 'network') {
            let entries = [];
            try { entries = w.performance.getEntriesByType('resource'); } catch (e) { /* ignore */ }
            const rows = entries.slice(-250).reverse().map((e) => h('tr', null, h('td', { title: e.name }, clip(e.name, 90)), h('td', null, e.initiatorType), h('td', null, Math.round(e.duration) + ' ms'), h('td', null, (e.transferSize || e.decodedBodySize) ? Math.round((e.transferSize || e.decodedBodySize) / 1024 * 10) / 10 + ' kB' : '—')));
            b.append(rows.length ? h('table', { class: 'ntable' }, h('tr', null, h('th', null, 'Name'), h('th', null, 'Type'), h('th', null, 'Time'), h('th', null, 'Size')), rows) : h('div', { class: 'dnote' }, 'No requests recorded yet.'));
        } else {
            const section = (title, pairs) => [h('div', { class: 'dnote', style: { paddingBottom: '2px', color: 'var(--accent)' } }, title + ' (' + pairs.length + ')'),
                pairs.length ? h('table', { class: 'ntable' }, pairs.map((p) => h('tr', null, h('td', null, clip(p[0], 40)), h('td', { title: p[1] }, clip(p[1], 120))))) : null];
            const store2 = (s) => { try { return Object.keys(s).map((k) => [k, String(s[k])]); } catch (e) { return []; } };
            let cookies = [];
            try { cookies = (w.document.cookie || '').split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }); } catch (e) { /* ignore */ }
            b.append(...section('Cookies', cookies), ...section('localStorage', store2(w.localStorage)), ...section('sessionStorage', store2(w.sessionStorage)));
        }
    }
    function highlight(el) {
        clearHl();
        const t = activeTab();
        if (!t) return;
        try {
            const r = el.getBoundingClientRect();
            t.pane.append(h('div', { class: 'hl', style: { position: 'absolute', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', border: '2px solid var(--accent)', background: 'var(--accent-soft)', pointerEvents: 'none', zIndex: 5 } }));
        } catch (e) { /* ignore */ }
    }
    function clearHl() { $$('.hl').forEach((n) => n.remove()); }
    setInterval(() => { if (state.devOpen && (state.devTab === 'network' || state.devTab === 'storage')) renderDevBody(); }, 2000);

    /* ================= boot ================= */
    async function boot() {
        applySettings();
        setupChrome();
        document.addEventListener('keydown', shortcut, true);
        document.addEventListener('pointerdown', (e) => { if (menuEl && !menuEl.contains(e.target) && e.target.id !== 'menubtn') closeMenus(); });
        window.addEventListener('pagehide', () => {
            saveTabs();
            if (state.psid) { const u = '/deletesession?id=' + state.psid + (state.pwd ? '&pwd=' + encodeURIComponent(state.pwd) : ''); try { fetch(u, { keepalive: true }); } catch (e) { /* ignore */ } }
        });
        window.addEventListener('online', pingNet);
        window.addEventListener('offline', pingNet);
        for (;;) {
            try { await ensureMain(); break; }
            catch (e) {
                await dialog((done) => h('div', { class: 'modal' }, h('h3', null, 'Can’t reach the proxy server'),
                    h('p', null, 'Nexora needs the Rammerhead server to be running on this address. (' + e.message + ')'),
                    h('div', { class: 'actions' }, h('button', { class: 'btn primary', onclick: () => done(true) }, 'Try again'))));
            }
        }
        const saved = settings.restore ? store.get('tabs', null) : null;
        if (saved && saved.list && saved.list.length) {
            saved.list.forEach((t) => createTab({ url: t.url, title: t.title, active: false, lazy: true }));
            const idx = Math.min(Math.max(saved.active || 0, 0), state.tabs.length - 1);
            activate(state.tabs[idx].id);
        } else createTab({ url: homeUrl() });
        state.booted = true;
        saveTabs();
        pingNet();
        setInterval(pingNet, 8000);
    }
    boot();
})();
