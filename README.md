# In This Vessel

Jenny Negrete's portfolio, live at [inthisvessel.com](https://inthisvessel.com). Plain HTML, CSS and JavaScript with no build step: edit a file, push to `main`, and GitHub Pages publishes it.

## Where things live

| Page | Words and layout | Look | Interactions |
| --- | --- | --- | --- |
| Homepage | `index.html` | `css/home.css` | `js/home.js` |
| Closing the Care Gap | `care-gap.html` | `css/care-gap.css` | `js/care-gap.js` |
| Rethink the Remote | `remote.html` | `css/remote.css` | `js/remote.js` |
| About | `about.html` | `css/about.css` | `js/about.js` |

Shared files:

- `css/shared.css`: colors, fonts and the menu, for every page
- `css/pages.css`: styles the case studies and About have in common
- `js/pages.js`: the water at the top of those pages and the pebbles at the bottom
- `js/visit.js`: remembers one visit, in the visitor's own tab, so pebbles follow them between pages
- `images/share.jpg`: the picture shown when a link is shared

`closing-the-care-gap.html` and `propresenter-remote.html` forward old links to the current pages.

## Common edits

- **Job status** ("Open to roles starting in 2026"): search all `.html` files for `starting in 2026`. It appears twice in `index.html` and once in each other page's footer.
- **Menu links:** the `<header class="nav">` block near the top of each of the four pages.
- **A color:** the list at the top of `css/shared.css`.
- **What the pebbles say:** `GIFT`, `LINGER` and `seenList` in `js/home.js`.
- **Things visitors can hand over:** `toys` in `js/home.js`.
- **Resume layers:** the `id="resume"` section in `index.html`.
- **About cards:** `CARDS` in `js/about.js`.

To preview on your computer, run `python3 -m http.server` in this folder and open `http://localhost:8000`.
