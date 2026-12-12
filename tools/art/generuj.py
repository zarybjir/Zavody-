#!/usr/bin/env python3
# ---------- Generování podkladů: python3 tools/art/generuj.py pruvodce [jméno listu …] ----------
# Čte zadání z tools/art/<sada>.json (společný popis stylu + listy) a přes službu Scenario (model Gemini pro obrázky)
# vyrobí ke každému listu obrázek do docs/styl/<soubor>.jpg. Přístup ke službě zajišťuje prostředí (bez klíče v repu).
# Bez jmen listů vyrobí všechny; se jmény jen vybrané. Potřebuje Pillow pro převod na JPEG (jinak uloží PNG).
import json, subprocess, sys, time, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
API = 'https://api.cloud.scenario.com/v1'
def call(args): return json.loads(subprocess.run(['curl', '-s', '-m', '60', *args], capture_output=True, text=True).stdout or '{}')
sada = json.load(open(os.path.join(ROOT, 'tools', 'art', sys.argv[1] + '.json'), encoding='utf-8'))
for L in sada['listy']:
    if len(sys.argv) > 2 and L['soubor'] not in sys.argv[2:]: continue
    body = json.dumps({'prompt': sada['styl'] + ' ' + L['zadani'], 'aspectRatio': L.get('pomer', '16:9'), 'resolution': '1K', 'numOutputs': 1})
    job = (call(['-X', 'POST', '-H', 'Content-Type: application/json', '-d', body, API + '/generate/custom/model_google-gemini-3-1-flash']).get('job') or {})
    if not job.get('jobId'): print(L['soubor'], 'požadavek selhal'); continue
    for _ in range(40):
        time.sleep(6); st = call([API + '/jobs/' + job['jobId']]).get('job') or {}
        if st.get('status') in ('success', 'failure', 'canceled'): break
    ids = (st.get('metadata') or {}).get('assetIds') or []
    if st.get('status') != 'success' or not ids: print(L['soubor'], 'nevyšlo:', st.get('status')); continue
    url = call([API + '/assets/' + ids[0]])['asset']['url']
    out = os.path.join(ROOT, 'docs', 'styl', L['soubor'])
    subprocess.run(['curl', '-s', '-m', '120', '-L', url, '-o', out + '.png'], check=True)
    try:
        from PIL import Image
        Image.open(out + '.png').convert('RGB').save(out + '.jpg', quality=88); os.remove(out + '.png'); print(L['soubor'], 'hotovo:', out + '.jpg')
    except ImportError: print(L['soubor'], 'hotovo (PNG, chybí Pillow):', out + '.png')
