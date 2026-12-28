#!/bin/bash
# Builds the test copy (../../test-app) with a stand-in for Prism, so that the real one is never used.
# Usage: PRISM=<folder of Prism>/extension/firefox bash ffbuild.sh [--cookies]
set -e
T="$(cd "$(dirname "$0")" && pwd)"; cd "$T/.."
python -X utf8 build.py ../../kneko ../test-app
python -X utf8 - "$(cygpath -w "$T/fakefox")" <<'EOF'
import sys, json
f = sys.argv[1]
host = {"name": "dev.prism.host", "description": "stand-in", "path": f + "\\host.bat", "type": "stdio", "allowed_extensions": ["prism@prismdl.site"]}
json.dump(host, open(f + "\\host.json", "w"))
line = open("tests/s2.txt", encoding="utf-8").read().replace("@HOST@", (f + "\\host.json").replace("\\", "\\\\"))
open("../test-app/kneko.cfg", "a", encoding="utf-8", newline="\n").write("\n" + line)
EOF
if [ -n "$PRISM" ]; then python -X utf8 prism.py "$PRISM" ../test-app $1; fi
