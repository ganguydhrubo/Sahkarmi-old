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
    let previewLang = "en";
    const address = () => {
      const dark = matchMedia("(prefers-color-scheme: dark)").matches;
      return `${frame.dataset.src}?theme=${dark ? "dark" : "light"}&lang=${previewLang}`;
    };
    const load = () => {
      if (frame.src) return;
      frame.addEventListener("load", () => setTimeout(() => view.classList.add("ready"), 500), {
        once: true,
      });
      frame.src = address();
    };
    // Language chips: the preview opens again in the chosen language.
    const langButtons = [...document.querySelectorAll("[data-try-lang]")];
    for (const button of langButtons) {
      button.addEventListener("click", () => {
        previewLang = button.dataset.tryLang;
        for (const other of langButtons) other.setAttribute("aria-pressed", String(other === button));
        frame.src = address();
        view.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
      });
    }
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

  // ---------- Teamwork: one job passed along the crew ----------
  const relay = document.querySelector(".relay");
  if (relay && !reduceMotion && "IntersectionObserver" in window) {
    const steps = [...relay.querySelectorAll("[data-relay]")];
    let at = -1;
    let timer = 0;
    const show = () => {
      at = (at + 1) % (steps.length + 1);
      steps.forEach((step, index) => {
        step.classList.toggle("on", index === at);
        step.classList.toggle("done", at < steps.length && index < at);
      });
      relay.style.setProperty("--done", String(at >= steps.length ? 0 : at / (steps.length - 1)));
      // A short rest after "You approve", then the job starts again.
      timer = setTimeout(show, at === steps.length - 1 ? 3200 : at === steps.length ? 700 : 2000);
    };
    new IntersectionObserver(
      (entries) => {
        const seen = entries.some((entry) => entry.isIntersecting);
        clearTimeout(timer);
        if (!seen) return;
        // The moving robots load only now; until then (and with reduced motion) a still shows.
        for (const image of relay.querySelectorAll("img[data-idle]")) {
          image.src = image.dataset.idle;
          image.removeAttribute("data-idle");
        }
        timer = setTimeout(show, 400);
      },
      { threshold: 0.35 },
    ).observe(relay);
  }
})();
