// Classic external script: MV3 blocks inline JavaScript in extension pages.
(() => {
  const html = document.documentElement;
  try {
    const primary = localStorage.getItem("showStartupAnimation");
    const saved = primary ?? localStorage.getItem("logicweaverEndfieldLoader");
    const enabled = (saved === "1" || saved === "true") && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    html.classList.toggle("skip-endfield-loader", !enabled);
    document.body.classList.toggle("is-starting", enabled);
    const card = location.hash.slice(1) || sessionStorage.getItem("lw_active_card");
    if (["todoist", "card-github", "daily-bilibili", "multica"].includes(card || "")) {
      // The body exists here; use the same CSS owner as runtime navigation.
      document.body.classList.add("has-card-fullscreen");
    }
  } catch {
    html.classList.add("skip-endfield-loader");
  }

  // Cover the first paint and slow preference reads before Vue mounts.
  const dismiss = () => {
    html.dataset.introDismissed = "1";
    document.body.classList.remove("is-starting");
    document.getElementById?.("endfield-loader")?.remove();
    cleanup();
  };
  window.addEventListener("logicweaver:intro-mounted", cleanup, { once: true });
  const watchdog = window.setTimeout(dismiss, 620);
  function cleanup() {
    clearTimeout(watchdog);
    window.removeEventListener("keydown", dismiss, true);
    window.removeEventListener("click", dismiss, true);
  }
  window.addEventListener("keydown", dismiss, true);
  window.addEventListener("click", dismiss, true);
  window.addEventListener("logicweaver:intro-complete", cleanup, { once: true });
  window.addEventListener("load", () => { html.dataset.windowLoaded = "true"; }, { once: true });
})();
