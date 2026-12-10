/* Easy Office — penyimpanan bersama untuk Beranda, editor ringan, dan jembatan Craft */
(function () {
  const KEY = 'naskah.v1';
  const EO = (window.EO = {});
  EO.KEY = KEY;
  EO.TYPES = {
    doc:   { ext: 'docx', n: 'Easy Doc',        lite: 'index.html#word', full: 'apps/word/' },
    sheet: { ext: 'xlsx', n: 'Easy Sheet',       lite: 'lite/sheet.html', full: 'apps/excel/' },
    slide: { ext: 'pptx', n: 'Easy Deck', lite: 'lite/slide.html', full: 'apps/ppt/' },
    pdf:   { ext: 'pdf',  n: 'Easy PDF',         lite: 'lite/pdf.html',   full: 'apps/pdf/' }
  };
  EO.typeOfExt = (ext) => {
    ext = String(ext || '').toLowerCase();
    if (/^(docx|doc|odt|rtf)$/.test(ext)) return 'doc';
    if (/^(xlsx|xls|xlsm|csv|ods)$/.test(ext)) return 'sheet';
    if (/^(pptx|ppt|odp)$/.test(ext)) return 'slide';
    if (ext === 'pdf') return 'pdf';
    return null;
  };
  EO.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  EO.state = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { docs: {} }; } catch (e) { return { docs: {} }; } };
  EO.saveState = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } };
  EO.splitName = (name) => { const m = String(name || '').match(/^(.*?)(?:\.([A-Za-z0-9]{1,5}))?$/); return { base: (m && m[1]) || 'Dokumen', ext: ((m && m[2]) || '').toLowerCase() }; };

  /* IndexedDB: isi file biner */
  let dbp = null;
  EO.db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open('easyoffice', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => { const db = await EO.db(); return new Promise((ok, no) => { const t = db.transaction('files', mode); const st = t.objectStore('files'); const q = fn(st); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); }); };
  EO.get = async (id) => { const v = await tx('readonly', (s) => s.get(id)); return v || null; };
  EO.put = (id, bytes) => tx('readwrite', (s) => s.put(bytes, id));
  EO.del = (id) => tx('readwrite', (s) => { s.delete(id + ':m'); return s.delete(id); }).catch(() => {});
  EO.copy = async (from, to) => { const b = await EO.get(from); if (b) await EO.put(to, b); const m = await EO.get(from + ':m').catch(() => null); if (m) await EO.put(to + ':m', m); };

  /* Simpan file hasil editor (ringan atau lengkap) */
  EO.store = async (id, type, name, bytes, extra) => {
    const { base, ext } = EO.splitName(name);
    const buf = bytes instanceof Uint8Array ? bytes.slice() : new Uint8Array(bytes);
    await EO.put(id, buf);
    const s = EO.state();
    let d = s.docs[id];
    if (!d) d = s.docs[id] = { id, type, created: Date.now() };
    Object.assign(d, { type, title: base || d.title || 'Dokumen', ext: ext || d.ext || EO.TYPES[type].ext, bin: true, size: buf.byteLength, updated: Date.now(), opened: Date.now(), norecent: false, src: 'full' }, extra || {});
    delete d.trash;
    if (!EO.saveState(s)) throw new Error('Memori aplikasi penuh');
    return d;
  };
  EO.putModel = (id, model) => EO.put(id + ':m', JSON.stringify(model));
  EO.getModel = async (id) => { const v = await EO.get(id + ':m').catch(() => null); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
  EO.meta = (id) => EO.state().docs[id] || null;
  EO.touch = (id) => { const s = EO.state(); const d = s.docs[id]; if (d) { d.opened = Date.now(); d.norecent = false; EO.saveState(s); } };

  /* Mode: ringan (HP) atau lengkap (tablet) */
  EO.isTablet = () => Math.min(screen.width || innerWidth, screen.height || innerHeight) >= 600;
  EO.modeSetting = () => EO.state().eoMode || 'auto';
  EO.mode = () => { const m = EO.modeSetting(); return m === 'auto' ? (EO.isTablet() ? 'full' : 'lite') : m; };
  EO.craft = [];
  EO.craftReady = fetch(new URL('craft.json', document.baseURI.replace(/(apps\/[^/]+\/|lite\/)[^]*$/, '')).href)
    .then((r) => (r.ok ? r.json() : { apps: [] })).then((j) => (EO.craft = j.apps || [])).catch(() => (EO.craft = []));

  /* Menyimpan keluar / membagikan */
  EO.native = () => !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  let dl = null;
  try { window.claude && claude.use && claude.use('downloads').then((x) => (dl = x)).catch(() => {}); } catch (e) {}
  const toB64 = async (blob) => { const u = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); }); return u.slice(u.indexOf(',') + 1); };
  EO.deliver = async (name, data) => {
    const blob = data instanceof Blob ? data : new Blob([data]);
    if (EO.native()) {
      const P = Capacitor.Plugins;
      const r = await P.Filesystem.writeFile({ path: name, data: await toB64(blob), directory: 'CACHE' });
      try { await P.Share.share({ title: name, files: [r.uri], dialogTitle: 'Bagikan ' + name }); }
      catch (e) { if (!/cancel/i.test(String(e && e.message))) throw e; }
      return 'shared';
    }
    if (dl) { await dl.save({ filename: name, data: blob }); return 'saved'; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000);
    return 'saved';
  };

  /* Orientasi layar per aplikasi: auto | landscape | portrait */
  EO.ORIENT = { auto: 'Otomatis', landscape: 'Mendatar', portrait: 'Tegak' };
  EO.LOGO = { doc: 'ic_doc.png', sheet: 'ic_sheet.png', slide: 'ic_deck.png', pdf: 'ic_pdf.png' };
  EO.orient = (type) => { const o = EO.state().eoOrient; return (o && typeof o === 'object' ? o[type] : null) || 'auto'; };
  EO.nextOrient = (o) => ({ auto: 'landscape', landscape: 'portrait', portrait: 'auto' })[o || 'auto'];
  EO.applyOrient = async (o) => {
    try {
      if (EO.native() && Capacitor.Plugins.ScreenOrientation) {
        const SO = Capacitor.Plugins.ScreenOrientation;
        if (o === 'auto') await SO.unlock(); else await SO.lock({ orientation: o });
        return true;
      }
      if (!screen.orientation || !screen.orientation.lock) return false;
      if (o === 'auto') { try { screen.orientation.unlock(); } catch (e) {} return true; }
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      await screen.orientation.lock(o);
      return true;
    } catch (e) { return false; }
  };
  EO.setOrient = async (type, o) => { const s = EO.state(); if (!s.eoOrient || typeof s.eoOrient !== 'object') s.eoOrient = {}; s.eoOrient[type] = o; EO.saveState(s); return EO.applyOrient(o); };
  EO.orientMsg = (o, ok) => ok ? 'Layar: ' + EO.ORIENT[o] + (o === 'auto' ? ' (ikuti putaran HP)' : '') : (o === 'auto' ? 'Layar mengikuti putaran HP' : 'Perangkat ini tidak mengizinkan layar dikunci. Putar HP secara manual.');
  EO.applySaved = (type) => { if (EO.native()) EO.applyOrient(type ? EO.orient(type) : 'auto'); };
  EO.ROT_SVG = '<svg class="u" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="3" width="8" height="14" rx="1.6"/><path d="M4 13a8 8 0 0 0 7 7.9M20 11a8 8 0 0 0-7-7.9"/><path d="M8.5 20.5 11 21l-.5-2.6M15.5 3.5 13 3l.5 2.6"/></svg>';
  EO.home = () => { location.href = new URL('index.html', document.baseURI.replace(/(apps\/[^/]+\/|lite\/)[^]*$/, '')).href; };
  EO.onBack = (fn) => { try { if (EO.native() && Capacitor.Plugins.App) Capacitor.Plugins.App.addListener('backButton', fn); } catch (e) {} };
  EO.fileParam = () => { const m = location.hash.match(/f=([\w-]+)/); return m ? m[1] : null; };
})();
