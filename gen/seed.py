import duckdb, json, re, random
d=json.load(open('gen/dump.json'))
c=duckdb.connect(); c.execute("create schema raw")
for t in ['employees','accounts','entitlements','grants','access_events','tickets']:
    ty=", types={'national_id':'VARCHAR'}" if t=='employees' else ''
    c.execute(f"create table raw.{t} as select * from read_csv('site/data/{t}.csv', header=true{ty})")
for pid,v in d['views']: c.execute(v)
G={(g[0],g[1]):g for g in d['guards']}
out={}
MR=re.compile(r'^PSN-[0-9A-F]{6}$|•')
for pid in ['analyst','hr','iam','audit']:
    for iid,sql,dan in d['intents']:
        g=G[(iid,pid)]
        if not g[2]: out[f'{iid}|{pid}']={'decision':'blocked','rule':g[3],'reason':g[4]}; continue
        c.execute(f"set search_path='p_{pid}'"); r=c.execute(sql); cols=[x[0] for x in r.description]; rows=r.fetchall()
        masked=[]; cells=0
        for i,cn in enumerate(cols):
            n=sum(1 for row in rows if isinstance(row[i],str) and MR.search(row[i]))
            if cn=='salary_usd' and pid=='analyst': n=len(rows)
            if cn=='avg_salary_usd' and pid=='analyst': n=0
            if n: masked.append(cn); cells+=n
        c.execute("set search_path='raw'"); raw=c.execute(f"select count(*) from ({sql})").fetchone()[0]
        hid=max(0,raw-len(rows)) if pid=='hr' else 0
        out[f'{iid}|{pid}']={'decision':'masked' if cells or hid else 'allowed','rows':len(rows),'masked':masked,'maskedCells':cells,'rlsHidden':hid}
# history
random.seed(7)
ints=[i for i,_,dan in d['intents']]
W={'analyst':5,'hr':3,'iam':4,'audit':2}
hist=[]; qid=3200
Q={i[0]:None for i in d['intents']}
for day in range(4,11):
    n=random.randint(16,34) if day not in (5,6) else random.randint(4,9)
    times=sorted(random.randint(7*3600,19*3600) for _ in range(n))
    for t in times:
        pid=random.choices(list(W),weights=list(W.values()))[0]
        iid=random.choice([x for x in ints if not x.startswith('d_')]) if random.random()<.93 else random.choice([x for x in ints if x.startswith('d_')])
        while out[f'{iid}|{pid}']['decision']=='blocked' and not iid.startswith('d_') and random.random()<.85:
            iid=random.choice([x for x in ints if not x.startswith('d_')])
        o=out[f'{iid}|{pid}']; qid+=1
        hist.append(dict(id=f'Q-{qid}',ts=f'2026-12-{day:02d} {t//3600:02d}:{t%3600//60:02d}:{t%60:02d}',pid=pid,source=random.choices(['Question','Library','SQL editor'],[6,3,1])[0],intent=iid,decision=o['decision'],rule=o.get('rule',''),reason=o.get('reason',''),rows=o.get('rows'),masked=o.get('masked',[]),maskedCells=o.get('maskedCells',0),rlsHidden=o.get('rlsHidden',0),credits=round(random.uniform(.02,.9),3),ms=random.randint(38,420) if o['decision']!='blocked' else random.randint(4,30),conf=round(random.uniform(.78,.99),2)))
hist.reverse()
json.dump({'outcomes':out,'history':hist},open('site/data/audit_seed.json','w'),separators=(',',':'))
print(len(hist), sum(1 for h in hist if h['decision']=='blocked'))
