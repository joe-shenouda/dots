(function (global) {
  'use strict';

  var PRESETS = {
    balanced: { density: 40, iterations: 30, size: 1.6 },
    fine: { density: 18, iterations: 55, size: 1.1 },
    bold: { density: 85, iterations: 24, size: 2.5 }
  };

  var EXPORT_SCALES = [1, 2, 4];

  var RENDER_MODES = [
    { id: 'stipple', label: 'Voronoi Stipple' },
    { id: 'halftone', label: 'Variable Halftone' },
    { id: 'voronoi', label: 'Stained-Glass Voronoi' },
    { id: 'lowpoly', label: 'Delaunay Low-Poly' },
    { id: 'constellation', label: 'Constellation Mesh' },
    { id: 'ribbons', label: 'Flow-Field Ribbons' }
  ];

  var PALETTES = {
    classic: { label: 'Classic Ink', bg: '#ffffff', dot: '#111827', accent: '#4b5563' },
    blueprint: { label: 'Blueprint', bg: '#0b1e3a', dot: '#7dd3fc', accent: '#38bdf8' },
    sunset: { label: 'Sunset', bg: '#fff7ed', dot: '#c2410c', accent: '#f97316' },
    invert: { label: 'Obsidian', bg: '#050810', dot: '#f8fafc', accent: '#94a3b8' },
    forest: { label: 'Forest', bg: '#f0fdf4', dot: '#166534', accent: '#22c55e' },
    cyberpunk: { label: 'Cyberpunk Neon', bg: '#090418', dot: '#f43f5e', accent: '#22d3ee' },
    riso: { label: 'Risograph', bg: '#fefce8', dot: '#1d4ed8', accent: '#e11d48' },
    gold: { label: 'Gold Foil', bg: '#0c0a09', dot: '#facc15', accent: '#d97706' }
  };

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

  function normalizeRenderMode(mode) {
    for (var i = 0; i < RENDER_MODES.length; i++) {
      if (RENDER_MODES[i].id === mode) return mode;
    }
    return 'stipple';
  }

  function getExportDimensions(width, height, scale) {
    var s = normalizeExportScale(scale);
    if (!(width > 0) || !(height > 0)) return { width: 0, height: 0, scale: s };
    return { width: Math.round(width * s), height: Math.round(height * s), scale: s };
  }

  function rgbHex(r, g, b) {
    var toHex = function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); };
    return '#' + toHex(r) + toHex(g) + toHex(b);
  }

  function sampleColor(rgba, width, height, x, y) {
    if (!rgba) return null;
    var ix = Math.max(0, Math.min(width - 1, Math.floor(x)));
    var iy = Math.max(0, Math.min(height - 1, Math.floor(y)));
    var o = (iy * width + ix) * 4;
    return rgbHex(rgba[o], rgba[o + 1], rgba[o + 2]);
  }

  function sampleDarkness(darkness, width, height, x, y) {
    if (!darkness) return 0.5;
    var ix = Math.max(0, Math.min(width - 1, Math.floor(x)));
    var iy = Math.max(0, Math.min(height - 1, Math.floor(y)));
    return darkness[iy * width + ix] || 0;
  }

  function encodeShareParams(cfg) {
    var p = new URLSearchParams();
    p.set('mode', normalizeRenderMode(cfg.mode));
    p.set('palette', PALETTES[cfg.palette] ? cfg.palette : 'classic');
    p.set('density', String(Math.max(10, Math.min(200, Number(cfg.density) || 40))));
    p.set('iterations', String(Math.max(10, Math.min(200, Number(cfg.iterations) || 30))));
    p.set('size', String(Math.max(0.5, Math.min(5, Number(cfg.size) || 1.6))));
    if (cfg.photoColor) p.set('color', '1');
    if (cfg.transparentBg) p.set('trans', '1');
    return '?' + p.toString();
  }

  function decodeShareParams(search) {
    var p = new URLSearchParams(search || '');
    return {
      mode: normalizeRenderMode(p.get('mode') || 'stipple'),
      palette: PALETTES[p.get('palette')] ? p.get('palette') : 'classic',
      density: p.get('density') ? Math.max(10, Math.min(200, Number(p.get('density')) || 40)) : null,
      iterations: p.get('iterations') ? Math.max(10, Math.min(200, Number(p.get('iterations')) || 30)) : null,
      size: p.get('size') ? Math.max(0.5, Math.min(5, Number(p.get('size')) || 1.6)) : null,
      photoColor: p.get('color') === '1',
      transparentBg: p.get('trans') === '1'
    };
  }

  function buildSvg(points, width, height, pointSize, palette, scale, options) {
    var dims = getExportDimensions(width, height, scale);
    var bg = (palette && palette.bg) || '#ffffff';
    var dot = (palette && palette.dot) || '#000000';
    var accent = (palette && palette.accent) || dot;
    var r = Number(pointSize) || 1.5;
    var opts = options || {};
    var mode = normalizeRenderMode(opts.mode || 'stipple');
    var rgba = opts.photoColor ? opts.rgba : null;
    var darkness = opts.darkness || null;
    var DelaunayCtor = opts.Delaunay || (typeof d3 !== 'undefined' && d3.Delaunay) || null;
    var bgRect = opts.transparentBg ? '' : '<rect width="100%" height="100%" fill="' + bg + '"/>';
    var parts = [];

    if ((mode === 'voronoi' || mode === 'lowpoly' || mode === 'constellation') && DelaunayCtor && points.length >= 6) {
      var del = new DelaunayCtor(points);
      if (mode === 'voronoi') {
        var vor = del.voronoi([0, 0, width, height]);
        for (var i = 0; i < points.length; i += 2) {
          var poly = vor.cellPolygon(i >> 1);
          if (!poly || poly.length < 3) continue;
          var fill = (rgba && sampleColor(rgba, width, height, points[i], points[i + 1])) || (i % 4 === 0 ? accent : dot);
          var ptsStr = poly.map(function (pt) { return pt[0].toFixed(1) + ',' + pt[1].toFixed(1); }).join(' ');
          parts.push('<polygon points="' + ptsStr + '" fill="' + fill + '" stroke="' + bg + '" stroke-width="0.7"/>');
        }
      } else if (mode === 'lowpoly') {
        var tris = del.triangles;
        for (var t = 0; t < tris.length; t += 3) {
          var i0 = tris[t] * 2, i1 = tris[t + 1] * 2, i2 = tris[t + 2] * 2;
          var cx = (points[i0] + points[i1] + points[i2]) / 3;
          var cy = (points[i0 + 1] + points[i1 + 1] + points[i2 + 1]) / 3;
          var tFill = (rgba && sampleColor(rgba, width, height, cx, cy)) || (t % 6 === 0 ? accent : dot);
          parts.push('<polygon points="' +
            points[i0].toFixed(1) + ',' + points[i0 + 1].toFixed(1) + ' ' +
            points[i1].toFixed(1) + ',' + points[i1 + 1].toFixed(1) + ' ' +
            points[i2].toFixed(1) + ',' + points[i2 + 1].toFixed(1) +
            '" fill="' + tFill + '" stroke="' + tFill + '" stroke-width="0.4"/>');
        }
      } else {
        var edges = [];
        var trisC = del.triangles;
        var maxDistSq = Math.pow(Math.max(18, r * 14), 2);
        for (var c = 0; c < trisC.length; c += 3) {
          var pairs = [[trisC[c], trisC[c + 1]], [trisC[c + 1], trisC[c + 2]], [trisC[c + 2], trisC[c]]];
          for (var k = 0; k < 3; k++) {
            var a = pairs[k][0] * 2, b = pairs[k][1] * 2;
            var dx = points[a] - points[b], dy = points[a + 1] - points[b + 1];
            if (dx * dx + dy * dy <= maxDistSq) {
              edges.push('<line x1="' + points[a].toFixed(1) + '" y1="' + points[a + 1].toFixed(1) + '" x2="' + points[b].toFixed(1) + '" y2="' + points[b + 1].toFixed(1) + '"/>');
            }
          }
        }
        parts.push('<g stroke="' + accent + '" stroke-width="0.65" stroke-opacity="0.45">' + edges.join('') + '</g>');
        var nodes = [];
        for (var n = 0; n < points.length; n += 2) {
          nodes.push('<circle cx="' + Number(points[n]).toFixed(1) + '" cy="' + Number(points[n + 1]).toFixed(1) + '" r="' + (r * 0.85).toFixed(2) + '"/>');
        }
        parts.push('<g fill="' + dot + '">' + nodes.join('') + '</g>');
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + dims.width + '" height="' + dims.height + '" viewBox="0 0 ' + width + ' ' + height + '">' +
        bgRect + parts.join('') + '</svg>';
    }

    if (mode === 'ribbons') {
      for (var j = 0; j < points.length; j += 2) {
        var rx = Number(points[j]), ry = Number(points[j + 1]);
        var dVal = sampleDarkness(darkness, width, height, rx, ry);
        var ang = (Math.sin(rx * 0.025) + Math.cos(ry * 0.025)) * Math.PI;
        var len = 4 + dVal * (r * 6.5);
        var strokeCol = (rgba && sampleColor(rgba, width, height, rx, ry)) || dot;
        parts.push('<line x1="' + (rx - Math.cos(ang) * len * 0.5).toFixed(1) + '" y1="' + (ry - Math.sin(ang) * len * 0.5).toFixed(1) +
          '" x2="' + (rx + Math.cos(ang) * len * 0.5).toFixed(1) + '" y2="' + (ry + Math.sin(ang) * len * 0.5).toFixed(1) +
          '" stroke="' + strokeCol + '" stroke-width="' + Math.max(0.7, r * 0.7).toFixed(2) + '" stroke-linecap="round"/>');
      }
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + dims.width + '" height="' + dims.height + '" viewBox="0 0 ' + width + ' ' + height + '">' +
        bgRect + parts.join('') + '</svg>';
    }

    for (var p = 0; p < points.length; p += 2) {
      var px = Number(points[p]), py = Number(points[p + 1]);
      var rad = mode === 'halftone' ? Math.max(0.45, r * (0.35 + sampleDarkness(darkness, width, height, px, py) * 1.45)) : r;
      if (rgba) {
        var col = sampleColor(rgba, width, height, px, py) || dot;
        parts.push('<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + (mode === 'halftone' ? rad.toFixed(2) : rad) + '" fill="' + col + '"/>');
      } else {
        parts.push('<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + (mode === 'halftone' ? rad.toFixed(2) : rad) + '"/>');
      }
    }
    var group = rgba ? parts.join('') : '<g fill="' + dot + '">' + parts.join('') + '</g>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + dims.width + '" height="' + dims.height + '" viewBox="0 0 ' + width + ' ' + height + '">' +
      bgRect + group + '</svg>';
  }

  global.DOTS = {
    PRESETS: PRESETS,
    EXPORT_SCALES: EXPORT_SCALES,
    RENDER_MODES: RENDER_MODES,
    PALETTES: PALETTES,
    clampDimensions: clampDimensions,
    getPreset: getPreset,
    normalizeExportScale: normalizeExportScale,
    normalizeRenderMode: normalizeRenderMode,
    getExportDimensions: getExportDimensions,
    sampleColor: sampleColor,
    sampleDarkness: sampleDarkness,
    encodeShareParams: encodeShareParams,
    decodeShareParams: decodeShareParams,
    buildSvg: buildSvg
  };
})(typeof window !== 'undefined' ? window : this);
