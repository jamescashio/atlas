"""Give the shared Study loader a content-specific URL in the Pages build."""
import hashlib
import json
import re
import subprocess
from pathlib import Path


def version_study(root: Path, write: bool = False) -> str:
    version = hashlib.sha256((root / 'study.js').read_bytes()).hexdigest()[:16]
    catalog = json.loads((root / 'study/catalog.json').read_text(encoding='utf-8'))
    if len(catalog) != 114 or not all(re.fullmatch(r'[a-z]{1,2}-\d\d', key) for key in catalog):
        raise ValueError('Invalid Atlas register')
    pages = [root / 'index.html', *(root / key / 'index.html' for key in catalog)]
    tag = re.compile(rb'(?<=src="/atlas/study\.js\?v=)[0-9a-f]+(?=")')
    for page in pages:
        before = page.read_bytes()
        after, count = tag.subn(version.encode('ascii'), before)
        if count != 1:
            raise ValueError(f'{page} must contain exactly one Study script tag')
        if write and after != before:
            page.write_bytes(after)
    print(f'Validated {len(pages)} pages for /atlas/study.js?v={version}')
    return version


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--write', action='store_true', help='Rewrite only the disposable Pages build')
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    version_study(root, write=args.write)
    if args.write:
        # The Pages job packs this disposable working directory. Build the
        # data for the linked viewers here so no cross-page embedding is needed.
        subprocess.run(["node", "tools/build_scenes.cjs"], cwd=root, check=True)
