// Shared data of all pages. The version numbers below are only the fallback: the page reads
// the release catalog (discover.json) from the CDN, the same one the launcher reads.
window.MelonSite = {
  version: "0.10.0",
  mc: "26.3",
  launcher: "0.2.0",
  cdn: "https://elbengeist.moe/melonmc/cdn",
  repo: "https://github.com/zinedinp/Melon-Client",
  launcherRepo: "https://github.com/zinedinp/Melon-Launcher",
};

{
  const site = window.MelonSite;

  // Systems the site offers a download for: CDN folder and file name, as the launcher names them.
  const systems = {
    windows: { folder: "windows-x86-64", file: "melon-launcher.exe", name: "Windows" },
    linux: { folder: "linux-x86-64", file: "melon-launcher", name: "Linux" },
  };

  /** The visitor's system: "windows", "linux" or "other" (macOS, phones, ...). `?os=` overrides it. */
  const detect = () => {
    const asked = new URLSearchParams(location.search).get("os");
    if (asked) return asked;
    const hint = (navigator.userAgentData?.platform || navigator.platform || "").toLowerCase();
    const agent = navigator.userAgent.toLowerCase();
    if (/android|iphone|ipad|ipod/.test(agent)) return "other";
    if (hint.startsWith("win") || agent.includes("windows")) return "windows";
    if (hint.includes("mac") || agent.includes("mac os")) return "other";
    if (hint.includes("linux") || agent.includes("linux") || agent.includes("x11")) return "linux";
    return "other";
  };

  /** Compares two version strings part by part ("0.10.0" > "0.9.3"). */
  const newer = (a, b) => {
    const parts = (v) => v.split(/[.+-]/).map((p) => (/^\d+$/.test(p) ? Number(p) : p));
    const [x, y] = [parts(a), parts(b)];
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      if (x[i] === y[i]) continue;
      if (x[i] === undefined) return false;
      if (y[i] === undefined) return true;
      return typeof x[i] === "number" && typeof y[i] === "number" ? x[i] > y[i] : String(x[i]) > String(y[i]);
    }
    return false;
  };

  /** The newest release in `list` built for the CDN folder `folder`. */
  const newestFor = (list, folder) =>
    list.filter((r) => r.platforms && folder in r.platforms).sort((a, b) => (newer(a.version, b.version) ? -1 : 1))[0];

  /** Fills `site.dl.<system>`: the newest launcher built for it, and the newest game it can fetch there. */
  const downloads = (launchers, games) => {
    site.dl = {};
    for (const [key, sys] of Object.entries(systems)) {
      const built = newestFor(launchers, sys.folder);
      if (!built) continue;
      const url = `${site.cdn}/launcher/${built.version}/${sys.folder}/${sys.file}`;
      const [game, mc] = (newestFor(games, sys.folder)?.version || "").split("+mc");
      site.dl[key] = { version: built.version, url, sha: `${url}.sha256`, file: sys.file, game, mc };
    }
  };

  /** Puts the chosen system's download into the fields the pages use. */
  site.choose = (os) => {
    site.os = os in systems ? os : "other";
    site.osName = systems[site.os]?.name || "";
    const dl = site.dl?.[site.os];
    site.available = Boolean(dl);
    site.launcherUrl = dl?.url || "";
    site.launcherSha = dl?.sha || "";
    site.launcherFile = dl?.file || "";
    if (dl) site.launcher = dl.version;
    site.game = dl?.game || site.version;
    site.gameMc = dl?.mc || site.mc;
    for (const name of Object.keys(systems).concat("other")) {
      document.documentElement.classList.toggle(`os-${name}`, name === site.os);
    }
    document.documentElement.classList.toggle("dl-ready", site.available);
    document.documentElement.classList.toggle("dl-missing", !site.available);
    for (const pick of document.querySelectorAll("[data-os-pick]")) {
      pick.setAttribute("aria-pressed", String(pick.dataset.osPick === site.os));
    }
    document.dispatchEvent(new Event("melon:site"));
  };

  // Until the catalog answers: the fallback launcher version, built for every system above.
  const everywhere = Object.fromEntries(Object.values(systems).map((s) => [s.folder, {}]));
  downloads([{ version: site.launcher, platforms: everywhere }], [{ version: `${site.version}+mc${site.mc}`, platforms: everywhere }]);
  site.choose(detect());

  fetch(`${site.cdn}/discover.json`, { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((catalog) => {
      // The catalog wins once it lists a release at least as new as the one named above.
      const [version, mc] = (catalog.latest?.game || "").split("+mc");
      if (version && !newer(site.version, version)) {
        site.version = version;
        if (mc) site.mc = mc;
      }
      if (catalog.latest?.launcher) site.launcher = catalog.latest.launcher;
      downloads(catalog.launcher || [], catalog.game || []);
      site.choose(site.os);
    })
    .catch(() => {});

  document.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-os-pick]");
    if (pick) site.choose(pick.dataset.osPick);
  });
}

document.querySelectorAll(".nav .menu").forEach((btn) => {
  btn.addEventListener("click", () => {
    const open = document.body.classList.toggle("nav-open");
    btn.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll(".nav ul a, .nav > .btn").forEach((a) => {
    a.addEventListener("click", () => {
      document.body.classList.remove("nav-open");
      btn.setAttribute("aria-expanded", "false");
    });
  });
});
