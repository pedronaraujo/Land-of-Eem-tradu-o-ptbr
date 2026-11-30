#!/usr/bin/env python3
"""Lista frases pendentes (uso de trabalho). python3 tools/lote.py <pacote> [filtro_col] [max_chars]"""
import json,sys
p=json.load(open('tools/.cache/pendentes.json',encoding='utf-8'))
pac=sys.argv[1]; col=sys.argv[2] if len(sys.argv)>2 else ''; mx=int(sys.argv[3]) if len(sys.argv)>3 else 10**9
n=0
for k,v in p.items():
    if not v['onde'].startswith(pac+':') or col not in v['onde']: continue
    if n+len(v['en'])>mx: break
    n+=len(v['en']); print(f"=={k} [{v['onde']}]\n{v['en']}")
