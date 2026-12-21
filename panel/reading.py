"""Capa de lectura sobre PulsoVE #74. Las fotos originales permanecen intactas."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import visibility as release

SRC = Path(__file__).resolve().parent/'reading'
CARD = '(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw'
PROFILES = ('joancamargoenmoto-d86467f5fb76','josehmalon-8961b1c3fff4',
            'unsabiochino-39c6fd60e34e','xavierhermoso-823f84753d98')


def asset(name):
    return (SRC/name).read_text(encoding='utf8')


def render(s, home):
    limit = '464px' if home else '400px'
    sizes = 'auto, (max-width: 700px) 100vw, (max-width: 1100px) 50vw, min(33vw, '+limit+')'
    s = s.replace('sizes="'+CARD+'"','sizes="'+sizes+'"')
    extra = '<link rel="stylesheet" href="/lectura-74.css">'
    if home:
        photo = '/media/foto-hotel-humboldt'
        variants = ', '.join(photo+suffix for suffix in ['-480.webp 480w','-800.webp 800w','.webp 1200w'])
        marker = '<img src="'+photo+'.webp"'
        s = release.once(s,marker,marker+' srcset="'+variants+'" sizes="'+sizes+'"')
        for stem in PROFILES:
            name = '/media/perfil-'+stem
            s = release.once(s,'<img src="'+name+'.jpg"', '<img src="'+name+'-320.jpg"')
    else:
        if not all('id="'+anchor+'"' in s for anchor in ['visit-title','facts-title']):
            raise ValueError('Anclas de visita')
        extra += '<script src="/ficha-74.js" defer></script>'
        marker = '<div class="place-intro__meta"'
        s = release.once(s,marker,asset('tools.html')+marker)
    return release.once(s,'</head>',extra+'</head>')


def sidebar(s):
    key = '    if (!logout && !demo) {'
    return release.once(s,key,asset('menu.js')+key)


def reduce_photo(original):
    raw = subprocess.run(['convert','jpeg:-','-auto-orient','-resize','320x320>',
                          '-strip','-quality','85','jpeg:-'],input=original,
                         capture_output=True,check=True,timeout=15).stdout
    dims = subprocess.run(['identify','-format','%wx%h','jpeg:-'],input=raw,
                          capture_output=True,check=True,timeout=10).stdout
    if dims!=b'320x320' or len(raw)>=len(original):
        raise ValueError('Retrato inesperado')
    return raw


def build(site):
    prior=json.loads((SRC.parent/'visibility/checks.json').read_text())
    expected={k:v[1] for k,v in prior.items() if k.startswith('lugares/') or k in ['index.html','admin/studio.css']}
    expected['admin/editor.js']='85d69d551415724266274180e03467f54bed0fd85a5694e3cf246d7a26f6b9ed'
    bad=[k for k,v in expected.items() if release.digest(release.read(site/k))!=v]
    if bad or len(expected)!=316:
        raise ValueError(('Base distinta',len(bad),bad[:3]))
    out={'lectura-74.css':asset('reading.css').encode(),'ficha-74.js':asset('place.js').encode()}
    old=new=0
    for stem in PROFILES:
        name='media/perfil-'+stem
        photo=release.read(site/(name+'.jpg'))
        thumb=reduce_photo(photo)
        out[name+'-320.jpg']=thumb
        old+=len(photo)
        new+=len(thumb)
    if any((site/path).exists() for path in out):
        raise ValueError('Recurso de destino ocupado')
    for size in ['480','800']:
        if not (site/f'media/foto-hotel-humboldt-{size}.webp').is_file():
            raise ValueError('Falta variante de hospedaje')
    count=0
    for path in expected:
        s=(site/path).read_text(encoding='utf8')
        if path=='admin/editor.js':
            html=sidebar(s)
        elif path=='admin/studio.css':
            html=s+asset('menu.css')
        else:
            html=render(s,path=='index.html')
            count+=html.count('sizes="auto, ')
            for tag in ['<img ', 'alt="','rel="canonical"', 'application/ld+json', 'class="card-credit"']:
                if s.count(tag)!=html.count(tag):
                    raise ValueError((path,tag))
        out[path]=html.encode()
    print('Fichas 313. Imagenes adaptables',count,'Retratos bytes',old,new)
    return out


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['verify','apply','status','rollback'])
    parser.add_argument('--site',type=Path,default=Path.home()/release.HOST)
    args=parser.parse_args()
    site=args.site.resolve()
    private=Path.cwd().resolve()
    if private.is_relative_to(site):
        parser.error('Ejecutar desde un directorio privado')
    os.umask(0o022)
    release.MANIFEST=private/'lectura.json'
    release.build=build
    if args.action=='verify':
        result=build(site)
        hashes={p:[release.digest(release.read(site/p)),release.digest(b)] for p,b in result.items()}
        if release.MANIFEST.exists() and json.loads(release.MANIFEST.read_text())!=hashes:
            raise ValueError('El sello de la versión preparada cambió')
        release.MANIFEST.write_text(json.dumps(hashes))
    release.run(args.action,site,private/'respaldo')
