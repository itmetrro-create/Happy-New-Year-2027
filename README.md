# Happy New Year 2027 — A Special Wish For You
**By Prince Gupta** · Flask + SQLite + HTML/CSS/JavaScript

A private, self-contained greeting website with all 41 original records from the supplied Pasted text.txt. The database stores both advance and New Year greetings, original approved names (relationship values are intentionally omitted), including the Comman fallback. No paid API, account or internet connection is needed to run the site locally after installing packages. WhatsApp sharing needs internet.

## Public GitHub Pages version

This repository includes a static edition in `docs/`. It contains the 41 approved public names and both greeting versions, with all relationship fields excluded. GitHub Pages cannot execute Python/Flask or SQLite; the static edition uses JavaScript and the visitor's device clock (target is still IST). Anyone can view or copy the public names and messages from the source. The Flask edition uses server time and SQLite.

To enable the public site, choose Settings → Pages → Deploy from a branch → main → /docs → Save. The expected project site URL is https://itmetrro-create.github.io/Happy-New-Year-2027/ after Pages deployment succeeds.

## 1. Run in VS Code on Windows 10/11

1. Install Python 3.11 or newer, selecting **Add Python to PATH** during installation.
2. Clone or download the repository. In VS Code choose **File > Open Folder** and select the project folder that contains `app.py`.
3. Open **Terminal > New Terminal**. In PowerShell run the following commands, one at a time:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe import_data.py
.\.venv\Scripts\python.exe app.py
```

4. Import prints **Imported 41 records**. The SQLite database is generated locally by the import command; it is not committed to this public repository.
5. Keep the terminal open and visit **http://127.0.0.1:5000** in Chrome or Edge. Stop the server with Ctrl+C.

If Windows does not recognize `py`, substitute `python` for it.
You do not need to activate the virtual environment with the commands above.
On macOS/Linux, create the environment with `python3 -m venv .venv`, then replace each Windows interpreter path with `.venv/bin/python`.

## 2. How the website works

- The target is **2027-01-01T00:00:00+05:30** (India Standard Time). The following details refer to the Flask edition.
- The server determines the greeting column. The browser uses periodic server-time synchronization and a monotonic timer.
- Case-insensitive, whitespace-normalized full names are checked first. Unique first names (e.g. Ajay) work too.
- Umesh is ambiguous; enter Umesh Singh or Umesh Shah.
- Unknown visitors receive the original Comman message. Their entered name appears on the card.
- After midnight, the countdown stays at zero, fireworks/confetti celebrate, and the displayed greeting is refreshed automatically.
- Copy Shayari, WhatsApp sharing, PNG download and another-name buttons are on the revealed greeting. Compatible mobile browsers also offer native sharing.
- The Music button lets you select an authorized local audio file. Alternatively put your own authorized MP3 in `static/audio/celebration.mp3` before restarting. Playback is opt-in. No soundtrack is included.
- The bundled Noto Sans Devanagari font renders the Hindi; emoji appearance depends on browser/OS fonts.

## 3. Test without waiting until midnight

Stop the server first. In PowerShell:

```powershell
$env:NEW_YEAR_TEST_START="2026-12-31T23:59:50+05:30"
.\.venv\Scripts\python.exe app.py
```

Visit the site and enter a name before the 10-second countdown ends. The simulated clock advances in real time; the greeting should switch automatically. For more time, choose 23:59:00 instead. To return to real IST, stop the server, then run:

```powershell
Remove-Item Env:NEW_YEAR_TEST_START
.\.venv\Scripts\python.exe app.py
```

Command Prompt equivalent: `set NEW_YEAR_TEST_START=2026-12-31T23:59:50+05:30`; clear with `set NEW_YEAR_TEST_START=`. Production WSGI startup does not read this test environment variable.

Run automated backend tests:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

## 4. Change your database

Edit `data/shayari.txt` in a TSV-aware editor (quoted multiline cells). Keep the five columns in this order: ID, Name, Relation, Advance Shayari, New Year Shayari. Keep exactly one Comman record. Do not change the Hindi/emoji encoding (UTF-8).

```powershell
.\.venv\Scripts\python.exe import_data.py
# Or import an Excel file or CSV with the same column order:
.\.venv\Scripts\python.exe import_data.py "C:\path\to\your-file.xlsx"
```

The importer validates all records before updating SQLite in a transaction. Stop the server and make a backup of the database before changing it.

## 5. Share the website online (optional)

localhost works only on your own computer; you cannot send the localhost URL to friends. For online sharing, deploy this folder to a Python-compatible hosting service or your own server. Use a private project/repository and upload the private data separately (the .gitignore excludes the data folder deliberately).

- Install dependencies using `pip install -r requirements.txt`.
- Make sure `data/shayari.txt` and `data/new_year.db` exist on the server (use the host's private file upload or secure transfer; import if necessary).
- Use a production WSGI server, e.g. `waitress-serve --listen=0.0.0.0:8000 app:app` (change port to the host's required port).
- Put HTTPS and access control/rate limiting in front of the application, and configure persistent storage if you will change records. Share the HTTPS URL. Hosting pricing and availability depend on the provider.
- **Privacy:** names alone are not authentication. Anyone who can access the website and guess a stored name can see that person's greeting. The database and relationship fields are not directly exposed, but the greetings themselves may contain personal details. Review them before public deployment. Do not upload the original ZIP or relationship data to a public repository. Use private access or add unique invitation tokens if messages must be confidential.
- The basic rate limit is in-memory/per process and is not a substitute for production access control.

## 6. Project structure

```
new-year-2027/
  app.py              Flask API and IST clock
  database.py         SQLite lookup and normalization
  import_data.py      TSV / CSV / XLSX importer
  requirements.txt
  README.md
  .gitignore
  data/
    shayari.txt       Original source file (all 41 records)
    new_year.db       Generated locally (not committed)
  templates/
    index.html
  static/
    css/style.css
    js/countdown.js
    js/main.js
    js/fireworks.js
    fonts/            Hindi font and license
    audio/README.txt  Optional music instructions
  tests/test_app.py
```

## 7. API

- GET / — Homepage
- GET /api/time — Server time, target, state
- POST /api/shayari — JSON body e.g. {"name":"Akash"}. Returns the selected greeting only; HTTP 409 for ambiguous first name, 400 invalid input, 429 excessive queries, 503 database errors.

## Troubleshooting

- **ModuleNotFoundError: Flask** — install requirements using the same virtual environment interpreter used to launch the app.
- **Address already in use** — set `$env:PORT="5001"` before running and open http://127.0.0.1:5001.
- **Greeting unavailable** — run import_data.py in the project folder.
- **Incorrect timer** — check that the server system clock is correct and the local test clock is disabled.
- **Emoji display** — update Windows emoji fonts/OS and your browser.
