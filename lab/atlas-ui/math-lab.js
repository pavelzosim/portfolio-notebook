import { centerSchematic } from './article-navigation.js?v=review-294';
import { flight, lambert, emitterDirection, distortUv, cosineSpot, uvShearSlope, FUNCTIONS, midpointIntegral } from '../../scripts/technical-art-math-core.js?v=review-279';

const blue = 'var(--blue)';
const ink = 'var(--ink)';
const muted = 'var(--muted)';
const grid = 'var(--line)';
const format = (value, digits = 4) => {
  const rounded = Number(value.toFixed(digits));
  return String(rounded).replace('-', '−');
};
const coord = value => Number(value.toFixed(2));

function metric(name, value) {
  const fragment = document.createDocumentFragment();
  const label = document.createElement('strong');
  label.textContent = name;
  fragment.append(label, value);
  return fragment;
}

function metricLine(fields, prefix = '', separator = ' · ') {
  const line = document.createDocumentFragment();
  if (prefix) line.append(prefix);
  fields.forEach(([name, value], index) => {
    if (index) line.append(separator);
    line.append(metric(name, value));
  });
  return line;
}

const line = (x1, y1, x2, y2, stroke = grid, attributes = '') =>
  `<line x1="${coord(x1)}" y1="${coord(y1)}" x2="${coord(x2)}" y2="${coord(y2)}" stroke="${stroke}" ${attributes}/>`;
const label = (x, y, text, fill = ink, anchor = 'start', size = 15) =>
  `<text x="${coord(x)}" y="${coord(y)}" fill="${fill}" text-anchor="${anchor}" font-size="${size}">${text}</text>`;
const point = (x, y, fill = blue) =>
  `<circle cx="${coord(x)}" cy="${coord(y)}" r="3.5" fill="${fill}"/>`;
const curve = (start, end, steps, x, y) => Array.from({ length: steps + 1 }, (_, i) => {
  const t = start + (end - start) * i / steps;
  return `${i === 0 ? 'M' : 'L'}${coord(x(t))} ${coord(y(t))}`;
}).join(' ');

function flightDiagram(angle, distance, { sin, cos, height }) {
  const x = 28, y = 176, length = 111;
  const endX = x + length * cos, endY = y - length * sin;
  const cx = 338, cy = 108, radius = 64;
  const px = cx + radius * cos, py = cy - radius * sin;
  const angleArc = (originX, originY) => angle === 0 ? '' :
    `<path d="M${originX + 27} ${originY} A27 27 0 0 0 ${coord(originX + 27 * cos)} ${coord(originY - 27 * sin)}" fill="none" stroke="${muted}"/>`;

  return [
    line(224, 17, 224, 203),
    `<path d="M${x} ${y} H${coord(endX)} V${coord(endY)} Z" fill="${blue}" fill-opacity=".06"/>`,
    line(x, y, endX, y, muted, 'data-side="unused"'),
    line(x, y, endX, endY, ink, 'data-side="given" stroke-width="1.75" stroke-dasharray="6 4"'),
    line(endX, y, endX, endY, blue, 'data-side="computed" stroke-width="2"'),
    y - endY >= 9
      ? `<path d="M${coord(endX - 9)} ${y}v-9h9" fill="none" stroke="${muted}"/>`
      : '',
    angleArc(x, y),
    `<path d="M-11 -2H-2L-6 -9H-2L5 -2H12L16 0L12 2H5L-2 9H-6L-2 2H-11Z" fill="${ink}" transform="translate(${coord(endX)} ${coord(endY)}) rotate(${-angle})"/>`,
    label(26, 31, `GIVEN · ${distance}m`),
    label(26, 53, `FIND · ${format(height, 1)}m`, blue),
    label(26, 201, `${angle}°`, ink),
    label(109, 201, 'Ground', muted),
    line(253, cy, 424, cy),
    line(cx, 24, cx, 192),
    `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="${muted}"/>`,
    line(cx, cy, px, cy, muted),
    line(px, cy, px, py, muted, 'stroke-dasharray="3 3"'),
    line(cx, cy, px, py, ink, 'stroke-width="2"'),
    angleArc(cx, cy),
    point(px, py),
    label(418, cy - 8, 'x'),
    label(cx + 7, 32, 'y'),
    label(cx, 201, '(cos θ, sin θ)', blue, 'middle')
  ].join('');
}

const uvTile = { y: 45, size: 160 };

function textureGrid(x, shift) {
  const { y, size } = uvTile;
  const tile = `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="var(--surface)" stroke="${muted}"/>`;
  const horizontal = Array.from({ length: 7 }, (_, i) => {
    const row = y + size * (i + 1) / 8;
    return line(x, row, x + size, row, grid);
  }).join('');
  if (!shift) {
    const vertical = Array.from({ length: 7 }, (_, i) => {
      const column = x + size * (i + 1) / 8;
      return line(column, y, column, y + size, muted);
    }).join('');
    return tile + horizontal + vertical;
  }

  // A contour stays at a fixed sampled U. In display coordinates its
  // position is therefore that sampled U minus the UV offset at this V.
  const warped = Array.from({ length: 25 }, (_, i) => {
    const sampleU = (i - 8) / 8;
    const path = curve(0, 1, 96, v => x + size * (sampleU - shift(v)), v => y + size * (1 - v));
    return `<path d="${path}" fill="none" stroke="${blue}"/>`;
  }).join('');
  return tile + horizontal +
    `<defs><clipPath id="uv-grid-clip"><rect x="${x}" y="${y}" width="${size}" height="${size}"/></clipPath></defs>` +
    `<g clip-path="url(#uv-grid-clip)">${warped}</g>`;
}

function warpedUV(shift, title) {
  return [
    label(32, 27, 'STRAIGHT GRID', muted),
    label(248, 27, title, blue),
    textureGrid(32),
    arrow(201, 125, 237, 125, muted),
    textureGrid(248, shift),
    label(32, 223, 'U →', muted),
    label(248, 223, 'U →', muted)
  ].join('');
}

function softSpotUV(radius) {
  const { y, size } = uvTile;
  const x = u => 32 + size * u;
  const profileY = mask => y + size * (1 - mask);
  const profile = curve(0, 1, 128, x, u => profileY(cosineSpot(Math.abs(u - 0.5), radius)));
  const stops = Array.from({ length: 65 }, (_, i) => {
    const t = i / 64;
    const gray = Math.round(cosineSpot(t * radius, radius) * 255);
    return `<stop offset="${t}" stop-color="rgb(${gray} ${gray} ${gray})"/>`;
  }).join('');
  return [
    label(32, 27, 'CENTER PROFILE', muted),
    label(248, 27, 'SOFT SPOT', blue),
    line(x(0), profileY(0), x(1), profileY(0), muted),
    line(x(0), profileY(1), x(1), profileY(1), grid),
    line(x(0.5), y, x(0.5), y + size, grid, 'stroke-dasharray="3 3"'),
    `<path d="${profile}" fill="none" stroke="${blue}" stroke-width="2"/>`,
    label(25, profileY(1) + 5, '1', muted, 'end'),
    label(25, profileY(0) + 5, '0', muted, 'end'),
    label(x(0.5), 223, 'U = 0.5', muted, 'middle'),
    arrow(201, 125, 237, 125, muted),
    `<defs><radialGradient id="uv-soft-spot" cx="50%" cy="50%" r="${radius * 100}%">${stops}</radialGradient></defs>`,
    `<rect x="248" y="${y}" width="${size}" height="${size}" fill="url(#uv-soft-spot)" stroke="${muted}"/>`
  ].join('');
}

function arrow(x, y, toX, toY, color, dashed = false) {
  const rotation = Math.atan2(toY - y, toX - x) * 180 / Math.PI;
  return line(x, y, toX, toY, color, dashed ? 'stroke-width="2" stroke-dasharray="5 4"' : 'stroke-width="2"') +
    `<path d="M0 0L-9 -4L-9 4Z" fill="${color}" transform="translate(${coord(toX)} ${coord(toY)}) rotate(${coord(rotation)})"/>`;
}

function lightDiagram(angle, { x, dot, diffuse }) {
  const ox = 84, oy = 110, radius = 73;
  const lx = ox + radius * x, ly = oy - radius * dot;
  const srgb = diffuse <= 0.0031308 ? 12.92 * diffuse : 1.055 * diffuse ** (1 / 2.4) - 0.055;
  const gray = Math.round(255 * srgb);
  const angleArc = angle === 0 ? '' :
    `<path d="M${ox} ${oy - 31} A31 31 0 0 1 ${coord(ox + 31 * x)} ${coord(oy - 31 * dot)}" fill="none" stroke="${muted}"/>`;
  return [
    line(232, 16, 232, 204),
    line(25, oy, 207, oy, muted, 'stroke-dasharray="2 4"'),
    angleArc,
    arrow(ox, oy, lx, ly, ink, true),
    arrow(ox, oy, ox, oy - radius, blue),
    point(ox, oy, ink),
    label(ox - 23, oy - radius + 4, 'N', blue),
    label(lx + 10, ly + 5, 'L'),
    label(24, 202, `θ = ${angle}°`, muted),
    label(256, 46, 'SURFACE PATCH', muted),
    `<path d="M257 149L291 75H411L380 149Z" fill="rgb(${gray} ${gray} ${gray})" stroke="${ink}" stroke-width="2"/>`,
    label(256, 202, `Diffuse = ${format(diffuse)}`, blue)
  ].join('');
}

function crossDiagram(angle, x, y, swapped) {
  const ox = 115, oy = 165, length = 66;
  const bx = ox + length * x, by = oy - length * y;
  const symbol = y === 0 ? '0' : swapped ? '⊗' : '⊙';
  const direction = y === 0 ? 'ZERO VECTOR' : swapped ? 'INTO PAGE · −Z' : 'OUT OF PAGE · +Z';
  return [
    line(26, oy, 247, oy),
    line(ox, 31, ox, 194),
    line(261, 26, 261, 192),
    `<polygon points="${ox},${oy} ${ox + length},${oy} ${coord(bx + length)},${coord(by)} ${coord(bx)},${coord(by)}" fill="${blue}" fill-opacity=".10" stroke="${muted}" stroke-dasharray="4 4"/>`,
    line(ox + length, oy, bx, by, muted, 'stroke-dasharray="3 3"'),
    arrow(ox, oy, ox + length, oy, blue),
    arrow(ox, oy, bx, by, ink, true),
    label(ox + length + 9, oy + 17, 'A', blue),
    label(bx, by - 12, 'B', ink, 'middle'),
    label(26, 211, `XY PLANE · θ = ${angle}°`, muted),
    `<text x="350" y="110" text-anchor="middle" fill="${blue}" font-size="48">${symbol}</text>`,
    label(350, 142, direction, ink, 'middle')
  ].join('');
}

function integralDiagram(fn, a, b, { rectangles }) {
  const x = t => 48 + (t + 4) * 44.5;
  const [minY, maxY] = fn.yRange;
  const y = t => 196 - (t - minY) * 176 / (maxY - minY);
  const f = t => y(fn.evaluate(t));
  const start = Math.min(a, b), end = Math.max(a, b);
  const sign = Math.sign(b - a);
  const cuts = [start, ...fn.zeroes.filter(zero => zero > start && zero < end), end];
  const shaded = sign === 0 ? '' : cuts.slice(1).map((right, index) => {
    const left = cuts[index];
    const positive = sign * fn.evaluate((left + right) / 2) >= 0;
    const path = `${curve(left, right, 32, x, f)} L${coord(x(right))} ${coord(y(0))} H${coord(x(left))}Z`;
    return positive
      ? `<path d="${path}" fill="${blue}" fill-opacity=".13"/>`
      : `<path d="${path}" fill="url(#math-negative-area)"/>`;
  }).join('');
  const boxes = sign === 0 ? '' : rectangles.map(({ left, right, height }) => {
    const w = Math.abs(x(right) - x(left));
    const h = Math.abs(y(height) - y(0));
    const positive = sign * height >= 0;
    return `<rect x="${coord(x(Math.min(left, right)))}" y="${coord(Math.min(y(height), y(0)))}" width="${coord(w)}" height="${coord(h)}" fill="none" stroke="${positive ? blue : muted}"${positive ? '' : ' stroke-dasharray="3 2"'}/>`;
  }).join('');
  const tick = maxY > 10 ? 4 : maxY > 2 ? 2 : 0.5;
  const yTicks = [];
  for (let value = Math.ceil(minY / tick) * tick; value <= maxY; value += tick) {
    yTicks.push(line(x(-4), y(value), x(4), y(value), value === 0 ? ink : grid));
    yTicks.push(label(x(-4) - 5, y(value) + 5, format(value), muted, 'end'));
  }
  const xTicks = [-4, -2, 0, 2, 4].map(value =>
    line(x(value), 20, x(value), 196, value === 0 ? muted : grid) +
    label(x(value), 218, format(value), muted, 'middle')).join('');

  return [
    '<defs><pattern id="math-negative-area" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="var(--muted)" stroke-opacity=".55"/></pattern></defs>',
    yTicks.join(''),
    xTicks,
    shaded,
    boxes,
    `<path d="${curve(-4, 4, 192, x, f)}" fill="none" stroke="${ink}" stroke-width="2"/>`,
    ...[a, b].map(bound => line(x(bound), 20, x(bound), 196, muted, 'stroke-dasharray="2 4"') + point(x(bound), y(0))),
    label(422, y(0) + 5, 'x')
  ].join('');
}

function comparisonDiagram(angle, { sin, cos, tan }) {
  const length = 94, baseY = 114;
  const endX = length * cos, endY = baseY - length * sin;
  const sides = {
    X: [0, baseY, endX, baseY],
    Y: [endX, baseY, endX, endY],
    L: [0, baseY, endX, endY]
  };
  const panels = [
    ['SIN', 'Y', 'L', sin],
    ['COS', 'X', 'L', cos],
    ['TAN', 'Y', 'X', tan]
  ];
  return panels.map(([name, numerator, denominator, ratio], index) => {
    const edges = Object.entries(sides).map(([side, points]) => {
      if (side === numerator) return line(...points, blue, 'stroke-width="1.8"');
      if (side === denominator) return line(...points, 'var(--strong)', 'stroke-width="1.1" stroke-dasharray="3 3"');
      return line(...points, grid, 'stroke-width="1"');
    });
    return [
      '<g transform="translate(' + (39 + 160 * index) + ' 0)">',
      '<text x="41" y="20" text-anchor="middle" font-size="12" font-weight="600" fill="' + ink + '">' + name + '</text>',
      ...edges,
      '<path d="M' + coord(endX - 6) + ' ' + baseY + 'v-6h6" fill="none" stroke="' + ink + '" stroke-width=".9"/>',
      '<g font-size="9" fill="' + muted + '">',
      '<text x="-5" y="126" text-anchor="end">' + angle + '°</text>',
      '<text x="' + coord(endX / 2) + '" y="126" text-anchor="middle" fill="' + (numerator === 'X' ? blue : muted) + '">X</text>',
      '<text x="' + coord(endX + 8) + '" y="' + coord((baseY + endY) / 2) + '" dominant-baseline="central" fill="' + (numerator === 'Y' ? blue : muted) + '">Y</text>',
      '<text x="' + coord(endX / 2 - 7) + '" y="' + coord((baseY + endY) / 2 - 5) + '">L</text>',
      '<text x="41" y="145" text-anchor="middle">' + numerator + ' ÷ ' + denominator + '</text>',
      '</g>',
      '<text x="41" y="163" text-anchor="middle" font-size="14" font-weight="600" fill="' + blue + '">' + ratio.toFixed(3) + '</text>',
      '</g>'
    ].join('');
  }).join('');
}

function rotationTriangle(cx, cy, radius, angle, directed = false) {
  const { sin, cos } = flight(angle, 1);
  const x = cx + radius * cos, y = cy - radius * sin;
  const arcRadius = 12;
  const arc = angle > 0 ? curve(0, angle, 48,
    degrees => cx + arcRadius * flight(degrees, 1).cos,
    degrees => cy - arcRadius * flight(degrees, 1).sin) : '';
  const midpoint = flight(angle / 2, 1);
  return [
    `<circle cx="${cx}" cy="${cy}" r="${coord(radius)}" fill="none" stroke="${muted}"/>`,
    line(cx - radius, cy, cx + radius, cy, grid),
    line(cx, cy - radius, cx, cy + radius, grid),
    line(cx, cy, x, cy, muted, 'stroke-width="2"' +
      (directed && Math.abs(x - cx) > 7 ? ' marker-end="url(#wave-projection-arrow)"' : '')),
    line(x, cy, x, y, blue, 'stroke-width="1.5"' +
      (directed && Math.abs(y - cy) > 7 ? ' marker-end="url(#wave-projection-arrow)"' : '')),
    line(cx, cy, x, y, ink),
    arc && `<path d="${arc}" fill="none" stroke="${muted}" stroke-width=".8"/>`,
    label(cx + 21 * midpoint.cos, cy - 21 * midpoint.sin + (angle < 20 ? 12 : 3), 'θ', muted, 'middle', 11),
    point(x, y)
  ].join('');
}

function playLunarOrbit(figure) {
  const moon = figure.querySelector('#lunar-current');
  const halo = figure.querySelector('#lunar-halo');
  const ray = figure.querySelector('#lunar-current-ray');
  const moonLabel = figure.querySelector('#lunar-moon-label');
  let frame;
  let elapsed = 0;
  const observer = new IntersectionObserver(([entry]) => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    if (!entry.isIntersecting) return;
    let previous = performance.now();
    const tick = now => {
      if (!figure.isConnected) return;
      elapsed += Math.max(0, now - previous);
      previous = now;
      const orbitDuration = 18000;
      const progress = (elapsed % orbitDuration) / orbitDuration;
      const angle = progress * 2 * Math.PI;
      const x = coord(205 + 88 * Math.cos(angle));
      const y = coord(122 - 88 * Math.sin(angle));
      moon.setAttribute('cx', x);
      moon.setAttribute('cy', y);
      halo?.setAttribute('cx', x);
      halo?.setAttribute('cy', y);
      ray.setAttribute('d', 'M205 122L' + x + ' ' + y);
      moonLabel.setAttribute('x', x);
      moonLabel.setAttribute('y', y + (y < 64 ? 23 : -16));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  });
  observer.observe(figure);
}

export function rotateUvSample(u, v, pivotU, pivotV, angleDeg) {
  const radians = angleDeg * Math.PI / 180;
  const { sin, cos } = flight(angleDeg, 1);
  const x = u - pivotU, y = v - pivotV;
  return { u: pivotU + x * cos - y * sin, v: pivotV + x * sin + y * cos, radians, sin, cos };
}

function uvRotationPanels(angle, pivotU, pivotV, sample, lookup) {
  const size = 160;
  const wrap = value => value - Math.floor(value);
  const pivotX = pivotU * size, pivotY = (1 - pivotV) * size;
  const sampleX = sample.u * size, sampleY = (1 - sample.v) * size;
  const lookupX = wrap(lookup.u) * size, lookupY = (1 - wrap(lookup.v)) * size;
  const texture = [
    `<rect width="${size}" height="${size}" fill="var(--surface)"/>`,
    ...Array.from({ length: 16 }, (_, i) => {
      const x = i % 4, y = Math.floor(i / 4);
      return (x + y) % 2 ? `<rect x="${x * 40}" y="${y * 40}" width="40" height="40" fill="${muted}" opacity=".24"/>` : '';
    }),
    `<path d="M30 58V30H56" fill="none" stroke="${ink}" stroke-width="4"/>`
  ].join('');
  // SVG Y is down. A clockwise tile transform implements inverse lookup for positive UV angles.
  const patterns = [['original', ''], ['result', `rotate(${angle} ${pivotX} ${pivotY})`]].map(([id, transform]) =>
    `<pattern id="uv-tile-${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse" patternTransform="${transform || 'rotate(0)'}">${texture}</pattern>`
  ).join('');
  const panel = (id, x, title) => [
    label(x + size / 2, 14, title, muted, 'middle', 12),
    `<g transform="translate(${x} 26)">`,
    `<rect data-uv-panel="${id}" width="${size}" height="${size}" fill="url(#uv-tile-${id})" stroke="${muted}"/>`,
    id === 'original' ? `<path d="M${lookupX} ${lookupY - 5}l5 5 -5 5 -5 -5Z" fill="var(--surface)" stroke="${ink}" stroke-width="1.5"/>` : '',
    `<circle cx="${sampleX}" cy="${sampleY}" r="7" fill="none" stroke="${blue}" stroke-width="2"/>`,
    `<circle cx="${pivotX}" cy="${pivotY}" r="5" fill="var(--surface)" stroke="${ink}"/>`,
    line(pivotX - 7, pivotY, pivotX + 7, pivotY, ink),
    line(pivotX, pivotY - 7, pivotX, pivotY + 7, ink),
    label(0, 175, '(0, 0)', muted, 'start', 10),
    label(size, 175, 'U → · V ↑', muted, 'end', 10),
    '</g>'
  ].join('');
  return `<defs>${patterns}</defs>` + panel('original', 18, 'ORIGINAL UV') + panel('result', 222, 'ROTATED RESULT');
}

function projectEmitter(x, y, z) {
  return { x: 168 + 116 * x - 80 * y, y: 166 + 35 * x + 50 * y - 113 * z };
}

function setupEmitterBurst(layer, play, controls, settings) {
  const spray = [
    [0, 0, 1], [-8, 3, 0.84], [8, -3, 0.83],
    [-16, -6, 0.73], [16, 6, 0.77], [-20, 10, 0.63], [20, -10, 0.62],
    [-28, -7, 0.52], [28, 7, 0.58], [-12, 15, 0.59], [12, -15, 0.56]
  ];
  const particles = spray.map((_, index) => {
    const dot = layer.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', index === 0 ? '3.5' : '2');
    dot.setAttribute('fill', index === 0 ? blue : muted);
    return dot;
  });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 850;
  let frame, directions, distance;

  function draw(progress) {
    directions.forEach(({ x, y, z, spread }, index) => {
      const travel = distance * spread * progress;
      const screen = projectEmitter(x * travel, y * travel, z * travel);
      const dot = particles[index];
      dot.setAttribute('cx', coord(screen.x));
      dot.setAttribute('cy', coord(screen.y));
      dot.setAttribute('opacity', coord((index === 0 ? 1 : 0.75) * (1 - progress ** 2)));
    });
  }

  function showPreview(label = 'Play') {
    cancelAnimationFrame(frame);
    frame = undefined;
    const { yaw, pitch, speed } = settings();
    directions = spray.map(([azimuth, elevation, spread]) => ({
      ...emitterDirection(yaw + azimuth, pitch + elevation), spread
    }));
    distance = 0.22 + 0.76 * speed / 25;
    draw(0.65);
    play.textContent = label;
  }

  showPreview();
  layer.replaceChildren(...particles);
  play.addEventListener('click', () => {
    if (frame !== undefined) {
      showPreview();
      return;
    }
    if (motion.matches) {
      draw(0.8);
      play.textContent = 'Replay';
      return;
    }
    draw(0);
    play.textContent = 'Stop';
    let start;
    function tick(now) {
      if (!layer.isConnected || layer.ownerDocument.hidden) {
        showPreview();
        return;
      }
      start ??= now;
      const progress = (now - start) / duration;
      if (progress >= 1) {
        showPreview('Replay');
        return;
      }
      draw(progress);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  });
  controls.addEventListener('input', () => showPreview());
}

function setupWavePlayback(figure, play, frequency, advance) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !motion.matches, visible = false, frame, previous;
  const tick = now => {
    if (!figure.isConnected) {
      observer.disconnect();
      return;
    }
    const elapsed = (now - (previous ?? now)) / 1000;
    previous = now;
    if (elapsed > 0 && elapsed < 0.25 && !document.hidden) advance(elapsed);
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    cancelAnimationFrame(frame);
    previous = undefined;
    play.textContent = playing ? 'Pause' : 'Play';
    if (playing && visible && frequency.valueAsNumber > 0) frame = requestAnimationFrame(tick);
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  });
  observer.observe(figure);
  play.addEventListener('click', () => {
    playing = !playing;
    sync();
  });
  frequency.addEventListener('input', sync);
  sync();
}

function setupArticleRipplesAndLighting(byId, interactive) {
  const ns = 'http://www.w3.org/2000/svg';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const radialDiagram = byId('radial-ripples-diagram');
  if (radialDiagram) {
    const decayInput = byId('radial-decay');
    const wavelengthInput = byId('radial-wavelength');
    const speedInput = byId('radial-speed');
    const play = byId('radial-play');
    const ringGroup = byId('radial-ripples-rings');
    const curve = byId('radial-ripples-profile');
    const envTop = byId('radial-ripples-envelope');
    const envBottom = byId('radial-ripples-envelope-negative');
    const frontReadout = byId('radial-front-value');
    const R = 0.5; // distance from impact to edge of the illustrated sample, UV units
    const circleRadius = 78;
    const graphX = 249, graphW = 172, graphY = 117, graphScale = 57;
    let elapsed = 0, running = false, lastFrame = null, frame = null;
    const rings = [];
    for (let i = 1; i <= 62; i++) {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('cx', '119');
      c.setAttribute('cy', '117');
      c.setAttribute('r', String(circleRadius * i / 62));
      c.setAttribute('fill', 'none');
      c.setAttribute('stroke-width', '2.1');
      ringGroup.appendChild(c);
      rings.push(c);
    }
    const settings = () => ({
      alpha: Number(decayInput.value),
      wavelength: Number(wavelengthInput.value),
      speed: Number(speedInput.value)
    });
    const amplitudeAt = (r, t, p) => {
      const width = 1.45 * p.wavelength;
      const wavefront = p.speed * t;
      const envelope = Math.exp(-Math.pow((r - wavefront) / width, 2));
      return Math.exp(-p.alpha * r) * envelope;
    };
    const waveAt = (r, t, p) => {
      const f = p.speed / p.wavelength;
      return amplitudeAt(r, t, p) * Math.sin(2 * Math.PI * (r / p.wavelength - f * t));
    };
    const makePath = (fn) => {
      const samples = 160;
      let d = '';
      for (let i = 0; i <= samples; i++) {
        const r = R * i / samples;
        const x = graphX + graphW * i / samples;
        const y = graphY - graphScale * fn(r);
        d += (i === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2);
      }
      return d;
    };
    function draw() {
      const p = settings();
      rings.forEach((circle, i) => {
        const r = R * (i + 1) / rings.length;
        const h = waveAt(r, elapsed, p);
        circle.setAttribute('stroke', h >= 0 ? 'var(--blue)' : 'var(--muted)');
        circle.setAttribute('stroke-opacity', String(clamp(Math.abs(h) * 0.85, 0, 0.85)));
      });
      curve.setAttribute('d', makePath(r => waveAt(r, elapsed, p)));
      envTop.setAttribute('d', makePath(r => amplitudeAt(r, elapsed, p)));
      envBottom.setAttribute('d', makePath(r => -amplitudeAt(r, elapsed, p)));
      byId('radial-decay-value').textContent = p.alpha.toFixed(1);
      byId('radial-wavelength-value').textContent = p.wavelength.toFixed(2) + ' UV';
      byId('radial-speed-value').textContent = p.speed.toFixed(2) + ' UV/s';
      frontReadout.replaceChildren(metric('Wavefront', ' · ' + (p.speed * elapsed).toFixed(2) + ' UV'));
    }
    const maxTime = () => (R + 2 * 1.45 * settings().wavelength) / settings().speed;
    function stop(label) {
      running = false;
      lastFrame = null;
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
      play.textContent = label;
    }
    function tick(now) {
      if (!running || !radialDiagram.isConnected) return;
      if (lastFrame !== null && !document.hidden) elapsed += Math.min((now - lastFrame) / 1000, 0.05);
      lastFrame = now;
      if (elapsed >= maxTime()) {
        elapsed = maxTime();
        draw();
        stop('Replay');
        return;
      }
      draw();
      frame = requestAnimationFrame(tick);
    }
    play.closest('fieldset').disabled = !interactive;
    if (interactive) {
      play.addEventListener('click', () => {
        if (running) { stop('Play'); return; }
        if (elapsed >= maxTime() || elapsed === 0) elapsed = 0;
        running = true;
        play.textContent = 'Pause';
        lastFrame = null;
        frame = requestAnimationFrame(tick);
      });
      [decayInput, wavelengthInput, speedInput].forEach(input => input.addEventListener('input', () => {
        elapsed = Math.min(elapsed, maxTime());
        draw();
      }));
    }
    draw();
  }
  const angleInput = byId('lighting-angle');
  const normalInput = byId('lighting-normal-angle');
  if (angleInput && normalInput) {
    const P = { x: 177, y: 217 };
    const deg = a => a * Math.PI / 180;
    // Angles are measured clockwise from vertical in the drawing.
    const direction = a => ({ x: Math.sin(deg(a)), y: -Math.cos(deg(a)) });
    const pos = (v, length) => ({ x: P.x + v.x * length, y: P.y + v.y * length });
    const attr = (id, name, value) => byId(id).setAttribute(name, Number(value).toFixed(2));
    const text = (id, value) => byId(id).textContent = value;
    const ray = (id, p1, p2) => {
      for (const [key, value] of [['x1',p1.x],['y1',p1.y],['x2',p2.x],['y2',p2.y]]) attr(id,key,value);
    };
    const cameraAngle = 55;  // The camera stays fixed while light and normal rotate.
    const camera = pos(direction(cameraAngle), 136);
    ray('lighting-view-ray', P, camera);
    byId('lighting-camera-icon').setAttribute('transform',
      `translate(${camera.x.toFixed(2)} ${camera.y.toFixed(2)})`);
    attr('lighting-camera-label', 'x', camera.x);
    attr('lighting-camera-label', 'y', camera.y - 22);
    const trimRay = (v, preferredLength) => {
      // Keep the teaching ray inside the illustrated geometry panel.
      let length = preferredLength;
      if (v.x > 0) length = Math.min(length, (326 - P.x) / v.x);
      if (v.x < 0) length = Math.min(length, (18 - P.x) / v.x);
      if (v.y > 0) length = Math.min(length, (275 - P.y) / v.y);
      if (v.y < 0) length = Math.min(length, (28 - P.y) / v.y);
      return pos(v, Math.max(9, length));
    };
    function updateLight() {
      const lightAngle = Number(angleInput.value);
      const normalAngle = Number(normalInput.value);
      const L = direction(lightAngle); // Direction from impact point back to source.
      const N = direction(normalAngle);
      const tangent = { x: -N.y, y: N.x };
      const incidence = Math.abs(lightAngle - normalAngle);
      const diffuse = Math.max(0, Math.cos(deg(incidence)));
      const source = pos(L, 126);
      const reflectedAngle = 2 * normalAngle - lightAngle; // 2D mirror law about N.
      const R = direction(reflectedAngle);
      const mirrorOffset = Math.abs(reflectedAngle - cameraAngle);
      // This stylized glint uses cosine of the camera/reflection angle difference.
      const highlight = diffuse > 0 ? Math.pow(Math.max(0, Math.cos(deg(mirrorOffset))), 24) : 0;

      ray('lighting-surface-line',
        { x: P.x - 67 * tangent.x, y: P.y - 67 * tangent.y },
        { x: P.x + 67 * tangent.x, y: P.y + 67 * tangent.y });
      ray('lighting-normal-line', P, pos(N, 78));
      const normalLabel = pos(N, 81);
      attr('lighting-normal-label','x', normalLabel.x + (N.x >= 0 ? 9 : -52));
      attr('lighting-normal-label','y', normalLabel.y - 3);
      byId('lighting-light-source').setAttribute('transform',
        `translate(${source.x.toFixed(2)} ${source.y.toFixed(2)})`);
      attr('lighting-source-label','x',source.x);
      attr('lighting-source-label','y',source.y - 22);
      // The gold arrow points TOWARD the surface, unlike the normal and mirror rays.
      ray('lighting-incoming-ray', pos(L, 110), pos(L, 6));
      const mirror = byId('lighting-reflected-ray');
      mirror.style.display = diffuse < 0.0001 ? 'none' : '';
      if (diffuse > 0) ray('lighting-reflected-ray', pos(R, 6), trimRay(R, 136));
      const r = 27, start = pos(N, r), end = pos(L, r);
      byId('lighting-angle-arc').setAttribute('d',
        `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 0 ${lightAngle > normalAngle ? 1 : 0} ${end.x.toFixed(2)} ${end.y.toFixed(2)}`);
      text('lighting-incidence-label', `θ (incidence) = ${incidence}°`);
      text('lighting-angle-value', `${lightAngle}°`);
      text('lighting-normal-value', `${normalAngle}°`);
      text('lighting-diffuse-readout', diffuse.toFixed(3));
      text('lighting-highlight-readout', highlight.toFixed(3));
      text('lighting-mirror-offset', `Mirror / camera offset · ${mirrorOffset}°`);
      attr('lighting-diffuse-fill','width',188*diffuse);
      attr('lighting-highlight-fill','width',188*highlight);
      const gray = Math.round(32 + 182 * diffuse);
      byId('lighting-camera-preview').setAttribute('fill',
        `rgb(${gray} ${gray} ${gray})`);
      attr('lighting-camera-glint','opacity',0.85*highlight);
    }
    if (interactive) {
      angleInput.addEventListener('input', updateLight);
      normalInput.addEventListener('input', updateLight);
    }
    updateLight();
  }
}

function setupUvDistortion(root, interactive) {
  const controls = root.querySelector('#trig-uv-controls');
  if (!controls) return;
  const byId = id => root.querySelector('#' + id);
  const sourceCanvas = byId('trig-uv-original');
  const warpedCanvas = byId('trig-uv-warped');
  const sourceCtx = sourceCanvas.getContext('2d');
  const outputCtx = warpedCanvas.getContext('2d');
  if (!sourceCtx || !outputCtx) return;
  const amplitudeInput = byId('trig-uv-amplitude');
  const frequencyInput = byId('trig-uv-frequency');
  const speedInput = byId('trig-uv-speed');
  const gridInput = byId('trig-uv-grid');
  const play = byId('trig-uv-play');

  const { width, height } = sourceCanvas;
  const clamp01 = value => Math.max(0, Math.min(1, value));
  const smooth = value => value * value * (3 - 2 * value);
  const mix = (a, b, t) => a + (b - a) * t;
  const wrap = (value, period) => (value % period + period) % period;
  const hash = (x, y) => {
    let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  // Periodic octaves keep the texture seamless across UV wrap.
  function noise(u, v, period) {
    const x = u * period, y = v * period;
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = smooth(x - ix), fy = smooth(y - iy);
    const left = wrap(ix, period), right = wrap(ix + 1, period);
    const top = wrap(iy, period), bottom = wrap(iy + 1, period);
    return mix(
      mix(hash(left, top), hash(right, top), fx),
      mix(hash(left, bottom), hash(right, bottom), fx),
      fy
    );
  }
  function fbm(u, v) {
    return 0.53 * noise(u, v, 3) + 0.26 * noise(u, v, 6) + 0.13 * noise(u, v, 12) +
      0.055 * noise(u, v, 24) + 0.025 * noise(u, v, 48);
  }
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width, v = (y + 0.5) / height;
      const cloud = fbm(u, v), curl = fbm((u + 0.13) % 1, (v + 0.29) % 1);
      const density = clamp01((cloud + 0.24 * (curl - 0.5) - 0.29) / 0.34);
      const haze = Math.pow(smooth(density), 1.25);
      const index = (y * width + x) * 4;
      pixels[index] = Math.round(15 + 204 * haze);
      pixels[index + 1] = Math.round(23 + 206 * haze);
      pixels[index + 2] = Math.round(32 + 203 * haze);
      pixels[index + 3] = 255;
    }
  }
  const sourceImage = sourceCtx.createImageData(width, height);
  const warpedImage = outputCtx.createImageData(width, height);
  const gridColor = [68, 177, 235];

  // Bilinear sampling through a wrapping texture sampler.
  function sample(u, v, target, index, grid) {
    u -= Math.floor(u);
    v -= Math.floor(v);
    const x = u * width - 0.5, y = v * height - 0.5;
    const left = Math.floor(x), top = Math.floor(y);
    const fx = x - left, fy = y - top;
    const x0 = wrap(left, width), x1 = (x0 + 1) % width;
    const y0 = wrap(top, height), y1 = (y0 + 1) % height;
    const topLeft = (y0 * width + x0) * 4, topRight = (y0 * width + x1) * 4;
    const lowerLeft = (y1 * width + x0) * 4, lowerRight = (y1 * width + x1) * 4;
    const du = Math.abs(u * 5 - Math.round(u * 5));
    const dv = Math.abs(v * 5 - Math.round(v * 5));
    const onGrid = grid && Math.min(du, dv) < 0.02;
    for (let channel = 0; channel < 3; channel += 1) {
      const topSample = mix(pixels[topLeft + channel], pixels[topRight + channel], fx);
      const bottomSample = mix(pixels[lowerLeft + channel], pixels[lowerRight + channel], fx);
      const value = mix(topSample, bottomSample, fy);
      target[index + channel] = onGrid ? mix(value, gridColor[channel], 0.68) : value;
    }
    target[index + 3] = 255;
  }

  let phase = 0;
  let previousGrid;
  let frame;
  let previousTime;
  let lastDraw;
  const updateReadout = (input, value) => {
    byId(input.id + '-value').textContent = value;
    input.setAttribute('aria-valuetext', value);
  };
  function render() {
    const amplitude = amplitudeInput.valueAsNumber;
    const frequency = frequencyInput.valueAsNumber;
    const grid = gridInput.checked;
    const redrawSource = grid !== previousGrid;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const u = (x + 0.5) / width;
        const v = (y + 0.5) / height;
        const index = (y * width + x) * 4;
        if (redrawSource) sample(u, v, sourceImage.data, index, grid);
        const lookup = distortUv(u, v, amplitude, frequency, phase);
        sample(lookup.u, lookup.v, warpedImage.data, index, grid);
      }
    }
    if (redrawSource) sourceCtx.putImageData(sourceImage, 0, 0);
    previousGrid = grid;
    outputCtx.putImageData(warpedImage, 0, 0);
    const centre = distortUv(0.5, 0.5, amplitude, frequency, phase);
    const signed = value => (value >= 0 ? '+' : '') + value.toFixed(3);
    byId('trig-uv-offset').replaceChildren(metric('Offset at centre',
      ' · (' + signed(centre.u - 0.5) + ', ' + signed(centre.v - 0.5) + ') UV'));
    updateReadout(amplitudeInput, amplitude.toFixed(3) + ' UV');
    updateReadout(frequencyInput, frequency + ' rad/UV');
    updateReadout(speedInput, speedInput.valueAsNumber.toFixed(1) + ' rad/s');
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = undefined;
    play.textContent = 'Play';
  }
  function tick(now) {
    if (!controls.isConnected || controls.ownerDocument.hidden) {
      stop();
      return;
    }
    phase = (phase + Math.min(0.06, (now - previousTime) / 1000) * speedInput.valueAsNumber) % (2 * Math.PI);
    previousTime = now;
    if (now - lastDraw >= 40) {
      render();
      lastDraw = now;
    }
    frame = requestAnimationFrame(tick);
  }

  render();
  controls.disabled = !interactive;
  if (!interactive) {
    // Canvas pixels do not survive HTML serialization.
    for (const canvas of [sourceCanvas, warpedCanvas]) {
      const image = canvas.ownerDocument.createElement('img');
      image.width = canvas.width;
      image.height = canvas.height;
      image.alt = canvas.getAttribute('aria-label');
      image.src = canvas.toDataURL();
      canvas.replaceWith(image);
    }
    return;
  }
  controls.addEventListener('input', render);
  play.addEventListener('click', () => {
    if (frame !== undefined) {
      stop();
      return;
    }
    previousTime = performance.now();
    lastDraw = -Infinity;
    play.textContent = 'Pause';
    frame = requestAnimationFrame(tick);
  });
}

const initializedRoots = new WeakSet();

export function setupMathLab(root, { interactive = true } = {}) {
  if (initializedRoots.has(root)) return;
  initializedRoots.add(root);
  const lunarFigure = root.querySelector('#lunar-diagram');
  if (interactive && lunarFigure) {
    playLunarOrbit(lunarFigure);
  }

  const byId = id => root.querySelector(`#${id}`);
  const value = id => byId(id).valueAsNumber;
  setupArticleRipplesAndLighting(byId, interactive);
  setupUvDistortion(root, interactive);
  const diagram = (id, markup) => { byId(id).innerHTML = markup; };
  const result = (id, ...rows) => {
    const target = byId(id);
    target.replaceChildren();
    rows.forEach((row, i) => {
      if (i > 0) target.append(document.createElement('br'));
      target.append(row);
    });
  };
  let boatCycles = 0, hazeCycles = 0, radialCycles = 0;
  const setLine = (id, x1, y1, x2, y2) => {
    const element = byId(id);
    for (const [name, value] of Object.entries({ x1, y1, x2, y2 })) {
      element.setAttribute(name, coord(value));
    }
  };
  const update = {
    'vfx-emitter-figure'() {
      const { x, y, z } = emitterDirection(value('vfx-yaw'), value('vfx-pitch'));
      const speed = value('vfx-speed');
      const ground = projectEmitter(x, y, 0);
      const tip = projectEmitter(x, y, z);
      setLine('vfx-emitter-ground', 168, 166, ground.x, ground.y);
      setLine('vfx-emitter-vertical', ground.x, ground.y, tip.x, tip.y);
      setLine('vfx-emitter-arrow', 168, 166, tip.x, tip.y);

      const vector = (values, digits) => '(' + values.map(component =>
        (Math.abs(component) < 0.5 * 10 ** -digits ? 0 : component).toFixed(digits)).join(', ') + ')';
      byId('vfx-emitter-dir').textContent = vector([x, y, z], 3);
      byId('vfx-emitter-velocity').textContent = vector([x * speed, y * speed, z * speed], 2);
      byId('vfx-emitter-length').textContent = Math.hypot(x, y, z).toFixed(3);
    },
    'comparison-diagram'() {
      const angle = value('comparison-angle');
      const ratios = flight(angle, 1);
      diagram('comparison-diagram', comparisonDiagram(angle, ratios));
      result('comparison-result', metricLine([
        ['sin', ' ≈ ' + ratios.sin.toFixed(3)],
        ['cos', ' ≈ ' + ratios.cos.toFixed(3)],
        ['tan', ' ≈ ' + ratios.tan.toFixed(3)]
      ]));
    },
    'ramp-diagram'() {
      const angle = value('ramp-angle'), distance = value('ramp-distance');
      const { height, ground, sin, cos } = flight(angle, distance);
      const x = 36, y = 199, scale = 32;
      const endX = x + ground * scale, endY = y - height * scale;
      const stage = [
        line(x, y, x + 160, y),
        line(x, y, x + 160 * Math.cos(angle * Math.PI / 180), y - 160 * Math.sin(angle * Math.PI / 180), muted),
        line(x, y, endX, endY, blue, 'stroke-width="2"'),
        label(216, 57, `Path · ${format(distance)}m`, blue)
      ];
      stage.push(
        line(endX, endY, endX, y, ink, 'stroke-width="1.75" stroke-dasharray="5 4"'),
        label(216, 99, `Height · sin · ${format(height, 3)}m`, ink)
      );
      stage.push(
        line(x, y, endX, y, muted, 'stroke-width="2" stroke-dasharray="2 3"'),
        label(216, 141, `Forward · cos · ${format(ground, 3)}m`, muted)
      );
      stage.push(point(endX, endY), label(x, 224, `Angle = ${angle}°`));
      diagram('ramp-diagram', stage.join(''));
      result('ramp-result',
        metric("Height", ` = ${format(distance)}m × sin(${angle}°) ≈ ${format(height, 3)}m`),
        metric("Forward", ` = ${format(distance)}m × cos(${angle}°) ≈ ${format(ground, 3)}m`),
        metricLine([['sin', ' ≈ ' + format(sin, 3)], ['cos', ' ≈ ' + format(cos, 3)]], 'Ratios · '));
    },
    'radius-transition-diagram'() {
      const arm = byId('radius-transition-arm');
      const point = byId('radius-transition-point');
      const lengthLabel = byId('radius-transition-length');
      const angle = value('radius-transition-angle');
      const { sin, cos } = flight(angle, 1);
      const cx = Number(arm.getAttribute('x1')), cy = Number(arm.getAttribute('y1'));
      const radius = 70;
      const x = coord(cx + radius * cos), y = coord(cy - radius * sin);
      const start = 'M' + (cx + radius) + ' ' + cy;
      const arc = 'A' + radius + ' ' + radius + ' 0 ';
      const trace = angle === 360
        ? start + arc + '0 0 ' + (cx - radius) + ' ' + cy + arc + '0 0 ' + (cx + radius) + ' ' + cy + 'Z'
        : angle === 0 ? '' : start + arc + (angle > 180 ? '1' : '0') + ' 0 ' + x + ' ' + y;
      byId('radius-transition-trace').setAttribute('d', trace);
      byId('radius-transition-projections').setAttribute('d', 'M' + cx + ' ' + cy + 'H' + x + 'V' + y);
      arm.setAttribute('x2', x);
      arm.setAttribute('y2', y);
      point.setAttribute('cx', x);
      point.setAttribute('cy', y);
      lengthLabel.setAttribute('x', coord(cx + radius * cos / 2 + 11 * sin));
      lengthLabel.setAttribute('y', coord(cy - radius * sin / 2 + 11 * cos + 4));
      result('radius-transition-result', metricLine([
        ['L', ' = 1'],
        ['X', ' = L × cos θ ≈ ' + format(cos, 3)],
        ['Y', ' = L × sin θ ≈ ' + format(sin, 3)]
      ]));
    },
    'wave-diagram'() {
      const angle = value('wave-angle');
      const { sin, cos } = flight(angle, 1);
      const axisY = 81, radius = 48;
      const plotX = degrees => 156 + degrees * 254 / 360;
      const plotY = height => axisY - radius * height;
      const pointY = plotY(sin);
      const circleX = 69;
      const pointX = circleX + radius * cos;
      const cosPointX = circleX - radius * sin;
      const cosPointY = plotY(cos);
      const waves = [
        { name: 'sin', color: blue, value: sin, dash: '' },
        { name: 'cos', color: ink, value: cos, dash: 'stroke-dasharray="4 3"' }
      ];
      diagram('wave-diagram', [
        '<defs><marker id="wave-projection-arrow" viewBox="0 0 6 6" refX="6" refY="3" markerWidth="6" markerHeight="6" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L6 3L0 6Z" fill="context-stroke"/></marker></defs>',
        line(156, axisY, 410, axisY, muted),
        line(156, 27, 156, 135, muted),
        ...waves.map(({ name, color, dash }) =>
          `<path data-wave="${name}" d="${curve(0, 360, 120, plotX,
            degrees => plotY(flight(degrees, 1)[name]))}" fill="none" stroke="${color}" stroke-width="1.5" ${dash}/>`),
        line(pointX, pointY, plotX(angle), pointY, blue, 'stroke-dasharray="3 3" opacity=".55"'),
        `<path data-wave-guide="cos" d="M${coord(cosPointX)} ${coord(cosPointY)}H${coord(plotX(angle))}" fill="none" stroke="${ink}" stroke-dasharray="2 3" opacity=".45"/>`,
        rotationTriangle(circleX, axisY, radius, angle, true),
        '<g opacity=".55" data-cos-triangle>',
        line(circleX, axisY, circleX, cosPointY, ink, 'stroke-width="1.5"'),
        line(circleX, cosPointY, cosPointX, cosPointY, ink, 'stroke-dasharray="3 2"'),
        line(circleX, axisY, cosPointX, cosPointY, ink, 'stroke-dasharray="3 2"'),
        `<circle cx="${coord(cosPointX)}" cy="${coord(cosPointY)}" r="2" fill="${ink}"/>`,
        '</g>',
        label(123, axisY + 12, '0°', muted, 'middle', 10),
        label(69, axisY - radius - 7, '90°', muted, 'middle', 10),
        label(37, axisY + 12, '180°', muted, 'middle', 10),
        label(69, axisY + radius + 15, '270°', muted, 'middle', 10),
        ...waves.map(wave => point(plotX(angle), plotY(wave.value), wave.color)),
        label(69, 14, 'UNIT CIRCLE', muted, 'middle', 11),
        line(216, 10, 234, 10, blue, 'stroke-width="1.5"'),
        label(240, 14, 'SIN (Y)', blue, 'start', 11),
        line(298, 10, 316, 10, ink, 'stroke-width="1.5" stroke-dasharray="4 3"'),
        label(322, 14, 'COS (X)', ink, 'start', 11),
        ...[1, 0, -1].map(height => label(149, plotY(height) + 3, format(height), muted, 'end', 10)),
        ...[0, 90, 180, 270, 360].map(degrees => label(plotX(degrees), 155, degrees + '°', muted, 'middle', 11))
      ].join(''));
      result('wave-result', metricLine([
        ['X', ' = cos θ ≈ ' + format(cos, 3)],
        ['Y', ' = sin θ ≈ ' + format(sin, 3)]
      ]));
    },
    'ratio-diagram'() {
      const segments = value('wheel-segments');
      const radius = value('wheel-radius');
      const step = 360 / segments;
      const halfStep = flight(step / 2, 1);
      const midpointRadius = radius * halfStep.cos;
      const centerX = 100, centerY = 94;
      const scale = 61;
      const onRing = (degrees) => {
        const { sin, cos } = flight(degrees, 1);
        return { x: centerX + scale * radius * cos, y: centerY - scale * radius * sin };
      };
      const vertices = Array.from({ length: segments }, (_, i) => onRing((i - 0.5) * step));
      const [a, b] = vertices;
      const midpointX = centerX + scale * midpointRadius;
      const correctedX = centerX + scale * radius;
      const detailStartX = 226, detailY = 96;
      const detailEndX = detailStartX + 8 * (correctedX - midpointX);
      const outline = vertices.map(({ x, y }) => coord(x) + ',' + coord(y)).join(' ');
      diagram('ratio-diagram', [
        '<circle cx="' + centerX + '" cy="' + centerY + '" r="' + coord(radius * scale) + '" fill="none" stroke="' + muted + '" stroke-dasharray="3 3"/>',
        '<polygon points="' + outline + '" fill="none" stroke="' + grid + '"/>',
        line(centerX, centerY, correctedX, centerY, muted, 'stroke-dasharray="3 3"'),
        line(a.x, a.y, b.x, b.y, ink, 'stroke-width="1.6"'),
        line(190, 20, 190, 168, grid, 'stroke-dasharray="3 3"'),
        label(208, 29, 'RADIAL GAP ×8', muted, 'start', 11),
        line(206, detailY, 335, detailY, muted, 'stroke-dasharray="3 3"'),
        line(detailStartX, 67, detailStartX, detailY - 5, ink),
        line(detailEndX, detailY + 5, detailEndX, 124, blue),
        '<circle cx="' + detailStartX + '" cy="' + detailY + '" r="4" fill="var(--surface)" stroke="' + ink + '"/>',
        point(detailEndX, detailY),
        label(208, 62, 'MIDPOINT ON CHORD', ink, 'start', 11),
        label(208, 141, 'ON TARGET PROFILE', blue, 'start', 11),
        '<circle cx="' + coord(midpointX) + '" cy="' + centerY + '" r="4" fill="var(--surface)" stroke="' + ink + '"/>',
        point(correctedX, centerY),
        point(centerX, centerY, ink),
      ].join(''));
      result('ratio-result', metricLine([['Before', ' · radius ' + format(midpointRadius, 3)], ['After', ' · radius ' + format(radius, 3)]]));
      result('wheel-chords', metricLine([['Angular step', ' · ' + format(step, 2) + '°'],
        ['Radial correction', ' · ' + format(radius - midpointRadius, 3)]]));
    },
    'boat-wave-diagram'() {
      const amplitude = value('boat-amplitude');
      const wavelength = 240, boatX = 220, level = 125;
      const phase = x => 2 * Math.PI * (x / wavelength - boatCycles);
      const waveY = x => level - amplitude * Math.sin(phase(x));
      const y = waveY(boatX);
      const slope = 2 * Math.PI * amplitude / wavelength * Math.cos(phase(boatX));
      const pitch = Math.atan(slope);
      const pitchDegrees = pitch * 180 / Math.PI;
      byId('boat-water').setAttribute('d', curve(20, 420, 100, x => x, waveY));
      byId('boat-hull').setAttribute('transform', `translate(${boatX} ${coord(y)}) rotate(${coord(-pitchDegrees)})`);

      const tangentX = 64 * Math.cos(pitch), tangentY = 64 * Math.sin(pitch);
      setLine('boat-wave-tangent', boatX - tangentX, y + tangentY, boatX + tangentX, y - tangentY);
      byId('boat-wave-height').setAttribute('y2', coord(y));
      setLine('boat-height-guide', 150, y, boatX, y);

      const arcX = boatX + 34 * Math.cos(pitch), arcY = y - 34 * Math.sin(pitch);
      const arcRadius = 17;
      const endX = coord(arcX + arcRadius * Math.cos(pitch));
      const endY = coord(arcY - arcRadius * Math.sin(pitch));
      setLine('boat-pitch-reference', arcX, arcY, arcX + 23, arcY);
      const arc = Math.abs(pitchDegrees) < 0.5 ? '' :
        `M${coord(arcX + arcRadius)} ${coord(arcY)}A17 17 0 0 ${pitch < 0 ? 1 : 0} ${endX} ${endY}`;
      byId('boat-pitch-arc').setAttribute('d', arc);
    },
    'easing-diagram'() {
      const time = value('easing-time');
      const strength = value('easing-strength') / 100;
      const blend = (linear, eased) => linear + strength * (eased - linear);
      const halfPi = Math.PI / 2;
      const motions = [
        { name: 'Linear', color: ink, dash: 'stroke-dasharray="4 3"', progress: t => t, slope: () => 1 },
        { name: 'Ease In', color: blue, dash: '', progress: t => blend(t, 1 - Math.cos(halfPi * t)),
          slope: t => blend(1, halfPi * Math.sin(halfPi * t)) },
        { name: 'Ease Out', color: 'var(--green)', dash: '', progress: t => blend(t, Math.sin(halfPi * t)),
          slope: t => blend(1, halfPi * Math.cos(halfPi * t)) }
      ];
      const x = t => 227 + 181 * t;
      const y = progress => 134 - 100 * progress;
      const from = Math.max(0, time - 0.12), to = Math.min(1, time + 0.12);
      diagram('easing-diagram', [
        '<defs><clipPath id="easing-plot-clip"><rect x="227" y="33" width="181" height="102"/></clipPath></defs>',
        label(20, 17, 'MOTION', muted, 'start', 10),
        label(227, 17, 'POSITION OVER TIME', muted, 'start', 10),
        line(x(0), y(0), x(1), y(0), muted),
        line(x(0), y(0), x(0), y(1), muted),
        line(x(time), y(0), x(time), y(1), grid, 'stroke-dasharray="2 3"'),
        ...motions.map(({ name, color, dash, progress, slope }, index) => {
          const trackY = 47 + index * 48;
          const position = progress(time);
          const tangentHeight = t => position + slope(time) * (t - time);
          return [
            label(20, trackY - 10, name, color, 'start', 11),
            line(27, trackY + 5, 177, trackY + 5, grid),
            `<circle data-easing-ball="${index}" cx="${coord(27 + 150 * position)}" cy="${trackY + 5}" r="7" fill="${color}"/>`,
            `<path d="${curve(0, 1, 80, x, t => y(progress(t)))}" fill="none" stroke="${color}" stroke-width="1.5" ${dash}/>`,
            line(x(from), y(tangentHeight(from)), x(to), y(tangentHeight(to)), color,
              'stroke-width="2.4" stroke-dasharray="1 3" clip-path="url(#easing-plot-clip)"'),
            point(x(time), y(position), color)
          ].join('');
        }),
        label(x(0), 153, '0', muted, 'middle', 10),
        label(x(1), 153, '1', muted, 'middle', 10),
        label(x(0.5), 153, 'NORMALIZED TIME', muted, 'middle', 10)
      ].join(''));
      result('easing-result', ...motions.map(({ name, progress, slope }) =>
        metricLine([[name, ''], ['Position', ' ' + progress(time).toFixed(3)], ['Slope', ' ' + slope(time).toFixed(3)]])));
    },
    'heat-haze-diagram'() {
      const amplitude = value('heat-haze-amplitude');
      const cycles = value('heat-haze-cycles');
      const stripes = Array.from({ length: 24 }, (_, i) => {
        const sourceU = (i - 3.5) / 16;
        return curve(0, 1, amplitude === 0 ? 1 : 96, v => {
          const offset = amplitude * Math.sin(2 * Math.PI * (cycles * v - hazeCycles));
          return 320 * (sourceU - offset);
        }, v => 140 * (1 - v));
      }).join('');
      byId('heat-haze-result').setAttribute('d', stripes);
    },
    'radial-wave-diagram'() {
      const amplitude = value('radial-amplitude');
      const falloff = value('radial-falloff');
      const spacing = 330 * value('radial-wavelength');
      const ringCount = Math.ceil(Math.hypot(165, 76) / spacing) + 2;
      const rings = [];
      if (amplitude > 0) {
        for (let i = -1; i < ringCount; i++) {
          for (const [phaseOffset, color, dash] of [[0.25, blue, ''], [0.75, muted, 'stroke-dasharray="3 2"']]) {
            const radius = spacing * (i + radialCycles + phaseOffset);
            if (radius <= 0) continue;
            const opacity = amplitude * Math.exp(-falloff * radius / 330);
            rings.push(`<circle cx="220" cy="108" r="${coord(radius)}" stroke="${color}" stroke-width="1.5" opacity="${opacity.toFixed(4)}" ${dash}/>`);
          }
        }
      }
      byId('radial-wave-rings').innerHTML = rings.join('');
    },
    'uv-rotation-diagram'() {
      const angle = value('uv-rotation-angle');
      const pivotU = value('uv-pivot-u'), pivotV = value('uv-pivot-v');
      const sample = { u: 0.75, v: 0.5 };
      const lookup = rotateUvSample(sample.u, sample.v, pivotU, pivotV, angle);
      const pair = (u, v) => '(' + format(u, 4) + ', ' + format(v, 4) + ')';
      diagram('uv-rotation-diagram', uvRotationPanels(angle, pivotU, pivotV, sample, lookup));
      result('uv-rotation-result',
        metricLine([['Angle', ' · ' + format(angle) + '° ≈ ' + format(lookup.radians, 4) + ' rad'], ['Pivot', ' ' + pair(pivotU, pivotV)]]),
        metricLine([['Output UV', ' ' + pair(sample.u, sample.v)], ['Source UV', ' ' + pair(lookup.u, lookup.v)]], '', ' → '),
        metricLine([['sin θ', ' ≈ ' + format(lookup.sin, 4)], ['cos θ', ' ≈ ' + format(lookup.cos, 4)]]));
    },
    'fov-diagram'() {
      const angle = value('fov-angle'), distance = value('fov-distance');
      const slope = flight(angle / 2, 1).tan;
      const halfWidth = distance * slope;
      const scale = 18;
      const cameraX = 70, centreY = 110;
      const wallX = cameraX + distance * scale;
      const maxSpan = 76;
      const clipped = halfWidth * scale > maxSpan;
      const span = Math.min(halfWidth * scale, maxSpan);
      const rayX = clipped ? cameraX + maxSpan / slope : wallX;
      const top = centreY - span, bottom = centreY + span;
      const arc = curve(-angle / 2, angle / 2, 24,
        degrees => cameraX + 22 * flight(degrees, 1).cos,
        degrees => centreY - 22 * flight(degrees, 1).sin);
      diagram('fov-diagram', [
        '<g data-schematic-center>',
        `<path d="M${cameraX} ${centreY}L${coord(rayX)} ${coord(top)}H${coord(wallX)}V${coord(bottom)}H${coord(rayX)}Z" fill="${blue}" fill-opacity=".08"/>`,
        line(cameraX, centreY, rayX, top, ink),
        line(cameraX, centreY, rayX, bottom, ink),
        line(cameraX, centreY, wallX, centreY, muted, 'stroke-dasharray="4 3"'),
        line(wallX, 24, wallX, 196, grid),
        line(wallX, top, wallX, bottom, blue, 'stroke-width="2.5"'),
        clipped ? label(wallX + 9, top + 5, "\u25b2", blue, "start", 10) : "",
        clipped ? label(wallX + 9, bottom + 2, "\u25bc", blue, "start", 10) : "",
        `<path d="${arc}" fill="none" stroke="${muted}"/>`,
        point(cameraX, centreY, ink),
        point(wallX, centreY),
        label(cameraX - 9, centreY + 4, 'CAMERA', muted, 'end', 10),
        label(wallX, 18, 'WALL', muted, 'middle', 11),
        label(wallX + 12, centreY + 4, format(2 * halfWidth, 2) + 'm', blue, 'start', 12),
        label(cameraX, 207, angle + '° FOV · ' + format(distance) + 'm to wall', muted, 'start', 11),
        '</g>'
      ].join(''));
      centerSchematic(byId('fov-diagram'));
      const frame = byId('fov-view-frame');
      if (frame) {
        const halfHeight = halfWidth * 120 / 320;
        frame.setAttribute('viewBox', [-halfWidth, -halfHeight, 2 * halfWidth, 2 * halfHeight].join(' '));
      }
      result('fov-result', metricLine([
        ['Half-width', ' ≈ ' + halfWidth.toFixed(2) + 'm'],
        ['Visible width', ' ≈ ' + (2 * halfWidth).toFixed(2) + 'm']
      ]));
    },
    'flight-diagram'() {
      const angle = value('angle'), distance = value('distance');
      const data = flight(angle, distance);
      diagram('flight-diagram', flightDiagram(angle, distance, data));
      result('flight-result',
        metric("h", ` = ${distance} × sin(${angle}°) ≈ ${format(data.height, 2)}m`),
        metric(`sin(${angle}°)`, ` = h ÷ d ≈ ${format(data.sin)}`),
        metric("Unit circle point", ` ≈ (${format(data.cos)}, ${format(data.sin)})`));
    },
    'mask-diagram'() {
      const mode = byId('uv-mode').value;
      const picture = byId('mask-diagram');
      root.querySelectorAll('[data-uv-mode]').forEach(label => {
        label.hidden = label.dataset.uvMode !== mode;
      });
      if (mode === 'cos') {
        const radius = value('spot-radius');
        picture.setAttribute('aria-label', 'Cosine falloff profile and a circular mask that fades from white to black');
        diagram('mask-diagram', softSpotUV(radius));
        result('mask-result',
          metric("Mask", ` = 0.5 + 0.5 × cos(π × clamp(r ÷ ${format(radius)}, 0, 1))`),
          metric("Center", ` = 1 · at r = ${format(radius / 2)}, mask = 0.5 · at the edge, mask = 0`));
        return;
      }
      const angle = value('shear-angle');
      const slope = uvShearSlope(angle);
      picture.setAttribute('aria-label', 'Straight texture grid compared with a sheared grid');
      diagram('mask-diagram', warpedUV(v => slope * (v - 0.5), 'SLANTED GRID'));
      result('mask-result',
        metric("Shift per unit of V", ` = tan(${format(angle)}°) ≈ ${format(slope)}`),
        metric("At V", ` = 0.75, ΔU = ${format(slope)} × 0.25 ≈ ${format(slope * 0.25)}`));
    },
    'light-diagram'() {
      const angle = value('light-angle'), data = lambert(angle);
      diagram('light-diagram', lightDiagram(angle, data));
      result('light-result',
        metricLine([['N', ' = (0, 1, 0)'], ['L', ` ≈ (${format(data.x)}, ${format(data.dot)}, 0)`]], '', ', '),
        metric("N·L", ` = cos(${angle}°) ≈ ${format(data.dot)}`),
        metric("Diffuse factor", ` = max(0, N·L) ≈ ${format(data.diffuse)}`));
    },
    'cross-diagram'() {
      const angle = value('cross-angle');
      // Reuse the unit-vector components, with A on +X and B rotated in XY.
      const { x: y, dot: x } = lambert(angle);
      const swapped = byId('cross-swap').checked;
      const magnitude = angle === 180 ? 0 : y;
      const z = swapped ? -magnitude : magnitude;
      const order = swapped ? 'B × A' : 'A × B';
      diagram('cross-diagram', crossDiagram(angle, x, magnitude, swapped));
      result('cross-result',
        metricLine([['A', ' = (1, 0, 0)'], ['B', ` ≈ (${format(x)}, ${format(magnitude)}, 0)`]], '', ', '),
        metric(order, ` ≈ (0, 0, ${format(z)})`),
        metricLine([['|A × B|', ` = sin(${angle}°) ≈ ${format(magnitude)}`], ['Triangle area', ` ≈ ${format(magnitude / 2)}`]]));
    },
    'integral-diagram'() {
      const fn = FUNCTIONS[byId('integral-function').value];
      const a = value('lower'), b = value('upper'), count = value('count');
      const data = midpointIntegral(fn, a, b, count);
      diagram('integral-diagram', integralDiagram(fn, a, b, data));
      result('integral-result',
        metricLine([['f(x)', ' = ' + fn.expression], ['F(x)', ' = ' + fn.antiderivative]], '', ', '),
        metric("Δx", ` = ((${format(b)}) − (${format(a)})) / ${count} ≈ ${format(data.width, 6)}`),
        metric("Midpoint sum", ` Σ f(a + (i + ½)Δx) × Δx ≈ ${format(data.approximation, 6)}`),
        metric("Exact", ` ∫[${format(a)}, ${format(b)}] f(x) dx = F(${format(b)}) − F(${format(a)}) ≈ ${format(data.exact, 6)}`),
        metric("Absolute error", ` ≈ ${format(data.error, 6)}`));
    }
  };

  const units = { 'vfx-yaw': '°', 'vfx-pitch': '°', 'radial-wavelength': ' UV', 'radial-frequency': ' Hz', 'heat-haze-amplitude': ' UV', 'heat-haze-speed': ' Hz', 'easing-strength': '%', 'easing-speed': '×', 'boat-frequency': ' Hz', 'uv-rotation-angle': '°', 'fov-angle': '°', 'fov-distance': 'm', angle: '°', distance: 'm', phase: '°', 'light-angle': '°', 'cross-angle': '°', 'wave-angle': '°', 'radius-transition-angle': '°', 'comparison-angle': '°', 'ramp-angle': '°', 'ramp-distance': 'm', 'shear-angle': '°' };
  const updateLabel = input => {
    const text = format(input.valueAsNumber) + (units[input.id] ?? '');
    root.querySelector(`[data-value-for="${input.id}"]`).textContent = text;
    input.setAttribute('aria-valuetext', text);
  };

  for (const fieldset of root.querySelectorAll('[data-math-controls]')) {
    const render = update[fieldset.dataset.mathControls];
    const ranges = fieldset.querySelectorAll('input[type="range"]');
    ranges.forEach(updateLabel);
    render();
    fieldset.disabled = !interactive;
    if (interactive) {
      fieldset.addEventListener('input', event => {
        const input = event.target;
        if (input.type === 'range') updateLabel(input);
        render();
      });
      fieldset.querySelector('#uv-rotation-reset')?.addEventListener('click', () => {
        ranges.forEach(input => {
          input.value = input.defaultValue;
          updateLabel(input);
        });
        render();
      });
      if (fieldset.dataset.mathControls === 'vfx-emitter-figure') {
        setupEmitterBurst(byId('vfx-emitter-particles'), byId('vfx-emitter-play'), fieldset, () => ({
          yaw: value('vfx-yaw'), pitch: value('vfx-pitch'), speed: value('vfx-speed')
        }));
      }
      if (fieldset.dataset.mathControls === 'boat-wave-diagram') {
        setupWavePlayback(byId('boat-wave-diagram'), byId('boat-play'), byId('boat-frequency'), elapsed => {
          boatCycles = (boatCycles + elapsed * value('boat-frequency')) % 1;
          render();
        });
      }
      if (fieldset.dataset.mathControls === 'heat-haze-diagram') {
        setupWavePlayback(byId('heat-haze-diagram'), byId('heat-haze-play'), byId('heat-haze-speed'), elapsed => {
          if (value('heat-haze-amplitude') === 0) return;
          hazeCycles = (hazeCycles + elapsed * value('heat-haze-speed')) % 1;
          render();
        });
      }
      if (fieldset.dataset.mathControls === 'radial-wave-diagram') {
        setupWavePlayback(byId('radial-wave-diagram'), byId('radial-wave-play'), byId('radial-frequency'), elapsed => {
          radialCycles = (radialCycles + elapsed * value('radial-frequency')) % 1;
          if (value('radial-amplitude') > 0) render();
        });
      }
      if (fieldset.dataset.mathControls === 'easing-diagram') {
        const slider = byId('easing-time'), play = byId('easing-play');
        let frame;
        const pause = () => {
          cancelAnimationFrame(frame);
          frame = undefined;
          play.textContent = 'Play';
        };
        slider.addEventListener('input', pause);
        play.addEventListener('click', () => {
          if (frame !== undefined) {
            pause();
            return;
          }
          let time = slider.valueAsNumber === 1 ? 0 : slider.valueAsNumber;
          let previous = performance.now();
          const tick = now => {
            if (!fieldset.isConnected) {
              pause();
              return;
            }
            const elapsed = Math.min(50, Math.max(0, now - previous));
            previous = now;
            if (!fieldset.ownerDocument.hidden) time = Math.min(1, time + elapsed * value('easing-speed') / 2000);
            slider.valueAsNumber = Math.round(time * 100) / 100;
            updateLabel(slider);
            render();
            if (time < 1) frame = requestAnimationFrame(tick);
            else pause();
          };
          play.textContent = 'Pause';
          frame = requestAnimationFrame(tick);
        });
      }
    }
  }
}
