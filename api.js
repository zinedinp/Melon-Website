// Talks to the portal API next to the site (api/); shows the logged-in name in the nav.
(() => {
  const NAME = "melon-account";
  const store = (fn) => { try { return fn(localStorage); } catch { return null; } };

  /** A request; resolves to { ok, status, data } and never throws for HTTP errors. */
  const send = async (path, init) => {
    try {
      const res = await fetch(`api/${path}`, { credentials: "same-origin", ...init });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) remember(null);
      // Too large for nginx or the portal: neither answers with JSON then.
      if (res.status === 413) data.error = "too-large";
      return { ok: res.ok, status: res.status, data };
    } catch {
      return { ok: false, status: 0, data: { error: "offline" } };
    }
  };

  /** JSON request: GET without a body, POST with one. */
  const call = (path, body) =>
    body === undefined
      ? send(path, { method: "GET" })
      : send(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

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
    /** Sends a file as the raw request body, e.g. a mod zip or a screenshot. */
    upload: (path, file, type = "application/zip") => send(path, { method: "POST", headers: { "Content-Type": type }, body: file }),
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
