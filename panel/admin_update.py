"""Empaqueta la interfaz para el panel ampliado con la bandeja de PulsoVE."""
import argparse
import hashlib
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from pulsove.paquete import link_panel

# Plantillas en 3bd0287, con la integración de aportes aplicada al controlador.
BEFORE = {
    "editor.js": "b3d658a9fffe7b8219fdbf32998c39a7ea94086a85328647471d27ac834a40d1",
    "studio.css": "b8185bbae9724463a7d121550e95fb7ffb476280ef3916afc149049584769013",
    "studio.js": "6adee0dd28fd6b8506fd1d9ec28cb990318e36d15f6d7bdc960fe7ffe16d8916",
    "manage.php": "e227cc7e3ddae0cd8a75a8cc131fb6db6a158139861ff6b6a9d94780d05ab3f0",
    "index.php": "92a59152c5f36cf27e10b0f2135f567e5253fa6ae9b1502e832fb3bfade75693",
}


def payload():
    source = ROOT / "panel/web/admin"
    files = {name: (source / name).read_bytes() for name in BEFORE}
    files["index.php"] = link_panel(files["index.php"].decode()).encode()
    return files


def check(directory, expected):
    different = []
    for name, digest in expected.items():
        path = directory / name
        if path.is_symlink() or not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            different.append(name)
    if different:
        raise SystemExit("Revisar antes de continuar · " + ", ".join(different))
    print("Coinciden los cinco archivos de la interfaz.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--antes", type=Path, help="Directorio admin de referencia")
    mode.add_argument("--despues", type=Path, help="Directorio admin actualizado")
    mode.add_argument("--zip", type=Path, help="ZIP nuevo para una raíz privada")
    args = parser.parse_args()
    if args.antes:
        check(args.antes, BEFORE)
        return
    files = payload()
    if args.despues:
        check(args.despues, {name: hashlib.sha256(data).hexdigest() for name, data in files.items()})
        return
    parser.error("El paquete antiguo de cinco archivos quedó incompleto. Usa panel/commerce_release.py sobre la base de #68.")


if __name__ == "__main__":
    main()
