// Sahkarmi for Teams page: the "kind of business" tabs and the form that writes the email.
// Nothing typed here leaves the page: the button only opens the visitor's own email app.
(() => {
  const ADDRESS = "sahkarmi.site@gmail.com";

  // Tabs
  const tabs = [...document.querySelectorAll('.tm-who [role="tab"]')];
  const select = (tab) => {
    for (const other of tabs) {
      const on = other === tab;
      other.setAttribute("aria-selected", String(on));
      other.tabIndex = on ? 0 : -1;
      document.getElementById(other.getAttribute("aria-controls")).hidden = !on;
    }
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      const next = tabs[(index + (event.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      select(next);
      next.focus();
    });
  });

  // Copy the address
  const copy = document.getElementById("tm-copy");
  copy?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(ADDRESS);
      copy.textContent = "Copied";
      setTimeout(() => {
        copy.textContent = "Copy address";
      }, 1800);
    } catch (_) {
      copy.textContent = ADDRESS;
    }
  });

  // The form writes the email
  const form = document.getElementById("tm-form");
  const note = document.getElementById("tm-form-note");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const text = (name) => String(data.get(name) ?? "").trim();
    const list = (name) => data.getAll(name).join(", ");
    const company = text("company");
    const lines = [
      "Hello Sahkarmi team,",
      "",
      "We would like to use Sahkarmi across our team.",
      "",
      `Business: ${company || "-"}`,
      `What we do: ${text("trade") || "-"}`,
      `People who will use it: ${text("size") || "-"}`,
      `Computers: ${list("os") || "-"}`,
      `Work to start with: ${list("jobs") || "-"}`,
    ];
    if (text("more")) lines.push("", `More: ${text("more")}`);
    lines.push("", "Please tell us how to start.", "", text("name") || "");
    const subject = `Sahkarmi for Teams${company ? `: ${company}` : ""}`;
    const link = `mailto:${ADDRESS}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    window.location.href = link;
    if (note) {
      note.textContent = `Your email app should open now. If it does not, write to ${ADDRESS} and paste these answers.`;
    }
  });
})();
