// My mods: upload a mod zip, see each version's review state, set categories and tags, hide.
(() => {
  const api = window.MelonApi;
  const t = (key, values) => window.MelonText(key, values);
  const $ = (sel, root = document) => root.querySelector(sel);
  let me = null;
  let data = null;
  let message = null;
  let issues = [];

  /** An element with text content (never HTML, the data comes from users). */
  const el = (tag, text = "", cls = "") => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const date = (s) => new Date(s * 1000).toLocaleDateString(window.MelonText.lang(), { dateStyle: "medium" });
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

  /** A status line; kept as a key so a language switch translates it. */
  const say = (key, kind = "ok", values) => {
    message = key && { key, kind, values };
    const box = $("[data-msg]");
    box.hidden = !key;
    if (!key) return;
    box.className = `auth-msg ${kind === "err" ? "err" : ""}`;
    box.textContent = t(key, values);
  };
  const fail = (r) => {
    issues = r.data.issues || [];
    showIssues();
    say(`account.err-${r.data.error || "internal"}`, "err");
  };

  /** What the content check found wrong with the last upload; those texts come from the server. */
  const showIssues = () => {
    const list = $("[data-issues]");
    list.textContent = "";
    for (const i of issues) list.append(el("li", i));
    list.hidden = issues.length === 0;
  };

  const deny = (key) => {
    const p = $("[data-denied]");
    p.hidden = false;
    p.textContent = "";
    p.append(el("span", t(key) + " "));
    const a = el("a", t("admin.to-account"));
    a.href = "account.html";
    p.append(a);
  };

  const usage = () => {
    const box = $("[data-usage]");
    if (data.unlimited) return (box.textContent = t("mine.unlimited"));
    box.textContent = t("mine.usage", {
      mods: data.used.mods, maxMods: data.limits.mods, used: mb(data.used.bytes), max: mb(data.limits.bytes),
      today: data.used.today, perDay: data.limits.per_day, file: mb(data.limits.max_upload),
    });
  };

  const stateBadge = (v) => {
    if (v.state === "pending") return el("span", t("mine.state-pending"), "state");
    if (v.state === "rejected") return el("span", t("mine.state-rejected"), "state warn");
    return el("span", t(v.verified ? "mine.state-verified" : "mine.state-unverified"), v.verified ? "state ok" : "state");
  };

  const versionsTable = (m) => {
    const wrap = el("div", "", "table-wrap");
    const table = el("table", "", "admin-table");
    const head = el("tr");
    for (const k of ["mine.col-version", "admin.col-state", "mine.col-note", "mine.col-size", "mine.col-date", "mine.col-downloads"]) head.append(el("th", t(k)));
    head.append(el("th"));
    table.append(el("thead"));
    table.tHead.append(head);
    const body = el("tbody");
    for (const v of m.versions) {
      const tr = el("tr");
      const actions = el("td", "", "actions");
      if (v.state === "pending" || v.state === "rejected") {
        actions.append(button("mine.withdraw", "mini danger", async () => {
          if (!window.confirm(t("mine.withdraw-confirm", { modver: v.version }))) return;
          const r = await api.post(`my/versions/${v.id}/withdraw`);
          if (!r.ok) return fail(r);
          load();
        }));
      }
      const state = el("td");
      state.append(stateBadge(v));
      tr.append(el("td", v.version, "name"), state, el("td", v.note || "–"), el("td", mb(v.size)), el("td", date(v.created_at)), el("td", String(v.downloads)), actions);
      body.append(tr);
    }
    table.append(body);
    wrap.append(table);
    return wrap;
  };

  /** Categories as toggles and tags as text, saved together. */
  const metaForm = (m) => {
    const form = el("form", "", "own-meta");
    const cats = el("div", "", "cats-pick");
    cats.append(el("span", t("mine.categories")));
    for (const c of data.categories) {
      const label = el("label", "", "pick");
      const box = el("input");
      box.type = "checkbox";
      box.name = "cat";
      box.value = c;
      box.checked = m.categories.includes(c);
      label.append(box, el("span", t(`mods.cat-${c}`)));
      cats.append(label);
    }
    const tags = el("label", "", "tags-pick");
    tags.append(el("span", t("mine.tags")));
    const input = el("input");
    input.name = "tags";
    input.value = m.tags.join(", ");
    input.placeholder = t("mine.tags-hint");
    tags.append(input);
    const save = el("button", t("account.save"), "mini");
    save.type = "submit";
    form.append(cats, tags, save);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const categories = [...form.querySelectorAll("[name=cat]:checked")].map((b) => b.value);
      const list = input.value.split(/[\s,]+/).filter(Boolean);
      const r = await api.post(`mods/${m.id}/meta`, { categories, tags: list });
      if (!r.ok) return fail(r);
      say("mine.saved");
      load();
    });
    return form;
  };

  const card = (m) => {
    const box = el("article", "", "own-mod");
    const head = el("header");
    const title = el("h3", m.name);
    title.append(el("code", m.id));
    head.append(title);
    if (m.hidden) head.append(el("span", t("mine.hidden"), "state warn"));
    else if (m.listed) head.append(el("span", t("mine.listed"), "state ok"));
    else head.append(el("span", t("mine.waiting"), "state"));
    head.append(el("span", t("mods.downloads", { n: m.downloads }), "count"));
    if (m.listed && !m.hidden) {
      const view = el("a", t("mine.view"), "mini");
      view.href = `mods.html#mod=${encodeURIComponent(m.id)}`;
      head.append(view);
    }
    if (!m.hidden) {
      head.append(button("mine.hide", "mini", async () => {
        if (!window.confirm(t("mine.hide-confirm", { name: m.name }))) return;
        const r = await api.post(`mods/${m.id}/hide`, { reason: "" });
        if (!r.ok) return fail(r);
        load();
      }));
    } else if (!m.hidden_by_staff) {
      head.append(button("mine.unhide", "mini", async () => {
        const r = await api.post(`mods/${m.id}/unhide`);
        if (!r.ok) return fail(r);
        load();
      }));
    }
    box.append(head);
    if (m.hidden_by_staff) box.append(el("p", t("mine.hidden-by-staff", { reason: m.hidden_reason }), "own-note"));
    box.append(metaForm(m), versionsTable(m));
    return box;
  };

  const render = () => {
    if (!data) return;
    usage();
    $("[data-blocked]").hidden = !data.blocked;
    $("[data-upload] [type=submit]").disabled = data.blocked;
    const list = $(".mine-list");
    list.textContent = "";
    for (const m of data.mods) list.append(card(m));
    $("[data-empty]").hidden = data.mods.length > 0;
  };

  const load = async () => {
    const r = await api.get("my/mods");
    if (!r.ok) return fail(r);
    data = r.data;
    render();
  };

  $("[data-upload]").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const file = form.file.files[0];
    if (!file) return;
    if (file.size > data.limits.max_upload) return say("account.err-too-large", "err");
    const submit = $("[type=submit]", form);
    submit.disabled = true;
    say("mine.uploading");
    issues = [];
    showIssues();
    try {
      const r = await api.upload("mods/upload", file);
      if (!r.ok) return fail(r);
      form.reset();
      say(`mine.uploaded-${r.data.state}`, "ok", { id: r.data.id, modver: r.data.version });
    } finally {
      submit.disabled = false;
      await load();
    }
  });

  document.addEventListener("melon:lang", () => {
    if (!me) return;
    $("[data-me-line]").textContent = me.name;
    if (message) say(message.key, message.kind, message.values);
    render();
  });

  const start = async () => {
    me = await api.me();
    if (!me) return deny("mine.need-login");
    $("[data-me-line]").textContent = me.name;
    $(".mine").hidden = false;
    load();
  };
  start();
})();
