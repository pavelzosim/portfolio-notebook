import { flight } from './technical-art-math-core.js';

const add = (a, b) => a.map((value, index) => value + b[index]);
const scale = (vector, factor) => vector.map(value => value * factor);
const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const cross = ([ax, ay, az], [bx, by, bz]) => [
  ay * bz - az * by,
  az * bx - ax * bz,
  ax * by - ay * bx
];

function rotateXY([x, y], degrees) {
  const { cos, sin } = flight(degrees, 1);
  return [x * cos - y * sin, x * sin + y * cos];
}

// Right-handed camera looking down −Z, OpenGL-style NDC, top-left screen origin.
export function coordinatePipeline([x, y, z], modelX = 1) {
  const local = [x, y, z, 1];
  const world = add(local, [modelX, 0.5, -4, 0]);
  const view = add(world, [-0.5, 0, 0, 0]);
  const [vx, vy, vz] = view;
  const clip = [vx * 3 / 4, vy, (-11 * vz - 20) / 9, -vz];
  const ndc = clip.slice(0, 3).map(value => value / clip[3]);
  const screen = [(ndc[0] + 1) * 400, (1 - ndc[1]) * 300];
  return [local, world, view, clip, ndc, screen];
}

export function childTransform(parentX, angle) {
  const parent = [parentX, 0];
  const local = [1, 0];
  return { parent, local, world: add(parent, rotateXY(local, angle)) };
}

export function unitVectorProducts(angle, reversed) {
  const { cos, sin } = flight(angle, 1);
  const a = [1, 0, 0];
  const b = [cos, sin, 0];
  return { a, b, dot: dot(a, b), cross: reversed ? cross(b, a) : cross(a, b) };
}

export function gimbalAxes(pitch, yaw = 0) {
  const { cos, sin } = flight(pitch, 1);
  return {
    yaw: [0, 0, 1],
    pitch: [...rotateXY([0, 1], yaw), 0],
    roll: [...rotateXY([cos, 0], yaw), -sin],
    separation: 90 - Math.abs(pitch)
  };
}

export function gimbalPose(yaw, pitch, roll) {
  const x = [1, 0, 0], y = [0, 1, 0], z = [0, 0, 1];
  const rotateYaw = ([u, v, w]) => [...rotateXY([u, v], yaw), w];
  const rotatePitch = vector => rotateYaw(axisAngleRotation(y, pitch, vector).vector);
  const rotateRoll = vector => rotatePitch(axisAngleRotation(x, roll, vector).vector);

  return {
    axes: gimbalAxes(pitch, yaw),
    // Each ring contains its own axle and carries the next ring's axle.
    ringPlanes: [[rotateYaw(y), z], [rotatePitch(x), rotatePitch(y)], [rotateRoll(x), rotateRoll(z)]],
    rotor: rotateRoll(z)
  };
}

export function axisAngleRotation(axis, angle, vector) {
  const { cos, sin } = flight(angle / 2, 1);
  const part = scale(axis, sin);
  const tangent = scale(cross(part, vector), 2);
  return {
    quaternion: [cos, ...part],
    vector: add(add(vector, scale(tangent, cos)), cross(part, tangent))
  };
}
