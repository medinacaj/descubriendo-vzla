#!/usr/bin/env bash
set -eu
umask 077
source_dir=$(realpath "${1:-work/hosting}")
root=$(pwd)
tmp=$(mktemp -d)
cleanup() {
 if [ -n "${pid:-}" ]; then kill "$pid" 2>/dev/null || true; fi
 rm -rf -- "$tmp"
}
trap cleanup EXIT
python -B panel/test_commerce_release.py
cd "$tmp"
ln -s "$root/panel" panel
ln -s "$root/content" content
ln -s "$source_dir" site
python panel/build.py site pack.zip
mkdir preview
cp -r site/. preview/
unzip -oq pack.zip -d preview
node panel/test.mjs
node panel/ui-test.mjs
openssl req -x509 -newkey rsa:2048 -nodes -keyout test.key -out test.crt -subj '/CN=localhost' -days 1 2>/dev/null
node panel/serve.mjs >server.log 2>&1 &
pid=$!
for n in $(seq 1 100); do
 if grep -q 'QA ready' server.log; then break; fi
 kill -0 "$pid"
 sleep 0.1
done
grep -q 'QA ready' server.log
python panel/integration.py
python panel/demo.py site Venezuela-Estudio.html
python panel/demo-test.py
