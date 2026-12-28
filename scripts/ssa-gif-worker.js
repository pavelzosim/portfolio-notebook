function gifFrame(data) {
  const table = new Uint8Array(768),
    ids = new Uint8Array(data.length / 4),
    colors = new Map();
  for (let j = 0; j < ids.length; j++) {
    const i = j * 4;
    if (data[i + 3] < 128) continue;
    const key = data[i] * 65536 + data[i + 1] * 256 + data[i + 2];
    if (!colors.has(key)) {
      if (colors.size === 255) {
        for (let k = 0; k < 252; k++)
          table.set(
            [
              Math.round(Math.floor(k / 42) * 51),
              Math.round((Math.floor(k / 6) % 7) * 42.5),
              (k % 6) * 51,
            ],
            3 * k + 3,
          );
        for (let m = 0; m < ids.length; m++) {
          const p = m * 4;
          ids[m] =
            data[p + 3] < 128
              ? 0
              : 1 +
                42 * Math.round(data[p] / 51) +
                6 * Math.round(data[p + 1] / 42.5) +
                Math.round(data[p + 2] / 51);
        }
        break;
      }
      const id = colors.size + 1;
      colors.set(key, id);
      table.set(data.subarray(i, i + 3), id * 3);
    }
    ids[j] = colors.get(key);
  }
  // Reset before the GIF decoder needs to increase its code width.
  const bytes = new Uint8Array(Math.ceil(ids.length * 1.15) + 16),
    dict = new Map();
  let bits = 0,
    acc = 0,
    len = 0;
  function emit(v) {
    acc |= v << bits;
    bits += 9;
    while (bits >= 8) {
      bytes[len++] = acc & 255;
      acc >>>= 8;
      bits -= 8;
    }
  }
  emit(256);
  let prefix = ids[0];
  for (let j = 1; j < ids.length; j++) {
    const key = prefix * 256 + ids[j];
    if (dict.has(key)) {
      prefix = dict.get(key);
      continue;
    }
    emit(prefix);
    dict.set(key, 258 + dict.size);
    prefix = ids[j];
    if (dict.size >= 250) {
      emit(256);
      dict.clear();
    }
  }
  emit(prefix);
  emit(257);
  if (bits) bytes[len++] = acc;
  const blocks = new Uint8Array(len + Math.ceil(len / 255) + 2);
  blocks[0] = 8;
  for (let i = 0, p = 1; i < len; i += 255) {
    const count = Math.min(255, len - i);
    blocks[p++] = count;
    blocks.set(bytes.subarray(i, i + count), p);
    p += count;
  }
  return [table, blocks];
}

self.onmessage = ({ data }) => {
  try {
    const parts = gifFrame(data);
    self.postMessage(
      parts,
      parts.map((p) => p.buffer),
    );
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
