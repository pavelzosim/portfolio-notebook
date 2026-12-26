#!/usr/bin/env python3
"""Run the complete local and GitHub Actions quality gate for Atlas."""

from __future__ import annotations

import argparse
import functools
import subprocess
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
TEST_ROOTS = (ROOT / "scripts", ROOT / "lab" / "atlas-ui")
EXCLUDED_PARTS = {".git", "_site", "node_modules", ".venv", "tmp", "__pycache__"}


def run(label: str, command: list[str]) -> None:
    print(f"\n== {label} ==", flush=True)
    print("$ " + " ".join(command), flush=True)
    subprocess.run(command, cwd=ROOT, check=True)


def discover_tests() -> list[Path]:
    return sorted(
        path
        for root in TEST_ROOTS
        for path in root.rglob("*.test.cjs")
        if not EXCLUDED_PARTS.intersection(path.relative_to(ROOT).parts)
    )


def run_browser_checks() -> None:
    class QuietHandler(SimpleHTTPRequestHandler):
        def log_message(self, format: str, *args: object) -> None:
            pass

        def copyfile(self, source, outputfile) -> None:
            try:
                super().copyfile(source, outputfile)
            except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                pass

    server = ThreadingHTTPServer(
        ("127.0.0.1", 0),
        functools.partial(QuietHandler, directory=str(ROOT / "_site")),
    )
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    origin = f"http://127.0.0.1:{server.server_port}"
    browser_commands = (
        ["node", "scripts/audit_canonical_browser.cjs", origin],
        ["node", "scripts/technical-plates.browser.cjs", origin, "edge" if sys.platform == "win32" else "chromium", "--production"],
        ["node", "scripts/flow.browser.cjs", origin, "/online-tools/flow-map-generator/"],
        ["node", "scripts/sdf.browser.cjs", origin, "/online-tools/sdf-texture-generator/"],
        ["node", "scripts/pbr-channel.browser.cjs", f"{origin}/online-tools/pbr-channel-packer/"],
        ["node", "scripts/material-map.browser.cjs", origin, "/online-tools/normal-map-generator/"],
        ["node", "scripts/material-map-quality.browser.cjs", origin, "/online-tools/normal-map-generator/"],
    )
    try:
        for command in browser_commands:
            run("Browser validation", command)
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-path", default="/", help="Production build base path")
    args = parser.parse_args()

    tests = discover_tests()
    if not tests:
        parser.error("No .test.cjs suites found in scripts/ or lab/atlas-ui/")
    run("Restore verified source media", [sys.executable, "scripts/media_cdn.py", "restore"])
    run("All Node test suites", ["node", "--test", *(str(path.relative_to(ROOT)) for path in tests)])
    run(
        "Production-like build",
        [sys.executable, "scripts/build_github_pages.py", "--base-path", args.base_path],
    )
    run("SEO, content, and link audit", [sys.executable, "scripts/audit_site.py"])
    run_browser_checks()
    run("Prepare production media URLs", [sys.executable, "scripts/media_cdn.py", "prepare"])
    run("Audit final production output", [sys.executable, "scripts/audit_site.py"])
    print("\nAtlas validation passed.", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
