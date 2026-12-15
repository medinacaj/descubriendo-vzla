import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import comprobar_aportes as control


class Comprobacion(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.copia = Path(tmp.name) / "copia"
        self.original = Path(tmp.name) / "original"
        for raiz in (self.copia, self.original):
            for nombre in control.ESPERADOS:
                if nombre != "admin/aportes.php":
                    ruta = raiz / nombre
                    ruta.parent.mkdir(exist_ok=True, parents=True)
                    ruta.write_bytes(b"inicial")
        inicial = patch.object(control, "INICIAL", control.huella(self.original, "admin/index.php"))
        inicial.start()
        self.addCleanup(inicial.stop)

    def test_inicial(self):
        self.assertEqual(control.comprobar(self.copia, self.original), [])

    def test_personalizacion(self):
        (self.copia / "index.html").write_text("local")
        self.assertEqual(len(control.comprobar(self.copia, self.original)), 1)

    def test_otro_panel(self):
        (self.copia / "admin/index.php").write_text("ampliado")
        self.assertTrue(control.comprobar(self.copia, self.original))

    def test_instalacion_parcial(self):
        (self.copia / "admin/aportes.php").touch()
        self.assertTrue(control.comprobar(self.copia, self.original))

    def test_enlace_roto(self):
        (self.copia / "admin/aportes.php").symlink_to("ausente")
        self.assertTrue(control.comprobar(self.copia, self.original))

    def test_referencia_incompleta(self):
        for raiz in (self.original, self.copia):
            (raiz / "sw.js").unlink()
        self.assertTrue(control.comprobar(self.copia, self.original))

    def test_posterior(self):
        (self.copia / "admin/aportes.php").touch()
        firmas = {n: control.huella(self.copia, n) for n in control.ESPERADOS}
        with patch.object(control, "ESPERADOS", firmas):
            self.assertEqual(control.comprobar(self.copia), [])
            (self.copia / "sw.js").write_text("anterior")
            self.assertEqual(len(control.comprobar(self.copia)), 1)
