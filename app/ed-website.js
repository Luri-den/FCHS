/* ETS Community Map: ed-website.js. The Website panel: a simple website for the group, with its maps behind Explore buttons.
   Everything here is kept in data/website.json and published with the map. website.html only reads it.
   The website belongs to the main map: an event or interior folder doesn't get its own.

   website.json:
     timeZone   for "Open now" when site.csv has no TIME_ZONE      look     { theme, primary, accent, bg, banner }
     text       every phrase on the page, by name                   hours    [{ day, closed, open, close }] Monday first
     closures   [{ date, note }] one-off closed days (hidden once the date passes)
     places     [{ id, name, when, text, address, photo, explore }]: the big picture and the cards under it.
                explore: "main" (the whole map), an event or interior folder name, or "" (a picture and card only)
     sections   { whatsOn, events, places, support } on or off
     map        { exhibitsFolder ("main" or a folder), exhibits (a category code), tours }
     link       { label, url } an extra button in the Support section
   Events aren't typed here: the website shows the map's Happenings (data/happenings.csv), with a What's On strip
   for what's on now or this week. The exhibit cards and tours come from a map too. */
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
  const mapHasSomething = () => ED.data.items.length > 0 || !!(ED.data.map && (ED.data.map.outline || ED.data.map.backdrop));
  // where Explore can go: the whole map, and every interior or event folder the map knows about
  function targets() {
    const folders = new Set((ED.interiorFolders ? ED.interiorFolders() : []).concat(ED.data.happenings.map(r => r.FOLDER).filter(Boolean)).map(s => String(s).toLowerCase()));
    (W().places || []).forEach(p => { if (p.explore && p.explore !== "main") folders.add(p.explore); });
    return [["", "No map (a picture and its card only)"], ["main", "The whole map" + (mapHasSomething() ? "" : " (empty so far)")]].concat([...folders].sort().map(f => [f, "Inside: " + f]));
  }

  // older website files: Historic Sites become places
  function upgrade(d) {
    if (!d.places && Array.isArray(d.sites)) d.places = d.sites.map(s => ({ id: s.id, name: s.name, when: s.when || "", text: s.text || "", address: s.address || "", photo: "", explore: "" }));
    delete d.sites;
    d.sections = d.sections || {}; if (d.sections.places == null) d.sections.places = d.sections.sites != null ? d.sections.sites : true; delete d.sections.sites;
    if (d.map) { if (!d.map.exhibitsFolder) d.map.exhibitsFolder = "main"; delete d.map.show; delete d.map.tall; delete d.map.url; }
    d.text = d.text || {}; if (d.text.exploreBtn == null) d.text.exploreBtn = "Explore"; if (d.text.whatsOn == null) d.text.whatsOn = "What's on";
    return d;
  }

  function starter() {
    const place = ED.site("PLACE") || "Our Place";
    return {
      version: 2, timeZone: "America/New_York", look: { theme: "brick", primary: "", accent: "", bg: "", banner: "" },
      text: {
        brand: place, brandSub: "", heroEyebrow: "Welcome", heroTitle: "Welcome to " + place + ".", heroSub: "Plan your visit, see what's coming up, and explore.",
        visitTitle: "Plan your visit", admission: "", hoursNote: "", ctaMap: "Explore", ctaEx: "See the exhibits",
        address: "", phone: "", email: "", mail: "",
        mapEyebrow: "Explore", mapTitle: "Take a look around", mapSub: "Pick a place, then press Explore to step inside.", navMap: "Explore", exploreBtn: "Explore",
        toursTitle: "Walk it your way", toursSub: "Pick a tour and the map leads the way.",
        exEyebrow: "Exhibits", exTitle: "What you'll see", exSub: "",
        whatsOn: "What's on", eventsTitle: "Coming up", eventsSub: "",
        supEyebrow: "Support us", supTitle: "Help keep it going", c1h: "Become a member", c1p: "", c2h: "Donate", c2p: "", c3h: "Volunteer", c3p: "",
        contactTitle: "Get in touch", contactBody: "", footer: "© " + place
      },
      hours: DAYS.map(d => ({ day: d, closed: d === "Monday" || d === "Sunday", open: "10:00", close: "16:00" })),
      closures: [],
      places: [{ id: "PL-001", name: place, when: "", text: "", address: "", photo: "", explore: mapHasSomething() ? "main" : "" }],
      sections: { whatsOn: true, events: true, places: true, support: true },
      map: { exhibitsFolder: "main", exhibits: ED.data.cats.has("EXHIBIT") ? "EXHIBIT" : "", tours: true },
      link: { label: "", url: "" }
    };
  }

  /* ---------- the live preview, shown where the map usually is ---------- */
  let phone = false;
  function previewUrl() {
    const u = new URL("website.html", location.href);
    u.searchParams.set("draft", "1");
    if (ED.SAMPLE) u.searchParams.set("sample", ED.SAMPLE);
    return u.toString();
  }
  function showPreview() {
    if (ED.EVENT) return;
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
      ui.head(side, "Website", "A simple website for your group: hours, events, how to reach you, and Explore buttons that open your maps. It's published along with the map.");
      if (ED.EVENT) {
        side.appendChild(h("div", "ed-teach", "<div><b>The website belongs to the main map</b><p>This folder's map can be opened from it: give a place on the website an Explore button that opens <b>" + esc(ED.EVENT) + "</b>.</p></div>"));
        ui.buttons(side, [{ text: "Open the Main Map's Website", primary: true, onClick: () => { location.href = "edit.html?" + new URLSearchParams(Object.assign(ED.SAMPLE ? { sample: ED.SAMPLE } : {}, { panel: "website" })).toString(); } }]);
        return;
      }
      if (!has()) {
        side.appendChild(h("div", "ed-teach", "<div><b>No website yet</b><p>Start one and fill in your hours and contact details. It doesn't need a map: add maps later and they get Explore buttons. Events come from Happenings, and exhibit cards and tours come straight from your maps, so nothing is typed twice.</p></div>"));
        ui.buttons(side, [{ text: "Start a Website", primary: true, onClick: () => { edit(d => Object.assign(d, starter()), "start the website"); ED.rerender(); } }, { text: "Load a Website File…", onClick: loadFile }]);
        return;
      }
      hoursSection(side); placesSection(side); eventsSection(side); topSection(side); contactSection(side); exhibitsSection(side); supportSection(side); lookSection(side); fileSection(side);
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
    if (!String(ED.site("TIME_ZONE") || "").trim()) ui.select(b, "Time Zone", W().timeZone || "America/New_York", ZONES, v => setPath("timeZone", v, "time zone"));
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

  /* places: the big picture and the cards under it. A list here, the details in the right-hand column */
  let selPlace = null;
  function placesSection(side) {
    const list = W().places || [];
    const b = ui.section(side, "Places to Explore", { badge: String(list.length) });
    ui.toggle(b, "Show the Places Section", flag(W().sections, "places", true), v => setPath("sections.places", v, "places section"));
    ui.note(b, "The first place shows in the big picture; the rest are cards under it that switch the picture. Give a place an Explore button to open the whole map or a building's inside view.");
    const name = t => (targets().find(x => x[0] === t) || [t, t])[1];
    ui.list(b, list.map((p, i) => ({ id: p.id, title: p.name || "(no name)", sub: (i === 0 ? "Shows first · " : "") + (p.explore ? "Explore: " + name(p.explore).replace(/^Inside: /, "inside ") : "Picture and card"), on: selPlace === p.id, color: p.explore ? "var(--accent)" : "#9AA5AD" })),
      { empty: "No places yet.", onPick: pickPlace });
    ui.buttons(b, [{ text: "+ Add a Place", onClick: () => { const id = newId("PL", list); edit(d => { (d.places = d.places || []).push({ id, name: "New Place", when: "", text: "", address: "", photo: "", explore: "" }); }, "add a place"); pickPlace(id); } }]);
    words(b, [["mapEyebrow", "Small Label"], ["mapTitle", "Section Heading"], ["mapSub", "Section Note", "", true], ["exploreBtn", "Explore Button Words"], ["navMap", "Menu Word"]]);
  }
  function pickPlace(id) {
    selPlace = id; ED.rerender();
    ED.inspect(box => {
      const arr = W().places || [], i = arr.findIndex(x => x.id === id), x = arr[i];
      if (!x) { ED.closeInspector(); return; }
      const set = (k, label) => v => { edit(d => { const y = d.places.find(z => z.id === id); if (y) y[k] = v; }, label); ED.rerender(); };
      ui.head(box, "Place");
      ui.text(box, "Name", x.name, set("name", "place name"));
      ui.select(box, "Explore Opens", x.explore || "", targets(), set("explore", "explore button"), x.explore === "main" && !mapHasSomething() ? "The map has nothing on it yet, so the website hides this button until it does." : "Inside views are interiors made in the Items panel (Inside This Place).");
      ui.text(box, "When It's Open", x.when, set("when", "place hours"), "Optional, like Sat & Sun, 10 AM – 3 PM.");
      ui.text(box, "Description", x.text, set("text", "place description"), "", { multi: true });
      ui.text(box, "Address", x.address, set("address", "place address"));
      if (x.photo) {
        const name = x.photo.split("/").pop();
        box.appendChild(h("div", "ed-webbanner", '<img alt="This place\'s picture" src="' + esc(ED.mediaSrc(name, ED.BASE + x.photo.slice(0, x.photo.length - name.length))) + '">'));
        ui.buttons(box, [{ text: "Remove the Picture", onClick: () => { set("photo", "picture")(""); setTimeout(nudge, 50); } }]);
      }
      ui.file(box, x.photo ? "Replace the Picture" : "Add a Picture", "image/*", async files => {
        try {
          const out = await ED.shrinkPhoto(files[0], 1600, 0);
          const fname = ED.fileName("website-" + ED.slug(x.name || x.id), out.ext), path = ED.mediaDir() + fname;
          ED.addPending(path, out.main); set("photo", "picture")(path.slice(ED.BASE.length)); setTimeout(nudge, 50);
        } catch (e) { ED.toast(e.message); }
      }, x.explore ? "Optional. Without one, the website shows a picture of the map itself." : "A photo of the building works well.");
      ui.buttons(box, [
        { text: "Done", primary: true, onClick: () => { selPlace = null; ED.closeInspector(); ED.rerender(); } },
        { text: "Move Up", onClick: () => { if (i > 0) edit(d => { const [m] = d.places.splice(i, 1); d.places.splice(i - 1, 0, m); }, "move a place"); ED.rerender(); ED.rerenderInspector(); } },
        { text: "Delete", danger: true, onClick: () => ED.confirm("Delete This Place?", "It comes off the website when you publish. Undo brings it back.", "Delete", () => { edit(d => { d.places = d.places.filter(z => z.id !== id); }, "delete a place"); selPlace = null; ED.closeInspector(); ED.rerender(); }) }
      ]);
    });
  }

  /* events come from Happenings */
  function eventsSection(side) {
    const b = ui.section(side, "Events and What's On", { open: false });
    const n = ED.data.happenings.length;
    ui.note(b, "The website lists your Happenings: " + (n ? n + " so far" : "none yet") + ". A strip across the top shows anything on now or this week. Add and change them in the Happenings panel; a happening doesn't need a place on the map.");
    ui.buttons(b, [{ text: "Open Happenings", primary: true, onClick: () => ED.show("happenings") }]);
    const old = W().events || [];
    if (old.length) {
      ui.note(b, "This website file has " + old.length + " event" + (old.length === 1 ? "" : "s") + " from before events moved to Happenings.");
      ui.buttons(b, [{ text: "Move Them Into Happenings", onClick: () => { moveEvents(old); ED.rerender(); } }]);
    }
    ui.toggle(b, "Show the What's On Strip", flag(W().sections, "whatsOn", true), v => setPath("sections.whatsOn", v, "what's on strip"));
    ui.toggle(b, "Show the Events Section", flag(W().sections, "events", true), v => setPath("sections.events", v, "events section"));
    words(b, [["whatsOn", "What's On Label"], ["eventsTitle", "Section Heading"], ["eventsSub", "Section Note"]]);
  }
  // "1 – 3 PM" or "10 AM – 3 PM" into 24-hour times; anything else stays in the description
  function parseSpan(t) {
    const m = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*[–-]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i.exec(String(t || "")); if (!m) return null;
    const to24 = (h, mm, ap) => { h = +h % 12 + (/pm/i.test(ap) ? 12 : 0); return String(h).padStart(2, "0") + ":" + (mm || "00"); };
    return [to24(m[1], m[2], m[3] || m[6]), to24(m[4], m[5], m[6])];
  }
  function moveEvents(old) {
    ED.change("happenings.csv", f => old.forEach(e => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || "")) return;
      const span = parseSpan(e.time), next = new Date(e.date + "T12:00Z"); next.setUTCDate(next.getUTCDate() + 1);
      const text = [span ? "" : e.time, e.where ? "At " + e.where + "." : "", e.text].filter(Boolean).join(" ");
      f.rows.push(Object.assign(Object.fromEntries(f.cols.map(c => [c, ""])), { ID: ED.newId("HAP"), NAME: e.title + (e.badge ? " (" + e.badge + ")" : ""), COLOR: "#C2410C", TEXT: text, REPEAT: "once",
        START: e.date + "T" + (span ? span[0] : "00:00"), END: span ? e.date + "T" + span[1] : next.toISOString().slice(0, 10) + "T00:00" }));
    }), "move website events");
    edit(d => { delete d.events; }, "move website events");
    ED.toast("Moved. They're in the Happenings panel now.");
  }

  function words(b, list) { list.forEach(([k, label, help, multi]) => ui.text(b, label, T(k), v => setPath("text." + k, v, label.toLowerCase()), help || "", multi ? { multi: true, rows: 3 } : undefined)); }
  function topSection(side) {
    const b = ui.section(side, "Top of the Page", { open: false });
    words(b, [["brand", "Name"], ["brandSub", "Under the Name", "Small text under the name, like the group that runs it."], ["heroEyebrow", "Small Label Above the Headline"], ["heroTitle", "Headline", "", true], ["heroSub", "Under the Headline", "", true], ["visitTitle", "Hours Card Title"], ["ctaMap", "Explore Button"], ["ctaEx", "Exhibits Button"]]);
  }
  function contactSection(side) {
    const b = ui.section(side, "Contact", { open: false });
    words(b, [["address", "Address", "Used for the Directions button too.", true], ["phone", "Phone"], ["email", "Email"], ["mail", "Mailing Address", "Only if it's different, like a P.O. box."], ["contactTitle", "Contact Heading"], ["contactBody", "Contact Note", "", true], ["footer", "Bottom of the Page"]]);
  }

  /* exhibit cards and tours: from the whole map or one interior */
  const CATS = new Map();       // folder -> [[code, label]] (an interior keeps its own categories)
  async function folderCats(folder) {
    if (CATS.has(folder)) return CATS.get(folder);
    const read = async path => { try { const d = localStorage.getItem(ED.key("draft:" + path)); if (d != null) return d; } catch (e) {} try { const r = await fetch(path, { cache: "no-cache" }); return r.ok ? await r.text() : null; } catch (e) { return null; } };
    let ej = null; try { ej = JSON.parse(await read(ED.BASE + "events/" + folder + "/event.json") || "null"); } catch (e) { /* fine */ }
    const over = (ej && ej.overrides) || [];
    const text = await read(over.includes("categories.csv") ? ED.BASE + "events/" + folder + "/data/categories.csv" : ED.BASE + "data/categories.csv");
    const rows = text ? ED.parseCSV(text).rows : [];
    const out = rows.filter(r => r.CODE).map(r => [r.CODE, r.LABEL || r.CODE]);
    CATS.set(folder, out); return out;
  }
  function exhibitsSection(side) {
    const b = ui.section(side, "Exhibit Cards and Tours", { open: false });
    const M = W().map || {}, folder = M.exhibitsFolder || "main";
    ui.select(b, "Take Them From", folder, [["main", "The whole map"]].concat(targets().filter(t => t[0] && t[0] !== "main")), v => { setPath("map.exhibitsFolder", v, "exhibits map"); ED.rerender(); }, "Usually the museum's inside view.");
    const holder = h("div"); b.appendChild(holder);
    const draw = cats => {
      holder.innerHTML = "";
      const opts = [["", "None (no exhibit cards)"]].concat(cats);
      if (M.exhibits && !cats.some(c => c[0] === M.exhibits)) opts.push([M.exhibits, M.exhibits + " (not on that map)"]);
      ui.select(holder, "Exhibit Cards Come From Category", M.exhibits || "", opts, v => setPath("map.exhibits", v, "exhibit cards"), "Every place in this category becomes a card with its short description, first photo and a See It on the Map button.");
    };
    if (folder === "main") draw([...ED.data.cats.values()].map(c => [c.CODE, (c.LABEL || c.CODE) + " (" + ED.data.items.filter(i => i.CATEGORY === c.CODE).length + ")"]));
    else { draw([]); folderCats(folder).then(draw); }
    ui.toggle(b, "Show That Map's Tours", flag(M, "tours", true), v => setPath("map.tours", v, "tours section"), "Each tour gets a Start This Tour button.");
    words(b, [["exEyebrow", "Exhibits: Small Label"], ["exTitle", "Exhibits: Heading"], ["exSub", "Exhibits: Note", "", true], ["toursTitle", "Tours: Heading"], ["toursSub", "Tours: Note", "", true]]);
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
        edit(d => { Object.keys(d).forEach(k => delete d[k]); Object.assign(d, upgrade(data)); }, "load a website file");
        ED.rerender(); ED.toast("Loaded. Publish to put it on the website.");
      } catch (e) { ED.toast(e.message || "That file couldn't be read."); }
    });
    inp.click();
  }
})();
