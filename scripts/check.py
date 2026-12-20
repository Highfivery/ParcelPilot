"""Read-only syntax and cache key checks."""
import hashlib
import re
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
dist = root / 'dist'
for path in [*dist.glob('*.js'), root / 'test-model.cjs',
             *root.glob('scripts/*.mjs'), *root.glob('tests/*.mjs')]:
    subprocess.run(['node', '--check', path], check=True)
html = (dist / 'index.html').read_text()
assets = re.findall(r'"([\w.-]+\.(?:js|css))\?v=([a-f0-9]+)"', html)
expected = {p.name for p in dist.iterdir() if p.suffix in {'.css', '.js'}} - {'sw.js'}
if sorted(name for name, _ in assets) != sorted(expected):
    raise SystemExit('Check for duplicate, missing or unversioned JS and CSS references')
for name, value in assets:
    if hashlib.sha256((dist / name).read_bytes()).hexdigest()[:12] != value:
        raise SystemExit(f'Stale hash for {name}. Review changes before running version-assets.py')
subprocess.run(['python3', root / 'version-assets.py', '--check'], check=True)
print(f'Syntax, {len(assets)} asset hashes and offline cache verified')
