export function exporter({ $, draw, stop, refreshOutput, snapshot }) {
  let exportBusy = false;
  return async function saveOutput(gif) {
    const { frames, outputInfo, columns, delay } = snapshot();
    if (exportBusy || !frames.length) return;
    const { w, h, W, H, n, r } = outputInfo,
      list = frames.slice(),
      cols = columns,
      ms = +delay.value,
      loop = $("repeat").checked,
      filename = $(gif ? "gifName" : "pngName").textContent;
    const c = document.createElement("canvas"),
      status = $("saveStatus");
    let worker;
    stop();
    exportBusy = true;
    refreshOutput(true);
    status.textContent = "PREPARING…";
    try {
      const width = gif ? w : W,
        height = gif ? h : H;
      if (!SpriteSheetCore.safeSize(width, height))
        throw Error("Canvas too large. Reduce dimensions.");
      c.width = width;
      c.height = height;
      const g = c.getContext("2d", { willReadFrequently: gif }),
        word = (x) => [x & 255, x >> 8],
        bin = (...a) => new Uint8Array(a);
      let blob;
      if (!gif) {
        for (const [i, img] of list.entries()) {
          if (img.blank) continue;
          if (i % 16 === 15)
            await new Promise((resolve) => setTimeout(resolve, 0));
          const x = i % cols,
            y = Math.floor(i / cols),
            left = Math.round((x * W) / cols),
            top = Math.round((y * H) / r),
            cw = Math.round(((x + 1) * W) / cols) - left,
            ch = Math.round(((y + 1) * H) / r) - top;
          const f = Math.min(w / img.width, h / img.height),
            dw = (img.width * f * cw) / w,
            dh = (img.height * f * ch) / h;
          g.drawImage(img, left + (cw - dw) / 2, top + (ch - dh) / 2, dw, dh);
        }
        blob = await new Promise((resolve) => c.toBlob(resolve, "image/png"));
      } else {
        worker = new Worker(new URL("./ssa-gif-worker.js", import.meta.url));
        const chunks = ["GIF89a", bin(...word(w), ...word(h), 112, 0, 0)];
        if (loop)
          chunks.push(bin(33, 255, 11), "NETSCAPE2.0", bin(3, 1, 0, 0, 0));
        let bytes = 0;
        for (let i = 0; i < n; i++) {
          if (list[i] !== frames[i])
            throw Error("Sequence changed. Please retry.");
          draw(c, list[i]);
          const ticks =
            Math.round(((i + 1) * ms) / 10) - Math.round((i * ms) / 10);
          const pixels = g.getImageData(0, 0, w, h).data;
          const part = await new Promise((resolve, reject) => {
            worker.onerror = () => reject(Error("GIF worker failed"));
            worker.onmessage = ({ data }) =>
              data.error ? reject(Error(data.error)) : resolve(data);
            worker.postMessage(pixels, [pixels.buffer]);
          });
          chunks.push(
            bin(
              33,
              249,
              4,
              9,
              ...word(ticks),
              0,
              0,
              44,
              0,
              0,
              0,
              0,
              ...word(w),
              ...word(h),
              135,
            ),
            ...part,
          );
          bytes += part[0].length + part[1].length + 18;
          if (bytes > 268435456) throw Error("GIF exceeds 256 MiB.");
          if (i % 4 === 0) {
            status.textContent = "GIF · " + (i + 1) + " / " + n;
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
        }
        chunks.push(bin(59));
        blob = new Blob(chunks, { type: "image/gif" });
      }
      if (!blob) throw Error("Unable to encode file.");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      status.textContent = "";
    } catch (e) {
      status.textContent = e.message;
    } finally {
      worker?.terminate();
      c.width = c.height = 1;
      exportBusy = false;
      refreshOutput(false);
    }
  };
}
