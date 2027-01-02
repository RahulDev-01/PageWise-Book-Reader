# 📖 Pagewise

Read your PDFs like a real book, right in the browser. Upload a PDF and it opens as a two-page spread with a page-turn animation. Highlight, look up meanings, ask **AskBook AI** about the book, and keep everything in a notebook.

## Features

### Reading
- **Book view:** the cover sits alone, then pages appear side by side (one page on a phone)
- **Page-turn animation:** turn with the arrows, arrow keys, a click or a drag
- **Chapters sidebar:** chapter names with page numbers; click one to jump there, or close it into a small icon
- **Page slider:** progress bar, chapter marks, percentage read, and a preview of the page number and chapter
- **Full-screen reading view:** controls stay out of the way until you need them
- **Paper themes:** White, Sepia and Night
- **Banner trimming:** hides a promo strip repeated at the bottom of pages (can be switched back on)
- **Keyboard shortcuts:** hover over a button to see its key, or press `?` for the full list

### Marking and notes
- **Highlighter:** five colours that snap to the line of text, with eraser and undo
- **Bookmarks:** mark pages and jump back to them
- **Meaning pen:** draw over words and a small card on the page explains them
- **My words:** every meaning is saved with its sentence and page
- **My notebook:** each book has its own notebook of words, highlights and chapter notes, with turning pages, that you can download

### AskBook AI (Google Gemini)
- Ask questions about the book you are reading
- Get key ideas and study notes for each chapter
- The API key stays on the server, so readers do not need their own

### Accounts and library
- Email and password sign-up; each user sees only their own books
- Books, reading position, bookmarks, highlights, words and chapter notes follow you across devices
- A new book opens at once and uploads to your account in the background
- Library sidebar with cover thumbnails and reading progress

## Tech stack

- HTML, CSS and vanilla JavaScript
- [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174, loaded from cdnjs
- Firebase Authentication and Cloud Firestore (PDFs are stored in pieces)
- IndexedDB as a local copy, localStorage for preferences
- A Vercel serverless function that calls the Gemini API
- CSS 3D transforms for the page turn

## Project structure

```
├── index.html          Reader, library, highlighter, bookmarks
├── insights.js         AskBook AI, meaning pen, notebook, chapters, slider, shortcuts
├── cloud.js            Sign-in and sync
├── firebase-config.js  Your Firebase settings
├── firestore.rules     Database security rules
└── api/
    └── gemini.js       Server function that holds the Gemini key
```

## Setup

### 1. Firebase (free Spark plan)

1. Create a project in the [Firebase console](https://console.firebase.google.com).
2. Add a **Web app** and copy its config values into `firebase-config.js`.
3. In **Authentication**, enable the **Email/Password** sign-in method.
4. Create a **Firestore Database** in production mode.
5. Open the database's **Rules** tab, paste the contents of `firestore.rules`, and click **Publish**.

### 2. Gemini API key

Create a key in [Google AI Studio](https://aistudio.google.com/apikey). **Never write it into a file or commit it to GitHub.**

### 3. Deploy on Vercel

1. Push the project to GitHub and import the repository in [Vercel](https://vercel.com).
2. In the project, open **Settings → Environment Variables** and add `GEMINI_API_KEY` with your key as the value.
3. Deploy. If the project is already deployed, redeploy after adding the key.
4. In Firebase, open **Authentication → Settings → Authorized domains** and add your Vercel address.

GitHub Pages cannot run the server function, so AskBook AI will not work there.

### Run locally

```bash
npx vercel dev
```

Put `GEMINI_API_KEY=your-key` in a file named `.env.local`, and add that file name to `.gitignore`. If `apiKey` in `firebase-config.js` is left empty, the app runs without accounts and saves only in that browser.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `←` `→` or `Page Up` `Page Down` | Turn pages |
| `Home` / `End` | First / last page |
| `G` | Go to a page |
| `O` | Show or close chapters |
| `L` | Library |
| `A` | Add a PDF |
| `[` `]` | Previous / next book |
| `B` / `J` | Bookmark page / jump to next bookmark |
| `1` `2` `3` `4` `5` | Yellow, green, blue, pink, orange marker |
| `E` / `U` or `Ctrl+Z` | Eraser / undo highlight |
| `M` | Meaning pen |
| `I` | Chapter notes |
| `/` | Ask AskBook AI |
| `C` | Copy chapter notes |
| `N` | My notebook |
| `D` | Download notebook (while it is open) |
| `T` / `S` | Paper colour / page banner |
| `F` / `H` | Full screen / hide all controls |
| `Esc` | Put the pen down, close panels |
| `?` | List of shortcuts |

## Privacy

With accounts switched on, PDFs, bookmarks, highlights, words and notes are stored in your Firebase project. Security rules let each user access only their own data. As the project owner, you can see stored data in the Firebase console.

When you use AskBook AI or create notes, text from the book is sent to Google.

## Limitations

- 10 MB per PDF
- For very long books, AskBook AI receives only about the first 900,000 characters
- AskBook AI does not ask visitors to log in, so anyone who finds the site can use your Gemini limit
- Firebase free plan limits are shared by all users, including 1 GiB of storage
- Anyone who can open the site can register
- Password-protected PDFs are not supported
- Text cannot be selected or searched
- Scanned pages have no text, so chapters, meanings and AskBook AI cannot read them

## Author

**Savvana Rahul**
