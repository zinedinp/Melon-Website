// Talks to the portal API next to the site (api/); shows the logged-in name in the nav.
(() => {
  const NAME = "melon-account";
  const store = (fn) => { try { return fn(localStorage); } catch { return null; } };

  /** JSON request; resolves to { ok, status, data } and never throws for HTTP errors. */
  const call = async (path, body, method = body === undefined ? "GET" : "POST") => {
    try {
      const res = await fetch(`api/${path}`, {
        method,
        credentials: "same-origin",
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) remember(null);
      return { ok: res.ok, status: res.status, data };
    } catch {
      return { ok: false, status: 0, data: { error: "offline" } };
    }
  };

  /** Remembers the logged-in name for the nav; the session itself lives in an HttpOnly cookie. */
  const remember = (name) => {
    store((s) => (name ? s.setItem(NAME, name) : s.removeItem(NAME)));
    nav();
  };

  const nav = () => {
    const name = store((s) => s.getItem(NAME));
    for (const a of document.querySelectorAll("a[data-account]")) {
      if (name) {
        a.removeAttribute("data-i18n");
        a.textContent = name;
      } else {
        a.dataset.i18n = "common.account";
        a.textContent = window.MelonText ? window.MelonText("common.account") : "";
      }
    }
  };

  window.MelonApi = {
    get: (path) => call(path),
    post: (path, body = {}) => call(path, body),
    remember,
    /** The account behind the session, or null. */
    me: async () => {
      const r = await call("me");
      if (r.ok) remember(r.data.name);
      return r.ok ? r.data : null;
    },
  };

  nav();
  document.addEventListener("melon:lang", nav);
})();
