#!/usr/bin/env bash
set -euo pipefail
dir=$(mktemp -d)
socket=$dir/redis.sock
cli(){ redis-cli -s "$socket" "$@"; }
start(){
 redis-server --port 0 --unixsocket "$socket" --dir "$dir" --daemonize yes --pidfile "$dir/pid"
 for i in {1..40};do if test -S "$socket";then return;fi;sleep .05;done
 exit 1
}
script(){ sed -n "/const $1 = \x60/,/\x60;/p" lib/quota.ts | tail -n +2 | sed 's/\x60;.*//'; }
acquire=$(script acquireScript)
release=$(script releaseScript)
start
trap 'cli shutdown nosave' EXIT
take(){ cli EVAL "$acquire" 5 minute day month "image-$1" busy 10 3 4 60000 86400000 2678400000 30000 "$1" 40000; }
for i in {1..16};do take "$i" > "$dir/out-$i" & done
wait
test "$(grep -h '^1' "$dir"/out-* | wc -l)" = 1
test "$(cli GET day)" = 1
test "$(cli EVAL "$release" 1 busy wrong)" = 0
owner=$(cli GET busy)
test "$(cli EVAL "$release" 1 busy "$owner")" = 1
test "$(take "$owner")" = 0
cli shutdown save
start
test "$(cli GET month)" = 1
test "$(take a)" = 1
cli EVAL "$release" 1 busy a
test "$(take b)" = 1
cli EVAL "$release" 1 busy b
test "$(take c)" = 0
cli DEL day
test "$(take c)" = 1
cli EVAL "$release" 1 busy c
test "$(take d)" = 0
test "$(cli PTTL month)" -gt 0
echo "PASS 16 clientes, concorrência, repetição, reinício, dia e mês"
