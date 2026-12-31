"""Flask API and server-authoritative IST celebration clock."""
import os
import sqlite3
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta
from threading import Lock
from zoneinfo import ZoneInfo
from flask import Flask, jsonify, render_template, request
from database import DB, ROOT, lookup, normalize

IST = ZoneInfo("Asia/Kolkata")
TARGET = datetime(2027, 1, 1, tzinfo=IST)

def create_app(config=None):
    app = Flask(__name__)
    app.config.update(DATABASE=DB, MAX_CONTENT_LENGTH=4096, TEST_CLOCK=None,
                      RATE_LIMIT=60)
    if config:
        app.config.update(config)
    hits = defaultdict(deque)
    lock = Lock()

    def now():
        if app.config["TEST_CLOCK"] is not None:
            return app.config["TEST_CLOCK"]().astimezone(IST)
        return datetime.now(IST)

    def clock():
        value = now()
        return {"server_time": value.isoformat(), "target": TARGET.isoformat(),
                "server_ms": int(value.timestamp()*1000),
                "target_ms": int(TARGET.timestamp()*1000),
                "celebrating": value >= TARGET,
                "greeting_type": "new_year" if value >= TARGET else "advance"}

    @app.after_request
    def headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        if request.path.startswith("/api/") or request.path == "/":
            response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/")
    def home():
        return render_template("index.html", clock=clock(), has_music=(ROOT / "static/audio/celebration.mp3").is_file())

    @app.get("/api/time")
    def get_time():
        return jsonify(clock())

    @app.post("/api/shayari")
    def get_shayari():
        tick = time.monotonic()
        with lock:
            # Prune idle addresses; the limit is intentionally process-local.
            for ip in list(hits):
                if not hits[ip] or hits[ip][-1] <= tick - 60:
                    del hits[ip]
            bucket = hits[request.remote_addr or "unknown"]
            while bucket and bucket[0] <= tick - 60:
                bucket.popleft()
            if len(bucket) >= app.config["RATE_LIMIT"]:
                return jsonify(success=False, error="Too many requests. Please try again in a minute."), 429
            bucket.append(tick)
        body = request.get_json(silent=True)
        if not isinstance(body, dict) or not isinstance(body.get("name"), str):
            return jsonify(success=False, error="Please enter your name."), 400
        name = " ".join(body["name"].split())
        if not normalize(name) or len(name) > 100 or any(ord(c) < 32 for c in name):
            return jsonify(success=False, error="Enter a name between 1 and 100 characters."), 400
        try:
            row, match = lookup(name, app.config["DATABASE"])
        except sqlite3.Error:
            app.logger.exception("Greeting lookup failed")
            return jsonify(success=False, error="Greetings are temporarily unavailable. Please try again."), 503
        if match == "ambiguous":
            return jsonify(success=False, code="ambiguous", error="More than one person has that first name. Please enter your full name."), 409
        status = clock()
        column = "new_year_shayari" if status["celebrating"] else "advance_shayari"
        return jsonify(success=True, name=name, matched=match != "common",
                       match_type=match, shayari=row[column], year=2027,
                       sender="Prince Gupta", **status)

    @app.errorhandler(413)
    def too_large(_):
        return jsonify(success=False, error="Request too large."), 413

    return app

app = create_app()

if __name__ == "__main__":
    # Local development only. Optional advancing test clock.
    test_start = os.environ.get("NEW_YEAR_TEST_START")
    if test_start:
        initial = datetime.fromisoformat(test_start)
        if initial.tzinfo is None:
            raise ValueError("NEW_YEAR_TEST_START needs a timezone offset.")
        started = time.monotonic()
        app.config["TEST_CLOCK"] = lambda: initial + timedelta(seconds=time.monotonic()-started)
        print("LOCAL TEST CLOCK ENABLED")
    app.run(host="127.0.0.1", port=int(os.environ.get("PORT", "5000")), debug=False)
