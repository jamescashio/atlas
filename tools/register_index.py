"""Add plain language register text to the search index in the Pages build.

The index made with the scenes knows moving parts, specifications and notes.
A visitor types "stealth bomber" or "tank". Those words live on the register
cards and in study/register-words.json, so each exhibit gets a fourth entry:
[place, first sentence of its card, search words].
"""
import html
import json
import re
from pathlib import Path

ORIGIN = {'us': 'United States', 'cn': 'China', 'ru': 'Russia', 'kr': 'South Korea', 'fr': 'France', 'gb': 'United Kingdom',
          'tr': 'Türkiye', 'jp': 'Japan', 'il': 'Israel', 'au': 'Australia', 'nl': 'Netherlands', 'de': 'Germany', 'ee': 'Estonia',
          'ir': 'Iran', 'gcap': 'UK, Italy and Japan', 'in': 'India', 'eu': 'Europe', 'se': 'Sweden', 'br': 'Brazil', 'tw': 'Taiwan',
          'nde': 'Norway and Germany', 'ca': 'Canada', 'es': 'Spain'}


def text(markup: str) -> str:
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', markup))).strip()


def entries(root: Path) -> dict:
    catalog = json.loads((root / 'study/catalog.json').read_text(encoding='utf-8'))
    words = json.loads((root / 'study/register-words.json').read_text(encoding='utf-8'))
    page = (root / 'index.html').read_text(encoding='utf-8')
    cards = {}
    for card in re.findall(r'<article[^>]*class="card[^>]*>.*?</article>', page, re.S):
        code = re.search(r'/atlas/([a-z]{1,2}-\d\d)/', card)[1]
        heading = text(re.search(r'<h3[^>]*>(.*?)</h3>', card, re.S)[1])
        story = text(re.search(r'<p[^>]*>(.*?)</p>', card, re.S)[1])
        first = re.split(r'(?<=[a-z0-9)][.!?])\s+(?=[A-Z])', story, maxsplit=1)[0]
        cards[code] = (heading, first)
    if set(cards) != set(catalog) or set(words) != set(catalog):
        raise ValueError(f'Register text missing for {sorted((set(cards) | set(words)) ^ set(catalog))}')
    unknown = {v['origin'] for v in catalog.values()} - set(ORIGIN)
    if unknown:
        raise ValueError(f'No place name for {sorted(unknown)}')
    return {k: [ORIGIN[v['origin']], cards[k][1], cards[k][0] + ', ' + words[k]] for k, v in catalog.items()}


def write(root: Path) -> None:
    path = root / 'scenes/search.json'
    index = json.loads(path.read_text(encoding='utf-8'))
    extra = entries(root)
    if set(index) != set(extra):
        raise ValueError('Search index and register disagree')
    path.write_text(json.dumps({k: index[k][:3] + [extra[k]] for k in index}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'Added register text for {len(extra)} exhibits to the search index')
