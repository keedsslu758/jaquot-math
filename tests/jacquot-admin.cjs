const assert=require('assert/strict'),fs=require('fs');
let serve,aal='aal2',id='9bf3ca75-5bd3-45ba-86f1-01a60a63cc4d',other='00000000-0000-0000-0000-000000000001',email='keedsslu@gmail.com',old=null,reset=false;
const table={select(){return this},eq(){return this},maybeSingle(){return {data:this.data}},update(v){this.v=v;return this},insert(v){return this.update(v)},single(){return {data:this.v}}}
const db={auth:{getUser:()=>({data:{user:{email,id,email_confirmed_at:'yes'}}}),admin:{getUserById:()=>({data:{user:{id:other,email:'test@example.org',email_confirmed_at:'yes'}}})},resetPasswordForEmail(){reset=true;return {}}},from:n=>({...table,data:n==='access_admins'?{user_id:id}:old})};
const Deno={serve:f=>serve=f,env:{get(){}}},createClient=()=>db;
eval(fs.readFileSync('supabase/functions/jacquot-admin/index.ts','utf8').split('\n').slice(1).join('\n'));
function run(action,user_id=other){return serve(new Request('https://example.org',{method:'POST',headers:{Authorization:'Bearer x.'+btoa(JSON.stringify({aal}))+'.x'},body:JSON.stringify({action,user_id})}))}
(async()=>{
aal='aal1';assert.equal((await run('reset')).status,403);aal='aal2';email='other@example.org';assert.equal((await run('reset')).status,403);email='keedsslu@gmail.com';assert.equal((await run('reset',id)).status,400);assert(!reset);
assert.equal((await run('reset')).status,200);assert(reset);
assert.equal((await run('trial_password')).status,400);
assert((await (await run('revoke')).json()).revoked);
old={plan:'premium',expires_at:'2031-08-31T12:00:00Z',revoked:true};
assert.equal((await (await run('restore')).json()).revoked,false);
assert.equal((await (await run('renew')).json()).expires_at,'2032-02-29T12:00:00.000Z');
console.log('server tests passed')
})();
