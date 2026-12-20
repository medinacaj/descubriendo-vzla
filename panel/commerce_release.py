"""Entrega incremental de PulsoVE. Ejecutar en privado bajo la cuenta del hosting."""
import argparse
import hashlib
import os
from pathlib import Path
import sqlite3
import sys
import tempfile
from zipfile import ZIP_DEFLATED, ZipFile

# Versión del dominio posterior a #68. Los archivos privados no forman parte del ZIP.
BASE = {
    "admin/editor.js": "c3b44eef3a471896a0a9e9f050929eca76ed2704defa78b6c7de4bb1375539d5",
    "negocios/index.html": "365ad907d64c7164864d037ed516af27db0cef75e786ae33a8b3aea333ab80e2",
    "privacidad/index.html": "312dd0eff931c466fe4ef0e861d6c15551a02cb03ca046538e253e820fd91b04",
    "admin/commerce.css": None,
    "admin/commerce_views.php": None,
    "admin/commerce.php": None,
    "admin/index.php": "f09a6161a444bd36584b78b382cee069ee7629b1564f8a1096e791b27da7fe62",
}


def digest(data):
    return hashlib.sha256(data).hexdigest()


def with_notice(page):
    notice = Path(__file__).with_name('commerce_privacy.html').read_bytes()
    if page.count(b'</main>') != 1 or b'privacidad-anuncios' in page:
        raise ValueError('Revisar el aviso antes de actualizar')
    return page.replace(b'</main>', notice + b'</main>')


def build(output, site):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
    from pulsove.paquete import link_panel
    root = Path(__file__).resolve().parent / 'web'
    privacy = (site / 'privacidad/index.html').read_bytes()
    if digest(privacy) != BASE['privacidad/index.html']:
        raise ValueError('La referencia del aviso de privacidad ha cambiado')
    with ZipFile(output, 'x', ZIP_DEFLATED) as z:
        for name in BASE:
            data = with_notice(privacy) if name == 'privacidad/index.html' else (root / name).read_bytes()
            if name == 'admin/index.php':
                data = link_panel(data.decode()).encode()
            z.writestr(name, data)
            z.getinfo(name).external_attr = 0o100644 << 16
    print('SHA-256', digest(output.read_bytes()))


def read_site(root):
    result = {}
    for name in BASE:
        file = root / name
        if file.is_symlink() or file.parent.is_symlink() or file.resolve() != file:
            raise ValueError('Ruta no admitida ' + name)
        result[name] = file.read_bytes() if file.exists() else None
    return result


def change(root, expected, target):
    current = read_site(root)
    for name, data in current.items():
        if (digest(data) if data is not None else None) != expected[name]:
            raise ValueError('Se detectaron diferencias en ' + name)
    written = []

    def put(name, data):
        path = root / name
        if data is None:
            path.unlink()
            return
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False, suffix=path.suffix) as f:
            f.write(data)
        try:
            os.chmod(f.name, 0o644)
            os.replace(f.name, path)
        finally:
            Path(f.name).unlink(missing_ok=True)
    try:
        for name, data in target.items():
            put(name, data)
            written.append(name)
        if read_site(root) != target:
            raise ValueError('La lectura posterior no coincide')
    except BaseException:
        for name in reversed(written):
            put(name, current[name])
        raise


def apply(root, archive, sha, backup, undo=False):
    root = root.resolve()
    backup = backup.resolve()
    if backup.is_relative_to(root) or archive.resolve().is_relative_to(root):
        raise ValueError('Mantén paquete y respaldo fuera del dominio')
    if digest(archive.read_bytes()) != sha:
        raise ValueError('ZIP distinto de la entrega verificada')
    with ZipFile(archive) as z:
        if z.namelist() != list(BASE):
            raise ValueError('Inventario inesperado')
        new = {name: z.read(name) for name in BASE}
    if undo:
        old = {n: (backup / n).read_bytes() if BASE[n] else None for n in reversed(BASE)}
        if any(BASE[n] and digest(old[n]) != BASE[n] for n in BASE):
            raise ValueError('Respaldo inconsistente')
        change(root, {n: digest(d) for n, d in new.items()}, old)
        return
    if not (root / 'admin/aportes.php').is_file():
        raise ValueError('Se requiere la instalación ampliada con aportes')
    current = read_site(root)
    if {n: digest(d) if d is not None else None for n,d in current.items()} != BASE:
        raise ValueError('Revisar cambios en la instalación antes de actualizar')
    backup.mkdir(mode=0o700, exist_ok=False)
    for name, data in current.items():
        if data is not None:
            (backup / name).parent.mkdir(exist_ok=True)
            (backup / name).write_bytes(data)
    db = root.parent / '.vem-pulsove/guia.sqlite'
    with sqlite3.connect(db.as_uri() + '?mode=ro', uri=True) as source, sqlite3.connect(backup / 'guia.sqlite') as copy:
        source.backup(copy)
        if copy.execute('pragma integrity_check').fetchone() != ('ok',):
            raise ValueError('La copia de SQLite no pasó el control de integridad')
    change(root, BASE, new)


if __name__ == '__main__':
    os.umask(0o077)
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('action',choices=['build','apply','rollback'])
    p.add_argument('zip',type=Path)
    p.add_argument('--site',type=Path)
    p.add_argument('--sha')
    p.add_argument('--backup',type=Path)
    a = p.parse_args()
    if a.action == 'build':
        if not a.site or a.zip.resolve().is_relative_to(a.site.resolve()):
            p.error('Usa --site con la referencia y un ZIP fuera del sitio')
        build(a.zip, a.site)
    else:
        if not a.sha or not a.backup:
            p.error('Faltan --sha y --backup')
        apply(Path.home() / 'descubriendovenezuela.pulsove.site', a.zip, a.sha, a.backup, a.action == 'rollback')
        print('Archivos comprobados. Verificar la web y el acceso al panel.')
