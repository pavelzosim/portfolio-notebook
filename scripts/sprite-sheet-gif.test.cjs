const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

const encoder = readFileSync(join(__dirname, '../online-tools/sprite-sheet-assembly/gif-worker.js'), 'utf8');

test('GIF worker encodes centered frames, preserves an empty frame, and loops with uniform delay', async () => {
  const messages = [];
  const self = {postMessage: value => messages.push(value)};
  class Canvas {
    constructor(width, height) {
      this.width = width;
      this.pixels = new Uint8Array(width * height * 4);
    }
    getContext() {
      return {
        clearRect: () => this.pixels.fill(0),
        drawImage: (bitmap, x, y) => this.pixels.set(bitmap.rgba, (y * this.width + x) * 4),
        getImageData: () => ({data: this.pixels})
      };
    }
  }
  runInNewContext(encoder, {self, OffscreenCanvas: Canvas, Blob});
  self.onmessage({data: {type: 'start', width: 4, height: 1, count: 3, delay: 10}});
  const bitmaps = [
    [255, 30, 20, 255],
    [0, 0, 0, 0],
    [20, 40, 255, 255]
  ].map(rgba => ({width: 1, height: 1, rgba, close() { this.closed = true; }}));
  for (const bitmap of bitmaps) self.onmessage({data: {bitmap}});
  assert.deepEqual(messages.slice(0, 3).map(m => m.index), [0, 1, 2]);
  assert.ok(bitmaps.every(bitmap => bitmap.closed));

  const data = Buffer.from(await messages[3].blob.arrayBuffer());
  assert.equal(data.toString('ascii', 0, 6), 'GIF89a');
  assert.deepEqual([data.readUInt16LE(6), data.readUInt16LE(8)], [4, 1]);
  assert.equal(data.toString('ascii', 22, 33), 'NETSCAPE2.0');
  assert.deepEqual([...data.subarray(33, 38)], [3, 1, 0, 0, 0]);

  let offset = 38;
  for (const bitmap of bitmaps) {
    assert.deepEqual([...data.subarray(offset, offset + 8)], [33, 249, 4, 9, 10, 0, 0, 0]);
    assert.deepEqual([...data.subarray(offset + 8, offset + 18)], [44, 0, 0, 0, 0, 4, 0, 1, 0, 0x87]);
    const palette = data.subarray(offset + 18, offset + 18 + 768);
    offset += 18 + 768;
    assert.equal(data[offset++], 8);
    const blockSize = data[offset++];
    const block = data.subarray(offset, offset + blockSize);
    offset += blockSize;
    assert.equal(data[offset++], 0);

    // These four-pixel rasters cannot widen their LZW code size beyond nine bits.
    const codes = [];
    for (let bit = 0; bit + 9 <= block.length * 8; bit += 9) {
      const byte = Math.floor(bit / 8);
      codes.push(((block[byte] | block[byte + 1] << 8) >> (bit % 8)) & 511);
    }
    assert.equal(codes.shift(), 256);
    const decoded = [];
    const dictionary = Array.from({length: 256}, (_, i) => [i]);
    dictionary.length = 258;
    let previous;
    for (const code of codes) {
      if (code === 257) break;
      const entry = dictionary[code] || [...previous, previous[0]];
      decoded.push(...entry);
      if (previous) dictionary.push([...previous, entry[0]]);
      previous = entry;
    }
    const pixels = decoded.map(i => i ? [...palette.subarray(i * 3, i * 3 + 3), 255] : [0, 0, 0, 0]);
    assert.deepEqual(pixels, [[0, 0, 0, 0], bitmap.rgba, [0, 0, 0, 0], [0, 0, 0, 0]]);
  }
  assert.equal(data[offset], 59);
  assert.equal(data.length, offset + 1);
});
