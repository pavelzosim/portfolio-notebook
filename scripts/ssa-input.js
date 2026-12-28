// Inspect headers before asking the browser to allocate a decoded bitmap.
export async function inspect(file, used) {
  const data = new DataView(await file.slice(0, 1048576).arrayBuffer());
  let w, h;
  if (
    data.getUint32(0) === 0x89504e47 &&
    data.getUint32(4) === 0x0d0a1a0a &&
    data.getUint32(12) === 0x49484452
  ) {
    w = data.getUint32(16);
    h = data.getUint32(20);
  } else if (data.getUint16(0) === 0xffd8) {
    for (let pos = 2; pos + 4 < data.byteLength;) {
      if (data.getUint8(pos++) !== 255) break;
      while (data.getUint8(pos) === 255) pos++;
      const marker = data.getUint8(pos++),
        length = data.getUint16(pos);
      if (marker === 218 || length < 2) break;
      if (marker >= 192 && marker <= 207 && ![196, 200, 204].includes(marker)) {
        h = data.getUint16(pos + 3);
        w = data.getUint16(pos + 5);
        break;
      }
      pos += length;
    }
  }
  if (!w || !h) throw Error("Invalid PNG / JPEG header");
  if (
    !SpriteSheetCore.safeSize(w, h) ||
    used + w * h > SpriteSheetCore.LIMITS.pixels
  )
    throw Error("Source size limit");
}
