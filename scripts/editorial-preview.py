"""Prepare a browsable copy of prerendered pages for offline editorial review."""
import os
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import urlsplit

source, output = map(Path, sys.argv[1:])
shutil.copytree(source, output)


def relative_url(url, page):
    parts = urlsplit(url)
    if not parts.path.startswith("/") or parts.netloc or parts.scheme:
        return url
    target = output / parts.path.lstrip("/")
    if target.is_dir():
        target = target / "index.html"
    return parts._replace(path=os.path.relpath(target, page.parent)).geturl()


for page in output.rglob("*.html"):
    html = page.read_text()
    html = re.sub(r"<script\b[^>]*>.*?</script>", "", html, flags=re.S | re.I)
    html = re.sub(r'<link\b(?=[^>]*\brel="modulepreload")[^>]*>', "", html)
    html = re.sub(r'\b(href|src)="([^"]*)"', lambda m: f'{m[1]}="{relative_url(m[2], page)}"', html)
    page.write_text(html)

for sheet in output.rglob("*.css"):
    css = re.sub(r"""url\((["']?)(/[^)'"]+)\1\)""",
                 lambda m: f"url({m[1]}{relative_url(m[2], sheet)}{m[1]})",
                 sheet.read_text())
    sheet.write_text(css)
