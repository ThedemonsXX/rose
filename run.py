#!/usr/bin/env python3
"""Build and serve the Rose of Words experience."""

from pathlib import Path
import argparse
import http.server
import os
import shutil
import socketserver
import subprocess
import sys
import threading
import webbrowser
from zipfile import ZIP_DEFLATED, ZipFile


ROOT = Path(__file__).resolve().parent
TEMPLATES = ROOT / "templates"
ASSETS = ROOT / "assets"
GENERATED = ROOT / "generated_site"
DIST = ROOT / "dist"


def log(message: str) -> None:
    print(f"[rose-of-words] {message}")


def build() -> None:
    required = [
        TEMPLATES / "index.html",
        TEMPLATES / "css" / "style.css",
        TEMPLATES / "js" / "main.js",
        ROOT / "translations.json",
    ]
    missing = [str(path.relative_to(ROOT)) for path in required if not path.exists()]
    if missing:
        raise FileNotFoundError("Missing required files:\n  " + "\n  ".join(missing))

    GENERATED.mkdir(parents=True, exist_ok=True)
    for child in GENERATED.iterdir():
        if child.is_dir():
            shutil.rmtree(child)
        else:
            child.unlink()

    shutil.copytree(TEMPLATES, GENERATED, dirs_exist_ok=True)
    if ASSETS.exists():
        shutil.copytree(ASSETS, GENERATED / "assets", dirs_exist_ok=True)
    shutil.copy2(ROOT / "translations.json", GENERATED / "translations.json")
    log(f"Generated website in {GENERATED}")


def make_zip() -> Path:
    DIST.mkdir(parents=True, exist_ok=True)
    archive = DIST / "rose-of-words.zip"
    excluded_names = {".DS_Store", ".gitkeep"}
    with ZipFile(archive, "w", ZIP_DEFLATED) as zip_file:
        for path in GENERATED.rglob("*"):
            if (
                path.is_file()
                and path.name not in excluded_names
                and not path.name.endswith(".pyc")
                and "__pycache__" not in path.parts
            ):
                zip_file.write(path, path.relative_to(GENERATED))
    log(f"Created archive: {archive}")
    return archive


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def serve(port: int, open_browser: bool = True) -> None:
    os.chdir(GENERATED)
    handler = http.server.SimpleHTTPRequestHandler
    try:
        with ReusableTCPServer(("", port), handler) as httpd:
            url = f"http://127.0.0.1:{port}"
            log(f"Serving at {url}")
            log("Press Ctrl+C to stop.")
            if open_browser:
                threading.Timer(0.8, lambda: webbrowser.open(url)).start()
            httpd.serve_forever()
    except KeyboardInterrupt:
        log("Server stopped.")
    except OSError as exc:
        print(f"[rose-of-words] Error: could not start server on port {port}: {exc}", file=sys.stderr)
        raise


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Generate and serve Rose of Words")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--no-server", action="store_true", help="Generate and package without serving")
    parser.add_argument("--no-open", action="store_true", help="Do not open the browser")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        build()
        make_zip()
        if args.no_server:
            return 0
        if args.no_open:
            log("Browser launch disabled.")
        serve(args.port, open_browser=not args.no_open)
        return 0
    except Exception as exc:
        print(f"[rose-of-words] Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
