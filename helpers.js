(function (global) {
  'use strict';
  var PRESETS = {
    balanced: { density: 40, iterations: 30, size: 1.5 },
    fine: { density: 18, iterations: 60, size: 1.1 },
    bold: { density: 90, iterations: 24, size: 2.4 }
  };
  function clampDimensions(w, h, maxW, maxH) {
    maxW = maxW || 800;
    maxH = maxH || 600;
    if (!(w > 0) || !(h > 0)) return { width: 0, height: 0 };
    var ratio = Math.min(maxW / w, maxH / h, 1);
    return { width: Math.max(1, Math.round(w * ratio)), height: Math.max(1, Math.round(h * ratio)) };
  }
  function getPreset(name) { return PRESETS[name] || PRESETS.balanced; }
  global.DOTS = { PRESETS: PRESETS, clampDimensions: clampDimensions, getPreset: getPreset };
})(typeof window !== 'undefined' ? window : this);
