#!/usr/bin/env python3
"""Audit the built static site before switching the production domain."""

from __future__ import annotations

import json
import re
import sys
import tempfile
import urllib.parse
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from build_github_pages import validate_discovery


ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "_site"
DOMAIN = "www.pavelzosim.com"


class DocumentParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.references: list[tuple[str, str, bool]] = []
        self.images_without_alt = 0
        self.ids: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        shape = values.get("data-material-shape")
        interactive_control = tag == "a" and shape and values.get("href") == f"#{shape}"
        for attribute in ("href", "src", "poster"):
            if values.get(attribute):
                self.references.append((attribute, values[attribute] or "", bool(interactive_control)))
        if values.get("id"):
            self.ids.append(values["id"] or "")
        if tag == "img" and not (values.get("alt") or "").strip():
            self.images_without_alt += 1


def local_target(value: str, document_path: Path | None = None) -> Path | None:
    parsed = urllib.parse.urlparse(value)
    if parsed.scheme in {"mailto", "tel", "data", "javascript"} or value.startswith("#"):
        if value.startswith("#") and document_path is not None:
            return document_path
        return None
    if parsed.scheme in {"http", "https"} and parsed.netloc.lower() != DOMAIN:
        return None
    if parsed.netloc and parsed.netloc.lower() != DOMAIN:
        return None
    path = urllib.parse.unquote(parsed.path)
    if not path and document_path is not None:
        target = document_path
    elif path.startswith("/"):
        target = SITE / path.lstrip("/")
    elif path and document_path is not None:
        target = document_path.parent / path
    else:
        return None
    if path.endswith("/") or target.is_dir():
        target = target / "index.html"
    elif not target.suffix and not target.exists():
        target = target / "index.html"
    return target.resolve()


def fragment_is_valid(fragment: str, identifiers: set[str]) -> bool:
    return not fragment or urllib.parse.unquote(fragment) in identifiers


def media_manifest_key(value: str) -> str | None:
    parsed = urllib.parse.urlsplit(value)
    if parsed.scheme in {"http", "https"} and parsed.netloc.lower() == "media.pavelzosim.com":
        return urllib.parse.unquote(parsed.path.lstrip("/"))
    return None


def production_output_violations(site: Path) -> list[str]:
    """Require a built site and reject authoring-only post sources in it."""
    if not site.is_dir():
        return ["Production output directory is missing"]
    required = ("index.html", "content/posts/index.json")
    missing = [relative for relative in required if not (site / relative).is_file()]
    if missing:
        return [f"Production output is incomplete; missing {relative}" for relative in missing]

    posts = site / "content" / "posts"
    forbidden = ("drafts", "atlas-html", "index-json-entry.json")
    return [
        f"Forbidden authoring path in production output: content/posts/{relative}"
        for relative in forbidden
        if (posts / relative).exists()
    ]


def check_production_output_examples() -> None:
    """Prove missing builds and each forbidden authoring path fail in isolation."""
    with tempfile.TemporaryDirectory(prefix="atlas-production-output-") as temporary:
        root = Path(temporary) / "_site"
        assert "Production output directory is missing" in production_output_violations(root)

        root.mkdir()
        (root / "index.html").write_text("<!doctype html>", encoding="utf-8")
        posts = root / "content" / "posts"
        posts.mkdir(parents=True)
        (posts / "index.json").write_text('{"records":[]}', encoding="utf-8")
        assert production_output_violations(root) == []

        for relative in ("drafts/example.html", "atlas-html/example.html", "index-json-entry.json"):
            isolated = Path(temporary) / relative.replace("/", "_")
            site = isolated / "_site"
            content_posts = site / "content" / "posts"
            content_posts.mkdir(parents=True)
            (site / "index.html").write_text("<!doctype html>", encoding="utf-8")
            (content_posts / "index.json").write_text('{"records":[]}', encoding="utf-8")
            forbidden = content_posts / relative
            if relative.endswith(".html"):
                forbidden.parent.mkdir(parents=True, exist_ok=True)
            forbidden.write_text("forbidden", encoding="utf-8")
            violations = production_output_violations(site)
            marker = relative.split("/", maxsplit=1)[0]
            assert any(marker in violation for violation in violations), (relative, violations)
    print("Production output examples: 5 PASS")


def check_media_reference_examples() -> None:
    """Keep the R2 URL-to-manifest check honest with isolated examples."""
    manifest = {"posts/example/image.webp"}
    assert media_manifest_key("https://media.pavelzosim.com/posts/example/image.webp") in manifest
    assert media_manifest_key("https://media.pavelzosim.com/posts/missing/image.webp") not in manifest
    assert media_manifest_key("https://example.com/posts/example/image.webp") is None


def check_fragment_examples() -> None:
    """Exercise both a valid and a broken authored anchor."""
    identifiers = {"section-1", "table-of-contents"}
    assert fragment_is_valid("section-1", identifiers)
    assert not fragment_is_valid("missing-section", identifiers)
    parser = DocumentParser()
    parser.feed(
        '<a href="#cube" data-material-shape="cube">Switch</a>'
        '<a href="#cube">Regular link</a>'
    )
    assert parser.references == [("href", "#cube", True), ("href", "#cube", False)]
    unchecked = [
        value
        for attribute, value, interactive_control in parser.references
        if attribute == "href" and not interactive_control
    ]
    assert unchecked == ["#cube"]
    assert not fragment_is_valid(urllib.parse.urlsplit(unchecked[0]).fragment, set())


def main() -> int:
    check_media_reference_examples()
    check_fragment_examples()
    check_production_output_examples()
    output_errors = production_output_violations(SITE)
    if output_errors:
        for error in output_errors:
            print(f"ERROR: {error}")
        print(f"Result: {len(output_errors)} error(s), 0 warning(s)")
        return 1
    errors: list[str] = []
    warnings: list[str] = []
    canonicals: dict[str, str] = {}
    titles: dict[str, str] = {}
    document_ids: dict[Path, set[str]] = {}
    references_to_check: list[tuple[Path, str, str, bool]] = []
    media_manifest = set(json.loads((ROOT / "scripts" / "media-manifest.json").read_text(encoding="utf-8")))
    documents = list(SITE.rglob("*.html"))
    for path in documents:
        relative = path.relative_to(SITE).as_posix()
        text = path.read_text(encoding="utf-8")
        if re.search(r"wixstatic|_functions/getPostData|wix\.com/blog/", text, re.I):
            errors.append(f"Wix runtime/reference remains: {relative}")
        parser = DocumentParser()
        parser.feed(text)
        if parser.images_without_alt:
            warnings.append(f"{relative}: {parser.images_without_alt} image(s) without alt")
        duplicate_ids = sorted(identifier for identifier, count in Counter(parser.ids).items() if count > 1)
        if duplicate_ids:
            errors.append(f"Duplicate HTML ids in {relative}: {', '.join(duplicate_ids)}")
        document_ids[path.resolve()] = set(parser.ids)
        for _, value, _ in parser.references:
            target = local_target(value, path)
            if target is not None:
                if not target.is_relative_to(SITE.resolve()):
                    errors.append(f"Internal reference escapes generated site in {relative}: {value}")
                elif not target.exists():
                    errors.append(f"Broken internal reference in {relative}: {value}")
            media_key = media_manifest_key(value)
            if media_key is not None and media_key not in media_manifest:
                errors.append(f"Missing published media manifest entry in {relative}: {value}")
        references_to_check.extend(
            (path.resolve(), attribute, value, interactive_control)
            for attribute, value, interactive_control in parser.references
        )
        canonical = re.search(r'<link\b[^>]*rel=["\']canonical["\'][^>]*href=["\']([^"\']+)', text, re.I)
        if canonical and 'data-atlas-redirect' not in text:
            url = canonical.group(1)
            if url in canonicals:
                errors.append(f"Duplicate canonical {url}: {canonicals[url]} and {relative}")
            canonicals[url] = relative
        title = re.search(r"<title>(.*?)</title>", text, re.I | re.S)
        if title:
            normalized = re.sub(r"\s+", " ", title.group(1)).strip()
            if normalized in titles:
                warnings.append(f"Duplicate title: {titles[normalized]} and {relative}")
            titles[normalized] = relative

    for source_path, attribute, value, interactive_control in references_to_check:
        if attribute != "href" or interactive_control:
            continue
        fragment = urllib.parse.urlsplit(value).fragment
        if not fragment:
            continue
        target = local_target(value, source_path)
        if target is None or target.suffix.lower() != ".html" or target not in document_ids:
            continue
        if not fragment_is_valid(fragment, document_ids[target]):
            errors.append(f"Broken internal fragment in {source_path.relative_to(SITE)}: {value}")

    registry = json.loads((SITE / "content" / "posts" / "index.json").read_text(encoding="utf-8"))
    records = [record for record in registry["records"] if record.get("state") == "published" and record.get("indexable", True)]
    projects = json.loads((SITE / "content/projects/index.json").read_text(encoding="utf-8"))["projects"]
    for view, expected in (
        ("blog", [record["localPath"] for record in records]),
        ("tools", [record["localPath"] for record in records if record.get("resource")]),
        ("projects", [f"/projects/{project['slug']}/" for project in projects]),
    ):
        document = (SITE / view / "index.html").read_text(encoding="utf-8")
        parser = DocumentParser()
        parser.feed(document)
        links = {value for attribute, value, _ in parser.references if attribute == "href"}
        for href in expected:
            if href not in links:
                errors.append(f"Missing static catalogue link in {view}/: {href}")
        if len(re.findall(r"<h1(?:\s|>)", document, re.I)) != 1:
            errors.append(f"Catalogue must have one static h1: {view}/")
    for record in records:
        route = SITE / "post" / record["slug"] / "index.html"
        text = route.read_text(encoding="utf-8")
        for marker in ('name="description"', 'property="og:title"', 'name="twitter:card"', 'application/ld+json', 'data-atlas-analytics', '<h1'):
            if marker not in text:
                errors.append(f"Missing {marker} in post/{record['slug']}")
    tool_registry = json.loads((SITE / "content" / "online-tools" / "index.json").read_text(encoding="utf-8"))
    for record in tool_registry["records"]:
        required = {"id", "title", "slug", "kind", "summary", "localPath", "publicUrl", "image", "imageAlt", "tags", "datePublished", "dateModified", "state", "indexable"}
        if required - record.keys():
            errors.append(f"Incomplete online tool registry: {record.get('id')}")
        if record.get("state") != "published" or not record.get("indexable"):
            continue
        route = SITE / urllib.parse.urlsplit(record["publicUrl"]).path.lstrip("/") / "index.html"
        if not route.exists():
            errors.append(f"Missing online tool route: {record['publicUrl']}")
            continue
        text = route.read_text(encoding="utf-8")
        for marker in ('name="description"', 'property="og:image"', 'name="twitter:image"', 'application/ld+json', 'WebApplication', 'data-atlas-analytics'):
            if marker not in text:
                errors.append(f"Missing {marker} in online tool {record['slug']}")
        if len(re.findall(r"<h1(?:\s|>)", text, re.I)) != 1:
            errors.append(f"Online tool must have one h1: {record['slug']}")
        for payload in re.findall(r'<script type="application/ld\+json">(.*?)</script>', text, re.S):
            try:
                json.loads(payload)
            except ValueError:
                errors.append(f"Invalid online tool JSON-LD: {record['slug']}")
        image = record["image"]
        prefix = "https://media.pavelzosim.com/"
        if image.startswith(prefix):
            manifest = json.loads((ROOT / "scripts/media-manifest.json").read_text(encoding="utf-8"))
            found = urllib.parse.unquote(image[len(prefix):]) in manifest
        else:
            found = (SITE / image.lstrip("/")).is_file()
        if not found:
            errors.append(f"Missing online tool social image: {record['slug']}")
    sitemap = (SITE / "sitemap.xml").read_text(encoding="utf-8")
    redirects = json.loads((SITE / "content/redirects.json").read_text(encoding="utf-8"))
    for source, target in redirects.items():
        document = (SITE / source.lstrip("/") / "index.html").read_text(encoding="utf-8")
        canonical = "https://www.pavelzosim.com" + target
        if f'content="0;url={canonical}"' not in document or f'rel="canonical" href="{canonical}"' not in document:
            errors.append(f"Invalid legacy redirect: {source}")
        if f'<loc>https://www.pavelzosim.com{source}</loc>' in sitemap or 'data-atlas-analytics' in document:
            errors.append(f"Redirect must not enter sitemap or collect analytics: {source}")
    sitemap_count = len(re.findall(r"<url>", sitemap))
    try:
        validate_discovery()
    except (RuntimeError, OSError) as error:
        errors.append(str(error))

    print(f"Audited {len(documents)} HTML documents, {len(records)} posts, and {sitemap_count} sitemap URLs")
    for warning in warnings:
        print(f"WARNING: {warning}")
    for error in sorted(set(errors)):
        print(f"ERROR: {error}")
    print(f"Result: {len(set(errors))} error(s), {len(warnings)} warning(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
