#!/usr/bin/env python3
# ---------- Surové obrázky pro ikony, portréty, textury a oblohu ----------
# python3 tools/art/generuj_obrazky.py <složka pro surové PNG> [jméno listu …]
# Čte tools/art/obrazky.json a přes službu Scenario (model Gemini pro obrázky) vyrobí ke každému listu <složka>/<soubor>.png.
# Přístup ke službě zajišťuje prostředí (bez klíče v repu). Bez jmen listů vyrobí všechny, které ve složce ještě nejsou;
# se jmény vyrobí (znovu) jen vybrané. Každý list = jedno generování. Další krok: tools/art/zpracuj_obrazky.py.
import json, subprocess, sys, time, os
ZDE = os.path.dirname(os.path.abspath(__file__))
API = 'https://api.cloud.scenario.com/v1'
def call(args): return json.loads(subprocess.run(['curl', '-s', '-m', '60', *args], capture_output=True, text=True).stdout or '{}')
if len(sys.argv) < 2: sys.exit('použití: generuj_obrazky.py <složka> [list …]')
cil = sys.argv[1]; os.makedirs(cil, exist_ok=True)
sada = json.load(open(os.path.join(ZDE, 'obrazky.json'), encoding='utf-8'))
for L in sada['listy']:
    out = os.path.join(cil, L['soubor'] + '.png')
    if len(sys.argv) > 2 and L['soubor'] not in sys.argv[2:]: continue
    if len(sys.argv) == 2 and os.path.exists(out): continue
    prompt = ((sada[L['styl']] + ' ') if L.get('styl') else '') + L['zadani']
    body = json.dumps({'prompt': prompt, 'aspectRatio': L.get('pomer', '1:1'), 'resolution': L.get('rozliseni', '1K'), 'numOutputs': 1})
    odp = call(['-X', 'POST', '-H', 'Content-Type: application/json', '-d', body, API + '/generate/custom/model_google-gemini-3-1-flash'])
    job = odp.get('job') or {}
    if not job.get('jobId'): print(L['soubor'], 'požadavek selhal:', json.dumps(odp)[:400], flush=True); continue
    st = {}
    for _ in range(50):
        time.sleep(6); st = call([API + '/jobs/' + job['jobId']]).get('job') or {}
        if st.get('status') in ('success', 'failure', 'canceled'): break
    ids = (st.get('metadata') or {}).get('assetIds') or []
    if st.get('status') != 'success' or not ids: print(L['soubor'], 'nevyšlo:', st.get('status'), json.dumps(st)[:400], flush=True); continue
    url = call([API + '/assets/' + ids[0]])['asset']['url']
    subprocess.run(['curl', '-s', '-m', '180', '-L', url, '-o', out], check=True)
    print(L['soubor'], 'hotovo:', out, flush=True)
