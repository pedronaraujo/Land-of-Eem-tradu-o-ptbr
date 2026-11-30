#!/usr/bin/env python3
"""Mescla um JSON {hash: pt} (stdin) em tools/traducao/<arquivo>.json"""
import json,sys
from pathlib import Path
f=Path('tools/traducao')/f'{sys.argv[1]}.json'
d=json.loads(f.read_text(encoding='utf-8')) if f.exists() else {}
novo=json.loads(sys.stdin.read()); d.update(novo)
f.write_text(json.dumps(d,ensure_ascii=False,indent=1,sort_keys=True),encoding='utf-8'); print(len(novo),'->',len(d))
