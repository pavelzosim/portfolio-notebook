# /// script
# dependencies = ["boto3==1.45.2"]
# ///
"""Inventory by default. Upload only missing files, never delete or overwrite."""
import argparse
import hashlib
import re
import sys
from pathlib import Path

import boto3
from botocore.config import Config

ROOT = Path(__file__).resolve().parents[1] / "public/media"
BUCKET = "pavelzosim-media"
TYPES = {".jpg": "image/jpeg", ".svg": "image/svg+xml", ".mp4": "video/mp4",
         ".gif": "image/gif", ".png": "image/png", ".webp": "image/webp"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--upload", action="store_true")
    args = parser.parse_args()
    files = {p.relative_to(ROOT).as_posix(): p for p in sorted(ROOT.rglob("*"))
             if p.suffix.lower() in TYPES and p.is_file()}
    if not files or any(not p.resolve().is_relative_to(ROOT) for p in files.values()):
        sys.exit("Missing or unsafe media paths")
    print(len(files), "files,", sum(p.stat().st_size for p in files.values()), "bytes")
    if not args.upload:
        return
    account, access, secret = (input().strip() for _ in range(3))
    if not re.fullmatch("[0-9a-fA-F]{32}", account) or not access or not secret:
        sys.exit("Invalid credentials")
    client = boto3.client("s3", region_name="auto",
        endpoint_url=f"https://{account}.r2.cloudflarestorage.com",
        aws_access_key_id=access, aws_secret_access_key=secret,
        config=Config(signature_version="s3v4", request_checksum_calculation="when_required"))
    pages = client.get_paginator("list_objects_v2").paginate(Bucket=BUCKET)
    existing = {o["Key"]: o["ETag"] for page in pages for o in page.get("Contents", [])}
    uploaded = 0
    for key, path in files.items():
        data = path.read_bytes()
        etag = '"' + hashlib.md5(data, usedforsecurity=False).hexdigest() + '"'
        if key in existing:
            if existing[key] != etag:
                sys.exit(f"Different remote file, refusing overwrite: {key}")
            continue
        result = client.put_object(Bucket=BUCKET, Key=key, Body=data, IfNoneMatch="*",
            ContentType=TYPES[path.suffix.lower()], CacheControl="public, max-age=3600")
        if result["ETag"] != etag:
            sys.exit(f"Checksum mismatch: {key}")
        uploaded += 1
    print(uploaded, "uploaded,", len(files), "checksums matched")


if __name__ == "__main__":
    main()
