# 📖 Pagewise

Read your PDFs like a real book, right in the browser. Upload a PDF and it opens as a two-page spread with a page-turn animation. Sign in to keep your shelf on every device.

## Features

- **Accounts:** email and password sign-up; each user sees only their own books
- **Sync:** books, reading position, bookmarks and highlights follow you across devices
- **Chapter insights:** finish a chapter and Google Gemini gives you its key ideas and notes for your notebook (needs your own API key)
- **Bookmarks:** mark pages and jump back to them from the sidebar
- **Book view:** the cover sits alone, then pages appear side by side
- **Page-turn animation:** turn with the arrows, arrow keys, a click or a drag
- **Library sidebar:** every uploaded PDF, with its cover thumbnail and reading progress
- **Offline-friendly storage:** books are saved in the browser with IndexedDB
- **Full-screen reading view:** the top bar and page slider stay out of the way until you need them
- **Highlighter:** five colours that snap to the line of text, with eraser and undo; saved in the browser; the toolbar stays a small icon until you hover over it
- **Paper themes:** White, Sepia and Night
- **Banner trimming:** hides a promo strip repeated at the bottom of pages (can be switched back on)
- **Responsive:** two pages on a laptop, one page on a phone

## Tech stack

- HTML, CSS and vanilla JavaScript in a single file
- [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174 for rendering, loaded from cdnjs
- Firebase Authentication and Cloud Firestore (PDFs are stored in pieces)
- IndexedDB as a local cache, localStorage for preferences
- CSS 3D transforms for the page turn

## Setup

### 1. Create the Firebase project (free Spark plan)

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. Add a **Web app** and copy its config values into `firebase-config.js`.
3. In **Authentication**, enable the **Email/Password** sign-in method.
4. Create a **Firestore Database** in production mode.
5. Open the database's **Rules** tab, paste the contents of `firestore.rules`, and click **Publish**.
6. In **Authentication → Settings → Authorized domains**, add your site's domain.

### 2. Run it

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`. If `apiKey` is left empty, the app runs without accounts and saves only in that browser.

## Chapter insights

1. Create an API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. In the app, open a book, click ✨, paste the key and press **Save**.

The key is stored only in your browser. Do not add it to the code or commit it to GitHub. The chapter's text is sent to Google when notes are created.

## Controls

| Action | Control |
|---|---|
| Next page | Right arrow button, `→`, `Page Down` |
| Previous page | Left arrow button, `←`, `Page Up` |
| First / last page | `Home` / `End` |
| Full screen | `F` |
| Bookmark page | `B` |
| Chapter insights | `I` |
| Eraser | `E` |
| Undo highlight | `Ctrl+Z` |
| Back to reading | `Esc` |
| Open library | `☰` |
| Show top bar / slider (desktop) | Move the mouse to the top / bottom edge |

## Privacy

With accounts switched on, PDFs, bookmarks and highlights are stored in your Firebase project. Security rules let each user access only their own data. As the project owner, you can see stored data in the Firebase console.

## Limitations

- 10 MB per PDF
- Free plan limits are shared by all users, including 1 GiB of storage
- Anyone who can open the site can register
- Password-protected PDFs are not supported
- Text cannot be selected or searched, and highlights on scanned pages do not snap to lines

## Deploy with GitHub Pages

1. Push `index.html`, `cloud.js`, `insights.js`, `firebase-config.js` and `README.md` to your repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then select `main` and `/ (root)`.

## Author

**Savvana Rahul**
