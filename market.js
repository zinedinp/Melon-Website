// The mods page: search, filters and cards over a mod catalog; a card opens the mod's own page
// (mod.html), an example opens a detail view here.
//
// The catalog comes from the portal (`api/mods`): a JSON object `{ "mods": [entry, ...] }`,
// every entry shaped like the examples (the fields follow melon-mod.toml: id, name, version,
// api, side, origin, plus what the portal adds). While it lists nothing, or cannot be reached,
// the page shows the examples below, each marked as one.
// `vanilla: true` marks a port that matches its Java original; only ports show it.
(() => {
  const t = (key, values) => (window.MelonText ? window.MelonText(key, values) : key);
  const lang = () => (window.MelonText ? window.MelonText.lang() : "de");

  /** The catalog URL. Empty: show the examples. */
  const source = "api/mods";
  /** Cards shown before "Load more". */
  const PAGE = 6;

  /** Placeholder entries: they show the layout and are labelled as examples on the page. */
  const examples = [
    { id: "hanging_lanterns", name: "Hanging Lanterns", author: "example-dev", version: "1.2.0", api: 1, side: "both",
      categories: ["decor"], downloads: 18400, updated: "2026-11-28", size: 182000, code: "data",
      origin: { kind: "original", ai: "none" }, verified: true, tags: ["lights", "building"],
      colors: ["#ffe27a", "#e8940a"],
      description: { de: "Laternen an Ketten, Seilen und Ästen, die im Wind leicht schwingen.", en: "Lanterns on chains, ropes and branches that sway a little in the wind." } },
    { id: "orchards", name: "Orchards", author: "sample-studio", version: "0.4.1", api: 1, side: "both",
      categories: ["world"], downloads: 9200, updated: "2026-12-02", size: 540000, code: "wasm",
      origin: { kind: "original", ai: "assisted" }, verified: true, tags: ["trees", "food"],
      colors: ["#b8ff6a", "#1e9d4a"],
      description: { de: "Obstbäume in neuen Biomen, mit Früchten, die reifen und fallen.", en: "Fruit trees in new biomes, with fruit that ripens and falls." } },
    { id: "copper_conduits", name: "Copper Conduits", author: "example-dev", version: "2.0.0", api: 1, side: "server",
      categories: ["tech"], downloads: 26100, updated: "2026-11-19", size: 1210000, code: "native",
      origin: { kind: "port", ai: "none", original: "https://example.org/original-mod" }, vanilla: true, verified: true, tags: ["pipes", "automation"],
      colors: ["#ffb36b", "#b4532a"],
      requires: [{ id: "example_core", version: "^1.0" }],
      description: { de: "Rohre aus Kupfer, die Gegenstände und Flüssigkeiten zwischen Kisten bewegen.", en: "Copper pipes that move items and fluids between chests." } },
    { id: "pocket_atlas", name: "Pocket Atlas", author: "cartography-sample", version: "1.0.3", api: 1, side: "client",
      categories: ["tools"], downloads: 41800, updated: "2026-12-04", size: 96000, code: "wasm",
      origin: { kind: "original", ai: "none" }, verified: true, tags: ["map", "hud"],
      colors: ["#9fe0ff", "#2f9bff"],
      description: { de: "Eine kleine Karte in der Ecke, mit Wegpunkten und Todesort.", en: "A small map in the corner, with waypoints and where you died." } },
    { id: "calm_nights", name: "Calm Nights", author: "sample-studio", version: "0.2.0", api: 1, side: "server",
      categories: ["adventure"], downloads: 3100, updated: "2026-12-05", size: 41000, code: "data",
      origin: { kind: "original", ai: "generated" }, verified: false, tags: ["mobs", "peaceful"],
      colors: ["#8a6bff", "#0a2a6b"],
      description: { de: "Weniger Monster in der ersten Nacht, mehr Glühwürmchen über Wiesen.", en: "Fewer monsters on the first night, more fireflies over meadows." } },
    { id: "arched_bridges", name: "Arched Bridges", author: "example-dev", version: "1.1.0", api: 1, side: "both",
      categories: ["decor", "world"], downloads: 12700, updated: "2026-10-30", size: 310000, code: "data",
      origin: { kind: "cleanroom", ai: "none", original: "https://example.org/original-mod" }, verified: true, tags: ["building"],
      colors: ["#d9d2c4", "#6b4423"],
      description: { de: "Bogenbrücken aus Stein und Holz, die sich selbst an Flussufer anpassen.", en: "Arched bridges of stone and wood that fit themselves to river banks." } },
    { id: "satchels", name: "Satchels", author: "cartography-sample", version: "3.2.1", api: 1, side: "both",
      categories: ["tools", "adventure"], downloads: 57300, updated: "2026-11-24", size: 228000, code: "wasm",
      origin: { kind: "original", ai: "none" }, verified: true, tags: ["inventory"],
      colors: ["#ff9a6b", "#ff3d5a"],
      description: { de: "Taschen in drei Größen, die auf dem Rücken sichtbar sind.", en: "Bags in three sizes that show on your back." } },
    { id: "ember_caves", name: "Ember Caves", author: "sample-studio", version: "0.9.0", api: 1, side: "server",
      categories: ["world", "adventure"], downloads: 7800, updated: "2026-11-11", size: 890000, code: "native",
      origin: { kind: "original", ai: "assisted" }, verified: false, tags: ["caves", "worldgen"],
      colors: ["#ff7a3d", "#3a0a12"],
      requires: [{ id: "example_core", version: "^1.0" }],
      description: { de: "Glühende Höhlen tief unter der Erde, mit eigener Musik und neuen Erzen.", en: "Glowing caves deep underground, with music of their own and new ores." } },
    { id: "example_core", name: "Example Core", author: "example-dev", version: "1.4.0", api: 1, side: "both",
      categories: ["library"], downloads: 33900, updated: "2026-11-30", size: 120000, code: "native",
      origin: { kind: "original", ai: "none" }, verified: true, tags: ["api"],
      colors: ["#c2ffd8", "#12d6e0"],
      description: { de: "Gemeinsame Bausteine, die andere Mods brauchen. Allein tut sie nichts.", en: "Shared building blocks other mods need. On its own it does nothing." } },
    { id: "trail_signs", name: "Trail Signs", author: "sample-studio", version: "1.3.0", api: 1, side: "both",
      categories: ["decor", "tools"], downloads: 15200, updated: "2026-12-03", size: 74000, code: "wasm",
      origin: { kind: "port", ai: "none", original: "https://example.org/original-mod" }, vanilla: true, verified: true, tags: ["signs", "paths"],
      colors: ["#f4ffdc", "#8a6bff"],
      description: { de: "Wegweiser, die auf Orte zeigen und ihre Entfernung nennen.", en: "Signposts that point to places and tell their distance." } },
  ].map((e) => ({ ...e, example: true }));

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const form = $(".market-bar");
  const grid = $(".mod-grid");
  const empty = $(".market .empty");
  const more = $(".market .more");
  const counter = $(".result-count");
  const viewer = $(".mod-viewer");
  if (!form || !grid) return;

  /** The catalog, `null` until it is loaded. */
  let entries = null;
  /** The entry the detail view shows. */
  let current = null;
  let shown = PAGE;
  const cats = new Set();

  const { esc, number, text, vanilla, icon, tag, facts, copyButtons } = window.MelonMods;

  const filters = () => {
    const data = new FormData(form);
    return {
      q: String(data.get("q") || "").trim().toLowerCase(),
      sort: data.get("sort") || "downloads",
      side: data.get("side") || "",
      origin: data.get("origin") || "",
      api: data.get("api") || "",
      verified: $(".cats [name=verified]").checked,
      vanilla: $(".cats [name=vanilla]").checked,
    };
  };

  const runsOn = (e, side) => !side || e.side === side || (side !== "both" && e.side === "both");

  const matches = (e, f) =>
    (!f.q || [e.name, text(e), e.author, ...(e.tags || [])].some((s) => s.toLowerCase().includes(f.q))) &&
    runsOn(e, f.side) &&
    (!f.origin || e.origin?.kind === f.origin) &&
    (!f.api || String(e.api) === f.api) &&
    (!f.verified || e.verified) &&
    (!f.vanilla || vanilla(e)) &&
    (!cats.size || e.categories.some((c) => cats.has(c)));

  const order = {
    downloads: (a, b) => b.downloads - a.downloads,
    updated: (a, b) => b.updated.localeCompare(a.updated),
    name: (a, b) => a.name.localeCompare(b.name, lang()),
  };

  /** A card: a link to the mod's page, or a button for an example's detail view. */
  const card = (e) => `<li>${e.example ? `<button class="mod-card" data-id="${esc(e.id)}" type="button">` : `<a class="mod-card" href="mod.html?id=${encodeURIComponent(e.id)}">`}
${icon(e)}
<span class="mod-head"><b>${esc(e.name)}</b><span>${esc(t("mods.by", { author: e.author }))}</span></span>
<span class="mod-desc">${esc(text(e))}</span>
<span class="mod-tags">${e.example ? tag(t("mods.example"), "ex") : ""}${e.verified ? "" : tag(t("mods.unverified"), "warn")}${tag(`v${e.version}`)}${tag(`API ${e.api}`)}${tag(t(`mods.side-${e.side}`))}</span>
<span class="mod-dl">${esc(t("mods.downloads", { n: number(e.downloads) }))}</span>
${e.example ? "</button>" : "</a>"}</li>`;

  const render = () => {
    if (!entries) return;
    const f = filters();
    const list = entries.filter((e) => matches(e, f)).sort(order[f.sort] || order.downloads);
    grid.innerHTML = list.slice(0, shown).map(card).join("");
    counter.textContent = t("mods.count", { n: list.length });
    empty.hidden = list.length > 0;
    more.hidden = list.length <= shown;
  };

  /** The detail view of an example. */
  const open = async (e) => {
    const sha = e.sha256 || (await digest(e));
    $(".mod-detail", viewer).innerHTML = `<header>${icon(e, "mod-icon big")}
<div><h2>${esc(e.name)}</h2><p>${esc(t("mods.by", { author: e.author }))}</p>
<p class="mod-tags">${e.example ? tag(t("mods.example"), "ex") : ""}${tag(e.verified ? t("mods.verified") : t("mods.unverified"), e.verified ? "ok" : "warn")}${(e.tags || []).map((x) => tag(`#${x}`)).join("")}</p></div></header>
<p class="mod-long">${esc(text(e))}</p>
<dl>
${facts(e, sha)}
</dl>
${e.code === "native" ? `<p class="mod-warn">${esc(t("mods.native-warn"))}</p>` : ""}
<div class="btns"><button class="btn sm" disabled type="button"><span class="tri"></span>${esc(t("mods.install"))}</button>
${e.download ? `<a class="btn sm glass" download href="${esc(e.download)}">${esc(t("mods.download"))}</a>` : `<button class="btn sm glass" disabled type="button">${esc(t("mods.download"))}</button>`}
<span class="soon-note">${esc(t(e.download ? "mods.install-soon" : "mods.soon"))}</span></div>`;
    current = e;
    if (!viewer.open) viewer.showModal();
  };

  /** A stand-in SHA-256 for an example: the hash of its id, so the field has its real shape. */
  const digest = async (e) => {
    if (!crypto?.subtle) return "";
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(e.id));
    return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  /** Fills the API filter with the versions the entries use. */
  const apis = () => {
    const select = form.elements.api;
    for (const o of $$("option[data-api]", select)) o.remove();
    for (const api of [...new Set(entries.map((e) => e.api))].sort((a, b) => a - b)) {
      select.insertAdjacentHTML("beforeend", `<option data-api value="${esc(api)}">API ${esc(api)}</option>`);
    }
  };

  // An icon that does not load falls back to the initials on the mod's colours.
  document.addEventListener("error", (ev) => {
    const img = ev.target;
    if (!(img instanceof HTMLImageElement) || !img.matches(".mod-icon")) return;
    const e = entries?.find((x) => x.icon && img.src.endsWith(x.icon));
    const box = img.closest(".icon-box");
    if (e && box) box.outerHTML = icon({ ...e, icon: "" }, img.className);
  }, true);

  form.addEventListener("input", () => { shown = PAGE; render(); });
  form.addEventListener("submit", (ev) => ev.preventDefault());
  $(".cats").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-cat]");
    if (!b) return;
    const on = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(on));
    if (on) cats.add(b.dataset.cat); else cats.delete(b.dataset.cat);
    shown = PAGE;
    render();
  });
  for (const box of $$(".cats .check input")) box.addEventListener("change", () => { shown = PAGE; render(); });
  more.addEventListener("click", () => { shown += PAGE; render(); });
  $("[data-reset]").addEventListener("click", () => {
    form.reset();
    cats.clear();
    for (const b of $$(".cats [data-cat]")) b.setAttribute("aria-pressed", "false");
    for (const box of $$(".cats .check input")) box.checked = false;
    shown = PAGE;
    render();
  });
  grid.addEventListener("click", (ev) => {
    const b = ev.target.closest("button.mod-card");
    const e = b && entries.find((x) => x.id === b.dataset.id);
    if (e) open(e);
  });
  viewer.addEventListener("click", (ev) => {
    if (ev.target === viewer || ev.target.closest(".close")) viewer.close();
  });
  copyButtons(viewer);
  // A new language: the cards and an open detail view in it.
  document.addEventListener("melon:lang", () => {
    render();
    if (viewer.open && current) open(current);
  });

  const load = source
    ? fetch(source, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : Promise.reject(r.status))).then((c) => c.mods || [])
    : Promise.resolve(examples);
  load
    .catch(() => [])
    .then((list) => {
      entries = list.length ? list : examples;
      $(".preview-bar").hidden = list.length > 0;
      apis();
      render();
      // `mods.html#mod=<id>`, the older link form: a mod's own page, or an example's view.
      const wanted = new URLSearchParams(location.hash.slice(1)).get("mod");
      const e = wanted && entries.find((x) => x.id === wanted);
      if (e?.example) open(e);
      else if (e) location.replace(`mod.html?id=${encodeURIComponent(e.id)}`);
    });
})();
