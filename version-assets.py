from pathlib import Path
import hashlib,re
root = Path(__file__).parent / 'dist'
page = root / 'index.html'
def version(match):
    name = match[1]
    return name + '?v=' + hashlib.sha256((root/name).read_bytes()).hexdigest()[:12]
page.write_text(re.sub(r'(?<=")([\w.-]+\.(?:js|css))(?:\?v=[a-f0-9]+)?(?=")',version,page.read_text()))
