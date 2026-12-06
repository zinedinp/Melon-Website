// A mod's own page (`mod.html?id=<id>`): header, facts and three tabs: the long description,
// the screenshots and every live version with a search. The data comes from `api/mods/<id>`.
(() => {
  const M = window.MelonMods;
  const { t, esc } = M;
  const $ = (sel, root = document) => root.querySelector(sel);
  const id = new URLSearchParams(location.search).get("id") || "";
  const article = $(".mod-article");
  const status = $("[data-status]");
  const viewer = $(".shot-viewer");
  const search = $(".version-bar");
  /** The mod as the portal sends it, `null` until loaded. */
  let e = null;
  /** The screenshot the viewer shows. */
  let shown = 0;
  /** Tab names, as the address's `#` keeps them. */
  const TABS = ["about", "gallery", "files"];

  const fail = (key) => {
    status.dataset.i18n = key;
    status.textContent = t(key);
    status.classList.add("err");
  };

  const hero = () => {
    const tags = [
      M.tag(e.verified ? t("mods.verified") : t("mods.unverified"), e.verified ? "ok" : "warn"),
      ...(e.categories || []).map((c) => M.tag(t(`mods.cat-${c}`))),
      ...(e.tags || []).map((x) => M.tag(`#${x}`)),
    ].join("");
    $(".mod-hero").innerHTML = `${M.icon(e, "mod-icon big")}
<div class="mod-title"><h1>${esc(e.name)}<small>${esc(`v${e.version}`)}</small></h1>
<p>${esc(t("mods.by", { author: e.author }))} · ${esc(t("mods.downloads", { n: M.number(e.downloads) }))}</p>
<p class="mod-tags">${tags}</p></div>
<div class="btns"><a class="btn sm" download href="${esc(e.download)}"><span class="tri"></span>${esc(t("mods.download"))}</a>
<span class="soon-note">${esc(t("mods.install-soon"))}</span></div>`;
  };

  /** Shows one tab; the gallery falls back to the description when the mod has no pictures. */
  const open = (name, remember = true) => {
    if (!TABS.includes(name) || (name === "gallery" && !e.shots?.length)) name = "about";
    for (const b of document.querySelectorAll("[data-tab]")) {
      const on = b.dataset.tab === name;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      $(`#${b.getAttribute("aria-controls")}`).hidden = !on;
    }
    if (remember) history.replaceState(null, "", name === "about" ? location.pathname + location.search : `#${name}`);
  };

  const shots = () => {
    const list = e.shots || [];
    $("#to-gallery").hidden = list.length === 0;
    $("[data-count=gallery]").textContent = list.length;
    $(".shot-strip").innerHTML = list
      .map((s, i) => `<li><button data-shot="${i}" type="button"><img alt="${esc(s.caption || t("modpage.shot-alt", { n: i + 1, mod: e.name }))}" height="${esc(s.height)}" loading="lazy" src="${esc(s.url)}" width="${esc(s.width)}"/>${s.caption ? `<span>${esc(s.caption)}</span>` : ""}</button></li>`)
      .join("");
  };

  const versions = () => {
    const q = search.elements.q.value.trim().toLowerCase();
    const list = (e.versions || []).filter((v) => !q || v.version.toLowerCase().includes(q));
    const newest = e.versions?.[0]?.version;
    $("[data-count=files]").textContent = e.versions?.length || 0;
    $(".versions-table tbody").innerHTML = list
      .map((v) => {
        const state = M.tag(v.verified ? t("mods.verified") : t("mods.unverified"), v.verified ? "ok" : "warn");
        const latest = v.version === newest ? M.tag(t("modpage.latest")) : "";
        const href = `api/mods/${encodeURIComponent(e.id)}/download?version=${encodeURIComponent(v.version)}`;
        return `<tr><td class="name">${esc(v.version)}</td><td>${esc(M.date(v.created_at * 1000))}</td><td>${esc(M.bytes(v.size))}</td>
<td>${esc(M.number(v.downloads))}</td><td><span class="mod-tags">${state}${latest}</span></td>
<td class="actions"><button class="mini" data-copy="${esc(v.sha256)}" title="${esc(v.sha256)}" type="button">SHA-256</button> <a class="mini ok" download href="${esc(href)}">${esc(t("mods.download"))}</a></td></tr>`;
      })
      .join("");
    $("[data-no-versions]").hidden = list.length > 0;
  };

  const render = () => {
    if (!e) return;
    document.title = t("modpage.title", { mod: e.name });
    hero();
    shots();
    $("[data-lead]").textContent = M.text(e);
    $("[data-body]").innerHTML = window.MelonMarkdown(e.body || "");
    $(".mod-facts dl").innerHTML = M.facts(e, e.sha256);
    $("[data-native]").hidden = e.code !== "native";
    versions();
  };

  const show = (i) => {
    const list = e.shots;
    shown = (i + list.length) % list.length;
    const s = list[shown];
    const img = $("img", viewer);
    img.src = s.url;
    img.width = s.width;
    img.height = s.height;
    img.alt = s.caption || t("modpage.shot-alt", { n: shown + 1, mod: e.name });
    $("figcaption", viewer).textContent = s.caption || "";
    $("figcaption", viewer).hidden = !s.caption;
    for (const b of viewer.querySelectorAll(".step")) b.hidden = list.length < 2;
    if (!viewer.open) viewer.showModal();
  };

  const tabs = $(".mod-tabs");
  tabs.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-tab]");
    if (b) open(b.dataset.tab);
  });
  // Arrow keys move between the tabs that are shown, as a tab list should.
  tabs.addEventListener("keydown", (ev) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[ev.key];
    if (!step) return;
    const shownTabs = [...tabs.querySelectorAll("[data-tab]:not([hidden])")];
    const next = shownTabs[(shownTabs.indexOf(document.activeElement) + step + shownTabs.length) % shownTabs.length];
    open(next.dataset.tab);
    next.focus();
  });
  window.addEventListener("hashchange", () => e && open(location.hash.slice(1), false));
  $(".shot-strip").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-shot]");
    if (b) show(Number(b.dataset.shot));
  });
  viewer.addEventListener("click", (ev) => {
    if (ev.target === viewer || ev.target.closest(".close")) return viewer.close();
    const step = ev.target.closest("[data-step]");
    if (step) show(shown + Number(step.dataset.step));
  });
  viewer.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowLeft") show(shown - 1);
    if (ev.key === "ArrowRight") show(shown + 1);
  });
  // An icon that does not load falls back to the initials.
  document.addEventListener("error", (ev) => {
    const img = ev.target;
    if (e && img instanceof HTMLImageElement && img.matches(".mod-hero .mod-icon")) {
      img.closest(".icon-box").outerHTML = M.icon({ ...e, icon: "" }, img.className);
    }
  }, true);
  search.addEventListener("input", versions);
  search.addEventListener("submit", (ev) => ev.preventDefault());
  M.copyButtons(article);
  document.addEventListener("melon:lang", () => {
    render();
    if (status.dataset.i18n) status.textContent = t(status.dataset.i18n);
  });

  if (!id) return fail("modpage.missing");
  fetch(`api/mods/${encodeURIComponent(id)}`, { cache: "no-cache" })
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((data) => {
      e = data;
      status.hidden = true;
      delete status.dataset.i18n;
      article.hidden = false;
      render();
      open(location.hash.slice(1), false);
    })
    .catch((code) => fail(code === 404 ? "modpage.missing" : "account.err-offline"));
})();
