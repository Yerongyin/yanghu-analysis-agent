from pathlib import Path
import getpass,os
root=Path(__file__).resolve().parent
os.chdir(root)
env=root/'.env'
if env.is_file():
    for line in env.read_text(encoding='utf-8-sig').splitlines():
        if '=' in line and not line.strip().startswith('#'):
            k,v=line.strip().split('=',1)
            if v:os.environ.setdefault(k.strip(),v.strip())
if not os.getenv('BRIDGE_PASSWORD'):
    os.environ['BRIDGE_PASSWORD']=getpass.getpass('设置本次登录密码（英文或数字，账号 engineer）: ')
if not Path(os.environ.get('YANGHU_DB',root/'data'/'yanghu.db')).is_file():
    raise SystemExit('缺少 data/yanghu.db，请使用完整部署包或配置 YANGHU_DB')
import uvicorn
uvicorn.run('backend.app:app',host='127.0.0.1',port=int(os.getenv('S5_PORT','18110')))
