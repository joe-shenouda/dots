(function (global) {
  'use strict';
  var PRESETS = {
    balanced: { density: 40, iterations: 30, size: 1.5 },
    fine: { density: 18, iterations: 60, size: 1.1 },
    bold: { density: 90, iterations: 24, size: 2.4 }
  };
  var EXPORT_SCALES = [1, 2, 4];

  function clampDimensions(w, h, maxW, maxH) {
    maxW = maxW || 800;
    maxH = maxH || 600;
    if (!(w > 0) || !(h > 0)) return { width: 0, height: 0 };
    var ratio = Math.min(maxW / w, maxH / h, 1);
    return { width: Math.max(1, Math.round(w * ratio)), height: Math.max(1, Math.round(h * ratio)) };
  }

  function getPreset(name) { return PRESETS[name] || PRESETS.balanced; }

  function normalizeExportScale(scale) {
    var n = Number(scale);
    return EXPORT_SCALES.indexOf(n) !== -1 ? n : 1;
  }

  function getExportDimensions(width, height, scale) {
    var s = normalizeExportScale(scale);
    if (!(width > 0) || !(height > 0)) return { width: 0, height: 0, scale: s };
    return { width: Math.round(width * s), height: Math.round(height * s), scale: s };
  }

  function buildSvg(points, width, height, pointSize, palette, scale) {
    var dims = getExportDimensions(width, height, scale);
    var bg = (palette && palette.bg) || '#ffffff';
    var dot = (palette && palette.dot) || '#000000';
    var r = Number(pointSize) || 1.5;
    var parts = [];
    for (var i = 0; i < points.length; i += 2) {
      parts.push('<circle cx="' + Number(points[i]).toFixed(1) + '" cy="' + Number(points[i + 1]).toFixed(1) + '" r="' + r + '"/>');
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + dims.width + '" height="' + dims.height + '" viewBox="0 0 ' + width + ' ' + height + '">' +
      '<rect width="100%" height="100%" fill="' + bg + '"/><g fill="' + dot + '">' + parts.join('') + '</g></svg>';
  }

  global.DOTS = {
    PRESETS: PRESETS,
    EXPORT_SCALES: EXPORT_SCALES,
    clampDimensions: clampDimensions,
    getPreset: getPreset,
    normalizeExportScale: normalizeExportScale,
    getExportDimensions: getExportDimensions,
    buildSvg: buildSvg
  };
})(typeof window !== 'undefined' ? window : this);
