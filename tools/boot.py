"""Add the first paint block to every page in the Pages build.

A page is assembled by several scripts. Without this block a visitor sees the
older layout first and then watches it jump to the current one. The block links
the stylesheets before the first paint, asks for the modules early, and holds a
plain title card in front of the page until the layout has settled.

Versions are read from the loader and the modules, so nothing here needs an edit
when a file gets a new version.
"""
import hashlib
import html
import re
from pathlib import Path

MARK = re.compile(rb'<!--atlas-boot-->.*?<!--/atlas-boot-->', re.S)
STATIC = re.compile(r'''(?:^|[\n;])\s*import\s*(?:[^'"();]*?\sfrom\s*)?['"](\.{1,2}/[^'"]+|/atlas/study/[^'"]+)['"]''')

STYLE = '''html.at-boot body{visibility:hidden}html.at-boot body #v3dLoading.loading.loading{visibility:hidden!important}html.at-boot body *{transition:none!important}html.at-boot dialog[open]{visibility:visible}
#atBoot{position:fixed;inset:0;z-index:2147483000;display:grid;place-content:center;justify-items:center;gap:14px;background:#080b11;color:#f4f7fd;text-align:center;font-family:Figtree,"Segoe UI",sans-serif;transition:opacity .24s ease-out;padding:24px;box-sizing:border-box}
#atBoot>img{position:absolute;left:clamp(16px,4vw,56px);top:20px;width:98px;height:auto}
#atBoot>b{font-weight:600;font-size:clamp(30px,4vw,60px);line-height:1.05;letter-spacing:-.045em;max-width:18ch}
#atBoot>small{font-size:15px;color:#aab8cf}
#atBoot>i{width:min(240px,60vw);height:2px;border-radius:2px;background:#ffffff1f;overflow:hidden;position:relative}
#atBoot>i:after{content:"";position:absolute;inset:0;width:38%;background:#7ea6ff;border-radius:2px;animation:atBoot 1.1s ease-in-out infinite alternate}
@keyframes atBoot{to{transform:translateX(163%)}}
#atBoot.gone{opacity:0;pointer-events:none}
@media(prefers-reduced-motion:reduce){#atBoot{transition:none}#atBoot>i:after{animation:none;width:100%}}
@media print{#atBoot{display:none}html.at-boot body{visibility:visible}}'''

SCRIPT = '''(()=>{const H=document.documentElement,c=document.createElement('div');c.id='atBoot';c.setAttribute('aria-hidden','true');
c.innerHTML=%s;H.classList.add(%s,'at-boot');H.append(c);let done=false;
const end=why=>{if(done)return;done=true;H.dataset.boot=why==='settled'?why:'limit';requestAnimationFrame(()=>{H.classList.remove('at-boot');c.classList.add('gone');setTimeout(()=>c.remove(),320)})};
window.AtlasBoot=end;document.addEventListener('DOMContentLoaded',()=>setTimeout(end,9000),{once:true});setTimeout(end,20000);
// Without the loader nothing would ever settle, so show the page as it is.
addEventListener('error',e=>{if(/\\/atlas\\/study\\.js/.test(e.target&&e.target.src||''))end()},true)})()'''


def crew(root: Path) -> str:
    """The ground crew of rollout.js, stamped with the file's own digest. A page is complete without it."""
    digest = hashlib.sha256((root / 'rollout.js').read_bytes()).hexdigest()[:12]
    return f'<script async src="/atlas/rollout.js?v={digest}"></script>'


def graph(root: Path, entries: list[str]) -> list[str]:
    """Static imports only. Optional viewers still load when they are opened."""
    seen: list[str] = []
    queue = list(entries)
    while queue:
        url = queue.pop(0)
        if url in seen:
            continue
        seen.append(url)
        path = root / url.split('?')[0].removeprefix('/atlas/')
        for ref in STATIC.findall(path.read_text(encoding='utf-8')):
            # Three.js is already requested by the page's own scene.
            if '/vendor/' not in ref:
                queue.append(ref if ref.startswith('/') else '/atlas/study/' + ref.removeprefix('./'))
    return seen


def pick(source: str, pattern: str) -> str:
    found = re.findall(pattern, source)
    if len(set(found)) != 1:
        raise ValueError(f'Expected one loader entry for {pattern}, found {found}')
    return found[0]


def blocks(root: Path) -> tuple[str, str]:
    """Return the stylesheet and module tags for a sheet and for the front page."""
    js = (root / 'study.js').read_text(encoding='utf-8')
    new = re.search(r"\[('folio'[^\]]*)\]\.includes\(file\)\?(\d+):(\d+)", js)
    if not new:
        raise ValueError('Stylesheet versions not found in study.js')
    recent = re.findall(r"'([a-z-]+)'", new[1])

    def css(name: str) -> str:
        return f'/atlas/study/{name}.css?v={new[2] if name in recent else new[3]}'

    exhibit = pick(js, r"'(/atlas/study/exhibit\.css\?v=\d+)'")
    lobby = [pick(js, r"'(/atlas/study/lobby\.css\?v=\d+)'"), pick(js, r"'(/atlas/study/finder\.css\?v=\d+)'")]
    sheet = [css('pegasus'), exhibit, *map(css, ['folio', 'pegasus-sheet', 'hangar', 'studio', 'companion'])]
    home = [css('pegasus'), *lobby, css('pegasus-home')]
    entry = {n: pick(js, rf"import\('(/atlas/study/{n}\.js\?v=\d+)'\)") for n in ['access', 'pegasus', 'exhibit', 'lobby']}

    def tags(styles: list[str], modules: list[str]) -> str:
        return ('<link rel="preload" as="font" type="font/woff2" crossorigin href="/atlas/study/figtree-latin.woff2">'
                + ''.join(f'<link rel="stylesheet" href="{u}">' for u in styles)
                # A modulepreload link would lock the page's import map in some browsers.
                + ''.join(f'<link rel="preload" as="script" crossorigin href="{u}">' for u in graph(root, modules)))

    return (tags(sheet, [entry['pegasus'], entry['exhibit'], entry['access']]),
            tags(home, [entry['lobby'], entry['access']]))


def add(page: bytes, links: str, kind: str, name: str, note: str, after: str = '') -> bytes:
    card = ('<img src="/atlas/study/pegasus-wordmark.svg" alt="">'
            f'<b>{html.escape(name)}</b><small>{html.escape(note)}</small><i></i>')
    literal = "'" + card.replace('\\', '\\\\').replace("'", "\\'") + "'"
    block = (f'<!--atlas-boot-->{links}<style>{STYLE}</style><script>{SCRIPT % (literal, repr(kind))}</script>{after}<!--/atlas-boot-->').encode()
    page = MARK.sub(b'', page)
    if page.count(b'</head>') < 1:
        raise ValueError('Page has no head')
    return page.replace(b'</head>', block + b'</head>', 1)


def write(root: Path, catalog: dict) -> None:
    sheet, home = blocks(root)
    after = crew(root)
    front = root / 'index.html'
    front.write_bytes(add(front.read_bytes(), home, 'pg-home', 'Cashio Arms Atlas', f'{len(catalog)} live 3D exhibits', after))
    for key, item in catalog.items():
        page = root / key / 'index.html'
        page.write_bytes(add(page.read_bytes(), sheet, 'pg-sheet', item.get('name') or key.upper(), f'Sheet {key.upper()}', after))
    print(f'Added the first paint block to {len(catalog) + 1} pages')
