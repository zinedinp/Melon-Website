// Admin menu: accounts with rank and ban buttons, the upload review, all mods and the audit log.
(() => {
  const api = window.MelonApi;
  const t = (key, values) => window.MelonText(key, values);
  const $ = (sel, root = document) => root.querySelector(sel);
  const RANKS = ["user", "trusted", "moderator", "admin"];
  let me = null;
  let tab = "users";
  let users = [];
  let entries = [];
  let queue = [];
  let shots = [];
  let mods = [];

  /** An element with text content (never HTML, the data comes from users). */
  const el = (tag, text = "", cls = "") => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const date = (s) => new Date(s * 1000).toLocaleDateString(window.MelonText.lang(), { dateStyle: "medium" });
  const time = (s) => new Date(s * 1000).toLocaleString(window.MelonText.lang(), { dateStyle: "short", timeStyle: "short" });
  const can = (perm) => me.perms.includes(perm);
  // A superuser (logged in from the LAN) stands above every admin.
  const power = () => (me.superuser ? RANKS.length : RANKS.indexOf(me.role));
  const below = (role) => RANKS.indexOf(role) < power();

  const deny = (key) => {
    const p = $("[data-denied]");
    p.hidden = false;
    p.textContent = "";
    p.append(el("span", t(key) + " "));
    const a = el("a", t("admin.to-account"));
    a.href = "account.html";
    p.append(a);
  };

  const flash = (key) => {
    const p = $("[data-denied]");
    p.hidden = false;
    p.textContent = t(key);
    setTimeout(() => { p.hidden = true; }, 4000);
  };

  const showTab = (name) => {
    tab = name;
    for (const b of document.querySelectorAll("[data-tab]")) b.setAttribute("aria-selected", String(b.dataset.tab === name));
    for (const s of document.querySelectorAll("[data-panel]")) s.hidden = s.dataset.panel !== name;
    if (name === "audit") loadAudit();
    if (name === "review") loadReview();
    if (name === "mods") loadMods();
  };

  const roleCell = (u) => {
    const td = el("td");
    if (can("roles") && u.id !== me.id && below(u.role)) {
      const select = el("select");
      select.setAttribute("aria-label", t("admin.col-role"));
      for (const r of RANKS.filter(below)) {
        const o = el("option", t(`account.role-${r}`));
        o.value = r;
        o.selected = r === u.role;
        select.append(o);
      }
      select.addEventListener("change", async () => {
        const r = await api.post(`admin/users/${u.id}/role`, { role: select.value });
        if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
        loadUsers();
      });
      td.append(select);
    } else {
      td.append(el("span", t(`account.role-${u.role}`), `rank r-${u.role}`));
    }
    return td;
  };

  const stateCell = (u) => {
    const td = el("td");
    if (u.banned_at) {
      td.append(el("span", t("admin.banned"), "state warn"));
      td.append(el("small", u.ban_reason));
    } else {
      td.append(el("span", t(u.verified_at ? "admin.verified" : "admin.unverified"), u.verified_at ? "state ok" : "state"));
    }
    return td;
  };

  const actionCell = (u) => {
    const td = el("td", "", "actions");
    if (!can("ban") || u.id === me.id || !below(u.role)) return td;
    const button = el("button", t(u.banned_at ? "admin.unban" : "admin.ban"), u.banned_at ? "mini" : "mini danger");
    button.type = "button";
    button.addEventListener("click", () => (u.banned_at ? unban(u) : ban(u)));
    td.append(button);
    if (can("super")) {
      const del = el("button", t("admin.delete"), "mini danger");
      del.type = "button";
      del.addEventListener("click", () => remove(u));
      td.append(del);
    }
    return td;
  };

  const renderUsers = () => {
    const body = $("[data-panel=users] tbody");
    body.textContent = "";
    $("[data-col=email]").hidden = !can("roles");
    for (const u of users) {
      const tr = el("tr");
      tr.append(el("td", u.name, "name"));
      const mail = el("td", u.email, "mail");
      mail.hidden = !can("roles");
      tr.append(mail, roleCell(u), stateCell(u), el("td", date(u.created_at)), actionCell(u));
      body.append(tr);
    }
    $(".admin-empty").hidden = users.length > 0;
  };

  const loadUsers = async () => {
    const q = $("[data-panel=users] [name=q]").value;
    const r = await api.get(`admin/users?q=${encodeURIComponent(q)}`);
    if (!r.ok) return flash(`account.err-${r.data.error || "internal"}`);
    users = r.data.users;
    renderUsers();
  };

  const ban = (u) => {
    const dialog = $(".ban-dialog");
    const form = $("form", dialog);
    form.reset();
    $("[data-ban-name]", dialog).textContent = u.name;
    dialog.onclose = async () => {
      if (dialog.returnValue !== "ban") return;
      const r = await api.post(`admin/users/${u.id}/ban`, { reason: form.reason.value });
      if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
      loadUsers();
    };
    dialog.showModal();
  };

  /** Deletes for good after the name was typed in; only a superuser gets the button. */
  const remove = async (u) => {
    if (window.prompt(t("admin.delete-confirm", { name: u.name })) !== u.name) return;
    const r = await api.post(`admin/users/${u.id}/delete`);
    if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
    loadUsers();
  };

  const unban = async (u) => {
    const r = await api.post(`admin/users/${u.id}/unban`);
    if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
    loadUsers();
  };

  const renderAudit = () => {
    const body = $("[data-panel=audit] tbody");
    body.textContent = "";
    for (const e of entries) {
      const tr = el("tr");
      tr.append(el("td", time(e.at)), el("td", e.actor || t("admin.shell")), el("td", t(`admin.action-${e.action}`)),
        el("td", e.target || "–"), el("td", e.detail));
      body.append(tr);
    }
  };

  const loadAudit = async () => {
    const r = await api.get("admin/audit");
    if (!r.ok) return flash(`account.err-${r.data.error || "internal"}`);
    entries = r.data.entries;
    renderAudit();
  };

  // Binary units, so the limits read as the round 32 MB and 256 MB they are.
  const mb = (n) =>
    n < 1048576
      ? `${Math.max(1, Math.round(n / 1024))} KB`
      : `${(n / 1048576).toLocaleString(window.MelonText.lang(), { maximumFractionDigits: 1 })} MB`;
  const button = (key, cls, run) => {
    const b = el("button", t(key), cls);
    b.type = "button";
    b.addEventListener("click", run);
    return b;
  };
  /** A link only for https addresses; the manifest check already demands that. */
  const link = (href, text) => {
    if (!/^https:\/\//.test(href || "")) return el("span", href || "–");
    const a = el("a", text || href);
    a.href = href;
    a.rel = "noopener noreferrer nofollow";
    a.target = "_blank";
    return a;
  };

  /** What a version brings, from its manifest, as rows of the review card. */
  const facts = (v) => {
    const m = v.manifest;
    const info = m.mod;
    const p = m.provides || {};
    const dl = el("dl");
    const row = (key, value) => {
      if (value === "" || value === undefined || value === null) return;
      dl.append(el("dt", t(key)));
      const dd = el("dd");
      dd.append(typeof value === "string" ? el("span", value) : value);
      dl.append(dd);
    };
    row("admin.r-uploader", v.uploader || "–");
    row("admin.r-date", time(v.created_at));
    row("mods.size", mb(v.size));
    row("mods.sha", v.sha256);
    row("mods.side-label", t(`mods.side-${info.side || "both"}`));
    row("mods.code", t(`mods.code-${v.code}`));
    const origin = el("span", t(`mods.origin-${m.origin.kind || "original"}`) + " · " + t(`mods.ai-${m.origin.ai}`));
    if (m.origin.original) origin.append(" · ", link(m.origin.original));
    row("mods.origin", origin);
    row("mods.license", info.license || "");
    if (info.source) row("mods.source", link(info.source));
    row("mods.permissions", (info.permissions || []).join(", "));
    const native = p.native?.modules || [];
    const modules = ["client", "server"].flatMap((side) =>
      (p.modules?.[side] || []).map((n) => `${native.includes(`${side}/${n}`) ? "native" : "wasm"} ${side}: ${n}`));
    const parts = [
      p.assets && "assets/", p.datapack && "data/", p.config && "config.toml", ...modules,
      p.native && `native: ${p.native.source ? "source" : ""} ${(p.native.prebuilt || []).join(", ")}`.trim(),
    ].filter(Boolean);
    row("admin.r-provides", parts.join(" · "));
    if (info.side === "both") row("mods.client", t(`mods.client-${info.client || "required"}`));
    const deps = Object.entries(m.dependencies || {}).map(([id, d]) => `${id} ${typeof d === "string" ? d : `${d.version}${d.optional ? " (optional)" : ""}`}`);
    row("mods.requires", deps.join(", "));
    row("mods.incompatible", Object.entries(m.incompatible || {}).map(([id, r]) => `${id} ${r}`).join(", "));
    return dl;
  };

  /** A note field and the decision buttons, posting to `path`; own uploads get a hint instead. */
  const decisions = (path, own, actions) => {
    const row = el("div", "", "review-actions");
    if (own && !can("super")) {
      row.append(el("span", t("admin.r-own"), "fine"));
      return row;
    }
    const note = el("textarea");
    note.rows = 2;
    note.maxLength = 1000;
    note.placeholder = t("admin.r-note");
    const decide = async (action) => {
      if (action === "reject" && !note.value.trim()) {
        note.focus();
        return flash("admin.r-note-needed");
      }
      const r = await api.post(path, { action, note: note.value });
      if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
      loadReview();
    };
    row.append(note);
    for (const action of actions) {
      row.append(button(`admin.r-${action}`, action === "reject" ? "mini danger" : "mini ok", () => decide(action)));
    }
    return row;
  };

  /** A waiting screenshot: the picture, who sent it, approve or reject. */
  const shotCard = (s) => {
    const box = el("article", "", "review-card");
    const head = el("header");
    const title = el("h3", t("admin.r-shot"));
    title.append(el("code", s.mod_id));
    head.append(title);
    const open = el("a");
    open.href = s.url;
    open.target = "_blank";
    open.rel = "noopener";
    const img = el("img", "", "review-shot");
    img.src = s.url;
    img.alt = s.caption;
    img.loading = "lazy";
    img.width = s.width;
    img.height = s.height;
    open.append(img);
    box.append(head, open);
    if (s.caption) box.append(el("p", s.caption, "review-desc"));
    box.append(el("p", `${s.uploader || "–"} · ${time(s.created_at)} · ${s.width}×${s.height} · ${mb(s.size)}`, "fine"));
    box.append(decisions(`admin/shots/${s.id}`, s.own, ["approve", "reject"]));
    return box;
  };

  const reviewCard = (v) => {
    const box = el("article", "", "review-card");
    const head = el("header");
    const title = el("h3", v.name);
    title.append(el("code", `${v.mod_id} ${v.version}`));
    head.append(title, el("span", t(v.new_mod ? "admin.r-new" : "admin.r-update"), v.new_mod ? "state warn" : "state"));
    if (v.state === "live") head.append(el("span", t("mine.state-unverified"), "state"));
    if (v.code === "native") head.append(el("span", t("admin.r-native"), "state warn"));
    box.append(head);
    if (v.manifest.mod.description) box.append(el("p", v.manifest.mod.description, "review-desc"));
    box.append(facts(v));
    const actions = el("div", "", "review-actions");
    const file = el("a", t("admin.r-download"), "mini");
    file.href = `api/admin/review/${v.id}/file`;
    file.download = "";
    actions.append(file);
    box.append(actions, decisions(`admin/review/${v.id}`, v.own, v.state === "pending" ? ["approve", "reject"] : ["verify"]));
    return box;
  };

  const renderReview = () => {
    const list = $(".review-list");
    list.textContent = "";
    for (const v of queue) list.append(reviewCard(v));
    for (const s of shots) list.append(shotCard(s));
    $("[data-panel=review] .admin-empty").hidden = queue.length + shots.length > 0;
  };

  const loadReview = async () => {
    const r = await api.get("admin/review");
    if (!r.ok) return flash(`account.err-${r.data.error || "internal"}`);
    queue = r.data.versions;
    shots = r.data.shots || [];
    renderReview();
  };

  const modState = (m) => {
    if (m.hidden_at) return el("span", t("mine.hidden"), "state warn");
    if (m.listed_at) return el("span", t("mine.listed"), "state ok");
    return el("span", t("mine.waiting"), "state");
  };

  const renderMods = () => {
    const body = $("[data-panel=mods] tbody");
    body.textContent = "";
    for (const m of mods) {
      const tr = el("tr");
      const state = el("td");
      state.append(modState(m));
      if (m.hidden_reason) state.append(el("small", m.hidden_reason));
      const actions = el("td", "", "actions");
      if (m.hidden_at) {
        actions.append(button("mine.unhide", "mini", async () => {
          const r = await api.post(`mods/${m.id}/unhide`);
          if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
          loadMods();
        }));
      } else {
        actions.append(button("mine.hide", "mini danger", async () => {
          const reason = window.prompt(t("admin.hide-reason", { id: m.id }));
          if (!reason || !reason.trim()) return;
          const r = await api.post(`mods/${m.id}/hide`, { reason });
          if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
          loadMods();
        }));
      }
      if (can("super")) {
        actions.append(button("admin.purge", "mini danger", async () => {
          if (window.prompt(t("admin.purge-confirm", { id: m.id })) !== m.id) return;
          const r = await api.post(`mods/${m.id}/purge`);
          if (!r.ok) flash(`account.err-${r.data.error || "internal"}`);
          loadMods();
        }));
      }
      tr.append(el("td", m.id, "name"), el("td", m.owner), el("td", m.latest || "–"), state, el("td", String(m.downloads)), el("td", date(m.created_at)), actions);
      body.append(tr);
    }
    $("[data-panel=mods] .admin-empty").hidden = mods.length > 0;
  };

  const loadMods = async () => {
    const q = $("[data-panel=mods] [name=q]").value;
    const r = await api.get(`admin/mods?q=${encodeURIComponent(q)}`);
    if (!r.ok) return flash(`account.err-${r.data.error || "internal"}`);
    mods = r.data.mods;
    renderMods();
  };

  let typing;
  $("[data-panel=mods] form").addEventListener("submit", (e) => e.preventDefault());
  $("[data-panel=mods] [name=q]").addEventListener("input", () => {
    clearTimeout(typing);
    typing = setTimeout(loadMods, 250);
  });
  $("[data-panel=users] form").addEventListener("submit", (e) => e.preventDefault());
  $("[data-panel=users] [name=q]").addEventListener("input", () => {
    clearTimeout(typing);
    typing = setTimeout(loadUsers, 250);
  });
  for (const b of document.querySelectorAll("[data-tab]")) b.addEventListener("click", () => showTab(b.dataset.tab));
  document.addEventListener("melon:lang", () => {
    if (!me) return;
    $("[data-me-line]").textContent = `${me.name} · ${t(me.superuser ? "account.superuser" : `account.role-${me.role}`)}`;
    renderUsers();
    renderAudit();
    renderReview();
    renderMods();
  });

  const start = async () => {
    me = await api.me();
    if (!me) return deny("admin.need-login");
    if (me.perms.length === 0) return deny("admin.need-rank");
    $("[data-me-line]").textContent = `${me.name} · ${t(me.superuser ? "account.superuser" : `account.role-${me.role}`)}`;
    for (const b of document.querySelectorAll("[data-perm]")) b.hidden = !can(b.dataset.perm);
    $(".admin").hidden = false;
    showTab(tab);
    loadUsers();
  };
  start();
})();
