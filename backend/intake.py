"""Uploaded materials live in an independent, transactional copy of the seed."""
import base64, hashlib, io, json, os, re, sqlite3, tempfile, zipfile, csv
from contextlib import closing
from datetime import date
from pathlib import Path
from fastapi import APIRouter, HTTPException, Response
from PIL import Image, ImageOps
from defusedxml import ElementTree as ET

router=APIRouter(prefix='/intake')
seed=Path(os.environ.get('YANGHU_DB', Path(__file__).resolve().parents[1]/'data'/'yanghu.db')).resolve()
folder=Path(os.environ.get('BRIDGE_STATE', Path(__file__).resolve().parents[1]/'state')).resolve()
live=folder/'workspace.db'
folder.mkdir(parents=True,exist_ok=True)
def initialize():
    if live.exists(): return
    with tempfile.NamedTemporaryFile(dir=folder,delete=False) as tmp:
        path=Path(tmp.name)
    try:
        with closing(sqlite3.connect(seed.as_uri()+'?mode=ro',uri=True)) as src, closing(sqlite3.connect(path)) as db:
            src.backup(db)
            db.executescript("""
            ALTER TABLE bridges ADD COLUMN spans INTEGER;
            ALTER TABLE bridges ADD COLUMN spans_m TEXT;
            ALTER TABLE defects ADD COLUMN source_id INTEGER;
            ALTER TABLE scores ADD COLUMN source_id INTEGER;
            ALTER TABLE advice ADD COLUMN source_id INTEGER;
            CREATE TABLE uploads(id INTEGER PRIMARY KEY,bridge_id INTEGER, filename TEXT,kind TEXT,
                digest TEXT UNIQUE, recorded TEXT, note TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP, content BLOB);
            CREATE TABLE images(photo_id INTEGER PRIMARY KEY,source_id INTEGER,content BLOB);
            """)
        try: (os.rename if os.name=='nt' else os.link)(path,live)
        except FileExistsError:pass
    finally:path.unlink(missing_ok=True)
initialize()

def require(ok,msg):
    if not ok:raise HTTPException(422,msg)
def unpack(f):
    raw=base64.b64decode(f['data'],validate=True)
    require(0<len(raw)<=25*1024**2,'单个文件须在 25 MB 以内')
    return raw
def jpeg(raw):
    with Image.open(io.BytesIO(raw)) as im:
        require(im.format in ('PNG','JPEG','WEBP') and im.width*im.height<=25000000,'请使用 2500 万像素以内的 JPEG、PNG 或 WebP')
        im.thumbnail((2400,2400))
        out=io.BytesIO()
        ImageOps.exif_transpose(im).convert('RGB').save(out,'JPEG',quality=90)
        return out.getvalue()
def find(text,reg):
    m=re.search(reg,text)
    return m[1] if m else ''
def clean(t):
    return ''.join(str(t or '').split())
def parse(raw,ext):
    pages=[]; tables=[]
    stream=io.BytesIO(raw)
    if ext=='pdf':
        import pdfplumber
        with pdfplumber.open(stream) as pdf:
            require(len(pdf.pages)<=200,'PDF 超过 200 页，请拆分')
            for n,p in enumerate(pdf.pages,1):
                t=p.extract_text() or ''
                pages.append(t)
                if '病害' in t and ('构件' in t or '标度' in t):
                    tables.extend((n,tab) for tab in p.extract_tables())
                p.close()
    elif ext=='csv':
        try:t=raw.decode('utf-8-sig')
        except UnicodeDecodeError:t=raw.decode('gb18030')
        pages=[t];tables=[(1,list(csv.reader(io.StringIO(t))))]
    else:
        with zipfile.ZipFile(stream) as z:
            require(sum(x.file_size for x in z.infolist())<65000000 and len(z.infolist())<4000,'文档解压后过大')
            if ext=='docx':
                doc=ET.fromstring(z.read('word/document.xml'))
                def text(el):return ''.join(t.text or '' for t in el.findall('.//{*}t'))
                pages=['\n'.join(text(p) for p in doc.findall('.//{*}p'))]
                for tab in doc.findall('.//{*}tbl'):
                    tables.append((1,[[text(c) for c in r.findall('{*}tc')] for r in tab.findall('{*}tr')]))
            else:
                import openpyxl
                wb=openpyxl.load_workbook(stream,read_only=True,data_only=True,keep_links=False)
                require(len(wb.worksheets)<=80,'工作表数量超过限制')
                for i,ws in enumerate(wb,1):
                    require((ws.max_row or 0)<=5000 and (ws.max_column or 0)<=80,'单表最多 5000 行、80 列')
                    tab=[]
                    for j,r in enumerate(ws.values):
                        require(j<5000 and len(r)<=80,'表格过大')
                        tab.append([str(x) if x is not None else '' for x in r])
                    pages.append('\n'.join(' '.join(r) for r in tab));tables.append((i,tab))
                wb.close()
    require(sum(map(len,pages))<4000000,'文本过长，请拆分')
    full='\n'.join(pages)
    compact=clean(full)
    name=find(full,r'(?:桥梁名称|桥名)[：:，, \t]+([^，,\s]{1,48})') or find(compact,r'桥梁名称[:：]?(.{1,25}?)中心桩号')
    stamp=find(compact,r'(?:检测日期|检查日期)[:：]?(20\d\d[年/-]\d{1,2}[月/-]\d{1,2})')
    if stamp:stamp='-'.join(x.zfill(2) for x in re.findall(r'\d+',stamp))
    meta=dict(name=name,stake=find(compact,r'([Kk]?\d{1,4}[Kk]?\+\d{3})'),date=stamp,
        type=find(compact,r'为一座(.{1,30}?)[，。]'),length_m=find(compact,r'(?:桥梁总长|桥梁全长|桥长)为?([\d.]+)m'),
        width_m=find(compact,r'(?:横向总宽|桥面总宽|桥面宽)为?([\d.]+)m'),
        spans_m=find(compact,r'跨径组合为?([\d.]+(?:m?\+[\d.]+)+)').replace('m',''))
    meta['spans']=find(meta['type'],r'(\d+)跨') or ('1' if '单跨' in meta['type'] else '')
    meta['road']='S5 沪嘉高速' if re.search('沪嘉|S5',compact[:3000]) else ''
    if ext in ('xlsx','csv'):
        names=set()
        meta['name']=''
        for _,tab in tables:
            head={}
            for cells in tab:
                vals=[clean(v) for v in cells]
                if '桥名' in vals or '桥梁名称' in vals or 'bridge_name' in vals:
                    head={k:j for j,k in enumerate(vals) if k}
                    continue
                if not head:continue
                for k,keys in dict(name=['桥名','桥梁名称','bridge_name'],road=['路线','road'],stake=['桩号','中心桩号','stake'],type=['结构形式','type'],spans=['跨数','spans'],length_m=['桥长','length_m'],width_m=['桥宽','width_m'],date=['检测日期','date']).items():
                    val=next((vals[head[key]] for key in keys if key in head and head[key]<len(vals)),None)
                    if not val:continue
                    if k=='name':names.add(val)
                    if k=='date':val=val[:10].replace('/','-')
                    meta[k]=val
        require(len(names)<=1,'一份文件中识别到多座桥梁，请按桥分成多份后批量上传')
    rows=[];last={};dirn='全幅';scores=[];advice=[];hist=False;adv=False;side='全幅'
    for n,t in enumerate(pages,1):
        for line in t.splitlines():
            s=clean(line)
            if '...' in s:continue
            if re.match(r'^2\.\d+(上行|下行)',s):dirn=find(s,'(上行|下行)')
            if '历年技术状况等级' in s:hist=True;side=find(s,'(上行|下行)') or '全幅'
            if '维修加固情况' in s:hist=False
            if hist:
                m=re.match(r'^(20\d\d\.\d\d?)\s+([\d.]+|较好|好|较差|差)(?:\s+(\d类))?',line.strip())
                if m:
                    period,val,grade=m.groups()
                    scores.append(dict(period=period,score=val if val[0].isdigit() else '',grade=grade or ('' if val[0].isdigit() else val),direction=side,page=n))
            if re.fullmatch(r'(5\.2)?养护建议',s):adv=True;continue
            if re.match(r'^(6?附录|附件)',s):adv=False
            if adv and s and not re.search(r'有限公司|SDJC|2023年国省道|定期检查报告|以下建议|^第\d+页',s):
                if re.match(r'^\d+[.、．]',s) or not advice:advice.append(dict(page=n,advice=s))
                elif len(advice[-1]['advice'])<800:advice[-1]['advice']+=s
        for pn,tab in tables:
            if pn!=n:continue
            idx={}
            for cells in tab:
                vals=[clean(v) for v in cells]
                if any(x in vals for x in ('病害类型','病害','defect_type','defect')):
                    idx={x:j for j,x in enumerate(vals)}
                    continue
                if not idx:continue
                def col(*keys):return next((vals[idx[k]] for k in keys if k in idx and idx[k]<len(vals)),'')
                if col('序号')=='1':last={}
                defect=col('病害类型','病害','defect_type','defect')
                if not defect:continue
                component=col('构件名称','构件','component_type','component') or last.get('component','待定位')
                code=col('构件编号','component_code','code') or (last.get('code','') if component==last.get('component') else '')
                last=dict(component=component,code=code,location=col('病害位置','位置','location'),defect=defect,
                    direction=col('方向','direction') or dirn,scale=col('标度','scale'),feature=col('病害特征','特征','描述','feature'),page=n)
                rows.append(last)
    if not rows:
        for n,t in enumerate(pages,1):
            for line in t.splitlines():
                m=re.search(r'(裂缝|开裂|堵塞|破损|露筋|渗水|剥落|锈蚀|脱落|析白)',line)
                if m and not re.search('建议|应对|无明显|未发现|有无|检查是否',line):
                    rows.append(dict(component=find(line,'(伸缩缝|桥墩|桥台|梁体|支座|护栏|桥面铺装)') or '待定位',defect=m[1],feature=line[:500],page=n,direction=find(line,'(上行|下行)') or '全幅'))
                    if len(rows)>=100:break
            if len(rows)>=100:break
    require(len(rows)<=2000,'候选记录超过 2000 条，请拆分')
    return dict(meta=meta,rows=rows,scores=scores,advice=advice,pages=len(pages),excerpt=full.strip()[:800])
@router.post('/preview')
def preview(body:dict):
    try:
        f=body['file'];ext=f['name'].lower().split('.')[-1]
        require(ext in ['pdf','docx','xlsx','csv'],'仅支持 PDF、DOCX、XLSX、CSV')
        return parse(unpack(f),ext)
    except HTTPException:raise
    except Exception:raise HTTPException(422,'无法识别文档，请确认格式、文件完整性及是否加密')



def string(value,size=120):
    text=str(value or '').strip()
    require(len(text)<=size,'字段过长，请缩短后再试')
    return text
def number(v,maximum=100000):
    if v in (None,''):return None
    n=float(v)
    require(0<n<=maximum,'请核对长度、宽度或跨数')
    return n
def insert(db,body):
    meta=body['meta'];files=body.get('files',[])
    isdoc=body.get('mode')=='doc'
    require(len(files)==1 if isdoc else len(files)<=6,'每次一份报告或最多六张现场照片')
    note=string(body.get('note'),5000)
    require(isdoc or note,'请填写现场描述')
    dateval=string(meta.get('date'))
    if dateval:date.fromisoformat(dateval)
    name=string(meta.get('name'),60)
    require(name,'桥名不能为空')
    source=string(files[0]['name'],240) if isdoc else '现场补充'
    ext=source.lower().split('.')[-1] if isdoc else 'site'
    require(ext in ('pdf','docx','xlsx','csv') if isdoc else True,'文档格式不支持')
    raw=unpack(files[0]) if isdoc else None
    if ext=='pdf':require(raw.startswith(b'%PDF-'),'文件不是有效 PDF')
    if ext in ('docx','xlsx'):
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            require(('word/document.xml' if ext=='docx' else 'xl/workbook.xml') in z.namelist(),'Office 文件类型错误')
            require(not any('vbaproject' in n.lower() for n in z.namelist()),'不接受含宏的 Office 文档')
    pics=[] if isdoc else [jpeg(unpack(f)) for f in files]
    digest=hashlib.sha256(raw if isdoc else json.dumps([name,dateval,note,body['rows']],ensure_ascii=False,sort_keys=True).encode()+b''.join(pics)).hexdigest()
    db.execute('begin immediate')
    require(not db.execute('select 1 from uploads where digest=? union all select 1 from bridges where sha256=?',(digest,digest)).fetchone(),'相同资料已入库，请勿重复提交')
    bid=body.get('bridge_id')
    if bid:
        require(type(bid)==int and db.execute('select 1 from bridges where id=? and name=?',(bid,name)).fetchone(),'请核对关联桥梁')
    else:
        require(not db.execute('select 1 from bridges where name=?',(name,)).fetchone(),'已有同名桥梁，请选择关联已有桥梁或补充桥名')
        stake=string(meta.get('stake')).upper().replace(' ','') or '/'
        require(stake=='/' or re.fullmatch(r'(?:K\d+|\d+K?)\+\d{3}',stake),'桩号格式示例 K15+230')
        lengths=string(meta.get('spans_m'),512)
        parts=[number(t) for t in lengths.split('+')] if lengths else []
        n=int(meta.get('spans') or len(parts) or 0)
        require(0<=n<=80 and (not parts or (len(parts)==n and all(parts))),'跨数与跨径不符，最多 80 跨')
        length=number(meta.get('length_m')) or (sum(parts) if parts else None)
        bid=db.execute('''insert into bridges(name,kind,date,stake,road,type,length_m,width_m,overview,history,maintenance,file,spans,spans_m)
            values(?,?,?,?,?,?,?,?,?,?,?,?,?,?)''',(name,string(meta.get('kind')) or '桥梁',dateval,stake,string(meta.get('road')) or '待核',string(meta.get('type')) or '结构待核',length,number(meta.get('width_m')),note or source,'新增档案','维修历史待核',source,n or None,lengths)).lastrowid
    sid=db.execute('insert into uploads(bridge_id,filename,kind,digest,recorded,note,content) values(?,?,?,?,?,?,?)',(bid,source,ext,digest,dateval,note,raw)).lastrowid
    require(len(body['rows'])<=2000 and (isdoc or len(body['rows'])==1),'现场描述对应一条记录')
    first=None
    for r in body['rows']:
        comp=string(r.get('component')) or '待定位'
        defect=string(r.get('defect')) or '现场观察'
        pg=int(r.get('page') or 1) if isdoc else None
        require(not pg or 1<=pg<=5000,'无效来源页')
        feature=string(r.get('feature'),5000) or note
        did=db.execute('''insert into defects(bridge_id,page,direction,section,table_no,component,code,location,defect,feature,scale,review,source_id)
            values(?,?,?,?,?,?,?,?,?,?,?,?,?)''',(bid,pg,string(r.get('direction')) or '全幅',dateval,source,comp,string(r.get('code')),string(r.get('location')),defect,feature,string(r.get('scale')),'新增待核',sid)).lastrowid
        first=first or did
        for j,img in enumerate(pics):
            pid=db.execute("insert into photos(bridge_id,caption) values(?,?)",(bid,f'{name} · {dateval or "日期待核"} · 现场图 {j+1}')).lastrowid
            db.execute('insert into images values(?,?,?)',(pid,sid,img))
            if j==0:
                db.execute('insert into links values(?,?,?)',(did,pid,'现场主图'))
                db.execute('update defects set photo_ids=? where id=?',(str(pid),did))
    for a in body.get('advice',[]):
        val=string(a.get('advice'),3000)
        if val:db.execute('insert into advice(bridge_id,page,item,advice,source_id) values(?,?,?,?,?)',(bid,int(a.get('page') or 1),db.execute('select count(*)+1 from advice where bridge_id=?',(bid,)).fetchone()[0],val,sid))
    for s in body.get('scores',[]):
        period=string(s['period']);score=s.get('score')
        require(re.fullmatch(r'20\d\d(?:\.\d{1,2})?',period),'请核对评定年份')
        score=float(score) if score not in ('',None) else None
        require(score is None or 0<=score<=100,'评分范围 0–100')
        db.execute('insert into scores(bridge_id,direction,period,year,score,grade,page,source_id) values(?,?,?,?,?,?,?,?)',(bid,string(s.get('direction')),period,int(period[:4]),score,string(s.get('grade')),int(s.get('page') or 1),sid))
    db.commit()
    return dict(bridge_id=bid,record_id=first,source_id=sid)
@router.post('/save')
def save(body:dict):
    try:
        with closing(sqlite3.connect(live,timeout=15)) as db:return insert(db,body)
    except HTTPException:raise
    except (ValueError,KeyError,TypeError,AttributeError,OSError,OverflowError,zipfile.BadZipFile,Image.DecompressionBombError):raise HTTPException(422,'请核对字段、日期及图片格式')
@router.get('/source/{sid}')
def source(sid:int):
    with closing(sqlite3.connect(live)) as db:
        found=db.execute('select kind,content from uploads where id=?',(sid,)).fetchone()
    if not found or not found[1]:raise HTTPException(404)
    ext,blob=found
    return Response(blob,media_type='application/pdf' if ext=='pdf' else 'application/octet-stream',headers={'Content-Disposition':('inline' if ext=='pdf' else 'attachment')+f'; filename=source-{sid}.{ext}'})

@router.get('/version')
def version():
    with closing(sqlite3.connect(live.as_uri()+'?mode=ro',uri=True)) as db:
        return {'version':db.execute('select coalesce(max(id),0) from uploads').fetchone()[0]}

