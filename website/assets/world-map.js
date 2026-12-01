// Home page world map (#world): a dotted map with one glowing point per city where someone
// downloaded Sahkarmi, and one live total. The old places and the starting total come from
// /assets/world-map.json; new ones come from the download relay's public feed (?feed=map), which
// holds only place names, coordinates and the total: no visitor details.
(() => {
  const section = document.getElementById("world");
  const canvas = section?.querySelector("canvas");
  if (!section || !canvas || !canvas.getContext) return;

  const ctx = canvas.getContext("2d");
  const tip = section.querySelector(".world-tip");
  const live = section.querySelector(".world-live");
  const liveCity = section.querySelector(".world-live-city");
  const totalBox = section.querySelector(".world-total");
  const totalNumber = section.querySelector(".world-total-n");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const endpoint = (
    document.querySelector('meta[name="sahkarmi-download-notify"]')?.getAttribute("content") || ""
  ).trim();

  const SAFFRON = "232, 119, 46";
  const points = []; // { label, lat, lon, phase, speed, ringAt }
  const known = new Set();
  let map = null;
  let width = 0;
  let height = 0;
  let onScreen = false;
  let frame = 0;
  let lastSeen = 0;
  let firstFeed = true;
  let shownTotal = 0;
  let liveTimer = 0;

  const addPoint = (label, lat, lon) => {
    if (known.has(label) || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
    known.add(label);
    const point = {
      label,
      lat,
      lon,
      phase: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 0.9,
      ringAt: -1,
    };
    points.push(point);
    return point;
  };

  const place = (point) => ({
    x: ((point.lon + 180) / 360) * width,
    y: (((map.latTop - point.lat) / map.step + 0.5) * height) / map.rows.length,
  });

  const size = () => {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };

  const draw = (now) => {
    if (!map || !width) return;
    const seconds = now / 1000;
    ctx.clearRect(0, 0, width, height);

    // Land: one small dot per 2-degree cell.
    const cell = width / 180;
    const rowHeight = height / map.rows.length;
    const dot = Math.max(0.7, cell * 0.3);
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.beginPath();
    map.rows.forEach((runs, row) => {
      const y = (row + 0.5) * rowHeight;
      for (let i = 0; i < runs.length; i += 2) {
        for (let c = runs[i]; c < runs[i] + runs[i + 1]; c += 1) {
          const x = (c + 0.5) * cell;
          ctx.moveTo(x + dot, y);
          ctx.arc(x, y, dot, 0, Math.PI * 2);
        }
      }
    });
    ctx.fill();

    const core = Math.max(1.8, cell * 0.55);
    for (const point of points) {
      const { x, y } = place(point);
      const twinkle = still ? 0.75 : 0.5 + 0.5 * Math.sin(seconds * point.speed + point.phase);

      // A new download: three rings going out, one after another.
      if (point.ringAt >= 0) {
        const age = seconds - point.ringAt;
        if (age > 4.2) point.ringAt = -1;
        else if (still) {
          ctx.strokeStyle = `rgba(${SAFFRON}, 0.9)`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, core * 4, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          for (let ring = 0; ring < 3; ring += 1) {
            const t = (age - ring * 0.7) / 2.2;
            if (t <= 0 || t >= 1) continue;
            ctx.strokeStyle = `rgba(${SAFFRON}, ${(1 - t) * 0.9})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(x, y, core + t * core * 9, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      const glow = ctx.createRadialGradient(x, y, 0, x, y, core * (3.2 + twinkle * 2.2));
      glow.addColorStop(0, `rgba(${SAFFRON}, ${0.34 + twinkle * 0.3})`);
      glow.addColorStop(1, `rgba(${SAFFRON}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, core * (3.2 + twinkle * 2.2), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, ${Math.round(190 + twinkle * 45)}, ${Math.round(130 + twinkle * 70)}, 1)`;
      ctx.beginPath();
      ctx.arc(x, y, core * (0.75 + twinkle * 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const loop = (now) => {
    frame = 0;
    draw(now);
    const ringing = points.some((point) => point.ringAt >= 0);
    if (onScreen && !document.hidden && (!still || ringing)) frame = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!frame) frame = requestAnimationFrame(loop);
  };

  // The total counts up to its number once, then steps up as the feed reports more.
  const showTotal = (value) => {
    if (!totalBox || !totalNumber || !(value > shownTotal)) return;
    const from = shownTotal;
    shownTotal = value;
    totalBox.hidden = false;
    const format = (n) => Math.round(n).toLocaleString(document.documentElement.lang || "en");
    if (still || !onScreen) {
      totalNumber.textContent = format(value);
      return;
    }
    const start = performance.now();
    const length = from ? 900 : 1600;
    const step = (now) => {
      const t = Math.min(1, (now - start) / length);
      totalNumber.textContent = format(from + (value - from) * (1 - (1 - t) ** 3));
      if (t < 1 && shownTotal === value) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const announce = (label) => {
    if (!live || !liveCity) return;
    liveCity.textContent = label;
    live.classList.add("on");
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => live.classList.remove("on"), 7000);
  };

  const readFeed = async () => {
    if (!endpoint || !onScreen || document.hidden) return;
    try {
      const response = await fetch(`${endpoint}${endpoint.includes("?") ? "&" : "?"}feed=map`);
      if (!response.ok) return;
      const feed = await response.json();
      if (!feed || feed.ok !== true) return;
      for (const [label, lat, lon] of feed.places || []) addPoint(String(label), +lat, +lon);
      const fresh = (feed.recent || []).filter((row) => +row[0] > lastSeen);
      for (const row of fresh) lastSeen = Math.max(lastSeen, +row[0]);
      if (!firstFeed && fresh.length) {
        const now = performance.now() / 1000;
        fresh.forEach(([, label, lat, lon], index) => {
          const name = String(label);
          const point =
            addPoint(name, +lat, +lon) || points.find((candidate) => candidate.label === name);
          if (point) point.ringAt = now + index * 0.4;
        });
        announce(String(fresh[fresh.length - 1][1]));
      }
      firstFeed = false;
      if (Number.isFinite(+feed.total)) showTotal(+feed.total);
      wake();
    } catch {
      // The map keeps its old points; nothing is shown about the failed feed.
    }
  };

  // Hover or tap shows only the city name.
  const nearest = (event) => {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    let best = null;
    let bestDistance = Math.max(14, width / 60);
    for (const point of points) {
      const spot = place(point);
      const distance = Math.hypot(spot.x - x, spot.y - y);
      if (distance < bestDistance) {
        best = { point, spot };
        bestDistance = distance;
      }
    }
    return best;
  };
  const showTip = (event) => {
    if (!tip || !map) return;
    const hit = nearest(event);
    if (!hit) {
      tip.hidden = true;
      return;
    }
    tip.textContent = hit.point.label;
    tip.hidden = false;
    // Keep the whole name inside the map: slide it in from the edges, drop it below near the top.
    const half = tip.offsetWidth / 2 + 4;
    const x = Math.min(Math.max(hit.spot.x, half), Math.max(half, width - half));
    const below = hit.spot.y < tip.offsetHeight + 16;
    tip.style.left = `${x}px`;
    tip.style.top = `${hit.spot.y}px`;
    tip.classList.toggle("below", below);
  };
  canvas.addEventListener("pointermove", showTip);
  canvas.addEventListener("pointerdown", showTip);
  canvas.addEventListener("pointerleave", () => {
    if (tip) tip.hidden = true;
  });

  const start = async () => {
    try {
      const response = await fetch("/assets/world-map.json");
      if (!response.ok) return;
      map = await response.json();
    } catch {
      return;
    }
    for (const [label, lat, lon] of map.places) addPoint(label, lat, lon);
    section.classList.add("ready");
    size();
    if (map.total) showTotal(map.total);
    wake();
    readFeed();
    setInterval(readFeed, 30000);
  };

  let started = false;
  new IntersectionObserver(
    (entries) => {
      onScreen = entries.some((entry) => entry.isIntersecting);
      if (!onScreen) return;
      if (!started) {
        started = true;
        start();
      } else {
        wake();
        readFeed();
      }
    },
    { rootMargin: "200px 0px" },
  ).observe(section);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && onScreen && started) {
      wake();
      readFeed();
    }
  });
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (!map) return;
      size();
      draw(performance.now());
      wake();
    }, 120);
  });
})();
