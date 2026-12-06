# Indian Data Club (IDC) — ZCOER Student Chapter Portal

Official full-stack web portal for the **Indian Data Club (IDC)** student chapter at **Zeal College of Engineering & Research (ZCOER)**, Narhe, Pune. Built for data enthusiasts, student developers, and club organizers to share workshops, collect chapter memberships and inquiries, and manage club details in a local **SQLite** database.

---

## What This Project Does

* **Chapter Showcase:** Presents the IDC ZCOER identity, interactive manifesto & stats bar (`LEARN • ANALYZE • BUILD • CONNECT • GROW`), mission/vision/core values, focus tracks, events list, and FAQ accordion.
* **Interactive UI Elements:** Includes a cursor dot-repulsion canvas card and 3D flip cards for faculty coordinators, the executive board, and the web team.
* **Persistent SQLite Storage:** Saves student membership applications (`members` table) and contact inquiries (`contacts` table) locally using `better-sqlite3`.
* **Owner-Only Control Studio:** Protects event creation/editing/deletion, site detail updates, and database record viewing behind a passkey (`x-owner-pin`).

---

## How to Clone & Open in VS Code

1. **Open VS Code** and open the Command Palette (`Ctrl + Shift + P`) or open a terminal (`Ctrl + ~`).
2. **Clone the repository** from GitHub:

   ```bash
   git clone [https://github.com/anurambobade19-max/IDC-ZCOER.git](https://github.com/anurambobade19-max/IDC-ZCOER.git)
   ```

3. **Open the cloned folder in VS Code:**

   ```bash
   cd IDC-ZCOER
   code .
   ```

*(If you already have the folder open, simply click **File > Open Folder...** in VS Code and select `IDC-ZCOER`.)*

---

## Running the Project Locally

You need **Node.js** (LTS recommended) installed on your computer.

### Step 1: Start the Backend Server (Port `5000`)

Open a terminal in VS Code (`Ctrl + ~`) and run:

```bash
cd backend
npm install
npm start
```

* The server starts at `http://localhost:5000`.
* On first run, it automatically creates `idc_zcoer.db` and sets up the database tables (`members`, `contacts`, `events`, and `site_config`) along with starter events and default club details.

### Step 2: Open the Frontend

* Serve the web files using the **Live Server** extension in VS Code (right-click `index.html` and choose **Open with Live Server**) or open `index.html` through your local static server.
* Make sure the backend (`npm start` in `backend/`) is running so forms, events, and owner features can communicate with `http://localhost:5000/api`.

---

## Owner Access (Editing Events & Club Details)

Only the club owner can add/edit/delete events, update club text, or view saved member/contact records:

1. Click **OWNER ACCESS** in the top navigation bar.
2. Enter the default passkey: `ZCOER2026` (or set a custom one when starting the server via `IDC_OWNER_PIN=YourPasskey npm start`).
3. Once unlocked, use the **Owner Control Studio** to manage events and club details, or click **DB RECORDS** to inspect saved entries.

---

## Folder Structure

```text
IDC-ZCOER/
├── README.md
├── backend/
│   ├── server.js          # Express API & SQLite database setup
│   ├── package.json       # Backend dependencies (express, cors, better-sqlite3)
│   └── idc_zcoer.db       # Local SQLite database (auto-created on run)
├── index.html             # Main web page layout
├── style.css              # Navy & lime styling, animations, and responsive rules
└── script.js              # Frontend interactivity, API calls, and owner studio logic
```

---

## Troubleshooting Tips

* **Forms or events say backend is offline:** Confirm `node server.js` is actively running in a terminal inside `backend/` on port `5000`.
* **Styles look unstyled:** Make sure `style.css` is saved (`Ctrl + S`) in the same folder as `index.html` and do a hard refresh (`Ctrl + Shift + R`) in the browser.
* **Incorrect owner passkey:** Verify you entered `ZCOER2026` (case-sensitive) and that `backend/server.js` was restarted after any edits.
