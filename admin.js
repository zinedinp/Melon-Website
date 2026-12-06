// Admin menu: accounts with rank and ban buttons, the review queue (later) and the audit log.
(() => {
  const api = window.MelonApi;
  const t = (key, values) => window.MelonText(key, values);
  const $ = (sel, root = document) => root.querySelector(sel);
  const RANKS = ["user", "trusted", "moderator", "admin"];
  let me = null;
  let tab = "users";
  let users = [];
  let entries = [];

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

  let typing;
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
