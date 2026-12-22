// Isolated PostgreSQL test. No network or production keys.
const {PGlite} = require('@electric-sql/pglite')
const fs = require('node:fs')
const assert = require('node:assert/strict')
async function run(){
 const db = new PGlite()
 await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
 create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as 'select nullif(current_setting(''test.uid'',true),'''')::uuid';
 create schema storage; create table storage.buckets(id text primary key,name text,public boolean);
 create table storage.objects(name text,bucket_id text);
 grant usage on schema auth to authenticated,service_role;
 alter default privileges in schema public grant all on tables to service_role, authenticated, anon;
 alter default privileges in schema public grant usage on sequences to service_role;`)
 for(const file of fs.readdirSync('supabase/migrations').sort()){
   if(process.argv.includes("--release")&&file.startsWith("20261222")) continue;
   console.log(file)
   await db.exec(fs.readFileSync('supabase/migrations/'+file,'utf8').replace('create extension if not exists pgcrypto;', ''))
 }
 if(process.argv.includes('--release')) await db.exec(fs.readFileSync('PRAN-UPDATE.sql','utf8'))
 const uid='00000000-0000-4000-8000-000000000001'
 const staff='00000000-0000-4000-8000-000000000002'
 const req='00000000-0000-4000-8000-000000000003'
 const second='00000000-0000-4000-8000-000000000004'
 const scalar=async sql=>Object.values((await db.query(sql)).rows[0])[0]
 await db.exec(`insert into auth.users values ('${uid}'),('${second}');
 insert into staff(id,name,role,email) values ('${staff}','Test','owner','owner@example.org');
 set role anon;`)
 await assert.rejects(db.exec("select * from member_request"),/permission denied/)
 await db.exec(`set role service_role;
 insert into member_request(id,name,email,consent_at) values ('${req}','Test','test@example.org',now());`)
 const details={fullName:'Test',email:'test@example.org',plan:'one',receivedOn:'2025-09-01',amount:250,fee:100,reserve:150,reference:'TEST123',method:'neft'}
 const questions=[{section:'One',code:'Q1',prompt:'Your year?',cls:'B'}]
 const open=(changes={},qs=questions)=>db.query('select * from open_paid_member($1,$2,$3,$4)',[staff,req,JSON.stringify({...details,...changes}),JSON.stringify(qs)])
 await assert.rejects(open(),/no rows/)
 await db.exec(`update member_request set decision='accepted', decided_at=now(), decided_by='${staff}'`)
 await assert.rejects(open({email:'wrong@example.org'}),/invalid activation/)
 await assert.rejects(open({fee:2}),/split_adds_up/)
 await assert.rejects(open({},questions.concat(questions)),/duplicate key/)
 assert.equal(await scalar('select count(*) from member'),0)
 assert.equal(await scalar('select count(*) from payment'),0)
 const m=(await open()).rows[0]
 assert.equal(m.fy_pool,'FY2025-26')
 await assert.rejects(open(),/duplicate key/)
 assert.equal(await scalar('select count(*) from payment'),1)
 assert.equal(await scalar('select member_opened from get_request_status((select status_token from member_request))'),true)
 await db.exec(`update member set user_id='${uid}'; set role authenticated; set test.uid='${second}';`)
 assert.equal(await scalar('select count(*) from intake_answer'),0)
 await assert.rejects(open(),/permission denied/)
 await db.exec(`set test.uid='${uid}';`)
 assert.equal(await scalar('select count(*) from intake_answer'),1)
 await assert.rejects(db.exec("update member set email='changed@example.org'"),/permission denied/)
 const submit=`insert into stage_submission(member_id,stage) values ('${m.id}','intake')`
 await assert.rejects(db.exec(submit),/permission denied/)
 await db.exec('set role service_role')
 await assert.rejects(db.exec(submit),/no answered draft/)
 await db.exec("set role authenticated; update intake_answer set value_text='One home'; set role service_role;")
 await db.exec(submit)
 await db.exec("set role authenticated; update intake_answer set value_text='Changed'")
 assert.equal(await scalar('select value_text from intake_answer'),'One home')
 assert.equal(await scalar('select status from intake'),'submitted')
 console.log('PASS: approval, rollback, paid activation, status, identity isolation, submission and locking')
 await db.exec("set role service_role")
 await db.query("select approve_stage($1,'documents',null,$2)",[m.id,staff])
 assert.equal(await scalar("select count(*) from document"),2)
 await db.exec("insert into social_profile(member_id,handle,display_name) select id,'test','Test' from member")
 assert.equal(await scalar("select count(*) from member_directory(null,null)"),0)
 await db.exec("update social_profile set visibility='community'")
 assert.equal(await scalar("select count(*) from member_directory(null,'test')"),0)
 assert.equal(await scalar("select count(*) from member_directory('"+m.id+"',null)"),1)
 await db.exec("update social_profile set visibility='public'")
 assert.equal(await scalar("select count(*) from member_directory(null,'test')"),1)
 await db.exec("set role authenticated")
 await assert.rejects(db.exec("select * from member_directory(null,null)"),/permission denied/)
 await assert.rejects(db.exec("select * from mail_log"),/permission denied/)
 await db.exec("set role service_role")
 await db.exec("insert into ledger(member_id,fy,version,method_version) select id,'FY2025-26',1,'v1' from member")
 const ledger=await scalar("select id from ledger")
 const line={category:'travel',label:'private detail',activity_value:1,activity_unit:'km',tco2e:2.5,data_class:'B',manual_note:'private evidence',uncertainty_pct:10,is_excluded:false,reperformed:true}
 const save=lines=>db.query("select save_worksheet($1,$2,$3,$4)",[ledger,staff,JSON.stringify(lines),JSON.stringify({factor_set:'sample',method_version:'v1',total_tco2e:2.5,margin_tco2e:0.25,credit_need_tco2e:3,period_start:'2025-04-01',period_end:'2026-03-31'})])
 await save([line])
 await assert.rejects(save([{...line,label:null}]))
 assert.equal(await scalar("select label from ledger_line"),"private detail")
 assert.equal(await scalar("select jsonb_array_length(reports) from member_directory(null,null)"),0)
 await db.exec("update ledger set status='published',published_at=now()")
 await assert.rejects(save([line]))
 const report=await scalar("select reports from member_directory(null,null)")
 assert.equal(report[0].categories.travel,2.5)
 assert(!JSON.stringify(report).includes('private'))
 await db.exec("update social_profile set hidden=true")
 assert.equal(await scalar("select count(*) from member_directory(null,null)"),0)
 assert.equal(await scalar("select members::int from operations_summary"),1)
 console.log('PASS: private, community, public, moderation, withheld drafts, worksheet rollback and report redaction')
 await db.exec("update document set storage_path='original'; update document set storage_path='new'")
 assert.equal(await scalar("select count(*) from document_version where storage_path='original'"),2)
 console.log('PASS: prior private object paths retained')
 assert.equal(await scalar('select count(*) from certificate_candidates'),0)
 await assert.rejects(db.query('select issue_pran_certificate($1,$2)',[ledger,staff]))
 assert.equal(await scalar('select count(*) from certificate'),0)
 console.log('PASS: no issue without evidence')
 await db.exec("update document set status='verified';insert into stage_submission(member_id,stage) select id,'documents' from member")
 await db.query("select approve_stage($1,'footprint',null,$2)",[m.id,staff])
 await db.exec("update ledger set status='with_member'; insert into stage_submission(member_id,stage) select id,'footprint' from member")
 await db.query("select approve_stage($1,'certificate',null,$2)",[m.id,staff])
 await db.exec(`insert into pool(fy,status,cut_off) values('FY2025-26','retired','2026-03-31');
 insert into pool_member(pool_id,member_id,ledger_id,tco2e) select pool.id,ledger.member_id,ledger.id,3 from pool,ledger;
 insert into purchase(pool_id,volume_t,invoice_document_id) select id,3,(select id from document limit 1) from pool;
 insert into retirement(pool_id,purchase_id,registry,registry_retirement_id,retired_on,volume_t,verified_by,verified_at,evidence_document_id)
 select pool_id,id,'test','R1','2025-01-01',3,(select id from staff limit 1),now(),(select id from document limit 1) from purchase;
 insert into allocation(retirement_id,member_id,tco2e,serial_start,serial_end) select retirement.id,member.id,3,'1','3' from retirement,member;
 insert into match_check(fy,member_id,invoice_ok,registry_ok,allocation_ok,verdict,checked_by)
 select 'FY2025-26',id,true,true,true,'pass',(select id from staff limit 1) from member;`)
 const alloc=await scalar("select id from certificate_candidates")
 await db.query("select issue_pran_certificate($1,$2)",[alloc,staff])
 await assert.rejects(db.query("select issue_pran_certificate($1,$2)",[alloc,staff]))
 assert.equal(await scalar("select count(*) from certificate where status='issued'"),1)
 assert.equal(await scalar("select retired::int from emission_summary"),3)
 console.log("PASS: document approval, final review, publication, matched retirement and duplicate issue protection")
 await db.close()
}
run().catch(e=>{console.error(e.message,e.detail,e.position,e.where);process.exitCode=1})
