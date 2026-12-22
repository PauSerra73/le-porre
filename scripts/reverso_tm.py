"""Cruza una descarga de Transfermarkt (filas: equipo|id|nombre|posición|año|nacionalidades|valor|slug|club_id|club_de_cantera) con los jugadores de datos/cromos.json
y escribe datos/reverso_tm.json = {id_cromo: {b, pa, v, can, pe}}. gen_colecciones.py lo aplica encima de los datos del CSV.
Uso: python3 scripts/reverso_tm.py filas.json   (filas.json = lista de listas, ver /tmp/tm_rows.json)"""
import json,re,sys,unicodedata,os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def norm(s):
    s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return [t for t in re.sub(r'[^a-z ]',' ',s).split() if t not in('de','del','la','el','da','dos','van','von','jr','junior')]
TEAM={'Alavés':'alaves','Athletic':'athletic','Atlético':'atletico','Barcelona':'barcelona','Betis':'betis','Celta':'celta','Deportivo':'deportivo','Elche':'elche','Espanyol':'espanyol','Getafe':'getafe','Levante':'levante','Málaga':'malaga','Osasuna':'osasuna','Racing':'racing','Rayo':'rayo','Real Madrid':'real madrid','Real Sociedad':'real sociedad','Sevilla':'sevilla','Valencia':'valencia','Villarreal':'villarreal'}
def team_ok(eq,tm):return TEAM[eq] in ' '.join(norm(tm))
POS={'Mediocentro ofensivo':'Mediapunta'}
STEM={'athletic':'Athletic Club','osasuna':'CA Osasuna','celta':'RC Celta de Vigo','betis':'Real Betis','sevilla':'Sevilla FC','sevillafutb':'Sevilla FC','valencia':'Valencia CF','vcf':'Valencia CF','villarr':'Villarreal CF','villarreal':'Villarreal CF','esp':'RCD Espanyol','espanyol':'RCD Espanyol','barca':'FC Barcelona','fc barcelona':'FC Barcelona','barcelona':'FC Barcelona','rm':'Real Madrid','r madrid':'Real Madrid','real madrid':'Real Madrid','atletico':'Atlético de Madrid','atletico de madrid':'Atlético de Madrid','depor':'RC Deportivo','rc deportivo':'RC Deportivo','rayo':'Rayo Vallecano','getafe':'Getafe CF','mallorca':'RCD Mallorca','alaves':'Deportivo Alavés','racing':'Racing de Santander','zaragoza':'Real Zaragoza','granada':'Granada CF','albacete':'Albacete Balompié','cadiz':'Cádiz CF','girona':'Girona FC','elche':'Elche CF','levante':'Levante UD','levud':'Levante UD','malaga':'Málaga CF','oviedo':'Real Oviedo','sporting':'Sporting de Gijón','recreativo':'Recreativo de Huelva','nastic':'Gimnàstic de Tarragona','hercules':'Hércules CF','valladolid':'Real Valladolid','murcia':'Real Murcia','cordoba':'Córdoba CF','lugo':'CD Lugo','l palmas':'UD Las Palmas','las palmas':'UD Las Palmas','r soc':'Real Sociedad','real soc':'Real Sociedad','real sociedad':'Real Sociedad','psg':'Paris Saint-Germain','man city':'Manchester City','man utd':'Manchester United','ol lyon':'Olympique de Lyon','majad':'CD Majadahonda','bansander':'Bansander','gavà':'CF Gavà','cornella':'UD Cornellà','damm':'CF Damm','manresa':'CE Manresa','figueres':'UE Figueres','badalona':'CF Badalona','almeria':'UD Almería','burgos':'Burgos CF','tenerife':'CD Tenerife','jv manresa':'CE Manresa','antiguoko':'Antiguoko KE','fck':'FC Copenhague','rsca':'RSC Anderlecht','bvsc':'BVSC Budapest','fcm':'FC Midtjylland','cabj':'Boca Juniors','assp':'AS Saint-Priest','pkku':'PK Keski-Uusimaa','olymp lyon':'Olympique de Lyon','vfb stuttg':'VfB Stuttgart','fc kopenh':'FC Copenhague','paris sg':'Paris Saint-Germain','stade brest':'Stade Brestois','stade reims':'Stade de Reims','kaa gent':'KAA Gent','losc lille':'LOSC Lille','sc':'', 'rbk':'Rosenborg BK','castilla':'Real Madrid','cornella':'UD Cornellà','l palmas':'UD Las Palmas','recre':'Recreativo de Huelva','vallad':'Real Valladolid','alcorcon':'AD Alcorcón','premia':'UE Premià','europa':'CE Europa','penya d':'Penya Deportiva','torre l':'Torre Levante','fl negra':'Flor Negra','jv manresa':'CE Manresa','ro central':'Rosario Central','atl venez':'Atlético Venezuela','man city':'Manchester City','man utd':'Manchester United','west ham':'West Ham United','atletico pr':'Athletico Paranaense','madrileno':'CD Madrileño','sevillafutb':'Sevilla FC','wafc':'WAF','real soc':'Real Sociedad'}
SUF0=re.compile(r'\s*(juvenil( [abc])?|juv\.? ?[abc]?\.?|juva|cad\.?( [abc])?|u\d\d|s\d\d|youth|y\.|academy|acad\.|jgd|ii|fútbol base|fút\.?b?\.? ?base|fútb\.? ?base|f\. ?base|fbase|base)\s*$',re.I)
SUF=re.compile(r'\s*(f[uú]t\.?\s?b?\.?\s?base|f[uú]tb\.?\s?base|f\.?\s?base|f\.?\s?b\.?|fbase|base|juvenil( [abc])?|juv\.? ?[abc]?\.?|juva|jgd|jv|u\d\d|s\d\d|youth|academy|acad\.|fút\.b\.|fútbol base|fbase|prm\. j\.a|ii|jv\.|w\.młd\.)\s*$',re.I)
def limpia(fn):
    s=fn.replace('\u00a0',' ').strip()
    for _ in range(4):
        n=SUF0.sub('',s).strip(' .-')
        if n==s:break
        s=n
    k=' '.join(norm(s)) or s.lower()
    return STEM.get(k) or STEM.get(k.split(' ')[0]) or s
def main(path):
    rows=json.load(open(path));d=json.load(open(os.path.join(RAIZ,'datos','cromos.json')))
    jug=[c for c in d if not c.get('k')];por={}
    for c in jug:por.setdefault(c['eq'],[]).append(c)
    out={};sin=[];usados=set()
    for r in rows:
        team,tid,name,pos,b,nat,val,slug,cid,fn=r[:10]
        cand=[c for eq,l in por.items() if team_ok(eq,team) for c in l]
        tk=set(norm(name));best=None
        for c in cand:
            ck=set(norm(c['n']))
            if ck==tk:best=c;break
        if not best:
            for c in cand:
                ck=set(norm(c['n']))
                if ck and tk and (ck<=tk or tk<=ck) and c['id'] not in usados:best=c;break
        if not best:
            for c in cand:
                a,bb=norm(c['n']),norm(name)
                if a and bb and a[-1]==bb[-1] and a[0][0]==bb[0][0] and c['id'] not in usados:best=c;break
        if not best:sin.append((team,name));continue
        usados.add(best['id'])
        v=None
        m=re.match(r'([\d.,]+)\s*(M€|mil €)',val)
        if m:
            x=float(m.group(1).replace('.','').replace(',','.'));v=round(x if m.group(2)=='M€' else x/1000,2)
        e={'b':int(b),'pa':nat.split(',')[0],'pe':POS.get(pos,pos)}
        if v is not None:e['v']=v
        can=limpia(fn) if fn and fn!='Desconocido' else ''
        if can:e['can']=can
        out[best['id']]=e
    json.dump(out,open(os.path.join(RAIZ,'datos','reverso_tm.json'),'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
    falta=[c['n']+' ('+c['eq']+')' for c in jug if c['id'] not in out]
    print('cruzados',len(out),'de',len(rows),'| sin pareja en TM:',len(sin),'| cromos sin datos:',len(falta))
    print('TM sin pareja:',sin[:40]);print('Cromos sin datos:',falta[:40])
main(sys.argv[1])
