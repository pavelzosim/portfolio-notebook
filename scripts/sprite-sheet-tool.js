import { draw, createAtlasRenderer } from "./ssa-renderer.js";
import { exporter } from "./ssa-export.js";
import { inspect } from "./ssa-input.js";
export function start() {
  (() => {
    const $ = (id) => document.getElementById(id),
      root = $("filmstrip");
    let frames = [],
      selected = 0,
      channel = -1,
      serial = 0;
    const scope = $("scopePreview"),
      ctx = scope.getContext("2d");
    const note = (s, full = s) => {
      const el = $("sourceNote");
      el.textContent = s;
      el.title = full;
    };
    function describeSource(files) {
      const paths = files.map((f) => f.webkitRelativePath || f.name);
      if (paths.length === 1) return note(paths[0]);
      const folder = paths[0].slice(0, paths[0].lastIndexOf("/") + 1);
      const common = paths.every(
        (p) => p.slice(0, p.lastIndexOf("/") + 1) === folder,
      );
      const names = files.map((f) => f.name);
      const parts = names.map((n) => n.match(/^(.*?)(\d+)(\D*)$/));
      const first = parts[0],
        last = parts.at(-1);
      if (
        common &&
        first &&
        parts.every(
          (m, i) =>
            m &&
            m[1] === first[1] &&
            m[3] === first[3] &&
            m[2].length === first[2].length &&
            Number.isSafeInteger(+m[2]) &&
            +m[2] === +first[2] + i,
        )
      ) {
        const seq = first[1] + "[" + first[2] + "–" + last[2] + "]" + first[3];
        return note(
          folder + seq,
          folder + seq + "\n" + paths[0] + " … " + paths.at(-1),
        );
      }
      const base = common
        ? folder
        : paths[0].split("/").slice(0, -1).slice(0, 1).join("/");
      note(
        (base ? base.replace(/\/$/, "") + " / " : "") +
          names[0] +
          " + " +
          (names.length - 1) +
          " more",
        paths.join("\n"),
      );
    }

    window.addEventListener("pagehide", (event) => {
      stop();
      serial++;
      if (!event.persisted) release(frames);
    });
    function release(a) {
      new Set(a).forEach((x) => x.close?.());
    }
    function paint() {
      draw(scope, frames[selected]);
      if (!frames.length) return;
      const d = ctx.getImageData(0, 0, scope.width, scope.height),
        p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const a = p[i + 3];
        let v =
          channel === 3
            ? a
            : channel >= 0
              ? (p[i + channel] * a) / 255
              : (((0.2126 * p[i] + 0.7152 * p[i + 1] + 0.0722 * p[i + 2]) * a) /
                  255) *
                  0.55 +
                0.45 * a;
        p[i] = 215;
        p[i + 1] = 255;
        p[i + 2] = 199;
        p[i + 3] = Math.min(255, Math.sqrt(v / 255) * 340);
      }
      ctx.putImageData(d, 0, 0);
    }
    let columns = 8,
      pot = false,
      timer = null;
    const sheet = $("atlasView"),
      seek = $("seek"),
      delay = $("delay");
    let exportBusy = false,
      outputInfo,
      tipIndex = 0;
    let lastTips;
    const tipContainer = $("tipText").closest("[aria-live]");
    function renderTip() {
      const { n, r, W, H, w, h } = outputInfo || {},
        unused = columns * r - n;
      const tips = [
        [
          "FRAME 01 / INDEX 0",
          "In a zero-based player, frame 01 is index 0. If your shader uses 0 for “off”, reserve a transparent first cell and start playback at index 1. Otherwise, keep the first frame visible.",
          "Manual/PartSysTexSheetAnimModule",
        ],
        [
          "RENDER TARGET / FIRST DRAW",
          "A new Unity RenderTexture has undefined contents. Clear it to transparent black before drawing if any pixels may remain unwritten. An empty atlas cell does not clear the render target.",
          "ScriptReference/RenderTexture",
        ],
        [
          "PLAYBACK RANGE",
          n
            ? unused
              ? "Your " +
                columns +
                " × " +
                r +
                " grid has " +
                unused +
                " unused cells. For zero-based playback, loop from 0 to " +
                (n - 1) +
                " to skip the empty tail."
              : "All " +
                n +
                " cells are occupied. The last zero-based frame index is " +
                (n - 1) +
                "."
            : "Limit playback to the number of loaded frames. Unused cells at the end can cause a visible gap in the loop.",
        ],
        [
          "TILE COUNT / UNITY",
          n
            ? "Set Tiles X to " +
              columns +
              " and Tiles Y to " +
              r +
              " in Texture Sheet Animation. Check Start Frame if the effect begins on the wrong image."
            : "Match Tiles X and Y to the exported column and row counts. Check Start Frame if the effect begins on the wrong image.",
          "Manual/PartSysTexSheetAnimModule",
        ],
        [
          "CELL EDGES / FILTERING",
          "If a neighbouring frame appears at the edges, check texture filtering. This PNG packs cells edge to edge. If you add padding, update the sampling UVs to exclude it.",
          "Manual/class-SpriteAtlas",
        ],
        [
          "POT / ASPECT RATIO",
          n && W * h * r !== H * w * columns
            ? "POT scales this grid differently along X and Y. Switch to EXACT to preserve the original cell proportions, or compensate in the material."
            : "EXACT preserves cell proportions. When using POT, compare X SCALE and Y SCALE before exporting. Unequal scales can stretch the sprite.",
        ],
        [
          "ALPHA / GIF",
          "This GIF exporter treats alpha below 128 as transparent and the rest as opaque. Use the RGBA PNG atlas for soft smoke, glows and other partially transparent pixels.",
        ],
      ];
      // Overlay the seven descriptions so the tallest sets the row height.
      const container = tipContainer;
      const key = JSON.stringify(tips);
      if (key !== lastTips) {
        lastTips = key;
        container.replaceChildren(...tips.map(([title, body, source]) => {
          const item = document.createElement("div");
          const heading = document.createElement("strong");
          const description = document.createElement("p");
          heading.textContent = title;
          description.textContent = body;
          if (source) {
            const link = document.createElement("a");
            link.href = "https://docs.unity3d.com/6000.0/Documentation/" + source + ".html";
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "UNITY DOCS ↗";
            heading.append(link);
          }
          item.append(heading, description);
          return item;
        }));
      } else if (container.children[tipIndex].hasAttribute("data-active")) {
        return;
      }
      Array.from(container.children).forEach((item, index) => {
        const current = index === tipIndex;
        item.toggleAttribute("data-active", current);
        item.inert = !current;
        item.firstElementChild.id = current ? "tipTitle" : "";
        item.lastElementChild.id = current ? "tipText" : "";
      });
      $("tipNum").textContent =
        String(tipIndex + 1).padStart(2, "0") +
        " / " +
        String(tips.length).padStart(2, "0");
      $("tipPrev").onclick = () => {
        tipIndex = (tipIndex + tips.length - 1) % tips.length;
        renderTip();
      };
      $("tipNext").onclick = () => {
        tipIndex = (tipIndex + 1) % tips.length;
        renderTip();
      };
    }

    // Allow wrapping between filename fields without changing download names.
    function displayFilename(element, name) {
      element.replaceChildren();
      const fields = name.split("_");
      fields.forEach((field, i) => {
        if (i) element.append("_", document.createElement("wbr"));
        element.append(field);
      });
    }
    function refreshOutput() {
      if (!outputInfo) return;
      for (const id of ["openFiles", "openFolder", "clear"])
        $(id).disabled = exportBusy;
      $("dupFrame").disabled = $("addBlank").disabled =
        exportBusy || !frames.length || frames.length >= 512;
      for (const id of [
        "moveFrameLeft",
        "moveFrameRight",
        "sortNameAsc",
        "sortNameDesc",
        "removeFrame",
      ])
        $(id).disabled = exportBusy || !frames.length;

      const { n, W, H, w, h, r } = outputInfo,
        ms = +delay.value,
        loop = $("repeat").checked;
      $("pngDetails").textContent = n
        ? W + " × " + H + "\u00a0PX · RGBA"
        : "NO FRAMES";
      $("gifDetails").textContent = n
        ? w +
          " × " +
          h +
          "\u00a0PX · " +
          n +
          "\u00a0FR · " +
          ms +
          "\u00a0MS · " +
          (loop ? "LOOP" : "ONCE")
        : "NO FRAMES";
      displayFilename($("pngName"), n
        ? "atlas_" +
          columns +
          "x" +
          r +
          "_" +
          W +
          "x" +
          H +
          "_" +
          (pot ? "pot" : "exact") +
          ".png"
        : "");
      displayFilename($("gifName"), n
        ? "motion_" + n + "f_" + ms + "ms_" + (loop ? "loop" : "once") + ".gif"
        : "");
      $("savePNG").title = $("pngName").textContent;
      $("saveGIF").title = $("gifName").textContent;
      for (const [btn, x, y] of [
        [$("savePNG"), W, H],
        [$("saveGIF"), w, h],
      ]) {
        const tooLarge = !SpriteSheetCore.safeSize(x, y);
        btn.disabled = !n || exportBusy || tooLarge;
        if (btn.disabled)
          btn.title = !n
            ? "Load frames"
            : exportBusy
              ? "Export in progress"
              : "Reduce dimensions";
      }
    }
    delay.addEventListener("input", refreshOutput);
    $("repeat").addEventListener("change", refreshOutput);
    const saveOutput = exporter({
      $,
      draw,
      stop,
      snapshot: () => ({ frames, outputInfo, columns, delay }),
      refreshOutput: (busy) => {
        exportBusy = busy;
        if (busy) serial++;
        $("atlasPlanner").disabled = busy;
        delay.disabled = $("repeat").disabled = busy;
        refreshOutput();
      },
    });
    $("savePNG").onclick = () => saveOutput(false);
    $("saveGIF").onclick = () => saveOutput(true);
    const renderAtlas = createAtlasRenderer(sheet, $, jump);
    let layoutFrames, layoutColumns, layoutPot;
    function atlas() {
      if (
        frames !== layoutFrames ||
        columns !== layoutColumns ||
        pot !== layoutPot
      ) {
        layoutFrames = frames;
        layoutColumns = columns;
        layoutPot = pot;
        const n = frames.length,
          r = Math.ceil(n / columns),
          w = Math.max(1, ...frames.map((f) => f.width)),
          h = Math.max(1, ...frames.map((f) => f.height));
        const size = (v) => (pot ? 2 ** Math.ceil(Math.log2(v)) : v);
        const W = size(w * columns),
          H = size(h * r);
        outputInfo = { w, h, W, H, n, r };
        renderTip();
        refreshOutput();
        $("dims").textContent = n
          ? columns + " COL × " + r + " ROW" + (r === 1 ? "" : "S")
          : "—";
        $("px").textContent = n ? W + " × " + H + " PX" : "—";
        $("cellSize").textContent = n ? w + " × " + h + " PX" : "—";
      }
      renderAtlas(frames, selected, columns, outputInfo);
    }
    let page = 0,
      slots = 14,
      firstVisible = -1,
      follow = true;
    const wheel = $("pageWheel");
    let drag = null,
      lastTick = -Infinity,
      travel = 0;
    wheel.addEventListener(
      "wheel",
      (e) => {
        const delta =
          Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (wheel.ariaDisabled === "true" || !delta || e.ctrlKey) return;
        e.preventDefault();
        const now = performance.now();
        if (now - lastTick < 95) return;
        if (now - lastTick > 300 || Math.sign(delta) !== Math.sign(travel))
          travel = 0;
        travel += delta * (e.deltaMode ? 32 : 1);
        if (Math.abs(travel) >= 24) {
          browse(Math.sign(travel));
          travel = 0;
          lastTick = now;
        }
      },
      { passive: false },
    );
    wheel.onpointerdown = (e) => {
      if (wheel.ariaDisabled === "true") return;
      if (e.button !== 0 || !e.isPrimary) return;
      wheel.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, moved: false };
    };
    wheel.onpointermove = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const d = e.clientX - drag.x,
        steps = Math.trunc(d / 20);
      if (steps) {
        browse(steps);
        drag.x += steps * 20;
        drag.moved = true;
      }
      wheel.style.setProperty(
        "--phase",
        -page * 13 - (e.clientX - drag.x) + "px",
      );
    };
    wheel.onpointerup = (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const r = wheel.getBoundingClientRect();
      if (!drag.moved) browse(e.clientX < r.left + r.width / 2 ? -1 : 1);
      drag = null;
    };
    wheel.onlostpointercapture = () => {
      drag = null;
      wheel.style.setProperty("--phase", -page * 13 + "px");
    };
    wheel.onkeydown = (e) => {
      if (wheel.ariaDisabled === "true") return;
      const d = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowDown: -1,
        ArrowUp: 1,
        PageUp: -1,
        PageDown: 1,
        Home: -512,
        End: 512,
      }[e.key];
      if (d) {
        e.preventDefault();
        browse(d);
      }
    };
    const wheelHint = wheel.title;
    function readCounter(id, current, total) {
      const el = $(id),
        width = Math.max(2, String(total).length);
      el.classList.toggle("empty", !total);
      const digits = total ? String(current).padStart(width, "0") : "––";
      if (!el.firstChild)
        el.innerHTML =
          '<span class="wheels"></span><span class="limit"></span>';
      const wheels = el.firstChild;
      if (wheels.childElementCount !== width)
        wheels.innerHTML = "<b></b>".repeat(width);
      Array.from(wheels.children).forEach((d, i) => {
        if (d.textContent === digits[i]) return;
        const old = d.textContent;
        d.textContent = digits[i];
        if (
          old &&
          total &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          d.animate(
            [
              { transform: "translateY(-4px)", opacity: 0.65 },
              { transform: "translateY(0)", opacity: 1 },
            ],
            { duration: 90 },
          );
      });
      el.lastChild.textContent = total
        ? "/" + String(total).padStart(2, "0")
        : "";
      el.setAttribute(
        "aria-label",
        (id === "pageValue" ? "Page " : "Selected frame ") +
          (total ? current + " of " + total : "none"),
      );
    }
    function showPage(index) {
      const n = frames.length,
        pages = Math.ceil(n / slots);
      page = Math.max(0, Math.min(pages - 1, index));
      const first = page * slots,
        end = Math.min(first + slots, n);
      const disabled = pages <= 1;
      wheel.setAttribute("aria-disabled", String(disabled));
      wheel.tabIndex = disabled ? -1 : 0;
      wheel.title = disabled ? "" : wheelHint;
      if (disabled) {
        drag = null;
        travel = 0;
        wheel.blur();
      }
      wheel.setAttribute("aria-valuemax", Math.max(1, pages));
      wheel.setAttribute("aria-valuenow", page + 1);
      wheel.setAttribute(
        "aria-valuetext",
        pages ? "Page " + (page + 1) + " of " + pages : "No pages",
      );
      wheel.style.setProperty("--phase", -page * 13 + "px");
      if (first === firstVisible) return;
      firstVisible = first;
      root.style.setProperty("--slots", slots);
      [...root.querySelectorAll("button")].forEach(
        (tile, i) => (tile.hidden = i < first || i >= end),
      );
      const pad = (x) => String(x).padStart(2, "0");
      readCounter("pageValue", page + 1, pages);
      $("pageInfo").title = n ? pad(first + 1) + "–" + pad(end) + " FR" : "";
      $("pageInfo").classList.toggle("inactive", disabled);
    }
    function browse(delta) {
      follow = false;
      showPage(page + delta);
    }
    new ResizeObserver(() => {
      const size = Math.max(
        1,
        Math.min(14, Math.floor((root.clientWidth - 2) / 53)),
      );
      if (size === slots) return;
      const anchor = follow ? selected : page * slots;
      slots = size;
      firstVisible = -1;
      showPage(Math.floor(anchor / slots));
    }).observe(root);
    function sync() {
      if (follow) showPage(Math.floor(selected / slots));
      const n = frames.length;
      seek.max = Math.max(0, n - 1);
      seek.value = selected;
      seek.parentNode.style.setProperty("--angle", selected * 15 + "deg");
      for (const id of ["seek", "prevKey", "playKey", "nextKey"])
        $(id).disabled = n < 2;
      $("pos").textContent = n
        ? String(selected + 1).padStart(2, "0") + " / " + n
        : "—";
      draw($("motionView"), frames[selected]);
      atlas();
    }
    function latch(id) {
      const on = id === "playKey",
        key = $("playKey");
      key.classList.toggle("down", on);
      key.setAttribute("aria-label", (key.title = on ? "Pause" : "Play"));
      key
        .querySelector("path")
        .setAttribute(
          "d",
          on ? "M3 2h3v12H3zM10 2h3v12h-3z" : "M3 1l11 7-11 7z",
        );
    }
    function stop() {
      clearInterval(timer);
      timer = null;
      latch("stopKey");
    }
    function jump(i) {
      follow = true;
      stop();
      choose(i, false);
    }
    function play() {
      follow = true;
      if (selected === frames.length - 1) choose(0, false);
      latch("playKey");
      timer = setInterval(() => {
        if (selected === frames.length - 1 && !$("repeat").checked)
          return stop();
        choose((selected + 1) % frames.length, false);
      }, +delay.value);
    }
    $("playKey").onclick = () => (timer ? stop() : play());
    $("prevKey").onclick = () => jump(selected - 1);
    $("nextKey").onclick = () => jump(selected + 1);
    seek.oninput = () => jump(+seek.value);
    let jogAngle = null,
      jogTravel = 0;
    function direction(e) {
      const r = seek.getBoundingClientRect();
      return Math.atan2(
        e.clientY - r.top - r.height / 2,
        e.clientX - r.left - r.width / 2,
      );
    }
    seek.onpointerdown = (e) => {
      if (e.button !== 0 || seek.disabled) return;
      e.preventDefault();
      seek.focus({ preventScroll: true });
      stop();
      seek.setPointerCapture(e.pointerId);
      jogAngle = direction(e);
      jogTravel = 0;
    };
    seek.onpointermove = (e) => {
      if (jogAngle === null || !seek.hasPointerCapture(e.pointerId)) return;
      const a = direction(e),
        d = a - jogAngle;
      jogAngle = a;
      jogTravel += (Math.atan2(Math.sin(d), Math.cos(d)) * 12) / Math.PI;
      const steps = Math.round(jogTravel);
      if (steps) {
        jump(selected + steps);
        jogTravel -= steps;
      }
    };
    seek.onlostpointercapture = () => (jogAngle = null);
    seek.addEventListener(
      "wheel",
      (e) => {
        if (seek.disabled || !e.deltaY) return;
        e.preventDefault();
        jump(selected + Math.sign(e.deltaY));
      },
      { passive: false },
    );

    delay.oninput = () => {
      $("ms").textContent = delay.value;
      $("fps").textContent = (1000 / delay.value).toFixed(1);
      if (timer) {
        stop();
        play();
      }
    };
    delay.oninput();
    $("cross105").onchange =
      $("index105").onchange =
      $("mesh").onchange =
        atlas;
    new ResizeObserver(atlas).observe(sheet.parentElement);
    document.addEventListener("atlaschange", (e) => {
      columns = e.detail.c;
      pot = e.detail.mode === "pot";
      atlas();
      const { w, h, W, H, n, r } = outputInfo;
      e.detail.sx = n ? W / (w * columns) : 1;
      e.detail.sy = n ? H / (h * r) : 1;
    });
    function choose(i) {
      selected = Math.max(0, Math.min(frames.length - 1, i));
      const old = root.querySelector(".selected"),
        tile = root.children[selected];
      old?.classList.remove("selected");
      old?.setAttribute("aria-pressed", "false");
      if (frames.length) {
        tile.classList.add("selected");
        tile.setAttribute("aria-pressed", "true");
      }
      readCounter("selectedFrameInfo", selected + 1, frames.length);
      paint();
      sync();
    }
    const blankFrames = new WeakSet(),
      names = new WeakMap();
    let dragIndex = null;
    function set(a, at = 0) {
      dragIndex = null;
      if (exportBusy) return;
      serial++;

      firstVisible = -1;
      follow = true;
      stop();
      release(frames.filter((f) => !a.includes(f)));
      a.forEach((f, i) => {
        if (!names.has(f)) names.set(f, "Frame " + (i + 1));
      });
      frames = a;
      root.replaceChildren();
      root.style.setProperty("--frames", a.length || 14);
      a.forEach((img, i) => {
        const b = document.createElement("button"),
          c = document.createElement("canvas");
        b.className = "thumbnail";
        if (blankFrames.has(img)) {
          b.classList.add("blank114");
          b.title = "Transparent frame";
          b.setAttribute("aria-label", "Blank frame " + (i + 1));
        }
        b.type = "button";
        c.width = c.height = 64;
        draw(c, img);
        const label = document.createElement("span");
        label.className = "edgePrint";
        label.textContent = String(i + 1).padStart(2, "0");
        b.append(c, label);
        b.onclick = () => jump(i);
        b.draggable = true;
        b.ondragstart = (event) => {
          if (exportBusy) return event.preventDefault();
          dragIndex = i;
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", String(i));
        };
        b.ondragend = () => { dragIndex = null; };
        b.ondragover = (event) => { if (dragIndex !== null) event.preventDefault(); };
        b.ondrop = (event) => {
          if (dragIndex === null) return;
          event.preventDefault();
          event.stopPropagation();
          const from = dragIndex;
          dragIndex = null;
          if (from === i || exportBusy) return;
          const next = frames.slice();
          next.splice(i, 0, next.splice(from, 1)[0]);
          set(next, i);
        };
        b.onkeydown = (event) => {
          const offset = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key];
          if (!offset) return;
          event.preventDefault();
          jump(i + offset);
          root.children[selected]?.focus({preventScroll:true});
        };
        root.append(b);
      });
      if (!a.length) {
        const e = document.createElement("span");
        e.className = "empty";
        e.textContent = "AWAITING SOURCE FRAMES";
        root.append(e);
      }
      $("frameCount").textContent = String(a.length).padStart(2, "0");
      $("sourceLed").classList.toggle("off", !a.length);
      choose(at);
    }
    $("addBlank").onclick = () => {
      if (!frames.length || frames.length >= 512 || exportBusy) return;
      const c = { width: outputInfo.w, height: outputInfo.h, blank: true };
      blankFrames.add(c);
      const next = frames.slice();
      next.splice(selected, 0, c);
      set(next, selected);
    };
    $("dupFrame").onclick = () => {
      if (exportBusy || !frames.length || frames.length >= 512) return;
      const next = frames.slice();
      next.splice(selected + 1, 0, frames[selected]);
      set(next, selected + 1);
    };
    function moveFrame(step) {
      const j = selected + step;
      if (j < 0 || j >= frames.length) return;
      const next = frames.slice();
      [next[selected], next[j]] = [next[j], next[selected]];
      set(next, j);
    }
    $("moveFrameLeft").onclick = () => moveFrame(-1);
    $("moveFrameRight").onclick = () => moveFrame(1);
    $("removeFrame").onclick = () => {
      if (!frames.length) return;
      const next = frames.slice();
      next.splice(selected, 1);
      set(next, Math.max(0, Math.min(selected, next.length - 1)));
      if (!next.length) note("No source selected");
    };
    function sortByName(sign) {
      const sorted = frames
        .map((f, i) => ({ f, i }))
        .filter((o) => !blankFrames.has(o.f))
        .sort(
          (a, b) =>
            sign *
            names
              .get(a.f)
              .localeCompare(names.get(b.f), "en", { numeric: true }),
        );
      let i = 0;
      const next = frames.map((f, j) =>
        blankFrames.has(f) ? { f, i: j } : sorted[i++],
      );
      set(
        next.map((o) => o.f),
        Math.max(
          0,
          next.findIndex((o) => o.i === selected),
        ),
      );
    }
    $("sortNameAsc").onclick = () => sortByName(1);
    $("sortNameDesc").onclick = () => sortByName(-1);
    function demo() {
      if (exportBusy) return;
      serial++;
      const n = Math.max(
        1,
        Math.min(512, Math.round($("sampleCount").valueAsNumber || 14)),
      );
      $("sampleCount").value = n;
      set(
        Array.from({ length: n }, (_, i) => {
          const c = document.createElement("canvas");
          c.width = c.height = 128;
          const g = c.getContext("2d"),
            t = i / Math.max(1, n - 1);
          g.strokeStyle = `rgba(36,79,154,${1 - t * 0.85})`;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(64, 64, 8 + t * 46, 0, Math.PI * 2);
          g.stroke();
          return c;
        }),
      );
      note("Built-in / Expanding Ring");
    }
    async function load(files) {
      if (exportBusy) return;
      const id = ++serial,
        a = [...files]
          .filter((f) => /\.(png|jpe?g)$/i.test(f.name))
          .sort((a, b) =>
            a.name.localeCompare(b.name, "en", { numeric: true }),
          );
      if (
        !a.length ||
        a.length > 512 ||
        a.reduce((s, f) => s + f.size, 0) > 256 * 1024 * 1024
      ) {
        note("SELECT PNG / JPG · 512 FRAMES MAX · 256 MiB");
        return;
      }
      const imgs = [];
      let pixels = 0;
      try {
        for (const f of a) {
          await inspect(f, pixels);
          if (id !== serial) {
            release(imgs);
            return;
          }
          const img = await createImageBitmap(f);
          names.set(img, f.name);
          imgs.push(img);
          pixels += img.width * img.height;
          if (id !== serial) {
            release(imgs);
            return;
          }
          if (
            pixels > 32 * 1024 * 1024 ||
            Math.max(img.width, img.height) > 8192
          )
            throw Error("SOURCE SIZE LIMIT");
        }
        if (exportBusy) {
          release(imgs);
          return;
        }
        set(imgs);
        describeSource(a);
        $("files").value = "";
        $("folder").value = "";
      } catch (e) {
        release(imgs);
        if (id === serial) note("IMPORT FAILED · " + e.message);
      }
    }
    const panel = $("ssa");
    panel.addEventListener("dragover", (event) => event.preventDefault());
    panel.addEventListener("drop", (event) => {
      event.preventDefault();
      if (!exportBusy && event.dataTransfer.files.length) load(event.dataTransfer.files);
    });
    $("openFiles").onclick = () => $("files").click();
    $("openFolder").onclick = () => $("folder").click();
    for (const id of ["files", "folder"])
      $(id).onchange = (e) => {
        load(e.target.files);
        e.target.value = "";
      };
    $("loadDemo").onclick = demo;
    $("clear").onclick = () => {
      serial++;
      set([]);
      $("files").value = "";
      $("folder").value = "";
      note("No source selected");
    };
    const buttons = [...document.querySelectorAll(".channels .filter")];
    function filter(i) {
      channel = channel === i ? -1 : i;
      buttons.forEach((b, j) =>
        b.setAttribute("aria-pressed", String(j === channel)),
      );
      paint();
    }
    buttons.forEach((b, i) => (b.onclick = () => filter(i)));
    $("rgba").onclick = () => {
      channel = -1;
      buttons.forEach((b) => b.setAttribute("aria-pressed", "false"));
      paint();
    };
    demo();
  })();
  (() => {
    const p = document.getElementById("atlasPlanner"),
      q = (id) => p.querySelector("#" + id);
    let mode = "exact",
      cols = 8;
    const count = () =>
      parseInt(document.getElementById("frameCount").textContent) || 0;
    function draw(c, r) {
      const detail = { c, mode };
      document.dispatchEvent(new CustomEvent("atlaschange", { detail }));
      let n = count(),
        rows = Math.ceil(n / c),
        total = c * rows,
        pct = total ? (n / total) * 100 : 0;
      q("used").textContent = n;
      q("capacity").textContent = total;
      const zone = !total ? -1 : pct < 50 ? 0 : pct < 80 ? 1 : pct < 95 ? 2 : 3;
      p.querySelectorAll(".zone").forEach((el, i) =>
        el.classList.toggle("lit", i === zone),
      );
      q("vacant").classList.toggle("has-space", total > n);
      q("vacant").innerHTML = total
        ? "<b>" + (total - n) + "</b><em>TOTAL EMPTY FRAMES</em>"
        : "NO FRAMES";
      q("vacant").title = total
        ? total - n + " unused cells in the current grid"
        : "No grid yet";
      q("fillRate").textContent = total ? pct.toFixed(1) + "%" : "—";
      q("fillRate").style.color =
        ["#9c3021", "#884b03", "#52611a", "#176038"][zone] || "#524d43";
      q("meterNeedle").style.display = total ? "" : "none";

      q("vacant").parentNode.parentNode.parentNode.title = total
        ? "Occupied cells ÷ total grid cells. Excludes texture scaling and padding."
        : "Load frames to measure grid fill.";
      q("meterNeedle").setAttribute(
        "transform",
        "translate(" + 2.56 * pct + " 0)",
      );
      let sq = Math.ceil(Math.sqrt(n));
      q("sqTarget").textContent = sq * sq;
      q("sqDelta").textContent = "+" + (sq * sq - n);
      let x = detail.sx * 100,
        y = detail.sy * 100;
      q("scaleX").textContent = n ? x.toFixed(1) : "—";
      q("scaleY").textContent = n ? y.toFixed(1) : "—";
      const distorted = n > 0 && Math.abs(x - y) > 1e-6;
      q("signalText")
        .closest(".diagnosis")
        .classList.toggle("distorted", distorted);
      q("signalText").textContent = !n
        ? "STANDBY"
        : distorted
          ? "DISTORTION"
          : "PROPORTIONAL";
      q("gainX").style.width = Math.min(100, x - 100) + "%";
      q("gainY").style.width = Math.min(100, y - 100) + "%";
      q("custom").value = String(c).padStart(2, "0");
      const track = q("columnTrack"),
        digits = String(c).padStart(2, "0");
      if (!track.children.length) {
        for (let i = 0; i < 2; i++) {
          const d = document.createElement("span");
          d.className = "drum";
          track.append(d);
        }
      }
      [...track.children].forEach((d, i) => {
        const v = Number(digits[i]);
        if (d.textContent !== digits[i]) {
          d.textContent = digits[i];
          d.dataset.prev = (v + 9) % 10;
          d.dataset.next = (v + 1) % 10;
          d.classList.remove("rolling");
          void d.offsetWidth;
          d.classList.add("rolling");
        }
      });
      q("colUp").disabled = !n || c >= 99;
      q("colDown").disabled = !n || c <= 1;
      let g = q("targetGrid").getContext("2d");
      g.clearRect(0, 0, 112, 112);
      for (let i = 0; i < sq * sq; i++) {
        g.fillStyle = i < n ? "#58634d" : "#a8ad99";
        g.fillRect(
          ((i % sq) * 112) / sq,
          (Math.floor(i / sq) * 112) / sq,
          112 / sq - 2,
          112 / sq - 2,
        );
      }
      p.querySelectorAll("#layouts button").forEach((b) =>
        b.setAttribute("aria-pressed", String(+b.dataset.c === c)),
      );
      const keys = [...q("layouts").querySelectorAll("button")],
        idx = keys.findIndex((b) => +b.dataset.c === c);
      q("layouts").style.setProperty(
        "--dial-angle",
        (idx < 0 ? 0 : idx - (keys.length - 1) / 2) * 30 + "deg",
      );
      q("layouts")
        .querySelectorAll(".rotary-mark")
        .forEach((mark, i) => mark.classList.toggle("active", i === idx));
      q("layouts")
        .querySelectorAll(".rotary-lamp")
        .forEach((lamp, i) => lamp.classList.toggle("active", i === idx));
    }
    function refresh() {
      let n = count(),
        s = Math.max(1, Math.ceil(Math.sqrt(n)));
      q("layouts").replaceChildren();
      for (let c of [...new Set([Math.max(1, s - 1), s, s + 1])]) {
        let r = Math.ceil(n / c),
          b = document.createElement("button");
        b.className = "layout-key";
        b.disabled = !n;
        b.dataset.c = c;
        b.innerHTML = `<span class="layout-cap"><span class="preset-icon" aria-hidden="true"></span><span class="preset-copy"><span class="layout-title">${c} × ${r}</span><span class="preset-label">${c < s ? "TIGHT" : c === s ? "SQUARE" : "WIDE"}</span></span></span>`;
        const nx = c < s ? 2 : 3,
          ny = c > s ? 2 : 3;
        const icon = b.querySelector(".preset-icon");
        icon.style.gridTemplateColumns = "repeat(" + nx + ",1fr)";
        icon.style.aspectRatio = nx + "/" + ny;
        icon.style.width = nx === 2 ? "66.667%" : "100%";
        icon.innerHTML = "<i></i>".repeat(nx * ny);
        b.onclick = () => {
          cols = c;
          draw(c);
        };
        q("layouts").append(b);
      }
      q("custom").disabled = !n;
      q("columnScale").dataset.disabled = String(!n);
      draw(cols);
    }
    q("custom").onchange = () => {
      cols = Math.max(1, Math.min(99, Math.trunc(+q("custom").value) || 1));
      draw(cols);
    };
    q("colUp").onclick = () => {
      cols = Math.min(99, cols + 1);
      draw(cols);
    };
    q("colDown").onclick = () => {
      cols = Math.max(1, cols - 1);
      draw(cols);
    };
    p.querySelectorAll("[data-mode]").forEach(
      (b) =>
        (b.onclick = () => {
          mode = b.dataset.mode;
          p.querySelectorAll("[data-mode]").forEach((k) =>
            k.setAttribute("aria-pressed", String(k === b)),
          );
          draw(cols);
        }),
    );
    new MutationObserver(refresh).observe(
      document.getElementById("frameCount"),
      { childList: true, characterData: true, subtree: true },
    );
    refresh();
  })();
}
