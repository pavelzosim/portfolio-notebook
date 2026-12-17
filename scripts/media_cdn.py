"""Verify the public R2 mirror, restore a checkout, or prepare the Pages artifact."""
import argparse
import hashlib
import json
import re
import time
from http.client import HTTPException
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, unquote
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "public/media"
MANIFEST = ROOT / "scripts/media-manifest.json"
CDN = "https://media.pavelzosim.com/"
SITE = ROOT / "_site"


def fetch(key, method):
    for attempt in range(4):
        try:
            request = Request(CDN + quote(key), method=method,
                              headers={"User-Agent": "PavelZosim-SiteBuild/1.0"})
            with urlopen(request, timeout=120) as response:
                return response.headers if method == "HEAD" else response.read()
        except (OSError, HTTPException) as error:
            if attempt == 3:
                raise RuntimeError(f"{method} failed for {key}") from error
            time.sleep(2 ** attempt)


def verify(path):
    key = path.relative_to(MEDIA).as_posix()
    data = path.read_bytes()
    headers = fetch(key, "HEAD")
    if (int(headers.get("Content-Length", -1)) != len(data)
            or headers.get("ETag", "").strip('"') != hashlib.md5(data, usedforsecurity=False).hexdigest()):
        if fetch(key, "GET") != data:
            raise ValueError(key)
    return key, hashlib.sha256(data).hexdigest()


def restore(item):
    key, digest = item
    path = MEDIA / key
    if not path.resolve().is_relative_to(MEDIA):
        raise ValueError((path.resolve(), MEDIA))
    if path.exists():
        data = path.read_bytes()
    else:
        data = fetch(key, "GET")
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(key)
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("xb") as dest:
            dest.write(data)


def prepare(files):
    if not (SITE / "index.html").is_file():
        raise ValueError("Build _site first")
    for key, digest in files.items():
        path = SITE / "public/media" / key
        if not path.resolve().is_relative_to(SITE / "public/media") or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError(key)
    changes = {}
    for path in SITE.rglob("*"):
        if path.suffix.lower() not in {".html", ".css", ".js", ".json", ".xml", ".txt"} or not path.is_file():
            continue
        text = path.read_text(encoding="utf8")
        if "/public/media/" not in text:
            continue
        for key in re.findall(r'/public/media/([^"\x27?\\<>#]+)', text):
            if unquote(key) not in files:
                raise ValueError((path, key))
        changes[path] = re.sub(r'(?:https://(?:www\.)?pavelzosim\.com)?/public/media/', CDN, text)
    for path, text in changes.items():
        path.write_text(text, encoding="utf8", newline="\n")
    for key in files:
        (SITE / "public/media" / key).unlink()
    print(len(changes), "files rewritten")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["verify", "restore", "prepare"])
    action = parser.parse_args().action
    with ThreadPoolExecutor(6) as pool:
        if action == "verify":
            paths = sorted(p for p in MEDIA.rglob("*") if p.suffix.lower() in
                           {".jpg", ".svg", ".mp4", ".gif", ".png", ".webp"} and p.is_file())
            files = dict(pool.map(verify, paths))
            if not files:
                raise ValueError("No local media")
            MANIFEST.write_text(json.dumps(files, indent=2) + "\n", encoding="utf8", newline="\n")
        else:
            files = json.loads(MANIFEST.read_text(encoding="utf8"))
            if action == "restore":
                list(pool.map(restore, files.items()))
            else:
                prepare(files)
    print(action, len(files))
