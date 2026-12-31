"""Import quoted multiline TSV, CSV, or Excel without altering greeting text."""
import argparse
import csv
from contextlib import closing
from pathlib import Path
from database import DB, ROOT, connect, normalize, COMMON

def read_rows(path):
    path = Path(path)
    if path.suffix.lower() == ".xlsx":
        from openpyxl import load_workbook
        book = load_workbook(path, read_only=True, data_only=True)
        try:
            rows = list(book.active.values)
        finally:
            book.close()
    else:
        with path.open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.reader(stream, delimiter="," if path.suffix.lower() == ".csv" else "\t"))
    records = []
    for row in rows:
        if not row or not any(v is not None and str(v).strip() for v in row):
            continue
        try:
            number = int(str(row[0]).strip())
        except (ValueError, TypeError):
            if str(row[0]).strip().lower() in ("sr. no.", "sr no.", "sr no", "sr. no", "sr.no.", "sr.no") or str(row[0]).startswith("NEW YEAR"):
                continue
            raise ValueError(f"Unexpected row header: {row[0]!r}")
        if len(row) < 5 or any(v is None or not str(v).strip() for v in row[1:5]):
            raise ValueError(f"Missing fields in row {number}")
        name, relation, advance, new_year = map(str, row[1:5])
        key = normalize(name)
        records.append((number, name, key, key.split()[0], relation, advance, new_year))
    if not records or sum(r[2] == COMMON for r in records) != 1:
        raise ValueError("Exactly one Comman fallback record is required.")
    if len({r[2] for r in records}) != len(records) or len({r[0] for r in records}) != len(records):
        raise ValueError("Duplicate normalized name or ID")
    return records

def import_database(source=ROOT / "data/shayari.txt", destination=DB):
    records = read_rows(source)
    Path(destination).parent.mkdir(parents=True, exist_ok=True)
    with closing(connect(destination)) as db, db:
        db.execute("BEGIN")
        db.execute("DROP TABLE IF EXISTS shayari")
        db.execute("""CREATE TABLE shayari (
          id INTEGER PRIMARY KEY, name TEXT NOT NULL, normalized_name TEXT UNIQUE NOT NULL,
          first_name TEXT NOT NULL, relation TEXT NOT NULL, advance_shayari TEXT NOT NULL,
          new_year_shayari TEXT NOT NULL)""")
        db.execute("CREATE INDEX first_name_idx ON shayari(first_name)")
        db.executemany("INSERT INTO shayari VALUES (?, ?, ?, ?, ?, ?, ?)", records)
    return len(records)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", default=ROOT / "data/shayari.txt", type=Path)
    parser.add_argument("--db", default=DB, type=Path)
    args = parser.parse_args()
    print(f"Imported {import_database(args.source, args.db)} records into {args.db}")
