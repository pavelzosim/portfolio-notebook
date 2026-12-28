export function draw(c, img) {
  const g = c.getContext("2d");
  g.clearRect(0, 0, c.width, c.height);
  if (!img || img.blank) return;
  const k = Math.min(c.width / img.width, c.height / img.height);
  g.drawImage(
    img,
    (c.width - img.width * k) / 2,
    (c.height - img.height * k) / 2,
    img.width * k,
    img.height * k,
  );
}

export function createAtlasRenderer(sheet, $, jump) {
  let cacheKey, source;
  const backing = document.createElement("canvas");
  return function render(frames, selected, columns, { n, r, w, h, W, H }) {
    if (source !== frames) {
      cacheKey = null;
      source = frames;
    }
    if (sheet.width !== sheet.clientWidth * 2)
      sheet.width = sheet.clientWidth * 2;
    if (sheet.height !== sheet.clientHeight * 2)
      sheet.height = sheet.clientHeight * 2;
    const g = sheet.getContext("2d");
    sheet.onclick = null;
    $("cellNo").textContent = n ? String(selected + 1).padStart(2, "0") : "—";
    $("col107").textContent =
      $("row107").textContent =
      $("cx103").textContent =
      $("cy103").textContent =
        "—";
    if (!n) {
      g.clearRect(0, 0, sheet.width, sheet.height);
      return;
    }
    const sw = sheet.width,
      sh = sheet.height;
    if (sw <= 134 || sh <= 100) return;
    const k = Math.min((sw - 120) / W, (sh - 80) / H),
      a = (W * k) / columns,
      b = (H * k) / r,
      x = 88 + (sw - 120 - W * k) / 2,
      y = 56 + (sh - 80 - H * k) / 2;
    const ix = selected % columns,
      iy = Math.floor(selected / columns),
      px = x + ix * a,
      py = y + iy * b;

    $("col107").textContent = ix + 1;
    $("row107").textContent = iy + 1;
    $("cx103").textContent = Math.round((ix * W) / columns);
    $("cy103").textContent = Math.round((iy * H) / r);
    function line(ctx, x1, y1, x2, y2, col = "#56564c", width = 1.5) {
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    const key = [
      sw,
      sh,
      W,
      H,
      columns,
      $("mesh").checked,
      $("index105").checked,
    ].join("/");
    const mx = px + a / 2,
      my = py + b / 2;
    if (cacheKey !== key) {
      g.clearRect(0, 0, sw, sh);
      g.font = "bold 18px monospace";
      g.fillStyle = "#4c4d43";
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.fillText("PX", x - 50, y - 37);
      function ruler(size, start, length, vert) {
        let step = 1;
        while (
          (step * length) / size <
          (vert ? 45 : Math.max(68, String(size).length * 13 + 12))
        )
          step *= 2;
        const major = Math.min(step, size);
        for (let j = 0; j < size; j += major / 8) {
          const p = start + (j * length) / size,
            m = Math.round((j * 8) / major) % 8,
            dist = m === 0 ? 13 : m === 4 ? 9 : 5;
          if (vert) line(g, 76 - dist, p, 76, p);
          else line(g, p, 46 - dist, p, 46);
          if (m === 0 && (j === 0 || size - j >= major * 0.76)) {
            if (vert) g.fillText(j, 35, p, 56);
            else g.fillText(j, p, 19);
          }
        }
        if (vert) {
          line(g, 76, start, 76, start + length);
          line(g, 63, start + length, 76, start + length);
          if (length > 40) g.fillText(size, 35, start + length, 56);
        } else {
          line(g, start, 46, start + length, 46);
          line(g, start + length, 33, start + length, 46);
          if (length > 64) g.fillText(size, start + length, 19);
        }
      }
      g.save();
      g.translate(0, y - 58);
      ruler(W, x, W * k, false);
      g.restore();
      g.save();
      g.translate(x - 88, 0);
      ruler(H, y, H * k, true);
      g.restore();
      for (const X of [x, x + W * k])
        for (const Y of [y, y + H * k]) {
          const dx = X === x ? -1 : 1,
            dy = Y === y ? -1 : 1;
          line(g, X + dx * 8, Y + dy * 8, X - dx * 10, Y + dy * 8);
          line(g, X + dx * 8, Y + dy * 8, X + dx * 8, Y - dy * 10);
        }
      g.save();
      g.beginPath();
      g.rect(x, y, W * k, H * k);
      g.clip();
      g.fillStyle = "#faf8f0";
      g.fillRect(x, y, W * k, H * k);
      g.fillStyle = "#f0eee5";
      for (let j = 0; j < H * k; j += 16)
        for (let l = j % 32 ? 16 : 0; l < W * k; l += 32)
          g.fillRect(x + l, y + j, 16, 16);
      g.restore();
      frames.forEach((f, i) => {
        if (f.blank) return;
        const scale = Math.min(w / f.width, h / f.height),
          fw = (f.width * scale * a) / w,
          fh = (f.height * scale * b) / h;
        g.drawImage(
          f,
          x + (i % columns) * a + (a - fw) / 2,
          y + Math.floor(i / columns) * b + (b - fh) / 2,
          fw,
          fh,
        );
      });
      if ($("mesh").checked) {
        g.strokeStyle = "#43463b90";
        g.lineWidth = 1.5;
        for (let i = 0; i < columns * r; i++)
          g.strokeRect(
            x + (i % columns) * a,
            y + Math.floor(i / columns) * b,
            a,
            b,
          );
      }
      g.strokeStyle = "#555548";
      g.lineWidth = 1.5;
      g.strokeRect(x, y, W * k, H * k);
      if ($("index105").checked) {
        const strideX = Math.ceil(44 / a),
          strideY = Math.ceil(27 / b);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = "bold 19px monospace";
        for (let i = 0; i < n; i++) {
          const col = i % columns,
            row = Math.floor(i / columns);
          if (col % strideX || row % strideY) continue;
          const xx = x + (col + 0.5) * a,
            yy = y + (row + 0.5) * b;
          g.fillStyle = "#fffcf0e6";
          g.fillRect(xx - 19, yy - 12, 38, 24);
          g.fillStyle = "#252721";
          g.fillText(i + 1, xx, yy);
        }
      }
      backing.width = sw;
      backing.height = sh;
      backing.getContext("2d").drawImage(sheet, 0, 0);
      cacheKey = key;
    } else {
      g.clearRect(0, 0, sw, sh);
      g.drawImage(backing, 0, 0);
    }
    if ($("cross105").checked) {
      line(g, mx, y - 26, mx, y + H * k + 12, "#bb340788", 1.5);
      line(g, x - 24, my, x + W * k + 12, my, "#bb340788", 1.5);
      line(g, mx, y - 26, mx, y - 11, "#cf410a", 5);
      line(g, x - 25, my, x - 11, my, "#cf410a", 5);
    }
    g.fillStyle = "#ff980022";
    g.fillRect(px, py, a, b);
    g.strokeStyle = "#fff9e5";
    g.lineWidth = 6;
    g.strokeRect(px, py, a, b);
    g.strokeStyle = "#c54808";
    g.lineWidth = 3;
    g.strokeRect(px, py, a, b);
    sheet.onclick = (e) => {
      const u = Math.floor((e.offsetX * 2 - x) / a),
        v = Math.floor((e.offsetY * 2 - y) / b),
        i = v * columns + u;
      if (u >= 0 && u < columns && v >= 0 && i < n) jump(i);
    };
  };
}
