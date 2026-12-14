"""Comprueba copias locales de PulsoVE sin instalar ni ejecutar PHP."""
import argparse
import hashlib
import stat
from pathlib import Path

# publicacion/pulsove-aportes, revisión 739bdd048fe9d5658ab2a670884f26768d8af4f8
ESPERADOS = {
    "admin/aportes.php": "01c7dd6edfed78afa705382e96231d760a13184af23b93d8e2017bbe27865074",
    "admin/index.php": "63e5d46589e1eb7365853705bb4163ff03f13ab484bf8978372fd731bad5f9de",
    "contribuir/index.html": "5fd465ea737c94e734f945d80d1d7fa9131d648ff9e312f6ef8d216b954241ae",
    "contribute.css": "786ac286eb4302196cc3e2c1d27099c8aa0081c56b904a10c601d92b4db1d946",
    "index.html": "414c9795314ab7f4c52ee97b9314156372d81f9f972bc3ebbc1a0284bee83da8",
    "js/contribute.js": "91208211cdb55c835c236c96459d3865ec1d5d342041053fc53cadb6e805da0a",
    "politica-editorial/index.html": "83c3d080c2a511b519655f15dd499e6415d4ad0b3484f1deddbce369e0d5ec88",
    "privacidad/index.html": "de27baa08ae11cf6846a21815d78f8ac816ec37d6c6fef36e54c66daeeae8dc6",
    "sw.js": "5529e3fb735150e99e7a5e7d82917ec3cb86c62d285fcf2dc9854a24108aef90",
}
INICIAL = "2890e0fb5892dcb69e879d46d41a8b0b798c14249fde8295b6a2daf2eb225b15"


def huella(raiz, nombre):
    ruta = raiz
    if raiz.is_symlink() or not raiz.is_dir():
        raise ValueError("raíz no válida")
    for parte in Path(nombre).parts:
        ruta /= parte
        if ruta.is_symlink():
            raise ValueError("enlace simbólico")
    try:
        modo = ruta.stat().st_mode
    except FileNotFoundError:
        return None
    if not stat.S_ISREG(modo):
        raise ValueError("archivo irregular")
    digest = hashlib.sha256()
    with ruta.open("rb") as archivo:
        for bloque in iter(lambda: archivo.read(65536), b""):
            digest.update(bloque)
    return digest.hexdigest()


def comprobar(raiz, original=None):
    errores = []
    for nombre, destino in ESPERADOS.items():
        try:
            actual = huella(raiz, nombre)
            if original is None:
                esperado = destino
            elif nombre == "admin/aportes.php":
                esperado = None
            elif nombre == "admin/index.php":
                esperado = INICIAL
            else:
                esperado = huella(original, nombre)
                if esperado is None or esperado == destino:
                    errores.append(f"{nombre} · referencia inicial ausente o actualizada")
                    continue
            if actual != esperado:
                estado = "ausente" if actual is None else "diferente o ya instalado"
                errores.append(f"{nombre} · {estado}")
        except (OSError, ValueError):
            errores.append(f"{nombre} · ruta no válida o ilegible")
    return errores


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("copia", type=Path, help="Carpeta que contiene admin/ y la portada")
    parser.add_argument("--original", type=Path, help="Distribución inicial intacta para la comparación previa")
    args = parser.parse_args()
    if args.original and args.original.resolve() == args.copia.resolve():
        parser.error("Usa una referencia independiente de la copia instalada")
    errores = comprobar(args.copia, args.original)
    if errores:
        print(*errores, sep="\n")
        raise SystemExit("Detener la copia y revisar las diferencias.")
    print("Panel inicial y archivos coincidentes con la referencia." if args.original else
          "Los nueve archivos coinciden con la actualización 739bdd0.")
