# 📖 Pagewise Book Reader

Read your PDFs like a real book, right in the browser. Upload a PDF and it opens as a two-page spread with a page-turn animation. There is no backend and no sign-up.

## Features

- **Book view:** the cover sits alone, then pages appear side by side
- **Page-turn animation:** turn with the arrows, arrow keys, a click or a drag
- **Library sidebar:** every uploaded PDF, with its cover thumbnail and reading progress
- **Offline-friendly storage:** books are saved in the browser with IndexedDB
- **Full-screen reading view:** the top bar and page slider stay out of the way until you need them
- **Paper themes:** White, Sepia and Night
- **Banner trimming:** hides a promo strip repeated at the bottom of pages (can be switched back on)
- **Responsive:** two pages on a laptop, one page on a phone

## Tech stack

- HTML, CSS and vanilla JavaScript in a single file
- [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174 for rendering, loaded from cdnjs
- IndexedDB for PDF storage, localStorage for preferences
- CSS 3D transforms for the page turn

## Getting started

1. Download or clone this repository.
2. Make sure the website file is named `index.html`.
3. Open it in a modern browser, or serve it locally:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

An internet connection is needed to load PDF.js and the fonts.

## Controls

| Action | Control |
|---|---|
| Next page | Right arrow button, `→`, `Page Down` |
| Previous page | Left arrow button, `←`, `Page Up` |
| First / last page | `Home` / `End` |
| Full screen | `F` |
| Open library | `☰` |
| Show top bar / slider (desktop) | Move the mouse to the top / bottom edge |

## Privacy

Your PDFs are never uploaded to a server. They stay in your browser on your device. Clearing site data deletes them, so keep your original files.

## Limitations

- The library does not sync between devices or browsers
- Password-protected PDFs are not supported
- Pages are rendered as images, so text cannot be selected or searched

## Deploy with GitHub Pages

1. Push `index.html` and `README.md` to your repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then select `main` and `/ (root)`.

## Author

**Savvana Rahul**
