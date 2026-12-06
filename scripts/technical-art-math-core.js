const radians = degrees => degrees * Math.PI / 180;

export function flight(angle, distance) {
  const theta = radians(angle);
  const sin = Math.sin(theta);
  const cos = Math.cos(theta);
  return { sin, cos, tan: Math.tan(theta), height: distance * sin, ground: distance * cos };
}

export function lambert(angle) {
  const theta = radians(angle);
  const x = Math.sin(theta);
  // Snap perpendicular unit vectors to a zero dot product.
  const dot = angle === 90 ? 0 : Math.cos(theta);
  return { x, dot, diffuse: Math.max(0, dot) };
}

export function emitterDirection(yaw, pitch) {
  const horizontal = flight(yaw, 1);
  const elevation = flight(pitch, 1);
  return {
    x: elevation.cos * horizontal.cos,
    y: elevation.cos * horizontal.sin,
    z: elevation.sin
  };
}

export function distortUv(u, v, amplitude, frequency, phase) {
  return {
    u: u + amplitude * Math.sin(v * frequency + phase),
    v: v + amplitude * Math.cos(u * frequency + phase)
  };
}

export function uvWaveOffset(v, amplitude, cycles, phase) {
  return amplitude * Math.sin(2 * Math.PI * cycles * v + radians(phase));
}

export function cosineSpot(distance, radius) {
  const t = Math.max(0, Math.min(1, distance / Math.max(radius, 1e-5)));
  return 0.5 + 0.5 * Math.cos(Math.PI * t);
}

export function uvShearSlope(angle) {
  return Math.tan(radians(Math.max(-60, Math.min(60, angle))));
}

export const FUNCTIONS = {
  linear: { evaluate: x => x, primitive: x => x * x / 2, expression: 'x', antiderivative: 'x² / 2', zeroes: [0], yRange: [-4.5, 4.5] },
  square: { evaluate: x => x * x, primitive: x => x ** 3 / 3, expression: 'x²', antiderivative: 'x³ / 3', zeroes: [0], yRange: [-2, 18] },
  sine: { evaluate: Math.sin, primitive: x => -Math.cos(x), expression: 'sin(x)', antiderivative: '−cos(x)', zeroes: [-Math.PI, 0, Math.PI], yRange: [-1.25, 1.25] },
  shifted: { evaluate: x => x * x - 2, primitive: x => x ** 3 / 3 - 2 * x, expression: 'x² − 2', antiderivative: 'x³ / 3 − 2x', zeroes: [-Math.SQRT2, Math.SQRT2], yRange: [-3.5, 16] }
};

export function midpointIntegral(fn, a, b, count) {
  const width = (b - a) / count;
  const rectangles = [];
  let sum = 0;
  for (let i = 0; i < count; i += 1) {
    const left = a + i * width;
    const right = a + (i + 1) * width;
    const height = fn.evaluate(a + (i + 0.5) * width);
    rectangles.push({ left, right, height });
    sum += height;
  }
  const approximation = sum * width;
  const exact = fn.primitive(b) - fn.primitive(a);
  return { width, rectangles, approximation, exact, error: Math.abs(approximation - exact) };
}
