// Account page: log in, register, confirm the address, reset and change the password.
(() => {
  const api = window.MelonApi;
  const t = (key, values) => window.MelonText(key, values);
  // Mail links carry their one-time token after "#", so it never reaches the server log.
  const link = new URLSearchParams(location.hash.slice(1));
  const $ = (sel) => document.querySelector(sel);
  const box = $(".auth-msg");
  let user = null;
  let message = null;

  /** Shows one view; the tabs only for login and register. */
  const show = (view) => {
    for (const el of document.querySelectorAll("[data-view-of]")) el.hidden = el.dataset.viewOf !== view;
    $(".auth-tabs").hidden = !["login", "register"].includes(view);
    for (const tab of document.querySelectorAll(".auth-tabs [data-view]")) {
      tab.setAttribute("aria-selected", String(tab.dataset.view === view));
    }
  };

  /** A status line above the form; kept as a key so a language switch translates it. */
  const say = (key, kind = "ok") => {
    message = key && { key, kind };
    box.hidden = !key;
    if (!key) return;
    box.className = `auth-msg ${kind}`;
    box.textContent = t(key);
  };
  const fail = (r) => say(`account.err-${r.data?.error || "internal"}`, "err");

  /** Strips the one-time token from the address bar, so it does not land in history or screenshots. */
  const forget = () => history.replaceState(null, "", location.pathname + location.search);

  const profile = (me) => {
    user = me;
    $("[data-me=name]").textContent = me.name;
    $("[data-me=role]").textContent = t(me.superuser ? "account.superuser" : `account.role-${me.role}`);
    $("[data-me=email]").textContent = me.email;
    $("[data-admin]").hidden = me.perms.length === 0;
    show("me");
  };

  const busy = async (form, work) => {
    const button = form.querySelector("[type=submit]");
    button.disabled = true;
    try { await work(); } finally { button.disabled = false; }
  };

  const same = (form) => form.password.value === form.repeat.value;

  const handlers = {
    async login(form) {
      const r = await api.post("login", { email: form.email.value, password: form.password.value });
      if (!r.ok) return fail(r);
      form.reset();
      api.remember(r.data.name);
      say(null);
      profile(r.data);
    },
    async register(form) {
      if (!same(form)) return say("account.err-repeat", "err");
      const r = await api.post("register", {
        name: form.name.value, email: form.email.value, password: form.password.value, lang: window.MelonText.lang(),
      });
      if (!r.ok) return fail(r);
      form.reset();
      show("login");
      say("account.registered");
    },
    async forgot(form) {
      const r = await api.post("forgot", { email: form.email.value });
      if (!r.ok) return fail(r);
      form.reset();
      say("account.link-sent");
    },
    async resend(form) {
      const r = await api.post("resend", { email: form.email.value });
      if (!r.ok) return fail(r);
      form.reset();
      say("account.link-sent");
    },
    async reset(form) {
      if (!same(form)) return say("account.err-repeat", "err");
      const r = await api.post("reset", { token: link.get("reset"), password: form.password.value });
      if (!r.ok) return fail(r);
      form.reset();
      show("login");
      say("account.reset-done");
    },
    async delete(form) {
      if (!window.confirm(t("account.delete-confirm"))) return;
      const r = await api.post("delete", { password: form.password.value });
      if (!r.ok) return fail(r);
      form.reset();
      api.remember(null);
      user = null;
      show("login");
      say("account.deleted");
    },
    async password(form) {
      if (!same(form)) return say("account.err-repeat", "err");
      const r = await api.post("password", { current: form.current.value, password: form.password.value });
      if (!r.ok) return fail(r);
      form.reset();
      say("account.password-done");
    },
  };

  for (const form of document.querySelectorAll("form[data-form]")) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      busy(form, () => handlers[form.dataset.form](form));
    });
  }
  for (const tab of document.querySelectorAll("[data-view]")) {
    tab.addEventListener("click", () => { say(null); show(tab.dataset.view); });
  }
  for (const a of document.querySelectorAll("[data-go]")) {
    a.addEventListener("click", (e) => { e.preventDefault(); say(null); show(a.dataset.go); });
  }
  $("[data-logout]").addEventListener("click", async () => {
    await api.post("logout");
    api.remember(null);
    user = null;
    show("login");
    say("account.logged-out");
  });
  document.addEventListener("melon:lang", () => {
    if (message) say(message.key, message.kind);
    if (user) profile(user);
  });

  const start = async () => {
    if (link.has("verify")) {
      show("verify");
      const r = await api.post("verify", { token: link.get("verify") });
      forget();
      show("login");
      return r.ok ? say("account.verified") : fail(r);
    }
    if (link.has("reset")) {
      show("reset");
      // The token stays in `link` for the form; the address bar loses it.
      forget();
      return;
    }
    const me = await api.me();
    if (me) return profile(me);
    show(location.hash === "#register" ? "register" : "login");
  };
  start();
})();
