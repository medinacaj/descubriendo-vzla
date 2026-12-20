"""Incremento sobre la instalación comercial del 20/12. Python 3.11."""
import hashlib
import html
import json
import os
from pathlib import Path
import re
import sys
import tempfile
from xml.etree import ElementTree

SRC = Path(__file__).resolve().parent / 'visibility'
HOST = 'descubriendovenezuela.pulsove.site'
URL = 'https://' + HOST
MANIFEST = SRC / 'checks.json'


def digest(data):
    return hashlib.sha256(data).hexdigest() if data is not None else None


def read(path):
    if path.is_symlink():
        raise ValueError(path)
    return path.read_bytes() if path.exists() else None


def once(s, old, new):
    if s.count(old) != 1:
        raise ValueError(old[:50])
    return s.replace(old, new)


def compact(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def build(site):
    out = {}

    def source(name):
        return (SRC / name).read_text(encoding='utf8')

    def current(name):
        return (site / name).read_text(encoding='utf8')

    for name in ['guia.css', 'imprimir.js']:
        out['anunciantes/' + name] = source(name)
    views = current('admin/commerce_views.php')
    art = re.search('<svg class="coast".*?</svg>', views)[0]
    out['anunciantes/index.html'] = once(source('index.html'), '<!-- paisaje -->', art)
    out['index.html'] = once(current('index.html'), '<a href="/admin/?v=anunciar">Solicitar propuesta',
        '<a class="learn" href="/anunciantes/">Comparar opciones</a><a href="/admin/?v=anunciar">Solicitar propuesta')
    out['guia.css'] = current('guia.css') + source('public.css')
    for name in ['admin/studio.css', 'admin/commerce.css']:
        out[name] = current(name) + source('office.css')
    views = once(views, "adTop($o['label']);", "$GLOBALS['publishedCard']=$o; adTop($o['label']);")
    out['admin/commerce_views.php'] = once(views, 'Ver negocios</a></nav>',
        'Ver negocios</a><a href="/anunciantes/">Comparar opciones</a></nav>')
    admin = once(current('admin/index.php'), '<meta name="robots" content="noindex,nofollow">', "'.$robots.'")
    out['admin/index.php'] = once(admin, 'function page($title){', 'function page($title){\n global $view;\n' + source('meta.inc'))
    sitemap = current('sitemap.xml')
    additions = ['/anunciantes/', '/admin/?v=empresas']
    out['sitemap.xml'] = once(sitemap, '</urlset>', ''.join(
        f'<url><loc>{URL}{path}</loc></url>\n' for path in additions if URL+path not in sitemap) + '</urlset>')
    ElementTree.fromstring(out['sitemap.xml'])
    places = {x['title']: x for x in json.loads(current('admin/base.json')).values()}
    for file in sorted((site / 'lugares').glob('*/index.html')):
        path = file.relative_to(site).as_posix()
        if path == 'lugares/museo-de-los-ninos-de-caracas/index.html':
            continue
        s = current(path)
        match = re.search(r'<script type="application/ld\+json">(.*?)</script>', s)
        info = json.loads(match[1])
        place = places.pop(info['name'])
        if info['url'] != URL + '/' + path[:-10]:
            raise ValueError(path)
        summary = place['summary'].strip()
        if not summary.endswith('.'):
            raise ValueError(path)
        for tag in ('name="description"', 'property="og:description"'):
            prefix = '<meta ' + tag + ' content="'
            old = re.search(re.escape(prefix) + '[^"]*"', s)[0]
            s = once(s, old, prefix + html.escape(summary) + '"')
        nav = re.search('class="breadcrumbs".*?</nav>', s)[0]
        links = [(html.unescape(label), URL + href) for href, label in re.findall('<a href="(/[^"]*)".*?>([^<]*)</a>', nav)]
        if not links or links[0][1] != URL + '/':
            raise ValueError(path)
        links.append((info['name'], info['url']))
        crumbs = {'@context':'https://schema.org', '@type':'BreadcrumbList', 'itemListElement':[
            {'@type':'ListItem','position':n,'name':label,'item':link} for n,(label,link) in enumerate(links,1)]}
        out[path] = once(s, match[0], match[0] + '<script type="application/ld+json">' + compact(crumbs) + '</script>')
    if places:
        raise ValueError(len(places))
    return {p:s.encode() for p,s in out.items()}


def write(path, data):
    if data is None:
        path.unlink()
        return
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False, suffix=path.suffix) as f:
        f.write(data)
    try:
        os.chmod(f.name, 0o644)
        os.replace(f.name, path)
    finally:
        Path(f.name).unlink(missing_ok=True)


def run(action, site, backup):
    if action == 'manifest':
        if site == Path.home()/HOST:
            raise ValueError('Solo en copia aislada')
        hashes = {p:[digest(read(site/p)),digest(b)] for p,b in build(site).items()}
        MANIFEST.write_text(json.dumps(hashes,sort_keys=True,indent=1)+'\n')
        return
    hashes = json.loads(MANIFEST.read_text())
    reverse = action == 'rollback'
    before = {p:read(site/p) for p in hashes}
    bad = [p for p,b in before.items() if digest(b)!=hashes[p][int(reverse or action=='status')]]
    if bad:
        raise ValueError((len(bad),bad[:4]))
    if action == 'status':
        print('OK publicado',len(hashes))
        return
    after = {p:read(backup/p) for p in hashes} if reverse else build(site)
    if set(after)!=set(hashes) or any(digest(b)!=hashes[p][int(not reverse)] for p,b in after.items()):
        raise ValueError('Destino inesperado')
    print('OK verificación',len(hashes))
    if action=='verify':
        return
    if not reverse:
        backup.mkdir(mode=0o700)
        for p,b in before.items():
            if b is not None:
                write(backup/p,b)
                if read(backup/p)!=b:
                    raise IOError(p)
    done=[]
    try:
        for p in sorted(after,key=lambda p: p in ('index.html','sitemap.xml','admin/commerce_views.php')):
            if read(site/p)!=before[p]:
                raise ValueError(p)
            write(site/p,after[p])
            done.append(p)
            if read(site/p)!=after[p]:
                raise IOError(p)
    except BaseException:
        for p in reversed(done):
            if read(site/p)==after[p]:
                write(site/p,before[p])
        raise
    print('OK',action,len(done))


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['manifest','verify','apply','rollback','status'])
    parser.add_argument('--site',type=Path,default=Path.home()/HOST)
    args=parser.parse_args()
    root=args.site.resolve()
    backup=Path.cwd().resolve()/'respaldo'
    if backup.is_relative_to(root):
        sys.exit('Usar directorio privado')
    os.umask(0o022)
    run(args.action,root,backup)
