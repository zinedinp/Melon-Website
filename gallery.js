// Gallery pictures. A new one: save it as img/gallery/<img>.webp (1920x1080) and
// img/gallery/<img>-s.webp (800x450), then add an entry below. Only `img` and `title`
// are needed; each other field shows up in the legend when it is there. A field is
// either one text for all languages or { de: "...", en: "..." }.
// An HDR screenshot (`hdr: true`) also gets img/gallery/<img>-hdr.avif (1920x1080,
// 10-bit BT.2020 PQ): the viewer shows it on HDR screens, the WebP (tone-mapped) elsewhere.
window.MelonGallery = [
  {
    img: "sildur-autumn",
    hdr: true,
    title: { de: "Herbst im Gegenlicht", en: "Autumn against the sun" },
    text: {
      de: "Herbstlaub, Sonnenstrahlen durch die Kronen und Wolken über einem Berghang.",
      en: "Autumn leaves, sunbeams through the crowns and clouds above a mountainside.",
    },
    settings: {
      de: "3840×2160 HDR10 · Sichtweite 32 · Fabulous",
      en: "3840×2160 HDR10 · render distance 32 · Fabulous",
    },
    shader: "Sildur's Vibrant Shaders v2.02 Extreme",
    by: { de: "Screenshot im Spiel", en: "In-game screenshot" },
    comment: {
      de: "101 FPS auf einer Arc B580, in 4K mit HDR10 und Shaderpaket. Auf einem HDR-Bildschirm zeigt die Großansicht das HDR-Bild.",
      en: "101 FPS on an Arc B580, in 4K with HDR10 and a shader pack. On an HDR screen the large view shows the HDR picture.",
    },
  },
  {
    img: "river-flight",
    title: { de: "Flug über den Fluss", en: "Flight over the river" },
    text: {
      de: "Ein Fluss schneidet sich durch Wälder und Hügel, dahinter ein einzelner Berg.",
      en: "A river cuts through forests and hills, a lone mountain behind it.",
    },
    settings: { de: "3840×2160 · Sichtweite 32 · Fabulous", en: "3840×2160 · render distance 32 · Fabulous" },
    shader: { de: "Keiner", en: "None" },
    by: { de: "MelonMC-Benchmark, Phase „fly“", en: "MelonMC benchmark, phase \"fly\"" },
    comment: {
      de: "Rund 2.600 Chunk-Sektionen im Bild, im Schnitt 980 FPS auf einer Arc B580.",
      en: "About 2,600 chunk sections in view, 980 FPS on average on an Arc B580.",
    },
  },
  {
    img: "river-rise",
    title: { de: "Aufstieg am Fluss", en: "Rising over the river" },
    text: {
      de: "Beim Aufsteigen weitet sich der Blick über Sandbänke bis zum Horizont.",
      en: "Rising up, the view opens over sandbanks to the horizon.",
    },
    settings: { de: "3840×2160 · Sichtweite 32 · Fabulous", en: "3840×2160 · render distance 32 · Fabulous" },
    shader: { de: "Keiner", en: "None" },
    by: { de: "MelonMC-Benchmark, Phase „rise“", en: "MelonMC benchmark, phase \"rise\"" },
    comment: {
      de: "Die schwerste Phase des Benchmarks: rund 2.800 Sektionen, trotzdem 860 FPS im Schnitt.",
      en: "The benchmark's heaviest phase: about 2,800 sections, still 860 FPS on average.",
    },
  },
  {
    img: "mountains",
    title: { de: "Berge am Horizont", en: "Mountains on the horizon" },
    text: {
      de: "Bei Sichtweite 32 reicht der Blick gut 500 Blöcke weit.",
      en: "At render distance 32 the view reaches over 500 blocks.",
    },
    settings: { de: "3840×2160 · Sichtweite 32 · Fabulous", en: "3840×2160 · render distance 32 · Fabulous" },
    shader: { de: "Keiner", en: "None" },
    by: { de: "MelonMC-Benchmark, Phase „forest“", en: "MelonMC benchmark, phase \"forest\"" },
  },
  {
    img: "forest-river",
    title: { de: "Über den Baumwipfeln", en: "Above the treetops" },
    text: {
      de: "Laub, Birken und ein Bach, der sich durch den Wald zieht.",
      en: "Leaves, birches and a stream winding through the forest.",
    },
    settings: { de: "3840×2160 · Sichtweite 32 · Fabulous", en: "3840×2160 · render distance 32 · Fabulous" },
    shader: { de: "Keiner", en: "None" },
    by: { de: "MelonMC-Benchmark, Phase „forest“", en: "MelonMC benchmark, phase \"forest\"" },
    comment: {
      de: "Laub wird durchbrochen gezeichnet. Nach Blickrichtung sortiert spart MelonMC bis zu 35 % dieser Flächen.",
      en: "Leaves are drawn cut-out. Sorted by viewing direction, MelonMC saves up to 35 % of those faces.",
    },
  },
  {
    img: "far-hills",
    title: { de: "Weite Wälder", en: "Wide forests" },
    text: {
      de: "Wälder bis zum Horizont, Nebel und Himmel wie im Original.",
      en: "Forests to the horizon, fog and sky as in the original.",
    },
    settings: { de: "3840×2160 · Sichtweite 32 · Fabulous", en: "3840×2160 · render distance 32 · Fabulous" },
    shader: { de: "Keiner", en: "None" },
    by: { de: "MelonMC-Benchmark, Phase „rise“", en: "MelonMC benchmark, phase \"rise\"" },
  },
  {
    img: "rainy-crowd",
    title: { de: "Regen und Gedränge", en: "Rain and a crowd" },
    text: {
      de: "Schafe, Kühe, ein Schwein, Dorfbewohner, ein Skelett und ein Rüstungsständer im Regen.",
      en: "Sheep, cows, a pig, villagers, a skeleton and an armour stand in the rain.",
    },
    settings: { de: "3840×2160 · Sichtweite 32 · Fabulous", en: "3840×2160 · render distance 32 · Fabulous" },
    shader: { de: "Keiner", en: "None" },
    by: { de: "MelonMC-Benchmark, aktive Szene", en: "MelonMC benchmark, active scene" },
    comment: {
      de: "Die aktive Szene ruft Kreaturen herbei und lässt es regnen.",
      en: "The active scene summons creatures and makes it rain.",
    },
  },
];

// Turns the entries into cards before i18n.js runs: their texts become keys of each language.
{
  const langs = (window.MelonLang ||= {});
  const fields = ["title", "text", "settings", "shader", "by", "comment"];
  const grid = document.querySelector("#gallery");
  const dialog = document.querySelector("#viewer");
  const hdrScreen = window.matchMedia?.("(dynamic-range: high)").matches ?? false;

  const legend = (entry, key) => {
    const cap = document.createElement("figcaption");
    const title = document.createElement("h2");
    title.dataset.i18n = `${key}.title`;
    cap.append(title);
    if (entry.text) {
      const p = document.createElement("p");
      p.dataset.i18n = `${key}.text`;
      cap.append(p);
    }
    const dl = document.createElement("dl");
    for (const field of ["settings", "shader", "by", "comment"]) {
      if (!entry[field]) continue;
      const dt = document.createElement("dt");
      dt.dataset.i18n = `gallery.${field}`;
      const dd = document.createElement("dd");
      dd.dataset.i18n = `${key}.${field}`;
      dl.append(dt, dd);
    }
    if (dl.childElementCount) cap.append(dl);
    return cap;
  };

  (window.MelonGallery || []).forEach((entry, i) => {
    const key = `gallery.${i}`;
    for (const field of fields) {
      const value = entry[field];
      if (!value) continue;
      for (const lang of Object.keys(langs)) {
        langs[lang][`${key}.${field}`] = typeof value === "string" ? value : value[lang] ?? value.de ?? "";
      }
    }
    if (!grid) return;
    const figure = document.createElement("figure");
    figure.className = "shot-card";
    const open = document.createElement("button");
    open.type = "button";
    open.dataset.i18nAria = `${key}.title`;
    const img = document.createElement("img");
    img.src = `img/gallery/${entry.img}-s.webp`;
    img.width = 800;
    img.height = 450;
    img.loading = "lazy";
    img.alt = "";
    open.append(img);
    figure.append(open, legend(entry, key));
    open.addEventListener("click", () => {
      if (!dialog) return;
      const big = dialog.querySelector("img");
      big.src = entry.hdr && hdrScreen ? `img/gallery/${entry.img}-hdr.avif` : `img/gallery/${entry.img}.webp`;
      dialog.querySelector("figcaption")?.remove();
      dialog.querySelector("figure").append(legend(entry, key));
      // The new legend needs its texts: the language switch fills everything with data-i18n.
      document.dispatchEvent(new Event("melon:site"));
      dialog.showModal();
    });
    grid.append(figure);
  });

  dialog?.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest("[data-close]")) dialog.close();
  });
}
