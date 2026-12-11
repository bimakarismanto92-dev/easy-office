/* Easy Office: batasi resolusi kanvas versi lengkap di tablet (maks 1,5x) agar mengetik tidak delay. GPU tidak disentuh. */
(function () {
  try {
    var real = window.devicePixelRatio || 1;
    var tablet = Math.min(screen.width, screen.height) >= 600;
    if (tablet && real > 1.5) Object.defineProperty(window, 'devicePixelRatio', { get: function () { return 1.5; }, configurable: true });
  } catch (e) {}
})();
