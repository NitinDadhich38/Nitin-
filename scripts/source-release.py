"""Build the server source release and a single transactional database patch."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
root = Path(__file__).resolve().parent.parent
patch = root / 'PRAN-UPDATE.sql'
files = sorted((root / 'supabase/migrations').glob('20261222*.sql'))
assert len(files) == 5
sql = ['-- PRAN production delta. Apply once after 20261218000000.','begin;']
for file in files:
    contents = file.read_text(encoding='utf8').strip()
    contents = re.sub(r"^(?:--[^\n]*\n)+", "", contents)
    assert contents.startswith('begin;') and contents.endswith('commit;')
    sql.extend(['-- ' + file.name, contents[6:-7].strip()])
sql.append('commit;')
patch.write_text('\n'.join(sql)+'\n',encoding='utf8')
archive = root / 'PRAN-Node-Source.zip'
items = ['scripts/phone-preview.cjs','package.json','package-lock.json','next.config.mjs','tsconfig.json','postcss.config.mjs','tailwind.config.ts','server.js','PRAN-LAUNCH.md','PRAN-UPDATE.sql','scripts/check-production.cjs','scripts/check-web-release.cjs','scripts/start-production.cjs','scripts/test-community.cjs','scripts/pran-email-check.cjs']
for folder in ['public','src','supabase/templates']:
    items.extend(p.relative_to(root).as_posix() for p in (root / folder).rglob('*') if p.is_file())
keys = [x.split('=',1)[1].strip().strip('"').encode() for x in (root/'.env.local').read_text(encoding='utf8').splitlines() if re.match(r'^(SUPABASE_SERVICE_ROLE_KEY|RESEND_API_KEY|MEMBERSHIP_SESSION_SECRET)=',x)]
assert len(keys)==3 and all(keys)
with ZipFile(archive,'w',compression=ZIP_DEFLATED) as z:
    for name in sorted(items):
        path=root/name
        assert path.resolve().is_relative_to(root) and not path.name.startswith('.env')
        data=path.read_bytes()
        assert not any(key in data for key in keys), name
        assert b'razorpay' not in data.lower(),name
        z.writestr(name,data)
with ZipFile(archive) as z:
    assert z.testzip() is None
    print('Verified',len(z.namelist()),'files, no configured private keys or gateway code')
