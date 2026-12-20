import tempfile
from pathlib import Path
import sqlite3
import unittest
from unittest.mock import patch
import commerce_release as release


class ReleaseTest(unittest.TestCase):
    def test_isolated_release(self):
        with tempfile.TemporaryDirectory() as temp:
            home = Path(temp)
            site, backup, pack = home / 'site', home / 'backup', home / 'test.zip'
            (site / 'admin').mkdir(parents=True)
            (site / 'atlas').mkdir()
            (site / 'negocios').mkdir()
            (site / 'privacidad').mkdir()
            (site / 'admin/aportes.php').write_bytes(b'test')
            db = home / '.vem-pulsove/guia.sqlite'
            db.parent.mkdir()
            with sqlite3.connect(db) as sql:
                sql.execute('create table test(id integer)')
                sql.execute('insert into test values (1)')
            baseline = {}
            for name, sha in release.BASE.items():
                content = b'<main></main>' if name=='privacidad/index.html' else b'original'
                if sha:
                    (site / name).write_bytes(content)
                baseline[name] = release.digest(content) if sha else None
            with patch.dict(release.BASE, baseline):
                release.build(pack,site)
            checksum = release.digest(pack.read_bytes())
            before = release.read_site(site)
            with patch.dict(release.BASE, baseline):
                with self.assertRaises(ValueError):
                    release.apply(site, pack, 'incorrecto', backup)
                (site / 'admin/index.php').write_bytes(b'cambio local')
                with self.assertRaises(ValueError):
                    release.apply(site, pack, checksum, backup)
                (site / 'admin/index.php').write_bytes(b'original')
                release.apply(site, pack, checksum, backup)
                self.assertIn(b'privacidad-anuncios', (site / 'privacidad/index.html').read_bytes())
                self.assertIn(b'aportes.php', (site / 'admin/index.php').read_bytes())
                with sqlite3.connect(db) as sql:
                    sql.execute('insert into test values (2)')
                release.apply(site, pack, checksum, backup, True)
                self.assertEqual(before, release.read_site(site))
                for f, count in [(db, 2), (backup / 'guia.sqlite', 1)]:
                    with sqlite3.connect(f) as sql:
                        self.assertEqual(sql.execute('select count(*) from test').fetchone()[0], count)


if __name__ == '__main__':
    unittest.main()
