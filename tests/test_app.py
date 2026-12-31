import csv
import sqlite3
import tempfile
import unittest
from datetime import timedelta
from pathlib import Path
from app import create_app, TARGET
from database import DB, ROOT, connect
from import_data import import_database, read_rows

class TestNewYear(unittest.TestCase):
    def setUp(self):
        self.now = TARGET - timedelta(seconds=1)
        self.app = create_app({"TESTING": True, "TEST_CLOCK": lambda: self.now})
        self.client = self.app.test_client()

    def wish(self, name):
        return self.client.post("/api/shayari", json={"name":name})

    def test_import_all_original_records(self):
        with (ROOT/"data/shayari.txt").open(encoding="utf-8-sig", newline="") as f:
            original=[r for r in csv.reader(f,delimiter="\t") if r and r[0].isdigit()]
        with connect() as db:
            stored=[tuple(r) for r in db.execute("SELECT id,name,relation,advance_shayari,new_year_shayari FROM shayari ORDER BY id")]
        self.assertEqual(len(original),41)
        self.assertEqual(stored,[(int(r[0]),*r[1:5]) for r in original])

    def test_every_person_both_greetings(self):
        for offset,col in [(-1,5),(0,6)]:
            self.now = TARGET + timedelta(seconds=offset)
            self.app.config["RATE_LIMIT"]=1000
            for record in read_rows(ROOT/"data/shayari.txt"):
                with self.subTest(name=record[1],col=col):
                    response=self.wish(record[1] if record[2]!="comman" else "Unknown Visitor")
                    self.assertEqual(response.status_code,200)
                    data=response.json
                    self.assertEqual(data["shayari"],record[col])
                    self.assertEqual(data["matched"],record[2]!="comman")
                    self.assertNotIn("relation",data)

    def test_exact_name_and_spaces(self):
        result=self.wish("  pRaSaD   MoRE  ").json
        self.assertEqual(result["match_type"],"exact")
        self.assertEqual(result["name"],"pRaSaD MoRE")

    def test_unique_first_name(self):
        self.assertEqual(self.wish("Ajay").json["match_type"],"first_name")

    def test_ambiguous_first_name(self):
        self.assertEqual(self.wish("Umesh").status_code,409)
        self.assertEqual(self.wish("Umesh Singh").json["match_type"],"exact")
        self.assertEqual(self.wish("Umesh Shah").json["match_type"],"exact")

    def test_unknown_and_injection(self):
        for name in ["Unknown","' OR 1=1 --","Ume","Comman","<img src=x onerror=alert(1)>"]:
            self.assertEqual(self.wish(name).json["match_type"],"common")

    def test_bad_input(self):
        for name in ["","  ",None,123,"x"*101]:
            self.assertEqual(self.wish(name).status_code,400)
        self.assertEqual(self.client.post("/api/shayari",json=["x"]).status_code,400)
        self.assertEqual(self.client.post("/api/shayari",data="x"*5000,content_type="application/json").status_code,413)

    def test_boundary(self):
        self.assertEqual(self.wish("Akash").json["greeting_type"],"advance")
        self.now=TARGET
        self.assertTrue(self.client.get("/api/time").json["celebrating"])
        self.assertEqual(self.wish("Akash").json["greeting_type"],"new_year")
        self.now=TARGET+timedelta(days=2)
        self.assertEqual(self.wish("Akash").json["greeting_type"],"new_year")

    def test_database_private(self):
        self.assertEqual(self.client.get("/data/new_year.db").status_code,404)
        self.assertEqual(self.client.get("/data/shayari.txt").status_code,404)
        self.assertEqual(self.client.get("/").status_code,200)

    def test_db_failure(self):
        with tempfile.TemporaryDirectory() as d:
            self.app.config["DATABASE"]=Path(d)/"no-dir"/"missing.db"
            self.assertEqual(self.wish("Akash").status_code,503)

    def test_rate_limit(self):
        self.app.config["RATE_LIMIT"]=1
        self.assertEqual(self.wish("Akash").status_code,200)
        self.assertEqual(self.wish("Akash").status_code,429)

    def test_reimport(self):
        with tempfile.TemporaryDirectory() as d:
            destination=Path(d)/"test.db"
            self.assertEqual(import_database(destination=destination),41)
            self.assertEqual(import_database(destination=destination),41)
            with sqlite3.connect(destination) as db:
                self.assertEqual(db.execute("SELECT count(*) FROM shayari").fetchone()[0],41)

if __name__=="__main__":
    unittest.main()
