#!/bin/bash
# Usage: render.sh OUTDIR [scale] [page]   Renders lighting (p0), normals (p1) and material/depth (p2) in parallel.
# Vulkan is deliberate: the D3D11 and OpenGL backends hang while compiling this shader.
HERE="$(cygpath -m "$(cd "$(dirname "$0")" && pwd)")"; O="$1"; SC="${2:-1}"; PG="${3:-scene}"; mkdir -p "$O"
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
for m in 0 1 2; do (
  timeout 55 "$E" --headless=new --enable-logging=stderr --use-angle=vulkan --user-data-dir="$(cygpath -w "$O")\\prof$m" --dump-dom "file:///$HERE/$PG.html#$m,$SC" > "$O/d$m.html" 2> "$O/l$m.txt"
  echo "pass $m exit $? $(grep -aoE 'TIMING[^"]*' "$O/l$m.txt")"
  python -c "
import re,base64,sys
m=re.search(r'data:image/png;base64,([A-Za-z0-9+/=]+)',open(sys.argv[1],encoding='utf-8',errors='ignore').read())
open(sys.argv[2],'wb').write(base64.b64decode(m.group(1)))" "$O/d$m.html" "$O/p$m.png"
) & done; wait
