"""Añade únicamente fotos aprobadas al ZIP de PulsoVE. El material gráfico es externo al repositorio."""
import argparse
import hashlib
import html
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED

# El permiso se refiere a este archivo y este perfil, nunca a futuras fotos de la misma cuenta.
FOTOS = {
    'https://www.instagram.com/valendeviaje/': (
        'valendeviaje', '54f95b9ce7d0fb4abc8d33dd104a72f12aee5c10fea478cf986eccd8b744a057'),
    'https://www.instagram.com/veronicaweffer/': (
        'veronicaweffer', 'a5aeaabe8cc4eda54944ff2c59f21527a6e88652af6e0511143275a0789adf6c'),
    'https://www.instagram.com/doslocosdeviaje/': (
        'doslocosdeviaje', '5903f14551d82dcc16ef47a8dd4eea88c83fccd04c622676847d749e875572ad'),
    'https://www.instagram.com/carlaconwifi/': (
        'carlaconwifi', '1124918ad02643f7161eadedf01c2c6e03da653ca30d93eca4394cb44425e6b7'),
    'https://www.instagram.com/fogonix/': (
        'fogonix', 'c72777d7a1730b75a00e0b6875f9b2f11fda9269a22b440a28e46fcb69ade4fb'),
    'https://www.youtube.com/@josehmalon': (
        'josehmalon', '8961b1c3fff4cd0c2b99f98e829adcc558bb0c110dfdc001a29a4ff801a8accc'),
    'https://www.youtube.com/@joancamargoenmoto': (
        'joancamargoenmoto', 'd86467f5fb769df221964ff42cc5bf5abf13b72de18419fcb165c6110386c134'),
    'https://www.instagram.com/suha.theis/': (
        'suhailtheis', 'e24af0602edd7bbeb108034d9568b471f092c6023b22af2a62e3d49f871c7d4a'),
    'https://www.youtube.com/@xavierhermoso1': (
        'xavierhermoso', '823f84753d98350d79b7ed6b4d9122e10da11243085350c4bfe7926ace48c98e'),
    'https://www.youtube.com/@unsabiochino_': (
        'unsabiochino', '39c6fd60e34e618f5a34fec0d14f811d7afd5fa81944b57b7413ef194c8cb357'),
}
FICHA = re.compile(r'<article class="editorial-creators__card">.*?</article>', re.S)
FIGURA = re.compile(r'<figure class="editorial-creators__visual">.*?</figure>', re.S)
NOTA = 'Las imágenes ilustran destinos y no son retratos de las personas mencionadas. Fotografías con fuente y licencia, sin reutilizar contenido ajeno no autorizado.'
NUEVA = 'Las fotos de perfil se muestran con autorización para esta guía. Las tarjetas con iniciales ilustran destinos y conservan el crédito de cada fotografía.'
ESTILO = b"""
.editorial-creators__portrait.dv-perfil {
  --tono: #275a53;
  display: grid;
  place-items: center;
  background: repeating-radial-gradient(ellipse at 110% -70%, transparent 0 18px, #ffffff14 19px 20px, transparent 21px 32px),var(--tono);
}
.dv-perfil.dv-color-1 { --tono:#a45539 }
.dv-perfil.dv-color-2 { --tono:#274760 }
.dv-perfil.dv-color-3 { --tono:#785d3e }
.editorial-creators__portrait.dv-perfil img {
  box-sizing: border-box;
  width: min(146px, 90%);
  height: auto;
  aspect-ratio: 1;
  object-fit: cover;
  border: 4px solid #fffaf0;
  border-radius: 50%;
  box-shadow: 0 5px 22px #061a2540;
}
.dv-perfil + figcaption { text-align:center; }
"""


def clave(data):
    return hashlib.sha256(data).hexdigest()


def generar(base, galeria):
    portada = base.read('index.html').decode()
    worker = base.read('sw.js').decode()
    if 'data-vem=' not in portada or 'const BASE="/";' not in worker:
        raise ValueError('Se necesita la salida de PulsoVE con el panel integrado')
    if len(FICHA.findall(portada)) != 12 or portada.count(NOTA) != 1:
        raise ValueError('Revisar el carrusel y la nota antes de actualizar la portada')
    recursos = {}
    aplicadas = set()

    def cambiar(m):
        tarjeta = m[0]
        link = re.search(r'<h3><a href="([^"]+)"[^>]*>([^<]+)</a>', tarjeta)
        if not link:
            raise ValueError('Falta el enlace del perfil')
        url, nombre = link.groups()
        if url not in FOTOS:
            return tarjeta
        archivo, sha = FOTOS[url]
        foto = galeria.read('fotos/' + archivo + '.jpg')
        if clave(foto) != sha or url in aplicadas or len(FIGURA.findall(tarjeta)) != 1:
            raise ValueError('Comprobar imagen, perfil y autorización de ' + archivo)
        ruta = 'media/perfil-' + archivo + '-' + sha[:12] + '.jpg'
        recursos[ruta] = foto
        color = len(aplicadas) % 4
        aplicadas.add(url)
        red = 'YouTube' if 'youtube.com/' in url else 'Instagram'
        alt = html.escape(html.unescape(nombre), quote=True)
        figura = (
            '<figure class="editorial-creators__visual">'
            f'<div class="editorial-creators__portrait dv-perfil dv-color-{color}">'
            f'<img src="/{ruta}" alt="Foto de perfil de {alt}" width="146" height="146" loading="lazy" decoding="async"></div>'
            '<figcaption class="editorial-image__credit">Foto de perfil en '
            f'<a href="{html.escape(url)}" target="_blank" rel="noopener noreferrer">{red}</a>'
            ' · Uso autorizado</figcaption></figure>'
        )
        return FIGURA.sub(lambda _: figura, tarjeta)

    portada = FICHA.sub(cambiar, portada).replace(NOTA, NUEVA)
    if aplicadas != set(FOTOS) or portada.count('</head>') != 1:
        raise ValueError('Los perfiles han cambiado. Revisar permisos y fuentes')
    css = 'perfiles-' + clave(ESTILO)[:12] + '.css'
    recursos[css] = ESTILO
    portada = portada.replace('</head>', f'<link rel="stylesheet" href="/{css}"></head>')
    if worker.count('const PATHS=[') != 1:
        raise ValueError('Comprobar el inventario de caché')
    worker = worker.replace('const PATHS=[', 'const PATHS=[' + json.dumps(sorted(recursos))[1:-1] + ',')
    revision = clave(worker.encode() + portada.encode())[:24]
    worker, cambios = re.subn(r'const REVISION="[^"]+";', f'const REVISION="{revision}";', worker)
    if cambios != 1:
        raise ValueError('No se encontró una única revisión de caché')
    recursos.update({'index.html': portada.encode(), 'sw.js': worker.encode()})
    return recursos


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('panel', type=Path)
    cli.add_argument('fotos', type=Path)
    cli.add_argument('salida', type=Path)
    args = cli.parse_args()
    with ZipFile(args.panel) as base, ZipFile(args.fotos) as galeria:
        contenido = generar(base, galeria)
    with ZipFile(args.salida, 'x', ZIP_DEFLATED) as z:
        for ruta, data in contenido.items():
            z.writestr(ruta, data)
            z.getinfo(ruta).external_attr = 0o100644 << 16
    print(len(FOTOS), 'fotos autorizadas en', len(contenido), 'archivos web')
