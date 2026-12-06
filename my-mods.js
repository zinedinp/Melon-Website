// My mods: upload a mod zip, see each version's review state, set categories and tags, edit
// the mod's page (text and screenshots), hide.
(() => {
  const api = window.MelonApi;
  const t = (key, values) => window.MelonText(key, values);
  const $ = (sel, root = document) => root.querySelector(sel);
  let me = null;
  let data = null;
  let message = null;
  let issues = [];
  /** Mods whose page editor is open, kept across reloads. */
  const opened = new Set();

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
  /** Shows a failed request; `invalid` names what the server's issue list is about. */
  const fail = (r, invalid = "account.err-invalid") => {
    issues = r.data.issues || [];
    showIssues();
    const code = r.data.error || "internal";
    say(code === "invalid" ? invalid : `account.err-${code}`, "err");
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

  /** The page text in Markdown, with a preview. */
  const pageForm = (m) => {
    const form = el("form", "", "own-page-text");
    const label = el("label");
    const area = el("textarea");
    area.rows = 10;
    area.maxLength = data.limits.max_body;
    area.value = m.body;
    area.placeholder = t("mine.page-hint");
    label.append(el("span", t("mine.page-text")), area);
    const preview = el("div", "", "md own-preview");
    preview.hidden = true;
    const count = el("span", "", "fine");
    const counted = () => { count.textContent = t("mine.page-count", { n: area.value.length, max: data.limits.max_body }); };
    area.addEventListener("input", counted);
    counted();
    const toggle = button("mine.preview", "mini", () => {
      const showing = preview.hidden;
      preview.hidden = !showing;
      label.hidden = showing;
      if (showing) preview.innerHTML = window.MelonMarkdown(area.value) || `<p>${t("mine.page-empty")}</p>`;
      toggle.textContent = t(showing ? "mine.edit" : "mine.preview");
    });
    const save = el("button", t("account.save"), "mini ok");
    save.type = "submit";
    const row = el("div", "", "own-row");
    row.append(toggle, save, count);
    form.append(label, preview, row);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const r = await api.post(`mods/${m.id}/page`, { body: area.value });
      if (!r.ok) return fail(r);
      say("mine.page-saved");
      load();
    });
    return form;
  };

  const shotState = (s) => {
    if (s.state === "pending") return el("span", t("mine.shot-pending"), "state");
    if (s.state === "rejected") return el("span", t("mine.shot-rejected"), "state warn");
    return el("span", t("mine.shot-live"), "state ok");
  };

  /** One screenshot with its state, caption, order and delete buttons. */
  const shotItem = (s, live) => {
    const li = el("li");
    const img = el("img");
    img.src = s.url;
    img.alt = s.caption;
    img.loading = "lazy";
    img.width = s.width;
    img.height = s.height;
    const head = el("div", "", "own-shot-head");
    head.append(shotState(s), el("span", `${s.width}×${s.height} · ${mb(s.size)}`, "fine"));
    li.append(img, head);
    if (s.state === "rejected" && s.note) li.append(el("p", t("mine.shot-note", { note: s.note }), "own-note"));
    const caption = el("form", "", "own-caption");
    const input = el("input");
    input.value = s.caption;
    input.maxLength = 140;
    input.placeholder = t("mine.caption");
    input.setAttribute("aria-label", t("mine.caption"));
    const ok = el("button", t("account.save"), "mini");
    ok.type = "submit";
    caption.append(input, ok);
    caption.addEventListener("submit", async (e) => {
      e.preventDefault();
      const r = await api.post(`shots/${s.id}/caption`, { caption: input.value });
      if (!r.ok) return fail(r);
      say("mine.saved");
      load();
    });
    const tools = el("div", "", "own-row");
    const move = async (by) => {
      const r = await api.post(`shots/${s.id}/move`, { by });
      if (!r.ok) return fail(r);
      load();
    };
    if (s.state !== "rejected") {
      const i = live.indexOf(s);
      const earlier = button("mine.earlier", "mini", () => move(-1));
      const later = button("mine.later", "mini", () => move(1));
      earlier.disabled = i === 0;
      later.disabled = i === live.length - 1;
      tools.append(earlier, later);
    }
    tools.append(button("mine.shot-delete", "mini danger", async () => {
      if (!window.confirm(t("mine.shot-delete-confirm"))) return;
      const r = await api.post(`shots/${s.id}/delete`);
      if (!r.ok) return fail(r);
      load();
    }));
    li.append(caption, tools);
    return li;
  };

  /** The mod's screenshots and a form to add one. */
  const shotsBox = (m) => {
    const box = el("div", "", "own-shots");
    box.append(el("h4", t("mine.shots")));
    const rules = t("mine.shots-rules", { size: mb(data.limits.max_shot), count: data.limits.max_shots });
    box.append(el("p", data.shots_reviewed ? `${rules} ${t("mine.shots-review")}` : rules, "fine"));
    const live = m.shots.filter((s) => s.state !== "rejected");
    const list = el("ul", "", "own-shot-list");
    for (const s of m.shots) list.append(shotItem(s, live));
    const form = el("form", "", "own-row");
    const file = el("input");
    file.type = "file";
    file.accept = "image/png,image/jpeg";
    file.required = true;
    file.setAttribute("aria-label", t("mine.shots-add"));
    const send = el("button", t("mine.shots-add"), "mini ok");
    send.type = "submit";
    send.disabled = live.length >= data.limits.max_shots;
    form.append(file, send);
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const picture = file.files[0];
      if (!picture) return;
      if (picture.size > data.limits.max_shot) return say("account.err-shot-too-large", "err", { size: mb(data.limits.max_shot) });
      send.disabled = true;
      issues = [];
      showIssues();
      const r = await api.upload(`shots/upload?mod=${encodeURIComponent(m.id)}`, picture, picture.type || "application/octet-stream");
      if (!r.ok) {
        send.disabled = false;
        return fail(r, "account.err-image");
      }
      say(`mine.shot-uploaded-${r.data.state}`);
      load();
    });
    box.append(list, form);
    return box;
  };

  /** Page text and screenshots, folded away until opened. */
  const pageBox = (m) => {
    const box = el("details", "", "own-page");
    box.open = opened.has(m.id);
    box.addEventListener("toggle", () => (box.open ? opened.add(m.id) : opened.delete(m.id)));
    box.append(el("summary", t("mine.page", { n: m.shots.length })), pageForm(m), shotsBox(m));
    return box;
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
      view.href = `mod.html?id=${encodeURIComponent(m.id)}`;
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
    box.append(metaForm(m), pageBox(m), versionsTable(m));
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
