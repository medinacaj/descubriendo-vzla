"""Actualiza únicamente el enlace al CSS tras #75. Conservar lectura.json."""
import argparse
import json
import os
from pathlib import Path
import visibility as release

CSS='lectura-76.css'


def build(site):
    hashes=json.loads(Path('lectura.json').read_text())
    paths=[p for p in hashes if p=='index.html' or p.startswith('lugares/')]
    if len(paths)!=314 or (site/CSS).exists():
        raise ValueError('Revisar base')
    out={CSS:(Path(__file__).parent/'reading/reading.css').read_bytes()}
    for p in paths:
        data=release.read(site/p)
        if release.digest(data)!=hashes[p][1]:
            raise ValueError(p)
        out[p]=release.once(data,b'href="/lectura-74.css"',b'href="/lectura-76.css"')
    return out


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('action',choices=['verify','apply','status','rollback'])
    parser.add_argument('--site',type=Path,default=Path.home()/release.HOST)
    args=parser.parse_args()
    site=args.site.resolve()
    if Path.cwd().resolve().is_relative_to(site):
        raise ValueError('Usar carpeta privada')
    os.umask(0o022)
    release.build=build
    release.MANIFEST=Path('enlaces.json')
    if args.action=='verify':
        hashes={p:[release.digest(release.read(site/p)),release.digest(b)] for p,b in build(site).items()}
        with release.MANIFEST.open('x') as f:
            json.dump(hashes,f)
    release.run(args.action,site,Path('respaldo-enlaces'))
