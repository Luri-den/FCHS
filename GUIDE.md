# Community Map: Quick Guide

## The Pages

- **index.html** is the map visitors see.
- **edit.html** is the editor. Everything about the map is changed here.
- **tools.html** has QR signs, icons, marker shapes and the Building Designer.
- **website.html** is an optional simple website for your group, with the map inside it. It's edited in the editor's **Website** panel.

## Making Changes

1. Open `edit.html`.
2. Make your changes. They're kept in this browser right away ("Saved on This Device"), so closing the tab loses nothing.
3. Press **Preview** to see the real map with your changes. Nobody else sees them yet.
4. Press **Publish**. It checks the data first and refuses anything that would break the map. Then it shows what changed and sends it.

## Publishing

- **GitHub:** fill in Owner, Repository, Branch and an Access Token once. Every publish is one step, and **Restore** can undo the last one.
  - To make a token: on GitHub go to Settings, Developer Settings, Fine-Grained Tokens. Give it this repository, with **Contents: Read and Write**.
  - The token stays on the computer you typed it on.
- **Download as ZIP:** works with any web host. Upload the files through the host's file manager or FTP, keeping the folders. Turn on **The Whole Site** for a brand-new host.

## The Folders

| Folder | What's in it |
| --- | --- |
| `data/` | The 11 data files: settings, items, categories, tags, media, tours, passport, happenings, map layers, icons and the website. The editor writes these. |
| `media/` | Photos (with small copies in `media/thumbs/`), audio and animations. |
| `overlays/` | Old maps. |
| `events/` | Event and interior folders. Each one only holds the files that differ from the main map. |
| `app/` | The code. Nobody needs to open it, and the editor never changes it. |
| `samples/` | A made-up sample town for learning. Not needed on a live site. |

## Search Tags

- A place has one **category** but can have many **tags** (Furniture, Tools, Underground Railroad…).
- In the editor, open an item and press **Add Tags**. Check tags from the list, or type a **New Tag** and pick its group.
- Gray tags are ready-made suggestions (Yard Sale, History, Events, Good to Know). One joins this map's own list the first time it's used. **Suggest From** picks which sets show.
- Rename, regroup or delete a tag in the Items panel, under **Tags**. A rename changes it everywhere.
- Bringing in a spreadsheet: a column called Tags (or "What are you selling?") is read too. Commas or semicolons go between tags; new ones are added to the list.
- Visitors filter with the **Tags** button, find tags in search, and tap a tag on a card to see everything with it. `?tag=furniture` links straight to those places.
- Look panel: tap the Tags tile to choose **any** checked tag (more results) or **every** checked tag (fewer).

## When Something Looks Wrong

- Add `?debug=1` to the map's address to see a list of problems, naming the file and the item.
- Add `?safe=1` to load the map with the extras switched off.
- Other handy links:
  - `?intro=1` replays the welcome screen.
  - `?pretend=1` gives a dot you can drag to test Near Me.
  - `?resetpassport` clears a phone's passport.
  - `?camdebug=1` outlines a tour's camera frame.

## The Website

`website.html` is a one-page website: hours with an "Open now" badge, closed days, events, contact details, the map, and a support section. Turn it on in the editor's **Website** panel with **Start a Website**.

- Everything you type there goes into `website.json` and is published with the map. Nothing on the website itself is edited by hand.
- While the Website panel is open, the website shows where the map usually is and updates as you type. **Phone Size** shows it at phone width.
- The **exhibit cards** come from the map: choose a category under **The Map on the Website**, and every place in it gets a card with its short description, its first photo and a **See It on the Map** button. Tours on the map get **Start This Tour** buttons. Edit those places and tours in the map panels, not here.
- Past events and closed days hide themselves once the date has passed.
- An event or interior folder can have its own website: open the editor with `?event=NAME`, and the website is `website.html?event=NAME`.

## Embedding

The editor's Look panel, under **Embed on Another Site**, gives you one line of code to paste into another website.

The page around an embedded map can also steer it, for example opening a place or starting a tour from a button. `website.html` does this for its exhibit and tour buttons; the commands are listed at the end of `app/core.js` under "Talking to the page this map is embedded in."
