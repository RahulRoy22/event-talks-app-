import os
import time
import requests
import feedparser
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Cache configuration
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_DURATION = 300  # 5 minutes cache
_cache = {
    "data": None,
    "last_updated": 0
}

def fetch_and_parse_feed(force=False):
    now = time.time()
    if not force and _cache["data"] and (now - _cache["last_updated"] < CACHE_DURATION):
        return _cache["data"], False

    try:
        # Fetch raw data using requests with a timeout
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
        
        # Parse using feedparser
        feed = feedparser.parse(response.content)
        
        entries = []
        for entry in feed.entries:
            # Get updated date
            updated = entry.get("updated", "")
            
            # Extract HTML content
            content_html = ""
            if "content" in entry and entry.content:
                content_html = entry.content[0].value
            elif "summary" in entry:
                content_html = entry.summary
                
            entries.append({
                "id": entry.get("id", ""),
                "title": entry.get("title", ""),
                "link": entry.get("link", ""),
                "updated": updated,
                "content": content_html
            })
            
        _cache["data"] = entries
        _cache["last_updated"] = now
        return entries, True
    except Exception as e:
        print(f"Error fetching feed: {e}")
        # If there's an error but we have cached data, return cache
        if _cache["data"]:
            return _cache["data"], False
        raise e

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/release-notes")
def get_release_notes():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    try:
        entries, is_fresh = fetch_and_parse_feed(force=force_refresh)
        return jsonify({
            "status": "success",
            "fresh": is_fresh,
            "last_updated": time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(_cache["last_updated"])),
            "data": entries
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == "__main__":
    # Run server locally on port 5000
    app.run(debug=True, host="127.0.0.1", port=5000)
