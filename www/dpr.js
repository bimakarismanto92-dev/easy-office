/* Easy Office: batasi resolusi kanvas versi lengkap di tablet (maks 1,5x) agar mengetik tidak delay. GPU tidak disentuh. */
(function () {
  try {
    var real = window.devicePixelRatio || 1;
    var tablet = Math.min(screen.width, screen.height) >= 600;
    var CAP = 1.5;
    if (!(tablet && real > CAP)) return;
    var f = CAP / real;
    Object.defineProperty(window, 'devicePixelRatio', { get: function () { return CAP; }, configurable: true });
    /* winit membaca ukuran fisik kanvas dari ResizeObserver (devicePixelContentBoxSize), bukan dari devicePixelRatio.
       Nilai itu ikut diperkecil supaya kanvas benar-benar digambar pada 1,5x. */
    var RO = window.ResizeObserver;
    if (!RO) return;
    var scaleBox = function (arr) {
      if (!arr) return arr;
      var out = [];
      for (var i = 0; i < arr.length; i++) out.push({ inlineSize: Math.round(arr[i].inlineSize * f), blockSize: Math.round(arr[i].blockSize * f) });
      return out;
    };
    var wrapEntry = function (e) {
      return new Proxy(e, {
        get: function (t, k) {
          if (k === 'devicePixelContentBoxSize') return scaleBox(t.devicePixelContentBoxSize);
          var v = t[k];
          return typeof v === 'function' ? v.bind(t) : v;
        }
      });
    };
    var Wrapped = function (cb) {
      return new RO(function (entries, obs) { cb(entries.map(wrapEntry), obs); });
    };
    Wrapped.prototype = RO.prototype;
    window.ResizeObserver = Wrapped;
  } catch (e) {}
})();
