"""SQLite lookup and Unicode-aware name matching."""
from pathlib import Path
import sqlite3
import unicodedata
from contextlib import closing

ROOT = Path(__file__).resolve().parent
DB = ROOT / "data" / "new_year.db"
COMMON = "comman"

def normalize(name):
    return " ".join(unicodedata.normalize("NFKC", name).casefold().split())

def connect(path=DB):
    db = sqlite3.connect(path)
    db.row_factory = sqlite3.Row
    return db

def lookup(name, path=DB):
    key = normalize(name)
    with closing(connect(path)) as db:
        row = db.execute("SELECT * FROM shayari WHERE normalized_name = ? AND normalized_name != ?", (key, COMMON)).fetchone()
        if row:
            return row, "exact"
        if " " not in key and key != COMMON:
            rows = db.execute("SELECT * FROM shayari WHERE first_name = ? AND normalized_name != ?", (key, COMMON)).fetchall()
            if len(rows) > 1:
                return None, "ambiguous"
            if len(rows) == 1:
                return rows[0], "first_name"
        row = db.execute("SELECT * FROM shayari WHERE normalized_name = ?", (COMMON,)).fetchone()
        if not row:
            raise sqlite3.DatabaseError("Common greeting missing")
        return row, "common"
