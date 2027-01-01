import {createClient} from "npm:@supabase/supabase-js@2.49.4";
const cors={"Access-Control-Allow-Origin":"https://keedsslu758.github.io","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store"};
Deno.serve(async req=>{
const reply=(v,status=200)=>new Response(JSON.stringify(v),{status,headers:{...cors,"Content-Type":"application/json"}});
if(req.method==="OPTIONS")return new Response(null,{headers:cors});
if(req.method!=="POST")return reply({error:"Method not allowed"},405);
try{
const db=createClient(Deno.env.get("SUPABASE_URL"),Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
const token=req.headers.get("Authorization")?.replace(/^Bearer /i,"")||"";
const {data:{user},error}=await db.auth.getUser(token);
if(error||!user)return reply({error:"Sign in required"},401);
const {data:admin,error:ae}=await db.from("access_admins").select("user_id").eq("user_id",user.id).maybeSingle();
if(ae||!admin||user.id!=="9bf3ca75-5bd3-45ba-86f1-01a60a63cc4d"||user.email?.toLowerCase()!=="keedsslu@gmail.com"||!user.email_confirmed_at)return reply({error:"Administrator required"},403);
const claims=JSON.parse(atob(token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/")));
if(claims.aal!=="aal2")return reply({error:"Authenticator verification required"},403);
const body=await req.json();
if(body.action==="create_trial"){
const username="trial-"+crypto.randomUUID().replaceAll("-","");
const password=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[x&63]).join("");
const email=username+"@trial.invalid";
const {data,error}=await db.auth.admin.createUser({email,password,email_confirm:true});
if(error||!data.user)return reply({error:"Trial creation failed"},500);
const expires_at=new Date(Date.now()+86400000).toISOString();
const r=await db.from("access_entitlements").insert({user_id:data.user.id,plan:"trial",expires_at});
if(r.error){await db.auth.admin.deleteUser(data.user.id);return reply({error:"Entitlement creation failed"},500);}
return reply({username,email,password,expires_at,user_id:data.user.id});
}
const settings=db.from("jacquot_settings");
if(body.action==="settings"){
 if(typeof body.notice!=="string"||body.notice.length>240||typeof body.pilot!=="boolean"||typeof body.maintenance!=="boolean")return reply({error:"Invalid settings"},400);
 const r=await settings.update({notice:body.notice.trim(),pilot:body.pilot,maintenance:body.maintenance}).eq("id",true).select().single();
 return r.error?reply({error:"Settings failed"},500):reply(r.data);
}
if(body.action==="blocks"){
 const emails=[];
 for(let start=0;;start+=500){
  const r=await db.from("jm_registration_blocks").select("email").order("email").range(start,start+499);
  if(r.error)throw r.error;
  emails.push(...r.data.map(x=>x.email));
  if(r.data.length<500)break;
 }
 return reply({emails});
}
if(["block","unblock"].includes(body.action)){
 const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||email===user.email.toLowerCase())return reply({error:"Choose a valid non-admin email"},400);
 const blocks=db.from("jm_registration_blocks");
 const r=body.action==="block"?await blocks.insert({email}):await blocks.delete().eq("email",email);
 return r.error?reply({error:"Check the block list and try again"},409):reply({ok:true});
}
if(body.action==="archive_all"){
 if(body.confirm!=="ARCHIVE ALL")return reply({error:"Confirmation required"},400);
 const now=new Date().toISOString();
 const r=await db.from("access_entitlements").update({archive_after:now},{count:"exact"}).eq("revoked",true).gt("archive_after",now).neq("user_id",user.id);
 return r.error?reply({error:"Archive failed"},500):reply({count:r.count});
}
if(body.action==="directory"){
 const page=body.page;
 if(!Number.isSafeInteger(page)||page<1)return reply({error:"Invalid page"},400);
 const {data,error}=await db.auth.admin.listUsers({page,perPage:100});
 if(error)throw error;
 const users=data.users.filter(u=>u.id!==user.id);
 const s=await settings.select().single();
 const ids=users.map(u=>u.id);
 const rows=ids.length?await db.from("access_entitlements").select("user_id,plan,expires_at,revoked,revoked_at,archive_after").in("user_id",ids):{data:[],error:null};
 if(rows.error||s.error)throw Error();
 return reply({asOf:Date.now(),more:!!data.nextPage,settings:s.data,accounts:users.map(u=>({id:u.id,email:u.email,confirmed:!!u.email_confirmed_at,last:u.last_sign_in_at,...rows.data?.find(e=>e.user_id===u.id)}))});
}
if(body.action==="list"){
 const r=await db.from("access_entitlements").select("*").limit(200);
 return r.error?reply({error:"List failed"},500):reply(r.data);
}
const id=body.user_id;
if(typeof id!=="string"||!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)||id===user.id)return reply({error:"Invalid account"},400);
const target=(await db.auth.admin.getUserById(id)).data.user;
if(!target||target.id===user.id)return reply({error:"Account unavailable"},404);
if(body.action==="reset"){
 if(!target.email_confirmed_at||!target.email||target.email.endsWith("@trial.invalid"))return reply({error:"Confirmed email required"},400);
 const r=await db.auth.resetPasswordForEmail(target.email,{redirectTo:"https://keedsslu758.github.io/jaquot-math/"});
 return r.error?reply({error:"Email request failed. Please retry later."},429):reply({ok:true});
}
if(body.action==="trial_password"){
 if(!target.email?.endsWith("@trial.invalid"))return reply({error:"Trial username required"},400);
 const password=crypto.randomUUID().replaceAll("-","");
 const r=await db.auth.admin.updateUserById(id,{password});
 return r.error?reply({error:"Password change failed"},500):reply({password});
}
const table=db.from("access_entitlements");
const {data:old,error:lookup}=await table.select("*").eq("user_id",id).maybeSingle();
if(lookup)throw lookup;
const now=Date.now();
if(["archive","unarchive","delete"].includes(body.action)){
 if(!old?.revoked||!old.archive_after||old.archive_after!==body.version)return reply({error:"Refresh the revoked accounts list"},409);
 const archived=Date.parse(old.archive_after)<=now;
 const update=v=>table.update(v).eq("user_id",id).eq("revoked",true).eq("archive_after",old.archive_after);
 if(body.action==="delete"){
  if(body.confirm!=="DELETE "+id||!target.email||target.email!==body.email)return reply({error:"Confirm the selected account"},400);
  const stamp=new Date(now).toISOString();
  const lock=await update({deletion_started:stamp}).or("deletion_started.is.null,deletion_started.lt."+new Date(now-300000).toISOString()).select().single();
  if(lock.error||!lock.data)return reply({error:"Account changed or deletion already pending"},409);
  const result=await db.auth.admin.deleteUser(id);
  if(result.error){
   await db.from("access_entitlements").update({deletion_started:null}).eq("user_id",id).eq("deletion_started",stamp);
   return reply({error:"Deletion failed. Refresh the list."},500);
  }
  return reply({ok:true});
 }
 if(archived!==(body.action==="unarchive"))return reply({error:"Refresh the list"},409);
 const r=await update({archive_after:new Date(now+(archived?30*86400000:0)).toISOString()}).select().single();
 return r.error?reply({error:"Refresh the list"},409):reply(r.data);
}
let change;
if(body.action==="revoke"){
 change=old?{revoked:true}:{plan:"premium",expires_at:new Date(now).toISOString(),revoked:true};
}else if(body.action==="restore"&&old?.revoked&&Date.parse(old.expires_at)>now){
 change={revoked:false};
}else if(["activate","renew"].includes(body.action)){
 const end=new Date(old?.plan==="premium"?Math.max(now,Date.parse(old.expires_at)):now);
 const day=end.getUTCDate();
 end.setUTCMonth(end.getUTCMonth()+6,1);
 end.setUTCDate(Math.min(day,new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate()));
 change={plan:"premium",expires_at:end.toISOString(),revoked:false};
}else return reply({error:"Action unavailable"},400);
const r=old?await table.update(change).eq("user_id",id).eq("expires_at",old.expires_at).eq("revoked",old.revoked).select().single():await table.insert({user_id:id,...change}).select().single();
return r.error?reply({error:"Refresh accounts before retrying"},409):reply(r.data);
}catch{return reply({error:"Request failed"},500);}
});
