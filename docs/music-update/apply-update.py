#!/usr/bin/env python3
"""Apply the music update to a local copy of ngpclientfr; no network or Git writes."""
import json, pathlib, re, shutil, sys
source=pathlib.Path(__file__).resolve().parents[2]
root=pathlib.Path(sys.argv[1]).expanduser().resolve() if len(sys.argv)>1 else source
entries=[root/'files/1_1UT13/JS/index.html',root/'files/1_1UT12/WASM/index.html']
if not all(p.is_file() for p in entries):
    raise SystemExit('Pass the path of your extracted ngpclientfr repository: python apply-update.py PATH')
manifest=root/'music/tracklist.json'
extra=json.loads((source/'music/r20-expansion.json').read_text(encoding='utf-8'))
original=json.loads(manifest.read_text(encoding='utf-8')) if manifest.exists() else []
known={t['id'] for t in original}; combined=original+[t for t in extra if t['id'] not in known]
# Validate both entrypoints before modifying anything.
changes=[]
for p in entries:
    old=p.read_text(encoding='utf-8')
    new,count=re.subn(r'(src="\.\./\.\./\.\./music\.js)(?:\?[^"\s]*)?"',r'\1?v=20-music144"',old)
    if count!=1: raise SystemExit(f'Unexpected music script reference: {p}')
    changes.append((p,new))
backup=root/'ngp-music-backup';backup.mkdir(exist_ok=True)
for p in [root/'music.js',manifest,*entries]:
    if p.exists():
        target=backup/p.relative_to(root);target.parent.mkdir(parents=True,exist_ok=True)
        if not target.exists():shutil.copy2(p,target)
for p in [source/'music.js',source/'music/r20-expansion.json', *sorted((source/'music').glob('track-*.m4a'))]:
    target=root/p.relative_to(source);target.parent.mkdir(parents=True,exist_ok=True)
    if p.resolve()!=target.resolve():shutil.copy2(p,target)
manifest.write_text(json.dumps(combined,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
for p,new in changes:p.write_text(new,encoding='utf-8')
print(f'Updated JS and WASM music player. {len(combined)} tracks in manifest. Backups: {backup}')
