"""Refresh HTML fingerprints and the integrity-checked offline shell."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import re

parser = argparse.ArgumentParser()
parser.add_argument('--check', action='store_true', help='fail on stale assets without rewriting')
check = parser.parse_args().check
root = Path(__file__).resolve().parent / 'dist'
page = root / 'index.html'
worker = root / 'sw.js'


def update(path, content):
    if content != path.read_text():
        if check:
            raise SystemExit(f'Stale {path.name}. Run npm run build.')
        path.write_text(content)


def version(match):
    name = match[1]
    return name + '?v=' + hashlib.sha256((root / name).read_bytes()).hexdigest()[:12]


html = re.sub(r'(?<=")([\w.-]+\.(?:js|css))(?:\?v=[a-f0-9]+)?(?=")', version, page.read_text())
update(page, html)
manifest = json.loads((root / 'manifest.webmanifest').read_text())
paths = {'index.html', *(icon['src'] for icon in manifest['icons'])}
paths.update(re.findall(r'(?:src|href)="([^"]+)"', html))
files = {}
for path in sorted(paths):
    if not re.fullmatch(r'[\w-]+\.(?:html|css|js|webmanifest|png)(?:\?v=[a-f0-9]+)?', path):
        raise SystemExit(f'Unexpected offline asset: {path}')
    digest = hashlib.sha256((root / path.split('?')[0]).read_bytes()).digest()
    files[path] = 'sha256-' + base64.b64encode(digest).decode()

# Include worker logic so a cache is never reused across different releases.
header, logic = worker.read_text().split('\n\n', 1)
assets = json.dumps(files, indent=2)
revision = hashlib.sha256((assets + logic).encode()).hexdigest()[:20]
update(worker, header.splitlines()[0] + f"\nconst revision = '{revision}'\nconst files = {assets}\n\n" + logic)
