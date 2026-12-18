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
   console.log(file)
   await db.exec(fs.readFileSync('supabase/migrations/'+file,'utf8').replace('create extension if not exists pgcrypto;', ''))
 }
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
 await db.close()
}
run().catch(e=>{console.error(e.message,e.detail,e.position,e.where);process.exitCode=1})
