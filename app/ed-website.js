/* ETS Community Map: ed-website.js. The Website panel: a simple website for the group, with the map embedded in it.
   Everything here is kept in data/website.json (an event or interior folder gets its own copy the first time it's
   changed, like any other file) and is published with the map. website.html only reads it; nothing there is edited.

   website.json:
     timeZone   the group's time zone, for "Open now"            look     { theme, primary, accent, bg, banner }
     text       every phrase on the page, by name                 hours    [{ day, closed, open, close }] Monday first
     closures   [{ date, note }] one-off closed days (hidden once the date passes)
     events     [{ id, title, date, time, where, text, badge }] (past events hide themselves)
     sites      [{ id, name, when, text, address }]               sections { events, sites, support } on or off
     map        { show, tall, exhibits (a category code), tours, url (blank = this site's own map) }
     link       { label, url } an extra button in the Support section
   The exhibit cards and tours aren't typed here: they come from the map (one category of places, and the tours). */
(function () {
  "use strict";
  const ED = window.ETSEditor, { esc, ui, h } = ED;
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const THEMES = [["brick", "Brick", "#6e2a1f", "#c9973f", "#f5efe4"], ["canal", "Canal", "#1f4e5f", "#d9a441", "#f2f0ea"], ["archive", "Archive", "#3a3a32", "#b8863b", "#f3eee3"], ["meadow", "Meadow", "#3d5f2f", "#d98a3a", "#f3f2e8"]];
  const ZONES = [["America/New_York", "Eastern"], ["America/Chicago", "Central"], ["America/Denver", "Mountain"], ["America/Phoenix", "Arizona"], ["America/Los_Angeles", "Pacific"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawaii"]];

  const W = () => ED.data.website || {};
  const has = () => !!(W().text);
  // one change to website.json (one Undo step)
  const edit = (fn, label) => ED.change("website.json", f => { if (!f.data || typeof f.data !== "object") f.data = {}; fn(f.data); }, label);
  const setPath = (path, value, label) => edit(d => { const keys = path.split("."); let o = d; keys.slice(0, -1).forEach(k => { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; }); o[keys[keys.length - 1]] = value; }, label);
  const T = k => (W().text || {})[k] || "";
  const flag = (obj, k, d) => obj && obj[k] != null ? !!obj[k] : d;
  const newId = (p, list) => { const used = new Set((list || []).map(x => x.id)); for (let n = 1; ; n++) { const id = p + "-" + String(n).padStart(3, "0"); if (!used.has(id)) return id; } };
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };

  function starter() {
    const place = ED.site("PLACE") || "Our Place";
    return {
      version: 1, timeZone: "America/New_York", look: { theme: "brick", primary: "", accent: "", bg: "", banner: "" },
      text: {
        brand: place, brandSub: "", heroEyebrow: "Welcome", heroTitle: "Welcome to " + place + ".", heroSub: "Plan your visit, see what's coming up, and explore the map.",
        visitTitle: "Plan your visit", admission: "", hoursNote: "", ctaMap: "Explore the map", ctaEx: "See the exhibits",
        address: "", phone: "", email: "", mail: "",
        mapEyebrow: "Explore", mapTitle: "Find your way around", mapSub: "Tap anything on the map to learn more.", navMap: "Map",
        toursTitle: "Walk it your way", toursSub: "Pick a tour and the map leads the way.",
        exEyebrow: "Exhibits", exTitle: "What you'll see", exSub: "",
        eventsTitle: "Coming up", eventsSub: "",
        sitesEyebrow: "Our places", sitesTitle: "Places we care for", sitesSub: "",
        supEyebrow: "Support us", supTitle: "Help keep it going", c1h: "Become a member", c1p: "", c2h: "Donate", c2p: "", c3h: "Volunteer", c3p: "",
        contactTitle: "Get in touch", contactBody: "", footer: "© " + place
      },
      hours: DAYS.map(d => ({ day: d, closed: d === "Monday" || d === "Sunday", open: "10:00", close: "16:00" })),
      closures: [], events: [], sites: [],
      sections: { events: true, sites: false, support: true },
      map: { show: true, tall: false, exhibits: ED.data.cats.has("EXHIBIT") ? "EXHIBIT" : "", tours: true, url: "" },
      link: { label: "", url: "" }
    };
  }

  /* ---------- the live preview, shown where the map usually is ---------- */
  let phone = false;
  function previewUrl() {
    const u = new URL("website.html", location.href);
    u.searchParams.set("draft", "1");
    if (ED.SAMPLE) u.searchParams.set("sample", ED.SAMPLE);
    if (ED.EVENT) u.searchParams.set("event", ED.EVENT);
    return u.toString();
  }
  function showPreview() {
    const wrap = document.querySelector(".ed-mapwrap"); if (!wrap) return;
    let box = document.getElementById("edWebPrev");
    if (!box) {
      box = h("div", "ed-webprev"); box.id = "edWebPrev";
      box.innerHTML = '<div class="ed-webprev-bar"><b>Website Preview</b><span>Updates as you edit. Visitors see it after you publish.</span><span class="ed-grow"></span>' +
        '<button type="button" class="ed-btn ed-small" data-size="1"></button><button type="button" class="ed-btn ed-small" data-open="1">Open in New Tab</button></div><div class="ed-webprev-stage"><iframe title="Website preview"></iframe></div>';
      box.querySelector("[data-open]").addEventListener("click", ED.preview);
      box.querySelector("[data-size]").addEventListener("click", () => { phone = !phone; sizeBtn(box); });
      wrap.appendChild(box);
    }
    sizeBtn(box);
    const f = box.querySelector("iframe"); if (f.getAttribute("src") !== previewUrl()) f.src = previewUrl();
    box.hidden = false;
  }
  function sizeBtn(box) { box.classList.toggle("phone", phone); box.querySelector("[data-size]").textContent = phone ? "Computer Size" : "Phone Size"; }
  function hidePreview() { const box = document.getElementById("edWebPrev"); if (box) box.hidden = true; }
  // a change made here reaches the preview through the browser's storage; a photo upload doesn't, so nudge it
  function nudge() { const f = document.querySelector("#edWebPrev iframe"); try { if (f && f.contentWindow && f.contentWindow.ETSWebsiteRefresh) f.contentWindow.ETSWebsiteRefresh(); } catch (e) { /* fine */ } }

  /* ---------- the panel ---------- */
  ED.panel("website", {
    title: "Website",
    onShow: showPreview,
    onHide: () => { hidePreview(); ED.closeInspector(); },
    render(side) {
      ui.head(side, "Website", "A simple website with your map in it: hours, events and how to reach you. It's published along with the map.");
      if (!has()) {
        side.appendChild(h("div", "ed-teach", '<div><b>No website yet</b><p>Start one and fill in your hours and contact details. The exhibit cards and tours come straight from the map, so you never type them twice.</p></div>'));
        ui.buttons(side, [{ text: "Start a Website", primary: true, onClick: () => { edit(d => Object.assign(d, starter()), "start the website"); ED.rerender(); } }, { text: "Load a Website File…", onClick: loadFile }]);
        return;
      }
      hoursSection(side); eventsSection(side); topSection(side); contactSection(side); mapSection(side); sitesSection(side); supportSection(side); lookSection(side); fileSection(side);
    }
  });

  function hoursSection(side) {
    const b = ui.section(side, "Hours and Closed Days");
    ui.note(b, "“Open now” and today's hours on the website work these out by themselves.");
    const grid = h("div", "ed-hours");
    const hrs = DAYS.map(d => (W().hours || []).find(x => x.day === d) || { day: d, closed: true, open: "10:00", close: "16:00" });
    hrs.forEach(r => {
      const row = h("div", "ed-hrow" + (r.closed ? " shut" : ""));
      row.innerHTML = "<b>" + r.day.slice(0, 3) + '</b><input type="time" class="ed-input" data-k="open" value="' + esc(r.open) + '" aria-label="' + r.day + ' opens"' + (r.closed ? " disabled" : "") + '><span>to</span><input type="time" class="ed-input" data-k="close" value="' + esc(r.close) + '" aria-label="' + r.day + ' closes"' + (r.closed ? " disabled" : "") + '><label><input type="checkbox" data-k="closed"' + (r.closed ? " checked" : "") + "> Closed</label>";
      row.querySelectorAll("[data-k]").forEach(inp => inp.addEventListener("change", () => {
        const k = inp.dataset.k, v = k === "closed" ? inp.checked : inp.value;
        edit(d => { d.hours = DAYS.map(x => (d.hours || []).find(y => y.day === x) || { day: x, closed: true, open: "10:00", close: "16:00" }); d.hours.find(y => y.day === r.day)[k] = v; }, r.day + " hours");
        if (k === "closed") ED.rerender();
      }));
      grid.appendChild(row);
    });
    b.appendChild(grid);
    ui.select(b, "Time Zone", W().timeZone || "America/New_York", ZONES, v => setPath("timeZone", v, "time zone"));
    ui.text(b, "Admission", T("admission"), v => setPath("text.admission", v, "admission"), "A short badge on the hours card, like Free or $5 adults.");
    ui.text(b, "Note Under the Hours", T("hoursNote"), v => setPath("text.hoursNote", v, "hours note"), "", { multi: true, rows: 2 });
    b.appendChild(h("div", "ed-label ed-sub", "Closed Days"));
    const list = (W().closures || []);
    if (!list.length) ui.note(b, "None. Add one for a holiday or a snow day; it disappears after the date passes.");
    list.forEach((c, i) => {
      const row = h("div", "ed-closure");
      row.innerHTML = '<input type="date" class="ed-input" value="' + esc(c.date) + '" aria-label="Closed on"><input class="ed-input" placeholder="Why (optional)" value="' + esc(c.note) + '" aria-label="Reason"><button type="button" class="ed-btn ed-small ed-danger" aria-label="Remove">✕</button>';
      const [dt, nt] = row.querySelectorAll("input");
      dt.addEventListener("change", () => edit(d => { d.closures[i].date = dt.value; }, "closed day"));
      nt.addEventListener("change", () => edit(d => { d.closures[i].note = nt.value; }, "closed day"));
      row.querySelector("button").addEventListener("click", () => { edit(d => { d.closures.splice(i, 1); }, "remove a closed day"); ED.rerender(); });
      b.appendChild(row);
    });
    ui.buttons(b, [{ text: "+ Add a Closed Day", onClick: () => { edit(d => { (d.closures = d.closures || []).push({ date: today(), note: "" }); }, "add a closed day"); ED.rerender(); } }]);
  }

  /* events and historic sites: a list here, the details in the right-hand column */
  let sel = null;          // { list: "events" | "sites", id }
  function listSection(side, key, title, opts) {
    const b = ui.section(side, title, { badge: String((W()[key] || []).length) });
    if (opts.toggle) ui.toggle(b, opts.toggle, flag(W().sections, key, opts.def), v => setPath("sections." + key, v, title));
    const t = today();
    const rows = (W()[key] || []).slice().sort(opts.sort || (() => 0)).map(x => ({ id: x.id, title: x[opts.name] || "(no name)", sub: opts.sub(x), badge: key === "events" && x.date && x.date < t ? "Past" : "", on: sel && sel.list === key && sel.id === x.id, color: key === "events" ? "var(--accent)" : "#9AA5AD" }));
    ui.list(b, rows, { empty: opts.empty, onPick: id => pick(key, id) });
    ui.buttons(b, [{ text: "+ " + opts.add, onClick: () => { const id = newId(key === "events" ? "EV" : "SITE", W()[key]); edit(d => { (d[key] = d[key] || []).push(opts.blank(id)); }, opts.add.toLowerCase()); pick(key, id); } }]);
    return b;
  }
  function eventsSection(side) {
    const b = listSection(side, "events", "Events", {
      name: "title", toggle: "Show the Events Section", def: true, add: "Add Event", empty: "No events yet. Only the next three show on the home page.",
      sort: (a, b) => String(a.date || "9").localeCompare(String(b.date || "9")),
      sub: x => [x.date ? new Date(x.date + "T12:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "No date", x.time].filter(Boolean).join(" · "),
      blank: id => ({ id, title: "New Event", date: today(), time: "", where: "", text: "", badge: "" })
    });
    ui.text(b, "Section Heading", T("eventsTitle"), v => setPath("text.eventsTitle", v, "events heading"));
    ui.text(b, "Section Note", T("eventsSub"), v => setPath("text.eventsSub", v, "events note"));
  }
  function sitesSection(side) {
    const b = listSection(side, "sites", "Historic Sites", {
      name: "name", toggle: "Show the Historic Sites Section", def: false, add: "Add a Site", empty: "No sites yet. Use this for other buildings your group cares for.",
      sub: x => x.when || x.address || "", blank: id => ({ id, name: "New Site", when: "", text: "", address: "" })
    });
    words(b, [["sitesEyebrow", "Small Label"], ["sitesTitle", "Section Heading"], ["sitesSub", "Section Note"]]);
  }
  function pick(list, id) {
    sel = { list, id }; ED.rerender();
    ED.inspect(box => {
      const arr = W()[list] || [], i = arr.findIndex(x => x.id === id), x = arr[i];
      if (!x) { ED.closeInspector(); return; }
      const set = (k, label) => v => { edit(d => { const y = d[list].find(z => z.id === id); if (y) y[k] = v; }, label); ED.rerender(); };
      ui.head(box, list === "events" ? "Event" : "Historic Site");
      if (list === "events") {
        ui.text(box, "Title", x.title, set("title", "event title"));
        ui.text(box, "Date", x.date, set("date", "event date"), "It hides itself the day after.", { type: "date" });
        ui.text(box, "Time", x.time, set("time", "event time"), "Optional, written the way visitors should read it, like 1 – 3 PM.");
        ui.text(box, "Where", x.where, set("where", "event place"));
        ui.text(box, "Description", x.text, set("text", "event description"), "", { multi: true });
        ui.text(box, "Badge", x.badge, set("badge", "event badge"), "Optional, like Free or Members Only.");
      } else {
        ui.text(box, "Name", x.name, set("name", "site name"));
        ui.text(box, "When It's Open", x.when, set("when", "site hours"));
        ui.text(box, "Description", x.text, set("text", "site description"), "", { multi: true });
        ui.text(box, "Address", x.address, set("address", "site address"));
      }
      ui.buttons(box, [
        { text: "Done", primary: true, onClick: () => { sel = null; ED.closeInspector(); ED.rerender(); } },
        { text: "Duplicate", onClick: () => { const nid = newId(list === "events" ? "EV" : "SITE", arr); edit(d => { const c = JSON.parse(JSON.stringify(d[list][i])); c.id = nid; if (c.title) c.title += " (copy)"; if (c.name) c.name += " (copy)"; d[list].splice(i + 1, 0, c); }, "duplicate"); pick(list, nid); } },
        { text: "Delete", danger: true, onClick: () => ED.confirm("Delete This?", "It comes off the website when you publish. Undo brings it back.", "Delete", () => { edit(d => { d[list] = d[list].filter(z => z.id !== id); }, "delete"); sel = null; ED.closeInspector(); ED.rerender(); }) }
      ]);
    });
  }

  function words(b, list) { list.forEach(([k, label, help, multi]) => ui.text(b, label, T(k), v => setPath("text." + k, v, label.toLowerCase()), help || "", multi ? { multi: true, rows: 3 } : undefined)); }
  function topSection(side) {
    const b = ui.section(side, "Top of the Page", { open: false });
    words(b, [["brand", "Name"], ["brandSub", "Under the Name", "Small text under the name, like the group that runs it."], ["heroEyebrow", "Small Label Above the Headline"], ["heroTitle", "Headline", "", true], ["heroSub", "Under the Headline", "", true], ["visitTitle", "Hours Card Title"], ["ctaMap", "Map Button"], ["ctaEx", "Exhibits Button"]]);
  }
  function contactSection(side) {
    const b = ui.section(side, "Contact", { open: false });
    words(b, [["address", "Address", "Used for the Directions button too.", true], ["phone", "Phone"], ["email", "Email"], ["mail", "Mailing Address", "Only if it's different, like a P.O. box."], ["contactTitle", "Contact Heading"], ["contactBody", "Contact Note", "", true], ["footer", "Bottom of the Page"]]);
  }
  function mapSection(side) {
    const b = ui.section(side, "The Map on the Website", { open: false });
    const M = W().map || {};
    ui.toggle(b, "Show the Map", flag(M, "show", true), v => setPath("map.show", v, "show the map"));
    ui.toggle(b, "Make the Map Taller", !!M.tall, v => setPath("map.tall", v, "taller map"));
    const cats = [["", "None (no exhibit cards)"]].concat([...ED.data.cats.values()].map(c => [c.CODE, (c.LABEL || c.CODE) + " (" + ED.data.items.filter(i => i.CATEGORY === c.CODE).length + ")"]));
    if (M.exhibits && !ED.data.cats.has(M.exhibits)) cats.push([M.exhibits, M.exhibits + " (not on this map)"]);
    ui.select(b, "Exhibit Cards Come From", M.exhibits || "", cats, v => setPath("map.exhibits", v, "exhibit cards"), "Every place in this category becomes a card with its short description and first photo, and a See It on the Map button.");
    ui.toggle(b, "Show the Map's Tours", flag(M, "tours", true), v => setPath("map.tours", v, "tours section"), "Each tour gets a Start This Tour button.");
    words(b, [["navMap", "Menu Word for the Map"], ["mapEyebrow", "Map: Small Label"], ["mapTitle", "Map: Heading"], ["mapSub", "Map: Note", "", true], ["exEyebrow", "Exhibits: Small Label"], ["exTitle", "Exhibits: Heading"], ["exSub", "Exhibits: Note", "", true], ["toursTitle", "Tours: Heading"], ["toursSub", "Tours: Note", "", true]]);
    ui.text(b, "Use a Different Map", M.url || "", v => setPath("map.url", v.trim(), "map address"), "Leave blank to use this site's own map" + (ED.EVENT ? " (this folder)" : "") + ". Exhibit cards and tours always come from this site's map.", { placeholder: "https://…" });
  }
  function supportSection(side) {
    const b = ui.section(side, "Support", { open: false });
    ui.toggle(b, "Show the Support Section", flag(W().sections, "support", true), v => setPath("sections.support", v, "support section"));
    words(b, [["supEyebrow", "Small Label"], ["supTitle", "Heading"], ["c1h", "First Box: Title"], ["c1p", "First Box: Text", "", true], ["c2h", "Second Box: Title"], ["c2p", "Second Box: Text", "", true], ["c3h", "Third Box: Title"], ["c3p", "Third Box: Text", "", true]]);
    const L = W().link || {};
    ui.text(b, "Extra Button: Words", L.label || "", v => setPath("link.label", v, "button words"), "Like Watch Our Videos.");
    ui.text(b, "Extra Button: Link", L.url || "", v => setPath("link.url", v.trim(), "button link"), "Blank hides the button.", { placeholder: "https://…" });
  }
  function lookSection(side) {
    const b = ui.section(side, "Colors and Banner", { open: false });
    const L = W().look || {};
    const sw = h("div", "ed-webthemes");
    sw.innerHTML = THEMES.map(t => '<button type="button" class="ed-webtheme' + ((L.theme || "brick") === t[0] && !L.primary && !L.accent && !L.bg ? " on" : "") + '" data-t="' + t[0] + '"><span><i style="background:' + t[2] + '"></i><i style="background:' + t[3] + '"></i><i style="background:' + t[4] + '"></i></span>' + t[1] + "</button>").join("");
    sw.querySelectorAll("[data-t]").forEach(x => x.addEventListener("click", () => { edit(d => { d.look = Object.assign(d.look || {}, { theme: x.dataset.t, primary: "", accent: "", bg: "" }); }, "website colors"); ED.rerender(); }));
    b.appendChild(sw);
    const base = THEMES.find(t => t[0] === (L.theme || "brick")) || THEMES[0];
    ui.color(b, "Main Color", L.primary || base[2], v => { setPath("look.primary", v, "main color"); ED.rerender(); });
    ui.color(b, "Accent Color", L.accent || base[3], v => { setPath("look.accent", v, "accent color"); ED.rerender(); });
    ui.color(b, "Background", L.bg || base[4], v => { setPath("look.bg", v, "background color"); ED.rerender(); });
    if (L.banner) {
      const name = L.banner.split("/").pop(), src = ED.mediaSrc(name, ED.BASE + L.banner.slice(0, L.banner.length - name.length));
      b.appendChild(h("div", "ed-webbanner", '<img alt="The banner photo" src="' + esc(src) + '">'));
      ui.buttons(b, [{ text: "Remove the Banner Photo", onClick: () => { setPath("look.banner", "", "banner photo"); ED.rerender(); } }]);
    }
    ui.file(b, L.banner ? "Replace the Banner Photo" : "Add a Banner Photo", "image/*", async files => {
      try {
        const out = await ED.shrinkPhoto(files[0], 1800, 0);
        const name = ED.fileName("website-banner", out.ext), path = ED.mediaDir() + name;
        ED.addPending(path, out.main);
        setPath("look.banner", path.slice(ED.BASE.length), "banner photo");
        ED.rerender(); setTimeout(nudge, 50);
      } catch (e) { ED.toast(e.message); }
    }, "A wide photo works best. Without one, the banner is a drawing in your colors.");
  }
  function fileSection(side) {
    const b = ui.section(side, "Back Up or Load", { open: false });
    ui.buttons(b, [
      { text: "Download website.json", onClick: () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(W(), null, 2) + "\n"], { type: "application/json" })); a.download = "website.json"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } },
      { text: "Load a Website File…", onClick: loadFile }
    ]);
  }
  function loadFile() {
    const inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/json,.json";
    inp.addEventListener("change", async () => {
      const f = inp.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (!data || typeof data !== "object" || !data.text) throw new Error("That file isn't a website file.");
        edit(d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, data); }, "load a website file");
        ED.rerender(); ED.toast("Loaded. Publish to put it on the website.");
      } catch (e) { ED.toast(e.message || "That file couldn't be read."); }
    });
    inp.click();
  }
})();
