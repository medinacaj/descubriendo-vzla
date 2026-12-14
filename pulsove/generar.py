"""Construye una actualización de PulsoVE sin acceder al alojamiento ni a su base privada."""
import os
import subprocess
import sys
from pathlib import Path
from shutil import copytree
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from paquete import build, DOMAIN

# Primera versión documentada como instalada. No tomar la punta del borrador comercial.
PANEL = '03ec79b094cd083fbad552302a44fc2b1d47fb65'
BASE = Path(__file__).resolve().parents[1]


def snapshot(revision, name):
    return subprocess.check_output(['git', 'show', f'{revision}:panel/{name}'], cwd=BASE)


def assemble(site):
    with TemporaryDirectory() as temp:
        folder = Path(temp)
        for name in ['build.py', 'web/admin/editor.js', 'web/admin/index.php', 'web/admin/panel.css',
                     'web/guia.css', 'web/guia.js', 'web/negocios/index.html']:
            path = folder / name
            path.parent.mkdir(exist_ok=True, parents=True)
            path.write_bytes(snapshot(PANEL, name))
        overlay = folder / 'panel.zip'
        subprocess.run([sys.executable, str(folder/'build.py'), str(site), str(overlay)], check=True)
        with ZipFile(overlay) as archive:
            archive.extractall(site)


if __name__ == '__main__':
    os.chdir(BASE)
    if subprocess.run(['git','cat-file','-e', PANEL + '^{commit}'], stderr=subprocess.DEVNULL).returncode:
        sys.exit('Falta la revisión del panel inicial. Consulta manual/HOSTING.md.')
    subprocess.run(['npm','run','build:hosting','--',DOMAIN], check=True)
    with TemporaryDirectory() as tmp:
        site = copytree('work/hosting', Path(tmp)/'sitio')
        assemble(site)
        build(site, BASE/'work/aportes-pulsove.zip')
    print('Actualización para la primera versión del panel en work/aportes-pulsove.zip')
