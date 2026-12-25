from fastapi.testclient import TestClient
import os
os.environ['BRIDGE_PASSWORD']='test-local-bridge'
os.environ.pop('HIAGENT_API_KEY',None)
os.environ.pop('HIAGENT_APP_ID',None)
import tempfile
from pathlib import Path
T=tempfile.TemporaryDirectory()
os.environ['BRIDGE_STATE']=T.name

from backend.app import app
c=TestClient(app)
assert c.get('/api/dataset').status_code==401
assert c.get('/',follow_redirects=False).status_code==302
assert c.get('/login').status_code==200
assert c.post('/api/login',json={'username':'engineer','password':'wrong'}).status_code==401
r=c.post('/api/login',json={'username':'engineer','password':'test-local-bridge'})
assert r.status_code==200 and r.json().get('ok') is True,r.text
for route in ['/','/api/dataset','/api/photos/1','/api/report/1']:
 r=c.get(route);print(route,r.status_code,len(r.content))
 assert r.status_code==200
 if route=='/api/dataset':assert len(r.json()['rows'])==1675
import backend.app as api
api.API_KEY='mock'
api.APP_ID='mock'
calls=[]
def mock(path,payload,timeout=0):
    calls.append(payload)
    return {'Conversation':{'AppConversationID':'t'},'answer':'ok'}
api.call_agent=mock
conv=None
for bid,rid in [(1,2),(1,2),(6,None)]:
    res=c.post('/api/chat',json={'bridge_id':bid,'record_id':rid,'message':'原因','conversation_id':conv})
    assert res.status_code==200,res.text
    conv=res.json()['conversation_id']
    assert ('桃浦河桥' in calls[-1]['Query'])==(bid==1)
assert len(calls)==5 and '破损露筋' in calls[1]['Query']
print('mock passed')

import base64
def file(path):
 return dict(name=path.name,data=base64.b64encode(path.read_bytes()).decode())
def submit(body,status=200):
 res=c.post('/api/intake/save',json=body)
 assert res.status_code==status,res.text
 return res.json()
root=Path(os.getenv('YANGHU_DB','data/yanghu.db')).resolve().parent
pics=[file(x) for x in sorted((root/'photos').glob('*.jpeg'))[:2]]
site=dict(mode='site',meta=dict(name='回归测试桥',spans_m='10+20+10',stake='K12+345',road='S5'),files=pics,note='0#桥台渗水',rows=[dict(component='桥台',code='0#',defect='渗水')])
s=submit(site);bid=s['bridge_id']
submit(site,422)
d=c.get('/api/dataset').json()
assert len(d['bridges'])==45 and len(d['rows'])==1676 and len(d['sources'][0]['pics'].split(','))==2
for photo in d['sources'][0]['pics'].split(','):
 assert c.get('/api/photos/'+photo).content.startswith(b'\xff\xd8')
csv=dict(name='test.csv',data=base64.b64encode('桥名,方向,构件名称,病害类型,病害特征\n回归测试桥,下行,支座,破损,2处'.encode()).decode())
d=c.post('/api/intake/preview',json=dict(file=csv)).json()
assert d['rows'][0]['defect']=='破损',d
body=dict(mode='doc',files=[csv],bridge_id=bid,meta=site['meta'],rows=d['rows'],scores=[dict(period='bad')])
submit(body,422)
body['scores']=[dict(period='2024.03',score=90)]
a=submit(body)
assert c.get('/api/intake/source/'+str(a['source_id'])).content==base64.b64decode(csv['data'])
assert c.get('/api/bridges/%s/defects'%bid).json()['total']==2
assert len(c.get('/api/bridges').json())==45
pdf=file(next((root/'reports').glob('1.*pdf')))
d=c.post('/api/intake/preview',json={'file':pdf}).json()
assert d['meta']['name']=='桃浦河桥' and len(d['rows'])==31 and len(d['scores'])==8
submit(dict(body,files=[pdf]),422)
print('intake passed')
import io,zipfile
from openpyxl import Workbook
wb=Workbook()
wb.active.append(['桥名','方向','构件名称','病害类型','病害特征'])
wb.active.append(['回归测试桥','下行','桥台','破损','2处'])
buf=io.BytesIO()
wb.save(buf)
def preview(name,b):
 r=c.post('/api/intake/preview',json={'file':{'name':name,'data':base64.b64encode(b).decode()}})
 assert r.status_code==200,r.text
 return r.json()
excel=preview('table.xlsx',buf.getvalue())
assert excel['meta']['name']=='回归测试桥' and excel['rows'][0]['defect']=='破损'
buf=io.BytesIO()
with zipfile.ZipFile(buf,'w') as z:
 z.writestr('word/document.xml','<document><p><t>桥梁名称：演示桥</t></p><p><t>0#桥台竖向裂缝</t></p></document>')
doc=preview('test.docx',buf.getvalue())
assert doc['meta']['name']=='演示桥' and doc['rows'][0]['component']=='桥台'
print('xlsx + docx passed')

assert c.get('/logout',follow_redirects=False).status_code==302
assert c.get('/api/dataset').status_code==401
print('cookie session + logout passed')
