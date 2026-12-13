# Archivist

A local-first writing workspace with wiki links, backlinks, tags and a force-directed note graph. Built with plain HTML, CSS and JavaScript.

**Live demo:** https://ayo-2010.github.io/archivist/

## Screenshots

### Homepage
![Homepage](./assets/screenshots/homepage.png)

### Mobile view
![Mobile view](./assets/screenshots/mobile.png)

## Features

- Create, edit, search and delete notes, with everything saved in localStorage
- Markdown preview for headings, lists, links, emphasis and code
- Wiki links written as `[[Note title]]`, with outgoing link counts and backlinks
- Tag filters and full-text search across titles and note bodies
- Live word count and read-time estimate
- Canvas force-directed graph of notes and their connections, with draggable nodes
- Export the library as a JSON backup
- Responsive layout down to 390px, reduced motion support and a global `[hidden]` rule

## Running it

Open `index.html` in a browser. There is no build step and no dependencies to install.

## Files

```
index.html
styles.css
app.js
```

## Tech

Plain HTML, CSS and JavaScript with Canvas 2D.
