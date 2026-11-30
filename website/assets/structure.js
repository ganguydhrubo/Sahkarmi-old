// Home page structure: grouped menu, "on this page" bar, live app preview, teamwork picture.
(() => {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Grouped menu ----------
  const groups = [...document.querySelectorAll(".ng")];
  const hoverMenu = matchMedia("(hover: hover) and (min-width: 901px)");
  const setOpen = (group, open) => {
    group.classList.toggle("open", open);
    group.querySelector(".ng-btn").setAttribute("aria-expanded", String(open));
  };
  const closeAll = (except) => {
    for (const group of groups) if (group !== except) setOpen(group, false);
  };
  for (const group of groups) {
    let timer = 0;
    group.querySelector(".ng-btn").addEventListener("click", () => {
      const open = !group.classList.contains("open");
      closeAll(group);
      setOpen(group, open);
    });
    group.addEventListener("mouseenter", () => {
      if (!hoverMenu.matches) return;
      clearTimeout(timer);
      closeAll(group);
      setOpen(group, true);
    });
    group.addEventListener("mouseleave", () => {
      if (!hoverMenu.matches) return;
      timer = setTimeout(() => setOpen(group, false), 160);
    });
    group.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeAll();
    });
  }
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".ng")) closeAll();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const open = groups.find((group) => group.classList.contains("open"));
    if (!open) return;
    setOpen(open, false);
    open.querySelector(".ng-btn").focus();
  });

  // ---------- "On this page" bar ----------
  const chapterLinks = [...document.querySelectorAll(".chapters a[data-sections]")];
  if (chapterLinks.length && "IntersectionObserver" in window) {
    const owner = new Map();
    for (const link of chapterLinks) {
      for (const id of link.dataset.sections.split(" ")) {
        const section = document.getElementById(id);
        if (section) owner.set(section, link);
      }
    }
    const visible = new Set();
    const mark = () => {
      let current = null;
      let best = Infinity;
      for (const section of visible) {
        const top = Math.abs(section.getBoundingClientRect().top - 130);
        if (top < best) {
          best = top;
          current = owner.get(section);
        }
      }
      if (!current) return;
      for (const link of chapterLinks) {
        if (link === current) {
          if (link.getAttribute("aria-current") !== "true") {
            link.setAttribute("aria-current", "true");
            const bar = link.parentElement;
            bar.scrollTo({ left: link.offsetLeft - 60, behavior: reduceMotion ? "auto" : "smooth" });
          }
        } else link.removeAttribute("aria-current");
      }
    };
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        mark();
      },
      { rootMargin: "-120px 0px -45% 0px" },
    );
    for (const section of owner.keys()) watcher.observe(section);
  }

  // ---------- Live app preview ----------
  const view = document.querySelector(".try-view");
  if (view) {
    const frame = view.querySelector("iframe");
    const WIDTH = 1240;
    const fit = () => {
      frame.style.transform = `scale(${view.clientWidth / WIDTH})`;
    };
    fit();
    addEventListener("resize", fit);
    const load = () => {
      if (frame.src) return;
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      frame.addEventListener("load", () => setTimeout(() => view.classList.add("ready"), 500), {
        once: true,
      });
      frame.src = `${frame.dataset.src}?theme=${dark ? "dark" : "light"}`;
    };
    if ("IntersectionObserver" in window) {
      const near = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            near.disconnect();
            load();
          }
        },
        { rootMargin: "500px 0px" },
      );
      near.observe(view);
    } else load();

    // The buttons under the preview open a screen inside it (same site, so the page may reach in).
    for (const button of document.querySelectorAll("[data-try]")) {
      button.addEventListener("click", () => {
        load();
        view.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
        const open = () => {
          try {
            const target = [...frame.contentDocument.querySelectorAll("button")].find(
              (item) => item.getAttribute("aria-label") === button.dataset.try,
            );
            if (target) target.click();
            return Boolean(target);
          } catch (_) {
            return true;
          }
        };
        if (!open()) {
          let tries = 0;
          const timer = setInterval(() => {
            if (open() || ++tries > 40) clearInterval(timer);
          }, 250);
        }
      });
    }
  }

  // ---------- Teamwork picture: coworkers passing work to each other ----------
  const canvas = document.querySelector(".mesh-stage canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const COLOURS = ["#e8772e", "#3b4a8c", "#2e8b57", "#f2b705", "#c0392b", "#7b5cd6", "#1f9bb5", "#d6478f"];
    let nodes = [];
    let links = [];
    let pulses = [];
    let width = 0;
    let height = 0;
    let running = false;
    let last = 0;

    // A small fixed-seed random, so the picture is the same on every visit.
    let seed = 20261130;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const build = () => {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      seed = 20261130;
      nodes = [];
      links = [];
      pulses = [];
      const gap = width < 700 ? 74 : 104;
      const cols = Math.ceil(width / gap) + 1;
      const rows = Math.ceil(height / gap) + 1;
      const cx = width / 2;
      const cy = height / 2;
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const x = col * gap + (row % 2 ? gap / 2 : 0) + (rand() - 0.5) * gap * 0.5;
          const y = row * gap + (rand() - 0.5) * gap * 0.5;
          if (Math.hypot(x - cx, y - cy) < gap * 0.8) continue;
          nodes.push({
            x,
            y,
            size: 13 + rand() * 9,
            colour: COLOURS[Math.floor(rand() * COLOURS.length)],
            round: 0.28 + rand() * 0.22,
            phase: rand() * Math.PI * 2,
            hub: false,
          });
        }
      }
      nodes.push({ x: cx, y: cy, size: 30, colour: "#e8772e", round: 0.3, phase: 0, hub: true });
      for (let a = 0; a < nodes.length; a += 1) {
        const near = nodes
          .map((node, index) => ({ index, d: Math.hypot(node.x - nodes[a].x, node.y - nodes[a].y) }))
          .filter((item) => item.index !== a && item.d < gap * 1.6)
          .sort((one, two) => one.d - two.d)
          .slice(0, nodes[a].hub ? 6 : 2);
        for (const item of near) {
          if (!links.some((link) => (link.a === item.index && link.b === a) || (link.a === a && link.b === item.index))) {
            links.push({ a, b: item.index });
          }
        }
      }
    };

    const face = (node, time) => {
      const bob = reduceMotion ? 0 : Math.sin(time / 900 + node.phase) * 2;
      const s = node.size;
      const x = node.x - s;
      const y = node.y - s + bob;
      ctx.fillStyle = node.colour;
      ctx.beginPath();
      ctx.roundRect(x, y, s * 2, s * 2, s * 2 * node.round);
      ctx.fill();
      // Two eyes; they blink now and then.
      const blink = !reduceMotion && Math.sin(time / 1700 + node.phase * 3) > 0.985;
      ctx.fillStyle = "#ffffff";
      const eye = s * 0.2;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(node.x + side * s * 0.34, node.y - s * 0.08 + bob, eye, blink ? eye * 0.15 : eye * 1.25, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (node.hub) {
        ctx.strokeStyle = "rgba(232, 119, 46, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(x - 7, y - 7, s * 2 + 14, s * 2 + 14, (s * 2 + 14) * node.round);
        ctx.stroke();
      }
    };

    const draw = (time) => {
      const step = Math.min(time - last, 60);
      last = time;
      ctx.clearRect(0, 0, width, height);
      const ink = getComputedStyle(canvas).color;
      ctx.strokeStyle = ink;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 7]);
      ctx.lineCap = "round";
      for (const link of links) {
        ctx.beginPath();
        ctx.moveTo(nodes[link.a].x, nodes[link.a].y);
        ctx.lineTo(nodes[link.b].x, nodes[link.b].y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      if (!reduceMotion) {
        if (pulses.length < Math.max(6, links.length / 9) && Math.random() < 0.12) {
          const link = links[Math.floor(Math.random() * links.length)];
          const forward = Math.random() < 0.5;
          pulses.push({ from: forward ? link.a : link.b, to: forward ? link.b : link.a, t: 0 });
        }
        pulses = pulses.filter((pulse) => pulse.t < 1);
        for (const pulse of pulses) {
          pulse.t += step / 1400;
          const from = nodes[pulse.from];
          const to = nodes[pulse.to];
          for (let tail = 0; tail < 3; tail += 1) {
            const t = Math.max(0, Math.min(1, pulse.t - tail * 0.06));
            ctx.globalAlpha = 1 - tail * 0.32;
            ctx.fillStyle = from.colour;
            ctx.beginPath();
            ctx.arc(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, 3.2 - tail * 0.7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
      for (const node of nodes) face(node, time);
      if (running && !reduceMotion) requestAnimationFrame(draw);
    };

    build();
    draw(0);
    let resizeTimer = 0;
    addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        build();
        if (!running) draw(0);
      }, 150);
    });
    if ("IntersectionObserver" in window && !reduceMotion) {
      new IntersectionObserver((entries) => {
        const seen = entries.some((entry) => entry.isIntersecting);
        if (seen && !running) {
          running = true;
          last = performance.now();
          requestAnimationFrame(draw);
        } else if (!seen) running = false;
      }).observe(canvas);
    }
  }
})();
