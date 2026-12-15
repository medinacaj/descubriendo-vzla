import hashlib
import json
import re
import unittest
from unittest.mock import patch

import retratos


class Archivo:
    def __init__(self, datos):
        self.datos = datos

    def read(self, nombre):
        return self.datos[nombre]


class PruebaRetratos(unittest.TestCase):
    def setUp(self):
        self.fotos = {'fotos/perfil.jpg': b'imagen aprobada'}
        self.url = 'https://www.youtube.com/@perfil'
        self.digest = hashlib.sha256(self.fotos['fotos/perfil.jpg']).hexdigest()
        self.permisos = patch.object(retratos, 'FOTOS', {self.url: ('perfil', self.digest)})
        self.permisos.start()
        self.addCleanup(self.permisos.stop)
        tarjetas = [
            '<article class="editorial-creators__card">'
            '<figure class="editorial-creators__visual">Destino</figure>'
            f'<h3><a href="{url}">Nombre</a></h3></article>'
            for url in [self.url] + [f'https://www.instagram.com/perfil{n}/' for n in range(11)]
        ]
        self.portada = '<head></head><h2 data-vem="clave">Voces</h2>' + ''.join(tarjetas) + retratos.NOTA
        self.base = Archivo({'index.html': self.portada.encode(),
                             'sw.js': b'const BASE="/";const REVISION="anterior";const PATHS=["index.html"];'})

    def test_seleccion_y_cache(self):
        archivos = retratos.generar(self.base, Archivo(self.fotos))
        pagina = archivos['index.html'].decode()
        self.assertEqual(pagina.count('Foto de perfil en'), 1)
        self.assertEqual(pagina.count('>Destino</figure>'), 11)
        self.assertIn('data-vem="clave"', pagina)
        self.assertNotIn(retratos.NOTA, pagina)
        sw = archivos['sw.js'].decode()
        self.assertNotIn('anterior', sw)
        rutas = json.loads(re.search(r'const PATHS=(\[.*?\]);', sw)[1])
        self.assertEqual(set(rutas), set(archivos) - {'sw.js'})

    def test_sustitucion_no_autorizada(self):
        with self.assertRaises(ValueError):
            retratos.generar(self.base, Archivo({'fotos/perfil.jpg': b'otra'}))

    def test_otra_cuenta(self):
        self.base.datos['index.html'] = self.portada.replace(self.url, self.url + '2').encode()
        with self.assertRaises(ValueError):
            retratos.generar(self.base, Archivo(self.fotos))


if __name__ == '__main__':
    unittest.main()
