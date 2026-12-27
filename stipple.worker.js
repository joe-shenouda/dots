/* Dedicated Web Worker for Weighted Voronoi Stippling (Lloyd relaxation). */
'use strict';

if (typeof self !== 'undefined' && typeof self.importScripts === 'function') {
  self.importScripts('vendor/d3-delaunay.v6.min.js');
}

function runStippling(params, onProgress) {
  var data = params.data;
  var width = params.width;
  var height = params.height;
  var n = params.n;
  var iterations = Math.max(1, Number(params.iterations) || 30);
  var DelaunayCtor = (params.Delaunay) || (typeof d3 !== 'undefined' && d3.Delaunay);
  if (!DelaunayCtor) {
    throw new Error('d3.Delaunay is not available');
  }

  var points = new Float64Array(n * 2);
  var c = new Float64Array(n * 2);
  var s = new Float64Array(n);

  for (var i = 0; i < n; ++i) {
    for (var j = 0; j < 30; ++j) {
      var x = points[i * 2] = Math.floor(Math.random() * width);
      var y = points[i * 2 + 1] = Math.floor(Math.random() * height);
      if (Math.random() < data[y * width + x]) break;
    }
  }

  var delaunay = new DelaunayCtor(points);

  for (var k = 0; k < iterations; ++k) {
    c.fill(0);
    s.fill(0);

    var idx;
    for (var py = 0; py < height; ++py) {
      for (var px = 0; px < width; ++px) {
        var weight = data[py * width + px];
        idx = delaunay.find(px + 0.5, py + 0.5);
        s[idx] += weight;
        c[idx * 2] += weight * (px + 0.5);
        c[idx * 2 + 1] += weight * (py + 0.5);
      }
    }

    var jitter = Math.pow(k + 1, -0.8) * 10;
    for (var p = 0; p < n; ++p) {
      var x0 = points[p * 2];
      var y0 = points[p * 2 + 1];
      var x1 = s[p] ? c[p * 2] / s[p] : x0;
      var y1 = s[p] ? c[p * 2 + 1] / s[p] : y0;
      points[p * 2] = x0 + (x1 - x0) * 1.8 + (Math.random() - 0.5) * jitter;
      points[p * 2 + 1] = y0 + (y1 - y0) * 1.8 + (Math.random() - 0.5) * jitter;
    }

    delaunay = new DelaunayCtor(points);
    if (onProgress) onProgress(points, k);
  }

  return points;
}

if (typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = function (event) {
    var msg = event.data || {};
    var points = runStippling(msg, function (pts, iter) {
      self.postMessage({ points: pts, iteration: iter });
    });
    self.postMessage({ points: points, done: true });
    if (typeof self.close === 'function') self.close();
  };
}
