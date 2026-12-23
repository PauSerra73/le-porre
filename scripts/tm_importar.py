"""Pasa posiciones compactas de Transfermarkt ({id_tm: 'PRINCIPAL>SEC1,SEC2'}) a datos/posiciones_tm.json (ps por cromo).
Uso: python3 scripts/tm_importar.py compacto.json   (siglas: POR DFC LI LD MCD MC MP IN EI ED DC SD)"""
import json,os,sys
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src=open(os.path.join(RAIZ,'scripts','reverso_tm.py')).read().split("def main(path):")[0];exec(src)
N={'POR':'Portero','DFC':'Defensa central','LI':'Lateral izquierdo','LD':'Lateral derecho','MCD':'Pivote','MC':'Mediocentro','MP':'Mediapunta','IN':'Interior','EI':'Extremo izquierdo','ED':'Extremo derecho','DC':'Delantero centro','SD':'Segundo delantero','GK':'Portero'}
rows=json.load(open(os.path.join(RAIZ,'datos','tm_filas.json')));d=json.load(open(os.path.join(RAIZ,'datos','cromos.json')))
jug=[c for c in d if not c.get('k')];por={}
for c in jug:por.setdefault(c['eq'],[]).append(c)
usados=set();m={}
for r in rows:
    team,tid,name=r[:3]
    cand=[c for eq,l in por.items() if team_ok(eq,team) for c in l];tk=set(norm(name));best=None
    for c in cand:
        if set(norm(c['n']))==tk:best=c;break
    if not best:
        for c in cand:
            ck=set(norm(c['n']))
            if ck and tk and (ck<=tk or tk<=ck) and c['id'] not in usados:best=c;break
    if not best:
        for c in cand:
            a,b=norm(c['n']),norm(name)
            if a and b and a[-1]==b[-1] and a[0][0]==b[0][0] and c['id'] not in usados:best=c;break
    if best:usados.add(best['id']);m[tid]=best['id']
cards={c['id']:c for c in d}
f=os.path.join(RAIZ,'datos','posiciones_tm.json');j=json.load(open(f,encoding='utf-8'))
for tid,v in json.load(open(sys.argv[1])).items():
    cid=m.get(tid)
    if not cid:print('sin carta',tid);continue
    main,_,sec=v.partition('>');pe=cards[cid]['pe']
    if N.get(main)!=pe:print('principal distinto',cid,N.get(main),'| carta:',pe)
    j['datos'][cid]=[N[s] for s in sec.split(',') if s and N[s]!=pe and N[s] not in []]
json.dump(j,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print('guardados',len(j['datos']))
