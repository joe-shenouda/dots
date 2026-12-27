import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')

function loadHelpers() {
  const sandbox = {}
  sandbox.window = sandbox
  vm.createContext(sandbox)
  vm.runInContext(read('helpers.js'), sandbox)
  return sandbox.DOTS
}

function expectDims(actual, width, height) {
  assert.equal(actual.width, width)
  assert.equal(actual.height, height)
}

test('clampDimensions scales large images down to fit 800x600 and never upscales', () => {
  const { clampDimensions } = loadHelpers()
  expectDims(clampDimensions(4000, 3000, 800, 600), 800, 600)
  expectDims(clampDimensions(1000, 500, 800, 600), 800, 400)
  expectDims(clampDimensions(300, 200, 800, 600), 300, 200)
  expectDims(clampDimensions(600, 1800, 800, 600), 200, 600)
  expectDims(clampDimensions(0, 100), 0, 0)
})

test('presets define valid, distinct ranges and unknown names fall back to balanced', () => {
  const { PRESETS, getPreset } = loadHelpers()
  for (const key of ['balanced', 'fine', 'bold']) {
    const p = PRESETS[key]
    assert.ok(p.density >= 10 && p.density <= 200)
    assert.ok(p.iterations >= 10 && p.iterations <= 200)
    assert.ok(p.size >= 0.5 && p.size <= 5)
  }
  assert.ok(PRESETS.fine.density < PRESETS.balanced.density, 'fine detail uses more points')
  assert.ok(PRESETS.bold.density > PRESETS.balanced.density, 'bold uses fewer, larger dots')
  assert.equal(getPreset('does-not-exist').density, PRESETS.balanced.density)
})

test('index.html uses local vendor libraries only (no d3js.org CDN)', () => {
  const html = read('index.html')
  assert.ok(!html.includes('d3js.org'), 'no external d3js.org references')
  assert.ok(html.includes('src="helpers.js"'))
  assert.ok(html.includes('src="vendor/d3-delaunay.v6.min.js"'))
  assert.ok(fs.statSync(path.join(root, 'vendor', 'd3-delaunay.v6.min.js')).size > 5000)
})

test('index.html contains the controls, presets and accessibility attributes', () => {
  const html = read('index.html')
  for (const id of ['upload', 'start-button', 'points-density', 'iterations', 'point-size', 'presets', 'progress', 'progress-bar', 'canvas', 'download-image']) {
    assert.ok(html.includes('id="' + id + '"'), 'missing #' + id)
  }
  assert.match(html, /<canvas[^>]+aria-label="[^"]+"/)
  assert.match(html, /id="progress"[^>]+aria-live="polite"/)
  for (const preset of ['balanced', 'fine', 'bold']) {
    assert.ok(html.includes('data-preset="' + preset + '"'), 'missing preset ' + preset)
  }
})

test('inline scripts parse without syntax errors', () => {
  const html = read('index.html')
  const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].filter((m) => !/application\/ld\+json/.test(m[0])).map((m) => m[1])
  assert.ok(scripts.length >= 1)
  for (const code of scripts) {
    assert.doesNotThrow(() => new Function(code))
  }
})

test('export scale helpers normalize 1x/2x/4x and scale dimensions & SVG output', () => {
  const { normalizeExportScale, getExportDimensions, buildSvg } = loadHelpers()
  assert.equal(normalizeExportScale(1), 1)
  assert.equal(normalizeExportScale('2'), 2)
  assert.equal(normalizeExportScale(4), 4)
  assert.equal(normalizeExportScale(99), 1)

  assert.deepEqual({ ...getExportDimensions(400, 300, 2) }, { width: 800, height: 600, scale: 2 })
  assert.deepEqual({ ...getExportDimensions(400, 300, 4) }, { width: 1600, height: 1200, scale: 4 })

  const svg = buildSvg(new Float64Array([10.25, 20.5, 30, 40]), 400, 300, 2, { bg: '#0b1e3a', dot: '#7dd3fc' }, 4)
  assert.ok(svg.includes('width="1600" height="1200" viewBox="0 0 400 300"'))
  assert.ok(svg.includes('fill="#0b1e3a"'))
  assert.ok(svg.includes('<circle cx="10.3" cy="20.5" r="2"/>'))
})

test('stipple.worker.js executes Voronoi stippling using vendored d3-delaunay', () => {
  const messages = []
  const sandbox = {
    Math,
    Float64Array,
    Number,
    Error,
    self: {
      importScripts(rel) {
        vm.runInContext(read(rel), sandbox)
      },
      postMessage(msg) {
        messages.push(msg)
      },
      close() {}
    }
  }
  sandbox.window = sandbox
  sandbox.globalThis = sandbox
  vm.createContext(sandbox)
  vm.runInContext(read('stipple.worker.js'), sandbox)
  assert.equal(typeof sandbox.self.onmessage, 'function')

  const data = new Float64Array(16 * 16).fill(0.8)
  sandbox.self.onmessage({ data: { data, width: 16, height: 16, n: 12, iterations: 2 } })
  assert.equal(messages.length, 3)
  assert.equal(messages[0].iteration, 0)
  assert.equal(messages[1].iteration, 1)
  assert.equal(messages[2].done, true)
  assert.equal(messages[2].points.length, 24)
})

test('index.html exposes export-scale selector, cancel button, and stray list.m3u is absent', () => {
  const html = read('index.html')
  assert.ok(html.includes('id="export-scale"'))
  assert.ok(html.includes('id="cancel-button"'))
  assert.ok(html.includes('stipple.worker.js'))
  assert.equal(fs.existsSync(path.join(root, 'list.m3u')), false)
})

