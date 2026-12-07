import {
  axisAngleRotation, childTransform, coordinatePipeline,
  gimbalPose, unitVectorProducts
} from '/scripts/coordinate-transform-core.js?v=review-5';

const ink = 'var(--ink)';
const blue = 'var(--blue)';
const green = 'var(--green)';
const muted = 'var(--muted)';
const guide = 'var(--line)';
const center = [210, 113];
const rounded = value => Number(value.toFixed(2));
const coordinates = values => '(' + values.map(rounded).join(', ') + ')';
function radiansLabel(degrees) {
  if (degrees === 0) return '0 rad';
  // Slider angles and quaternion half-angles are multiples of 0.5°.
  const numerator = Math.abs(degrees * 2);
  let a = numerator, b = 360;
  while (b !== 0) [a, b] = [b, a % b];
  const denominator = 360 / a;
  if (denominator > 16) return '≈ ' + Number((degrees * Math.PI / 180).toFixed(3)) + ' rad';
  const multiple = numerator / a;
  const sign = degrees < 0 ? '−' : '';
  const coefficient = multiple === 1 ? '' : multiple;
  return sign + coefficient + 'π' + (denominator === 1 ? '' : '/' + denominator) + ' rad';
}
const angleLabel = degrees => degrees + '° · ' + radiansLabel(degrees);
const point = (origin, [x, y, z = 0], unit = 46) => [
  rounded(origin[0] + unit * (x - 0.65 * y)),
  rounded(origin[1] + unit * (0.25 * x + 0.45 * y - z))
];
const line = ([x1, y1], [x2, y2], color = guide, width = 1, dash = '') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}"${dash ? ` stroke-dasharray="${dash}"` : ''}/>`;
const label = (x, y, value, color = ink) =>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle">${value}</text>`;
const dot = ([x, y], color = blue) => `<circle cx="${x}" cy="${y}" r="4" fill="${color}"/>`;
const rect = (x, y, width, height, stroke = guide) =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="${stroke}"/>`;
const polygon = (points, color, fill = 'none') =>
  `<polygon points="${points.map(pair => pair.map(rounded).join(',')).join(' ')}" stroke="${color}" stroke-width="2" fill="${fill}"/>`;

function arrow(start, tip, color) {
  const dx = tip[0] - start[0], dy = tip[1] - start[1];
  const length = Math.hypot(dx, dy);
  if (length < 6) return line(start, tip, color, 2);
  const x = dx / length, y = dy / length;
  const shoulders = [[tip[0] - 8 * x + 3.5 * y, tip[1] - 8 * y - 3.5 * x],
    [tip[0] - 8 * x - 3.5 * y, tip[1] - 8 * y + 3.5 * x]];
  return line(start, tip, color, 2) + polygon([tip, ...shoulders], color, color);
}

const cubeFront = [[0.5, 0, 0], [-1, 0, 0], [-1, -1.5, 0], [0.5, -1.5, 0]];
const cube = [...cubeFront, ...cubeFront.map(([x, y]) => [x, y, -1.5])];

function cubeDrawing(points, cornerColor = blue) {
  const [a, b, c, d, e, f, g, h] = points;
  return polygon([e, f, g, h], muted) +
    [a, b, c, d].map((vertex, i) => line(vertex, points[i + 4], muted)).join('') +
    polygon([a, b, c, d], ink, 'var(--hover)') + (cornerColor ? dot(a, cornerColor) : '');
}

function pipeline({ modelX }) {
  const transformed = cube.map(vertex => coordinatePipeline(vertex, modelX));
  const values = transformed[0];
  const projectWorld = ([x, y, z]) => [124 + 30 * x - 39 * z, 175 - 28 * y + 9 * x + 13 * z];
  const grid = Array.from({ length: 7 }, (_, i) =>
    line(projectWorld([i - 3, -1, 0]), projectWorld([i - 3, -1, -6])) +
    line(projectWorld([-3, -1, -i]), projectWorld([3, -1, -i]))
  ).join('');
  const cameraX = values[1][0] - values[2][0];
  const camera = projectWorld([cameraX, 0, 0]);
  const planeDepth = 2;
  const onPlane = ([x, y]) => projectWorld([cameraX + x * planeDepth * 4 / 3, y * planeDepth, -planeDepth]);
  const plane = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(onPlane);
  const projection = onPlane(values[4]);
  const vertices = transformed.map(vertex => projectWorld(vertex[1]));
  const [cx, cy] = camera;
  const [vx, vy] = vertices[0];
  const objectLabel = projectWorld([modelX - 0.25, 0.95, -4]);
  const results = Object.fromEntries(['local', 'world', 'view', 'clip', 'ndc', 'screen'].map((stage, index) =>
    [stage, coordinates(values[index]) + (stage === 'screen' ? ' px' : '')]
  ));
  return {
    drawing: [
      grid, plane.map(corner => line(camera, corner, muted, 1, '4 3')).join(''),
      polygon(plane, muted), line(camera, vertices[0], blue, 1, '5 3'),
      rect(cx - 25, cy - 8, 16, 16, ink),
      polygon([[cx - 9, cy - 4], camera, [cx - 9, cy + 4]], ink),
      dot(camera, ink), label(cx - 27, cy - 15, 'Camera'),
      cubeDrawing(vertices), label(objectLabel[0], objectLabel[1], 'Cube'),
      `<circle cx="${rounded(projection[0])}" cy="${rounded(projection[1])}" r="4" stroke="${blue}" stroke-width="2" fill="var(--surface)"/>`,
      label(206, 65, 'Projection plane', muted), line([204, 71], onPlane([0, 1]), muted, 0.75),
      line([47, 243], [72, 250], muted), label(81, 254, 'X', muted),
      line([47, 243], [47, 217], muted), label(47, 211, 'Y', muted),
      line([47, 243], [24, 251], muted), label(16, 257, 'Z', muted),
      line([vx, vy], [vx + 12, vy - 8], blue, 0.75), label(vx + 18, vy - 9, 'P', blue)
    ].join(''),
    labels: { modelX },
    results
  };
}

function hierarchy({ parentX, parentAngle }) {
  const { parent, local, world } = childTransform(parentX, parentAngle);
  const project = ([x, y, z]) => [
    rounded(70 + 16 * Math.sqrt(3) * (x - y)),
    rounded(225 + 16 * (x + y) - 32 * z)
  ];
  const worldOrigin = project([0, 0, 0]);
  const worldAxes = [[1.55, 0, 0], [0, 1.4, 0], [0, 0, 1.45]].map(project);
  const parentWorld = [parent[0], -4, 1.25];
  const childWorld = [world[0], world[1] - 4, 1.25];
  const child = project(childWorld);
  const frames = [
    { name: 'A', position: parentWorld, direction: [world[0] - parent[0], world[1]], color: blue },
    { name: 'C', position: [2, -5, 4], direction: [Math.SQRT1_2, -Math.SQRT1_2], color: muted },
    { name: 'D', position: [5, -5, 1], direction: [0, 1], color: muted }
  ];
  const axisOffsets = [[1.45, 0, 0], [0, 1.25, 0], [0, 0, 1.05]];
  const corners = [[-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]];
  function drawFrame({ name, position: [x, y, z], direction: [dx, dy], color }) {
    const toWorld = ([u, v, w]) => project([x + dx * u - dy * v, y + dy * u + dx * v, z + w]);
    const origin = toWorld([0, 0, 0]);
    const tips = axisOffsets.map(toWorld);
    const vertices = [0, -0.55].flatMap(w => corners.map(([u, v]) => toWorld([u, v, w])));
    const axes = tips.map(tip => arrow(origin, tip, color)).join('');
    const names = name === 'A' ? tips.map(([tx, ty], index) =>
      label(tx + (index === 2 ? 1 : tx >= origin[0] ? 10 : -10), ty - 7, 'XYZ'[index] + '′', blue)
    ).join('') : '';
    return cubeDrawing(vertices, null) + axes + names + dot(origin, color) +
      label(origin[0] - 14, origin[1] + 26, name, color);
  }
  return {
    drawing: [
      frames.map(frame => line(worldOrigin, project(frame.position), muted, 0.75, '5 4')).join(''),
      worldAxes.map(tip => arrow(worldOrigin, tip, ink)).join(''),
      label(121, 253, 'X', ink), label(24, 252, 'Y', ink), label(70, 171, 'Z', ink),
      dot(worldOrigin, ink), label(68, 246, 'O', ink),
      frames.map(drawFrame).join(''),
      dot(child), label(child[0] + 8, child[1] + 14, 'B', blue)
    ].join(''),
    labels: { parentX, parentAngle: parentAngle + '°' },
    results: { parent: coordinates(parentWorld), local: coordinates([...local, 0]), world: coordinates(childWorld) }
  };
}

function products({ angle, productOrder }) {
  const reversed = productOrder === 'ba';
  const result = unitVectorProducts(angle, reversed);
  const product = reversed ? 'b × a' : 'a × b';
  const origin = [210, 120], unit = 84;
  const cos = Math.cos(Math.PI / 12), sin = Math.sin(Math.PI / 12);
  const project = ([x, y, z = 0]) => {
    const u = x * cos - y * sin, v = x * sin + y * cos;
    return [rounded(origin[0] + unit * Math.sqrt(3) * (u - v) / 2),
      rounded(origin[1] + unit * ((u + v) / 2 - z))];
  };
  const first = project(result.a), second = project(result.b), normal = project(result.cross);
  const crossZ = result.cross[2];
  const hasNormal = Math.abs(crossZ) > 1e-10;
  const markerSize = Math.min(0.25, Math.abs(crossZ) / 2);
  const markerZ = Math.sign(crossZ) * markerSize;
  function rightAngle([x, y]) {
    const onVector = project([x * markerSize, y * markerSize]);
    const corner = project([x * markerSize, y * markerSize, markerZ]);
    const onNormal = project([0, 0, markerZ]);
    return `<polyline data-cross-right-angle points="${[onVector, corner, onNormal].map(p => p.join(',')).join(' ')}" fill="none" stroke="${muted}" stroke-width="1"/>`;
  }
  const plane = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(project);
  const planeOutline = `<polygon points="${plane.map(p => p.join(',')).join(' ')}" fill="none" stroke="${guide}" stroke-width=".75"/>`;
  const inputs = angle === 0
    ? arrow(origin, first, blue) + label(first[0] + 25, first[1] + 4, 'a, b', blue)
    : arrow(origin, first, ink) + arrow(origin, second, blue) +
      label(first[0] + 13, first[1] + 5, 'a') + label(second[0] - 13, second[1] + 5, 'b', blue);
  const normalY = reversed ? Math.max(201, normal[1] + 18) : Math.min(77, normal[1] - 12);
  const normalDrawing = hasNormal
    ? rightAngle(result.a) + rightAngle(result.b) + arrow(origin, normal, green) +
      label(210, normalY, product + ' · 90° to both', green)
    : label(210, 54, product + ' = 0', green);
  return {
    drawing: planeOutline + inputs + normalDrawing + dot(origin, ink),
    labels: { angle: angle + '°' },
    results: { dot: rounded(result.dot), cross: coordinates(result.cross) }
  };
}

function gimbal({ yaw, pitch, roll }) {
  const { axes, ringPlanes, rotor } = gimbalPose(yaw, pitch, roll);
  const origin = [210, 111];
  const project = ([x, y, z], radius = 1) => [
    rounded(origin[0] + radius * (x - y) * Math.SQRT1_2),
    rounded(origin[1] + radius * ((x + y) * Math.sqrt(3) / Math.sqrt(8) - z / 2))
  ];
  const depth = ([x, y, z]) => (x + y) / Math.sqrt(8) + z * Math.sqrt(3) / 2;
  const rings = [
    { axis: axes.yaw, radius: 96, axle: 105, color: ink, name: 'Yaw · Z' },
    { axis: axes.pitch, radius: 72, axle: 96, color: green, name: 'Pitch · Y′' },
    { axis: axes.roll, radius: 48, axle: 72, color: blue, name: 'Roll · X″' }
  ];
  function ringHalf([u, v], { radius, color }, front) {
    // Split at the silhouette, where depth along the circle crosses zero.
    const phase = Math.atan2(depth(v), depth(u)) + (front ? -Math.PI / 2 : Math.PI / 2);
    const samples = Array.from({ length: 33 }, (_, i) => {
      const angle = phase + i * Math.PI / 32;
      return project(u.map((value, axis) => value * Math.cos(angle) + v[axis] * Math.sin(angle)), radius);
    });
    return `<polyline points="${samples.map(pair => pair.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${front ? 1.75 : 1}"${front ? '' : ' stroke-dasharray="3 2" opacity=".65"'}/>`;
  }
  const axles = rings.map(({ axis, axle, color, radius }) =>
    line(project(axis, -axle), project(axis, axle), color, 1, '4 3') +
    [-1, 1].map(sign => dot(project(axis, sign * radius), color)).join('')
  ).join('');
  const legend = rings.map(({ name, color }, i) => {
    const x = 97 + i * 92;
    return line([x - 10, 224], [x + 4, 224], color, 1.75) + label(x + 42, 228, name, color);
  }).join('');

  return {
    drawing: rings.map((ring, i) => ringHalf(ringPlanes[i], ring, false)).join('') + axles +
      arrow(origin, project(rotor, 37), muted) + dot(origin, ink) +
      rings.map((ring, i) => ringHalf(ringPlanes[i], ring, true)).join('') + legend,
    labels: { yaw: angleLabel(yaw), pitch: angleLabel(pitch), roll: angleLabel(roll) },
    results: { separation: axes.separation + '°', state: axes.separation === 0 ? 'Gimbal lock · 2 independent axes' : '3 independent axes' }
  };
}

function quaternion({ axis, degrees }) {
  const index = Number(axis);
  const unitAxis = [0, 1, 2].map(i => Number(i === index));
  const input = [0, 1, 2].map(i => Number(i === (index + 1) % 3));
  const result = axisAngleRotation(unitAxis, degrees, input);
  const project = value => point(center, value, 67);
  const orbit = Array.from({ length: 48 }, (_, i) => project(axisAngleRotation(unitAxis, i * 7.5, input).vector));
  const end = project(unitAxis);
  return {
    drawing: polygon(orbit, guide) + arrow(center, end, green) +
      line(center, project(input), muted, 2, '5 3') + arrow(center, project(result.vector), blue) +
      dot(center, ink) + label(210, 211, 'Rotation axis +' + ['X', 'Y', 'Z'][index], green),
    labels: { degrees: angleLabel(degrees) },
    results: { halfAngle: angleLabel(degrees / 2), q: coordinates(result.quaternion), vector: coordinates(result.vector) }
  };
}

const demos = { pipeline, hierarchy, products, gimbal, quaternion };

export function renderCoordinateDemo(name, values) {
  return demos[name](values);
}

const initialized = new WeakSet();

export function setupCoordinateDiagrams(root, { interactive = true } = {}) {
  for (const figure of root.querySelectorAll('[data-coordinate-demo]')) {
    const fieldset = figure.querySelector('fieldset');
    if (!interactive || initialized.has(fieldset)) continue;
    const controls = [...fieldset.querySelectorAll('input,select')];
    const drawing = figure.querySelector('[data-coordinate-drawing]');
    const render = () => {
      const values = Object.fromEntries(controls
        .filter(control => control.type !== 'radio' || control.checked)
        .map(control => [control.name, control.type === 'range' ? control.valueAsNumber : control.value]));
      const frame = renderCoordinateDemo(figure.dataset.coordinateDemo, values);
      drawing.innerHTML = frame.drawing;
      for (const label of fieldset.querySelectorAll('[data-coordinate-label]')) {
        label.textContent = frame.labels[label.dataset.coordinateLabel];
      }
      for (const result of figure.querySelectorAll('[data-coordinate-result]')) {
        result.textContent = frame.results[result.dataset.coordinateResult];
      }
    };
    render();
    fieldset.addEventListener('input', render);
    fieldset.disabled = false;
    initialized.add(fieldset);
  }
}
