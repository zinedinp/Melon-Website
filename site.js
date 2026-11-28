// Shared data of all pages. Versions and downloads come only from the release catalog
// (discover.json) on the CDN, the same one the launcher reads, so a new release shows up here
// as soon as it is in the catalog.
window.MelonSite = {
  cdn: "https://elbengeist.moe/melonmc/cdn",
  repo: "https://github.com/zinedinp/Melon-Client",
  launcherRepo: "https://github.com/zinedinp/Melon-Launcher",
  discord: "https://discord.gg/xS4E9DeWqD",
};

{
  const site = window.MelonSite;
  const root = document.documentElement;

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

  /** The newest release in `list`, only among those built for `folder` when it is given. */
  const newest = (list, folder) =>
    list
      .filter((r) => r.version && (!folder || (r.platforms && folder in r.platforms)))
      .sort((a, b) => (newer(a.version, b.version) ? -1 : 1))[0];

  /** Splits "0.10.0+mc26.3" into the game version and the Minecraft version. */
  const game = (version) => (version || "").split("+mc");

  /** Catalog state as a class on <html>: "cat-wait", "cat-ok" or "cat-fail". */
  const state = (name) => {
    for (const s of ["cat-wait", "cat-ok", "cat-fail"]) root.classList.toggle(s, s === name);
  };

  site.dl = {};

  /** Puts the chosen system's download into the fields the pages use. */
  site.choose = (os) => {
    site.os = os in systems ? os : "other";
    site.osName = systems[site.os]?.name || "";
    const dl = site.dl[site.os];
    // While the catalog loads, assume the known systems have a download, so nothing flickers.
    site.available = root.classList.contains("cat-wait") ? site.os in systems : Boolean(dl);
    site.launcherUrl = dl?.url || "";
    site.launcherSha = dl?.sha || "";
    site.launcherFile = dl?.file || "";
    site.launcher = dl?.version || site.latestLauncher || "";
    site.game = dl?.game || site.version || "";
    site.gameMc = dl?.mc || site.mc || "";
    for (const name of Object.keys(systems).concat("other")) {
      root.classList.toggle(`os-${name}`, name === site.os);
    }
    root.classList.toggle("dl-ready", site.available);
    root.classList.toggle("dl-missing", !site.available);
    for (const pick of document.querySelectorAll("[data-os-pick]")) {
      pick.setAttribute("aria-pressed", String(pick.dataset.osPick === site.os));
    }
    document.dispatchEvent(new Event("melon:site"));
  };

  state("cat-wait");
  site.choose(detect());

  fetch(`${site.cdn}/discover.json`, { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((catalog) => {
      const games = catalog.game || [];
      const launchers = catalog.launcher || [];
      [site.version, site.mc] = game(catalog.latest?.game || newest(games)?.version);
      site.latestLauncher = catalog.latest?.launcher || newest(launchers)?.version || "";
      for (const [key, sys] of Object.entries(systems)) {
        const built = newest(launchers, sys.folder);
        if (!built) continue;
        const url = `${site.cdn}/launcher/${built.version}/${sys.folder}/${sys.file}`;
        const [version, mc] = game(newest(games, sys.folder)?.version);
        site.dl[key] = { version: built.version, url, sha: `${url}.sha256`, file: sys.file, game: version, mc };
      }
      state("cat-ok");
    })
    .catch(() => state("cat-fail"))
    .finally(() => site.choose(site.os));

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
