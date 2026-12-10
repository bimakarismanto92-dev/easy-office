/* Jembatan Easy Office ↔ aplikasi Craft (mode host "page", kontrak craft-web-host v1).
   Dipasang di apps/<nama>/index.html oleh workflow build: <script src="../../eo-store.js"> lalu file ini. */
(function () {
  const me = document.currentScript;
  const APP = me.dataset.app;          // wordcraft | gridcraft | deckcraft | pdfcraft
  const TYPE = me.dataset.type;        // doc | sheet | slide | pdf
  const LABEL = me.dataset.label;      // Easy Word, ...
  const cv = document.querySelector('canvas');
  if (!cv || !window.EO) return;
  cv.setAttribute('data-host', 'page');

  let fid = EO.fileParam();
  let dirty = false;
  let readsFile = false;

  /* layar memuat + toast */
  const css = document.createElement('style');
  css.textContent = `#eoLoad{position:fixed;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#F3F8FF;font:500 15px system-ui,sans-serif;color:#0B1F4D}
#eoLoad i{width:44px;height:44px;border-radius:50%;border:4px solid #CFE0FB;border-top-color:#0D6EFD;animation:eoSpin .9s linear infinite}
@keyframes eoSpin{to{transform:rotate(360deg)}}
#eoMsg{position:fixed;left:50%;bottom:56px;transform:translateX(-50%);z-index:10;background:#16203A;color:#fff;padding:11px 18px;border-radius:12px;font:14px system-ui,sans-serif;box-shadow:0 8px 22px rgb(0 0 0/.3);opacity:0;transition:opacity .2s;pointer-events:none;max-width:calc(100vw - 24px)}
#eoMsg.on{opacity:1}`;
  document.head.appendChild(css);
  const load = document.createElement('div');
  load.id = 'eoLoad'; load.innerHTML = '<i></i><span></span>';
  load.querySelector('span').textContent = 'Memuat ' + LABEL + ' (versi lengkap)…';
  document.body.appendChild(load);
  const msg = document.createElement('div'); msg.id = 'eoMsg'; document.body.appendChild(msg);
  /* bilah tipis Easy Office di atas aplikasi Craft */
  const COLOR = { doc: '#0D6EFD', sheet: '#16A34A', slide: '#F97316', pdf: '#0393B8' }[TYPE] || '#0D6EFD';
  const barCss = document.createElement('style');
  barCss.textContent = `#eoBar{position:fixed;left:0;right:0;top:0;height:40px;z-index:8;background:${COLOR};color:#fff;display:flex;align-items:center;gap:6px;padding:0 6px;font:600 14px system-ui,sans-serif;box-shadow:0 1px 4px rgb(0 0 0/.2)}
#eoBar button{background:none;border:0;color:#fff;height:34px;min-width:34px;border-radius:8px;display:grid;place-items:center;cursor:pointer;padding:0 4px}
#eoBar button:hover{background:rgb(255 255 255/.16)}
#eoBar img{width:28px;height:28px;filter:drop-shadow(0 1px 3px rgb(0 0 0/.3))}
#eoBar .nm{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#eoBar small{font-weight:400;opacity:.85;margin-left:6px}
#eoBar svg.u{width:20px;height:20px}
html body canvas{position:fixed!important;top:40px!important;left:0!important;width:100%!important;height:calc(100% - 40px)!important}`;
  document.head.appendChild(barCss);
  const bar = document.createElement('div'); bar.id = 'eoBar';
  bar.innerHTML = `<button id="eoBk" aria-label="Kembali ke Beranda"><svg class="u" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg></button><button id="eoLg" aria-label="Beranda Easy Office"><img src="../../img/${EO.LOGO[TYPE]}" alt=""></button><span class="nm"></span><button id="eoRt" aria-label="Putar layar" title="Putar layar">${EO.ROT_SVG}</button>`;
  bar.querySelector('.nm').innerHTML = '';
  bar.querySelector('.nm').append(LABEL); const sm = document.createElement('small'); sm.textContent = 'versi lengkap'; bar.querySelector('.nm').append(sm);
  document.body.appendChild(bar);
  bar.querySelector('#eoRt').onclick = async () => { const o = EO.nextOrient(EO.orient(TYPE)); const ok = await EO.setOrient(TYPE, o); toast(EO.orientMsg(o, ok)); setTimeout(() => dispatchEvent(new Event('resize')), 400); };
  EO.applySaved(TYPE);
  let mt; const toast = (t) => { msg.textContent = t; msg.classList.add('on'); clearTimeout(mt); mt = setTimeout(() => msg.classList.remove('on'), 3200); };

  const send = (kind, detail) => cv.dispatchEvent(new CustomEvent(APP + ':' + kind, { detail }));
  const on = (kind, fn) => cv.addEventListener(APP + ':' + kind, (e) => fn(e.detail || {}));

  on('ready', async (d) => {
    readsFile = !!d.file;
    send('host', { version: '1' });
    load.remove();
    if (!fid) return;
    EO.touch(fid);
    const meta = EO.meta(fid);
    const bytes = await EO.get(fid).catch(() => null);
    if (!meta || !bytes) return;
    const name = meta.title + '.' + (meta.ext || EO.TYPES[TYPE].ext);
    if (readsFile) { const f = new Blob([bytes]); send('open', { name, file: f, size: f.size }); }
    else send('open', { name, bytes: new Uint8Array(bytes) });
  });

  on('save', async (d) => {
    try {
      const bytes = d.bytes instanceof Uint8Array ? d.bytes.slice() : new Uint8Array(d.bytes || []);
      const { ext } = EO.splitName(d.name);
      const own = EO.typeOfExt(ext) === TYPE && !d.export;
      if (!own) {                                   // ekspor (mis. PDF): bagikan saja
        await EO.deliver(d.name, new Blob([bytes]));
        if (d.id) send('saved', { id: d.id });
        return;
      }
      if (!fid) { fid = EO.uid(); history.replaceState(null, '', '#f=' + fid); }
      await EO.store(fid, TYPE, d.name, bytes, TYPE === 'doc' ? { html: null } : null);
      dirty = false;
      if (d.id) send('saved', { id: d.id });
      toast('Tersimpan di Easy Office');
    } catch (e) {
      if (d.id) send('failed', { id: d.id, error: String((e && e.message) || e) });
      toast('Gagal menyimpan: ' + ((e && e.message) || 'coba lagi'));
    }
  });
  on('dirty', (d) => { dirty = !!d.dirty; });
  on('failed', (d) => { if (!d.id) toast('Ada masalah: ' + (d.error || 'tidak diketahui')); });
  on('handoff', async (d) => {                    // file untuk aplikasi lain: simpan, buka dari Beranda
    try {
      const { ext } = EO.splitName(d.name);
      const t = EO.typeOfExt(ext);
      const bytes = d.file ? new Uint8Array(await d.file.arrayBuffer()) : new Uint8Array(d.bytes || []);
      if (!t) { await EO.deliver(d.name, new Blob([bytes])); return; }
      await EO.store(EO.uid(), t, d.name, bytes);
      toast('“' + d.name + '” tersimpan di Beranda');
    } catch (e) { toast('Gagal: ' + ((e && e.message) || e)); }
  });

  const leave = () => {
    if (dirty && !confirm('Ada perubahan yang belum disimpan. Keluar tanpa menyimpan?')) return;
    EO.home();
  };
  EO.onBack(leave);
  document.getElementById('eoBk').onclick = leave;
  document.getElementById('eoLg').onclick = leave;
  addEventListener('beforeunload', (e) => { if (dirty && !EO.native()) { e.preventDefault(); e.returnValue = ''; } });
})();
