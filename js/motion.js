/* ============================================================
   SVG 帧动画引擎 — 移植自 RIDE 图册的 catalogSvgMotion
   读取 data-ride-motion / data-values / data-times / data-splines
   用 requestAnimationFrame + 三次贝塞尔缓动插值驱动 SVG 属性
   ============================================================ */
(function () {
  const states = new WeakMap();
  const playing = new Set();
  const numbers = /-?(?:\d+\.?\d*|\.\d+)/g;
  let frameRequest = 0;
  let lastPaint = -Infinity;

  function cubic(t, first, second) {
    const inverse = 1 - t;
    return 3 * inverse * inverse * t * first + 3 * inverse * t * t * second + t * t * t;
  }

  function ease(progress, [x1, y1, x2, y2]) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 12; i++) {
      const t = (lo + hi) / 2;
      if (cubic(t, x1, x2) < progress) lo = t; else hi = t;
    }
    return cubic((lo + hi) / 2, y1, y2);
  }

  function track(marker) {
    const { rideMotion: name, values, duration, begin, transform, times, splines } = marker.dataset;
    const target = marker.parentElement;
    const keys = values.split(';').map(v => v.match(numbers).map(Number));
    const offsets = times ? times.split(';').map(Number) : keys.map((_, i) => i / (keys.length - 1));
    const curves = splines ? splines.split(';').map(c => c.match(numbers).map(Number)) : null;
    const path = name === 'd' ? values.split(';', 1)[0].trim() : '';
    return {
      target, name, keys, offsets, curves, transform, path,
      duration: parseFloat(duration) * 1000,
      delay: parseFloat(begin || '0') * 1000,
      original: target.getAttribute(name), previous: null
    };
  }

  function frameValue(t, elapsed) {
    const { keys, offsets, curves, duration, delay, transform, path } = t;
    const progress = ((elapsed - delay) % duration + duration) % duration / duration;
    let segment = 0;
    while (segment < offsets.length - 2 && progress > offsets[segment + 1]) segment++;
    let mix = (progress - offsets[segment]) / (offsets[segment + 1] - offsets[segment]);
    if (curves && mix > 0 && mix < 1) mix = ease(mix, curves[segment]);
    const next = keys[segment + 1];
    const values = keys[segment].map((v, i) => (v + (next[i] - v) * mix));
    if (transform) return `${transform}(${values.join(' ')})`;
    if (path) {
      let index = 0;
      return path.replace(numbers, () => ` ${values[index++]}`);
    }
    return values[0];
  }

  function paint(state, now) {
    const elapsed = Math.max(0, now - state.started);
    for (const t of state.tracks) {
      const value = frameValue(t, elapsed);
      if (t.previous !== value) {
        t.target.setAttribute(t.name, value);
        t.previous = value;
      }
    }
  }

  function tick(now) {
    frameRequest = 0;
    if (now - lastPaint >= 28) {
      for (const state of playing) paint(state, now);
      lastPaint = now;
    }
    if (playing.size) frameRequest = requestAnimationFrame(tick);
  }

  function stop(stage, restore) {
    const state = states.get(stage);
    if (!state) return;
    playing.delete(state);
    stage.removeAttribute('data-motion-playing');
    if (restore) {
      for (const t of state.tracks) {
        if (t.previous === null) continue;
        if (t.original === null) t.target.removeAttribute(t.name);
        else t.target.setAttribute(t.name, t.original);
        t.previous = null;
      }
    }
  }

  function sync(stage, visible, reduced) {
    if (!visible || reduced) { stop(stage, reduced); return; }
    let state = states.get(stage);
    if (!state) {
      state = { tracks: [...stage.querySelectorAll('[data-ride-motion]')].map(track) };
      states.set(stage, state);
    }
    if (playing.has(state) || !state.tracks.length) return;
    state.started = performance.now();
    paint(state, state.started);
    stage.setAttribute('data-motion-playing', '');
    playing.add(state);
    if (!frameRequest) frameRequest = requestAnimationFrame(tick);
  }

  window.svgMotion = { sync, stop };
})();
