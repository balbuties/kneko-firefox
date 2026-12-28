# Kneko for Firefox

Turns a copy of Firefox ESR into **Kneko**, a small anime themed browser that still runs every Firefox
extension: tabs and address in one slim bar on top, a pixel character on the new tab page with your
bookmarks around her, tabs that go to sleep, and pages saved as study notes.

## Download

**[Download Kneko for Firefox](https://github.com/balbuties/kneko-firefox/releases/download/v1.1/Kneko-Firefox-1.1.zip)** (ZIP, 64-bit Windows 10 and 11), unpack it and follow
`READ ME FIRST.txt`: you get Firefox ESR from Mozilla, install it in a new folder and copy Kneko's files into
it. The Firefox that you use now stays as it is. Other versions are on the [download page](https://github.com/balbuties/kneko-firefox/releases).

Smaller, and without Firefox: [Kneko Light](https://github.com/balbuties/kneko/releases).

## Build it yourself

This repository has only Kneko's own files, not Firefox. They need [Kneko Light](https://github.com/balbuties/kneko)
in a folder next to this one's parent (`../../kneko`) and a separate copy of Firefox ESR in `../app`.
Kneko is made from Firefox by Mozilla. It isn't made, checked or supported by Mozilla.

License: MIT (`LICENSE`), like Kneko Light and [Gunwale](https://github.com/Hansolox80/gunwale), which it is
based on. `src/window/brandings.ftl` comes from Firefox: Mozilla Public License 2.0.
The pictures of Reze, Reze 2 and Sandrone, from `assets/looks` of Kneko Light, are fan art and not under the MIT License: the
characters and the artwork they are based on belong to their creators.

## The new tab page

The page is the one of Kneko Light, copied without changes. `src/` holds only what connects it to
Firefox: `bridge.js` (bookmarks, settings, search), `api/` (saved site icons, own pictures, the mouse
over the toolbars) and `first.js`/`page.css`.

Put it together again after a change, with Kneko Firefox closed:

    python build.py ..\..\kneko ..\app

`firefox/kneko.cfg` loads it as a built-in part of the browser, so Firefox's signature check for all
other add-ons stays on. It has to be put in again after Firefox itself was installed again.
The version is put in before the first window opens: replacing the add-on closes its pages, and with only
the homepage open the browser would end with them (`tests/up.py`).
Whoever never chose sees the first picture (`sceneOf` in `ntp.js`). The three pictures come from `assets/looks` of Kneko Light. Own ones in `profile\looks` (`1.png` + `1.json`, up to 3) take their places and never leave the computer.

## Memory Saver

`src/sleep/sleep.sys.mjs` puts background tabs to sleep that nobody used for a while (15 minutes,
or what the Customize panel says; the setting is `kneko.sleep.minutes`, 0 is never). Firefox keeps
their address, history and scroll position. There is one timer, for the next tab that is due, and none
when no tab can sleep.

A tab stays awake while it is on the screen, pinned or loading, plays sound, shows picture-in-picture,
has a call or shares the screen, has the developer tools open, belongs to a window that a site opened
(sign-in), shows the answer to a sent form, wants to ask "Leave this page?" or holds text or choices
that a person left there. Private windows are left alone.

`src/sleep/unsaved.sys.mjs` answers the last question from inside the page's process. It remembers
which fields changed, never what was typed, and nothing leaves the computer. Search boxes and
password fields don't count.

## Notes

Right-click a page, "Save page as note": the article becomes a Markdown file in `Documents\Kneko Notes`
(another folder: the setting `kneko.notes.folder`), never over another file. `notes/find.sys.mjs` looks
for the article inside the page's process with the page's own rights (Readability and `extract.js` of
Kneko Light, put together as `notes/find.js`). `notes/article.sys.mjs` keeps only known elements, texts
and web addresses, by the same rules as `src/reader.rs` there: change both together. The reading view
itself is Firefox's own (F9, or the page button in the address bar); a note can be saved from it too.

## Prism

    python prism.py <folder of Prism>\extension\firefox ..\app

copies Prism's own add-on into the browser, which loads it as a built-in part. The copy differs from the
original in this: it never runs in private windows, and it gives Prism no cookies (`--cookies` leaves
that as Prism made it: then files behind a login work, and Prism gets the cookies of the file's site).
Run it again after a new version of Prism. When Prism refuses or isn't there, the browser downloads.
Never test with the real Prism: it fills the person's list.

## Window

`kneko.cfg` starts `window/window.sys.mjs` before the first window opens, so nothing flashes and the
look stays when the new tab page is turned off in Add-ons.

- `icon.sys.mjs`: the black cat on every window.
- `look.css`: the pink of the set "sakura" and the cat ears on the tab in front. The colours come from
  Kneko Light's `tokens.css` when it is built. System, Light and Dark choose day or night; any other
  theme from Add-ons replaces the look. The setting `kneko.window.look` turns it off.
- `line.css` + `line.sys.mjs`: tabs, address and buttons share one bar, and the address stands in the tab
  in front. Firefox's two bars come back with tabs at the side, in "Customize toolbar", in windows
  narrower than 900 pixels and in small windows of websites, or with `kneko.window.oneLine` off.
  "Find in page" opens at the top. **Nothing with a search field ever goes to the bottom of the window.**
- `brand.sys.mjs`: the name Kneko and the cat in place of Firefox's. "About" says what it is made from.

Two rules for `line.css`: while a tab is dragged (`#tabbrowser-tabs[movingtab]`) Firefox sets the place
and width of the tabs itself, so nothing there may override `position`, `left` or `max-width`; and after
the drop it waits for the end of the tab's transition, so `transition: none` leaves the address hidden.

`design/` keeps the drafts that were not chosen.

## The download

`pack.py` puts the ZIP together, and `package/` has its steps and the text of the release. The tag `v1.1` on
GitHub builds it, follows the steps in a new Firefox ESR next to a usual Firefox (`tests/package.py`) and
publishes it. Firefox and Prism's add-on are never part of it, and neither is a script that downloads or
opens a program: antivirus software takes that for malware.

## Tests

`tests/` drives a **copy** of the browser (`..\test-app`, made from `..\app`), never the real one: that one
reaches the real Prism. `ffbuild.sh` builds it with the stand-in in `fakefox`. Tests that run at the same
time need different connection numbers, or they talk to the same window.
