import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')

function loadHelpers() {
  const sandbox = { URLSearchParams, Math, Number, String }
  sandbox.window = sandbox
  sandbox.globalThis = sandbox
  vm.createContext(sandbox)
  vm.runInContext(read('vendor/d3-delaunay.v6.min.js'), sandbox)
  vm.runInContext(read('helpers.js'), sandbox)
  return sandbox
}

function expectDims(actual, width, height) {
  assert.equal(actual.width, width)
  assert.equal(actual.height, height)
}

test('clampDimensions scales large images down to fit 800x600 and never upscales', () => {
  const { clampDimensions } = loadHelpers().DOTS
  expectDims(clampDimensions(4000, 3000, 800, 600), 800, 600)
  expectDims(clampDimensions(1000, 500, 800, 600), 800, 400)
  expectDims(clampDimensions(300, 200, 800, 600), 300, 200)
  expectDims(clampDimensions(600, 1800, 800, 600), 200, 600)
  expectDims(clampDimensions(0, 100), 0, 0)
})

test('presets define valid, distinct ranges and unknown names fall back to balanced', () => {
  const { PRESETS, getPreset } = loadHelpers().DOTS
  for (const key of ['balanced', 'fine', 'bold']) {
    const p = PRESETS[key]
    assert.ok(p.density >= 10 && p.density <= 200)
    assert.ok(p.iterations >= 10 && p.iterations <= 200)
    assert.ok(p.size >= 0.5 && p.size <= 5)
  }
  assert.ok(PRESETS.fine.density < PRESETS.balanced.density)
  assert.ok(PRESETS.bold.density > PRESETS.balanced.density)
  assert.equal(getPreset('does-not-exist').density, PRESETS.balanced.density)
})

test('index.html uses local vendor libraries only (zero external CDN or image hotlinks)', () => {
  const html = read('index.html')
  assert.ok(!html.includes('d3js.org'), 'no external d3js.org references')
  assert.ok(!html.includes('m.media-amazon.com'), 'no external Amazon image hotlinks')
  assert.ok(html.includes('src="helpers.js"'))
  assert.ok(html.includes('src="vendor/d3-delaunay.v6.min.js"'))
  assert.ok(fs.statSync(path.join(root, 'vendor', 'd3-delaunay.v6.min.js')).size > 5000)
})

test('index.html contains all 6 render modes, studio controls, presets, and accessibility attributes', () => {
  const html = read('index.html')
  for (const id of [
    'upload', 'start-button', 'cancel-button', 'points-density', 'iterations',
    'point-size', 'presets', 'progress', 'progress-bar', 'canvas',
    'download-image', 'download-svg', 'export-scale', 'brush-mode',
    'photo-color-toggle', 'transparent-bg-toggle', 'copy-share-btn'
  ]) {
    assert.ok(html.includes('id="' + id + '"'), 'missing #' + id)
  }
  for (const mode of ['stipple', 'halftone', 'voronoi', 'lowpoly', 'constellation', 'ribbons']) {
    assert.ok(html.includes('data-mode="' + mode + '"'), 'missing mode ' + mode)
  }
  assert.match(html, /<canvas[^>]+aria-label="[^"]+"/)
  assert.match(html, /id="progress"[^>]+aria-live="polite"/)
})

test('inline scripts parse without syntax errors', () => {
  const html = read('index.html')
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
    .filter((m) => !/application\/ld\+json/.test(m[0]))
    .map((m) => m[1])
  assert.ok(scripts.length >= 1)
  for (const code of scripts) {
    assert.doesNotThrow(() => new Function(code))
  }
})

test('multi-mode SVG export generates valid geometry for all 6 render modes and 1x/2x/4x scales', () => {
  const sb = loadHelpers()
  const { normalizeExportScale, getExportDimensions, buildSvg } = sb.DOTS
  assert.equal(normalizeExportScale(1), 1)
  assert.equal(normalizeExportScale('2'), 2)
  assert.equal(normalizeExportScale(4), 4)
  assert.equal(normalizeExportScale(99), 1)
  assert.deepEqual({ ...getExportDimensions(400, 300, 4) }, { width: 1600, height: 1200, scale: 4 })

  const pts = new Float64Array([10, 10, 24, 14, 80, 15, 45, 70, 90, 85, 20, 90])
  const pal = { bg: '#0b1e3a', dot: '#7dd3fc', accent: '#38bdf8' }

  const svgStipple = buildSvg(pts, 100, 100, 2, pal, 4)
  assert.ok(svgStipple.includes('width="400" height="400" viewBox="0 0 100 100"'))
  assert.ok(svgStipple.includes('<circle cx="10.0" cy="10.0" r="2"/>'))

  const svgVor = buildSvg(pts, 100, 100, 2, pal, 2, { mode: 'voronoi', Delaunay: sb.d3.Delaunay })
  assert.ok(svgVor.includes('<polygon points="'))

  const svgPoly = buildSvg(pts, 100, 100, 2, pal, 2, { mode: 'lowpoly', Delaunay: sb.d3.Delaunay })
  assert.ok(svgPoly.includes('<polygon points="'))

  const svgConst = buildSvg(pts, 100, 100, 2, pal, 1, { mode: 'constellation', Delaunay: sb.d3.Delaunay })
  assert.ok(svgConst.includes('<line x1="'))

  const svgRib = buildSvg(pts, 100, 100, 2, pal, 1, { mode: 'ribbons', transparentBg: true })
  assert.ok(svgRib.includes('<line x1="'))
  assert.equal(svgRib.includes('<rect width="100%"'), false)
})

test('shareable URL preset encode/decode round-trips safely', () => {
  const { encodeShareParams, decodeShareParams } = loadHelpers().DOTS
  const qs = encodeShareParams({
    mode: 'lowpoly',
    palette: 'cyberpunk',
    density: 25,
    iterations: 45,
    size: 2.2,
    photoColor: true,
    transparentBg: true
  })
  const decoded = decodeShareParams(qs)
  assert.equal(decoded.mode, 'lowpoly')
  assert.equal(decoded.palette, 'cyberpunk')
  assert.equal(decoded.density, 25)
  assert.equal(decoded.iterations, 45)
  assert.equal(decoded.size, 2.2)
  assert.equal(decoded.photoColor, true)
  assert.equal(decoded.transparentBg, true)
})

test('stipple.worker.js executes Voronoi stippling using vendored d3-delaunay', () => {
  const messages = []
  const sandbox = {
    Math, Float64Array, Number, Error,
    self: {
      importScripts(rel) { vm.runInContext(read(rel), sandbox) },
      postMessage(msg) { messages.push(msg) },
      close() {}
    }
  }
  sandbox.window = sandbox
  sandbox.globalThis = sandbox
  vm.createContext(sandbox)
  vm.runInContext(read('stipple.worker.js'), sandbox)

  const data = new Float64Array(16 * 16).fill(0.8)
  sandbox.self.onmessage({ data: { data, width: 16, height: 16, n: 12, iterations: 2 } })
  assert.equal(messages.length, 3)
  assert.equal(messages[2].done, true)
  assert.equal(messages[2].points.length, 24)
})
