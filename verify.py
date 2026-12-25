import os, sqlite3, hashlib, json
from pathlib import Path
root=Path(os.getenv('YANGHU_DB',Path(__file__).resolve().parent/'data'/'yanghu.db')).resolve()
with sqlite3.connect(root.as_uri()+'?mode=ro',uri=True) as db:
    assert db.execute('pragma integrity_check').fetchone()[0]=='ok'
    for tab,n in dict(bridges=44,observations=1675,photos=1396,scores=253).items():
        assert db.execute(f'select count(*) from {tab}').fetchone()[0]==n,tab
    assert db.execute("select count(distinct bridge_id),count(*) from observations where component like '%伸缩缝%' and defect like '%堵塞%'").fetchone()==(24,73)
    for name,sha in db.execute('select file,sha256 from bridges'):
        assert hashlib.sha256((root.parent/'reports'/name).read_bytes()).hexdigest()==sha,name
    for path, in db.execute('select path from photos'):
        assert (root.parent/path).stat().st_size>0,path
print('OK: 44 reports (SHA-256), 1675 records, 253 scores, 1396 photos')
