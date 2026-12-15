/* Easy Office — kerangka bersama editor ringan (bilah atas, toast, dialog, menu, simpan otomatis) */
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (window.LT = { $, esc });

  document.body.insertAdjacentHTML('beforeend', '<div class="lt-toast" id="ltToast" role="status"></div><div class="lt-mdl" id="ltMdl"><div class="lt-dlg" id="ltDlg"></div></div><div class="lt-menu" id="ltMenu" role="menu"></div>');
  let tt;
  L.toast = (m) => { const t = $('#ltToast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3000); };
  L.dialog = (html, buttons, onOpen) => new Promise((resolve) => {
    const d = $('#ltDlg'), m = $('#ltMdl');
    d.innerHTML = html + '<div class="lt-acts">' + (buttons || [['ok', 'OK', 'pri']]).map(([v, l, c]) => `<button data-v="${v}" class="${c || ''}">${l}</button>`).join('') + '</div>';
    m.classList.add('on');
    if (onOpen) try { onOpen(d); } catch (e) {}
    const f = d.querySelector('input:not([type=checkbox]),select'); if (f) setTimeout(() => f.focus(), 30);
    const close = (v) => { m.classList.remove('on'); d.onclick = null; d.onkeydown = null; resolve(v); };
    d.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); };
    d.onkeydown = (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); close((buttons || [['ok']])[buttons ? buttons.length - 1 : 0][0]); } if (e.key === 'Escape') close(null); };
    m.onclick = (e) => { if (e.target === m) close(null); };
  });
  L.confirm = (title, text, okLabel, danger) => L.dialog(`<h3>${title}</h3><p style="margin:0;color:var(--mute)">${text}</p>`, [['no', 'Batal'], ['yes', okLabel || 'Ya', danger ? 'red' : 'pri']]).then((v) => v === 'yes');
  L.menu = (anchor, items, onPick) => {
    const m = $('#ltMenu');
    m.innerHTML = items.map((it) => (it === '-' ? '<hr>' : `<button data-a="${it[0]}" role="menuitem"${it[2] ? ' style="color:var(--red)"' : ''}>${it[1]}</button>`)).join('');
    m.classList.add('on');
    const r = anchor.getBoundingClientRect();
    const w = m.offsetWidth, h = m.offsetHeight;
    m.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px';
    m.style.top = (r.bottom + h + 8 > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + 'px';
    m.onclick = (e) => { const b = e.target.closest('[data-a]'); if (b) { m.classList.remove('on'); onPick(b.dataset.a); } };
  };
  document.addEventListener('pointerdown', (e) => { const m = $('#ltMenu'); if (m.classList.contains('on') && !e.target.closest('#ltMenu,[data-menu]')) m.classList.remove('on'); });

  /* bilah atas */
  L.header = (opt) => {
    // opt: {type, label, badge(svg string), onShare, onMore(btn), onTitle(newTitle)}
    const bar = document.createElement('header');
    bar.className = 'lt-bar';
    bar.innerHTML = `<button class="ib" id="ltBack" aria-label="Kembali ke Beranda"><svg class="u"><path d="M15 5l-7 7 7 7"/></svg></button>
      <span class="lt-logo" id="ltLogo" aria-hidden="true"><img src="../img/${EO.LOGO[opt.type]}" alt=""></span>
      <div class="lt-title"><input id="ltName" aria-label="Nama file" maxlength="80" spellcheck="false"><small id="ltState">${opt.label} · versi ringan</small></div>
      <button class="lt-full" id="ltFull" hidden title="Buka di versi lengkap"><svg class="u" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg><span>Versi lengkap</span></button>
      <button class="ib" id="ltRot" aria-label="Putar layar" title="Putar layar">${EO.ROT_SVG}</button>
      <button class="ib" id="ltShare" aria-label="Bagikan"><svg class="u"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.3 10.8 7.4-4.4M8.3 13.2l7.4 4.4"/></svg></button>
      <button class="ib" id="ltMore" data-menu aria-label="Menu lainnya"><svg class="u"><circle cx="12" cy="5.5" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="18.5" r="1.6" fill="currentColor"/></svg></button>`;
    document.body.prepend(bar);
    $('#ltBack').onclick = () => L.leave();
    $('#ltShare').onclick = () => opt.onShare();
    $('#ltRot').onclick = async () => { const o = EO.nextOrient(EO.orient(opt.type)); const ok = await EO.setOrient(opt.type, o); L.toast(EO.orientMsg(o, ok)); };
    EO.applySaved(opt.type);
    $('#ltMore').onclick = (e) => opt.onMore(e.currentTarget);
    $('#ltName').addEventListener('change', (e) => { const v = e.target.value.trim() || 'Tanpa judul'; e.target.value = v; opt.onTitle(v); });
    EO.craftReady.then(() => {
      if (EO.craft.includes(opt.type)) { const b = $('#ltFull'); b.hidden = false; b.onclick = () => L.openFull(); }
    });
    EO.onBack(() => { const m = $('#ltMdl'); if (m.classList.contains('on')) { m.classList.remove('on'); return; } if (opt.onBackOverride && opt.onBackOverride()) return; L.leave(); });
  };
  L.setState = (t) => { const s = $('#ltState'); if (s) s.textContent = t; };

  /* file & simpan otomatis */
  L.fid = EO.fileParam();
  L.dirty = false;
  L.saver = null;        // async () => {name, bytes, model}
  let timer = null, saving = null;
  L.changed = () => { L.dirty = true; L.setState('Belum disimpan…'); clearTimeout(timer); timer = setTimeout(() => L.saveNow(), 1500); };
  L.saveNow = async () => {
    clearTimeout(timer);
    if (!L.saver) return;
    if (saving) await saving;
    saving = (async () => {
      try {
        const r = await L.saver();
        if (!L.fid) { L.fid = EO.uid(); history.replaceState(null, '', '#f=' + L.fid); }
        if (r.model) await EO.putModel(L.fid, r.model);
        await EO.store(L.fid, r.type, r.name, r.bytes, { src: 'lite' });
        L.dirty = false;
        L.setState('Tersimpan · ' + new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }));
      } catch (e) {
        L.setState('Gagal menyimpan');
        L.toast('Gagal menyimpan: ' + ((e && e.message) || e));
        throw e;
      } finally { saving = null; }
    })();
    return saving;
  };
  L.manual = false;     // true = simpan manual (Easy PDF)
  L.leave = async () => {
    const nm = (($('#ltName') || {}).value || 'File').trim();
    let msg = L.fid ? `“${nm}” tersimpan` : '';
    if (L.dirty && L.manual) {
      const v = await L.dialog(`<h3>Simpan perubahan?</h3><p style="margin:0;color:var(--mute)">Ada perubahan di “${esc(nm)}” yang belum disimpan.</p>`, [['cancel', 'Batal'], ['discard', 'Buang', 'red'], ['save', 'Simpan', 'pri']]);
      if (!v || v === 'cancel') return;
      if (v === 'save') { try { await L.saveNow(); msg = `“${nm}” tersimpan`; } catch (e) { return; } }
      else msg = 'Perubahan dibuang';
    } else if (L.dirty) {
      try { await L.saveNow(); msg = `“${nm}” tersimpan`; } catch (e) { if (!(await L.confirm('Gagal menyimpan', 'Perubahan terakhir belum tersimpan. Tetap keluar?', 'Keluar', true))) return; msg = ''; }
    }
    try { if (msg) sessionStorage.setItem('eo.back', msg); } catch (e) {}
    EO.home();
  };
  L.openFull = async () => {
    try { if (L.dirty || !L.fid) await L.saveNow(); } catch (e) { return; }
    const t = EO.TYPES[L.type];
    location.href = new URL('../' + t.full + 'index.html#f=' + L.fid, location.href).href;
  };
  L.share = async (name, blobOrBytes) => {
    try { if (L.dirty) await L.saveNow(); const r = await EO.deliver(name, blobOrBytes instanceof Blob ? blobOrBytes : new Blob([blobOrBytes])); if (r === 'saved') L.toast('File tersimpan: ' + name); }
    catch (e) { const c = e && e.code; L.toast(c === 'declined' ? 'Dibatalkan' : 'Gagal membagikan: ' + ((e && e.message) || 'coba lagi')); }
  };
  addEventListener('pagehide', () => { if (L.dirty) L.saveNow(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && L.dirty) L.saveNow(); });
  L.pickFile = (accept) => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => ok(i.files[0] || null); i.click(); });
  L.readImage = (file, max) => new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, (max || 1600) / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok({ data: c.toDataURL('image/jpeg', 0.86), w: c.width, h: c.height }); }; im.onerror = no; im.src = r.result; };
    r.onerror = no; r.readAsDataURL(file);
  });
})();
