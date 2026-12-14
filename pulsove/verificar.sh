#!/usr/bin/env bash
# Suite desechable. No admite hosts, bases ni cuentas externas.
set -euo pipefail
umask 077
cd "$(git rev-parse --show-toplevel)"
src="$PWD"
export PYTHONDONTWRITEBYTECODE=1
export CHROMIUM="${CHROMIUM:-$(command -v chromium)}"
python3 pulsove/generar.py
tmp="$(mktemp -d)"
function cerrar_prueba() {
  if [ -n "${pid:-}" ]; then
    kill "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
  fi
  # Solo el directorio de esta prueba, incluidas las sesiones efímeras.
  python3 -c 'import sys,shutil; shutil.rmtree(sys.argv[1])' "$tmp"
}
trap cerrar_prueba EXIT
python3 - "$tmp" <<'PY'
import sys,shutil
from pathlib import Path
from zipfile import ZipFile
sys.path.insert(0, 'pulsove')
from generar import assemble, snapshot
temp = Path(sys.argv[1])
site = shutil.copytree('work/hosting', temp/'preview')
assemble(site)
with ZipFile('work/aportes-pulsove.zip') as archive:
    archive.extractall(site)
# Solo el servidor de pruebas de la revisión indicada, sin los módulos comerciales nuevos.
(temp/'serve.mjs').write_bytes(snapshot('a834b85d46b55fecc8754a1532027e2a525576d9', 'serve.mjs'))
PY
cd "$tmp"
printf '%s\n' '{"name":"prueba-local-aportes","private":true}' >package.json
npm install --no-audit --no-fund --ignore-scripts --save-exact @php-wasm/node@3.1.68 @php-wasm/universal@3.1.68
openssl req -x509 -newkey rsa:2048 -nodes -keyout test.key -out test.crt -subj '/CN=localhost' -days 1 2>/dev/null
node serve.mjs >server.log 2>&1 &
pid=$!
for n in $(seq 1 160); do
  if grep -q 'QA ready' server.log; then break; fi
  kill -0 "$pid"
  sleep 0.1
done
grep -q 'QA ready' server.log
python3 "$src/pulsove/prueba.py"
