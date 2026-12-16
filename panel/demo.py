from pathlib import Path
import tempfile,subprocess,sys
p=Path(__file__).parent/'web/admin'
with tempfile.TemporaryDirectory() as temp:
 dest=Path(temp)/'base.json'
 subprocess.run([sys.executable,str(p.parents[1]/'catalog.py'),sys.argv[1],str(dest)],check=True)
 Path(sys.argv[2]).write_text('<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Venezuela en el Mapa · Estudio</title><style>'+ (p/'studio.css').read_text()+'</style><body><div id="app">Cargando…</div><script>window.seed='+dest.read_text().replace('<','\\u003c')+';window.pics='+dest.with_name('pics.json').read_text()+';</script><script>'+(p/'editor.js').read_text()+'</script><script>'+(p/'studio.js').read_text()+'</script></body></html>')
