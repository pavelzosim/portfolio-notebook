/* Browser port of Pavel Zosim's MIT-licensed sprite-sheet assembly algorithms. */
(function (root) {
  'use strict';
  const LIMITS = { frames: 512, bytes: 256 * 1024 * 1024, pixels: 32 * 1024 * 1024, side: 8192 };
  const nextPOT = value => 2 ** Math.ceil(Math.log2(Math.max(1, value)));
  function layout(frames, columns, mode = 'exact', reservedRows = null) {
    if (!frames.length) throw new Error('Add at least one frame.');
    if (!Number.isInteger(columns) || columns < 1 || columns > LIMITS.frames) throw new Error('Columns must be a whole number from 1 to 512.');
    if (!['exact', 'rescale'].includes(mode)) throw new Error('Unknown canvas mode.');
    const minimumRows = Math.ceil(frames.length / columns);
    const rows = reservedRows ?? minimumRows;
    if (!Number.isInteger(rows) || rows < minimumRows) throw new Error('Not enough rows for these frames.');
    const cellWidth = Math.max(...frames.map(f => f.width));
    const cellHeight = Math.max(...frames.map(f => f.height));
    const rawWidth = columns * cellWidth, rawHeight = rows * cellHeight;
    const width = mode === 'rescale' ? nextPOT(rawWidth) : rawWidth;
    const height = mode === 'rescale' ? nextPOT(rawHeight) : rawHeight;
    return { columns, rows, cellWidth, cellHeight, rawWidth, rawHeight, width, height, emptySlots: columns * rows - frames.length, scaleX: width / rawWidth, scaleY: height / rawHeight };
  }
  function safeSize(width, height) {
    return width > 0 && height > 0 && width <= LIMITS.side && height <= LIMITS.side && width * height <= LIMITS.pixels;
  }
  function layoutError(p) {
    for (const [label, width, height] of [['Raw atlas', p.rawWidth, p.rawHeight], ['Output atlas', p.width, p.height]]) {
      if (width > LIMITS.side) return label + ' width exceeds 8192 px.';
      if (height > LIMITS.side) return label + ' height exceeds 8192 px.';
      if (width * height > LIMITS.pixels) return label + ' area exceeds 32 MiPX.';
    }
    return '';
  }
  function recommendations(frames, mode = 'exact') {
    if (!frames.length) return [];
    const count = frames.length;
    const side = Math.ceil(Math.sqrt(count));
    const square = layout(frames, side, mode, side);
    const candidates = Array.from({length: count}, (_, i) => layout(frames, i + 1, mode))
      .filter(p => !layoutError(p));
    const aspect = p => p.rawWidth / p.rawHeight;
    const distance = (p, target) => Math.abs(Math.log2(aspect(p) / target));
    const tight = [...candidates].sort((a, b) => a.emptySlots - b.emptySlots ||
      distance(a, 1) - distance(b, 1) || b.columns - a.columns)[0];
    const wideScore = p => distance(p, 2) + p.emptySlots / count;
    const wide = [...candidates].sort((a, b) => wideScore(a) - wideScore(b))[0];
    const seen = new Set();
    return [['Square', square], ['Tight', tight], ['Wide', wide]]
      .filter(([, p]) => {
        if (!p || layoutError(p)) return false;
        const key = p.columns + 'x' + p.rows;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).map(([label, p]) => ({...p, label}));
  }
  function drawCentered(ctx, frame, cellWidth, cellHeight, x = 0, y = 0) {
    ctx.drawImage(frame.image, x + Math.floor((cellWidth - frame.width) / 2),
      y + Math.floor((cellHeight - frame.height) / 2));
  }
  function render(frames, p, output, canvasFactory = () => document.createElement('canvas')) {
    const error = layoutError(p);
    if (error) throw new Error(error);
    const raw=canvasFactory(); raw.width=p.rawWidth; raw.height=p.rawHeight;
    const ctx=raw.getContext('2d'); if(!ctx)throw new Error('Canvas is unavailable.');
    frames.forEach((frame, i) => drawCentered(ctx, frame, p.cellWidth, p.cellHeight,
      (i % p.columns) * p.cellWidth, Math.floor(i / p.columns) * p.cellHeight));
    output.width=p.width; output.height=p.height;
    const out=output.getContext('2d'); if(!out)throw new Error('Canvas is unavailable.');
    out.imageSmoothingEnabled=false; out.drawImage(raw,0,0,p.width,p.height);
    raw.width=raw.height=1;
  }
  const filename = (count,p,mode) => `sprite_sheet_${String(count).padStart(3,'0')}f_${p.columns}x${p.rows}_${p.width}x${p.height}_${mode==='rescale'?'potfit':'exact'}.png`;
  const api={LIMITS,nextPOT,layout,safeSize,layoutError,recommendations,drawCentered,render,filename};
  root.SpriteSheetCore=api;
  if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis==='undefined'?window:globalThis);
