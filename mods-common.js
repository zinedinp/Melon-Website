// Shared by the mods page and a mod's own page: formatting, icons, tags and the facts list.
(() => {
  const t = (key, values) => (window.MelonText ? window.MelonText(key, values) : key);
  const lang = () => (window.MelonText ? window.MelonText.lang() : "de");

  /** Escapes text for HTML. */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const number = (n) => new Intl.NumberFormat(lang(), { notation: "compact", maximumFractionDigits: 1 }).format(n);
  const date = (d) => new Intl.DateTimeFormat(lang(), { dateStyle: "medium" }).format(new Date(d));
  const bytes = (n) => (n >= 1e6 ? `${(n / 1e6).toLocaleString(lang(), { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
  const text = (e) => (typeof e.description === "string" ? e.description : e.description?.[lang()] || e.description?.en || "");
  /** A port that matches its Java original: in theory it joins modded Java servers running that. */
  const vanilla = (e) => Boolean(e.vanilla) && e.origin?.kind === "port";
  /** The small V on a vanilla-compatible port's icon. */
  const vMark = (e) =>
    vanilla(e) ? `<span class="v-mark" role="img" aria-label="${esc(t("mods.vanilla"))}" title="${esc(t("mods.vanilla-tip"))}">V</span>` : "";
  const initials = (name) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  /** The entry's icon: its picture, or its initials on its colours. */
  const icon = (e, cls = "mod-icon") =>
    `<span class="icon-box ${cls.includes("big") ? "big" : ""}">${
      e.icon
        ? `<img alt="" class="${cls}" height="64" loading="lazy" src="${esc(e.icon)}" width="64"/>`
        : `<span aria-hidden="true" class="${cls}" style="--c1:${esc(e.colors?.[0] || "#5fd13a")};--c2:${esc(e.colors?.[1] || "#0a2a6b")}">${esc(initials(e.name))}</span>`
    }${vMark(e)}</span>`;

  /** Sites a link is named after instead of showing its whole address. */
  const SITES = [
    ["github.com", "GitHub"], ["gitlab.com", "GitLab"], ["codeberg.org", "Codeberg"], ["bitbucket.org", "Bitbucket"],
    ["sr.ht", "SourceHut"], ["modrinth.com", "Modrinth"], ["curseforge.com", "CurseForge"], ["discord.gg", "Discord"],
    ["discord.com", "Discord"], ["youtube.com", "YouTube"], ["youtu.be", "YouTube"], ["wikipedia.org", "Wikipedia"],
  ];
  /** A link named after its site ("GitHub"), or its bare host; nothing for a non-web address. */
  const link = (url) => {
    let u;
    try {
      u = new URL(url);
    } catch {
      return "";
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return "";
    const host = u.hostname.replace(/^www\./, "");
    const site = SITES.find(([h]) => host === h || host.endsWith(`.${h}`));
    return `<a class="site-link" href="${esc(u.href)}" rel="noopener nofollow" target="_blank" title="${esc(u.href)}">${esc(site ? site[1] : host)}</a>`;
  };

  const tag = (label, cls = "") => `<i class="${cls}">${esc(label)}</i>`;

  /** The facts of an entry as `<dt>`/`<dd>` rows; `sha` is its SHA-256. */
  const facts = (e, sha) => {
    const row = (key, value) => (value ? `<dt>${esc(t(key))}</dt><dd>${value}</dd>` : "");
    const origin = e.origin || {};
    const original = origin.original && link(origin.original);
    const based = original ? ` · ${esc(t("mods.original-link"))}: ${original}` : "";
    const ids = (list) => (list || []).map((r) => `<code>${esc(r.id)} ${esc(r.version)}</code>`).join(" ");
    const requires = e.requires?.length ? ids(e.requires) : esc(t("mods.requires-none"));
    // Each module with the side it runs on; native ones are marked, they are not sandboxed.
    const modules = (e.modules || [])
      .map((m) => `<code>${esc(m.name)}</code> ${esc(t(`mods.module-${m.side}`))}${m.native ? ` ${tag(t("mods.module-native"), "warn")}` : ""}`)
      .join("<br/>");
    const p = e.provides || {};
    const contents = [p.assets && "mods.has-assets", p.datapack && "mods.has-datapack", p.config && "mods.has-config"]
      .filter(Boolean)
      .map((key) => esc(t(key)))
      .join(" · ");
    return `${row("mods.version", esc(e.version))}
${row("mods.api-version", esc(e.api))}
${row("mods.side-label", esc(t(`mods.side-${e.side}`)))}
${row("mods.code", esc(t(`mods.code-${e.code}`)))}
${row("mods.modules", modules)}
${row("mods.contents", contents)}
${row("mods.client", e.side === "both" && e.client ? esc(t(`mods.client-${e.client}`)) : "")}
${row("mods.origin", esc(t(`mods.origin-${origin.kind}`)) + based)}
${row("mods.ai", esc(t(`mods.ai-${origin.ai}`)))}
${row("mods.vanilla", vanilla(e) ? esc(t("mods.vanilla-yes")) : "")}
${row("mods.requires", requires)}
${row("mods.optional", ids(e.optional))}
${row("mods.incompatible", ids(e.incompatible))}
${row("mods.updated", esc(date(e.updated)))}
${row("mods.size", esc(bytes(e.size)))}
${row("mods.license", esc(e.license))}
${row("mods.permissions", (e.permissions || []).map((p) => `<code>${esc(p)}</code>`).join(" "))}
${row("mods.source", e.source && link(e.source))}
${row("mods.signature", e.signature ? `minisign · <a href="api/mods/key" rel="noopener">${esc(t("mods.signature-key"))}</a>` : "")}
${row("mods.sha", sha ? `<code class="sha">${esc(sha)}</code> <button class="copy" data-copy="${esc(sha)}" type="button">${esc(t("mods.copy"))}</button>` : "")}`;
  };

  /** Copies a `[data-copy]` button's text when it is clicked inside `root`. */
  const copyButtons = (root) =>
    root.addEventListener("click", (ev) => {
      const copy = ev.target.closest("[data-copy]");
      if (copy) navigator.clipboard?.writeText(copy.dataset.copy).then(() => { copy.textContent = t("mods.copied"); });
    });

  window.MelonMods = { t, lang, esc, number, date, bytes, text, vanilla, icon, link, tag, facts, copyButtons };
})();
