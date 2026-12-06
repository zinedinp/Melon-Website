// A small, safe Markdown subset for mod pages: headings, paragraphs, lists, quotes, code,
// rules, **bold**, *italic*, `code` and [links](https://...). Raw HTML is never passed through;
// links go to http(s) only.
(() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  /** Inline formatting of one escaped run; code spans and links are kept apart first. */
  const inline = (raw) => {
    const kept = [];
    const keep = (html) => `\u0000${kept.push(html) - 1}\u0000`;
    let s = raw.replace(/\0/g, "");
    s = s.replace(/`([^`]+)`/g, (_, code) => keep(`<code>${esc(code)}</code>`));
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, text, url) =>
      keep(`<a href="${esc(url)}" rel="nofollow noopener ugc" target="_blank">${esc(text)}</a>`));
    s = esc(s);
    s = s.replace(/\*\*(?=\S)([^*]*\S)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/(^|[^\w*])\*(?=\S)([^*]*\S)\*(?![\w*])/g, "$1<em>$2</em>");
    s = s.replace(/(^|[^\w])_(?=\S)([^_]*\S)_(?!\w)/g, "$1<em>$2</em>");
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => kept[Number(i)]);
  };

  /** `src` as HTML; `#` becomes `<h3>` so a page's own headings stay above it. */
  const render = (src) => {
    const lines = String(src || "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    let para = [];
    let quote = [];
    let list = null;
    const flush = () => {
      if (para.length) out.push(`<p>${inline(para.join(" "))}</p>`);
      if (quote.length) out.push(`<blockquote><p>${inline(quote.join(" "))}</p></blockquote>`);
      if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`);
      para = [];
      quote = [];
      list = null;
    };
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        flush();
        const code = [];
        while (++i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i]);
        out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
        continue;
      }
      const heading = /^(#{1,3})\s+(.+?)\s*#*\s*$/.exec(line);
      if (heading) {
        flush();
        const level = heading[1].length + 2;
        out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
        continue;
      }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
        flush();
        out.push("<hr/>");
        continue;
      }
      const q = /^\s*>\s?(.*)$/.exec(line);
      if (q) {
        if (para.length || list) flush();
        quote.push(q[1]);
        continue;
      }
      const ul = /^\s*[-*+]\s+(.*)$/.exec(line);
      const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
      if (ul || ol) {
        const tag = ul ? "ul" : "ol";
        if (para.length || quote.length || (list && list.tag !== tag)) flush();
        list ||= { tag, items: [] };
        list.items.push((ul || ol)[1]);
        continue;
      }
      if (!line.trim()) {
        flush();
        continue;
      }
      // An indented line continues the list item above it.
      if (list && /^\s{2,}/.test(line)) {
        list.items[list.items.length - 1] += ` ${line.trim()}`;
        continue;
      }
      if (list || quote.length) flush();
      para.push(line.trim());
    }
    flush();
    return out.join("\n");
  };

  window.MelonMarkdown = render;
})();
