(function(){
'use strict';
const MM=window.MM;
function el(tag,text,cls){
 const n=document.createElement(tag);
 if(text)n.textContent=text;
 if(cls)n.className=cls;
 return n;
}
function view(){
 if(!MM.account.isAdmin())return el('p','Administrator sign-in required.');
 const client=MM.account.client,root=el('section',null,'screen jm-console');
 const style=el('style',`
 .jm-console{text-align:left;overflow-wrap:anywhere}
 .jm-console article,.jm-console fieldset{border:1px solid #b5dcd5;background:#fff;color:#103958;padding:16px;border-radius:16px;margin:12px 0;min-width:0}
 .jm-console input:not([type=checkbox]),.jm-console textarea,.jm-console select{display:block;padding:12px;width:100%;box-sizing:border-box;font:inherit;border-radius:10px;border:1px solid #759999;margin:10px 0}
 .jm-console button{padding:10px 14px;margin:4px;border-radius:12px;background:#006b62;color:white;border:0;cursor:pointer;font:inherit;font-weight:bold}
 .jm-console button.danger{background:#9c3243}.jm-console button:disabled{opacity:.55}
 .jm-console label{display:block;margin:10px 0}.jm-console small{display:block}
 .jm-console [role=status]{position:sticky;top:0;background:#fff2bb;color:#163555;padding:10px;z-index:3}
 .jm-console pre{white-space:pre-wrap;overflow-wrap:anywhere;user-select:all}
 `);
 const status=el('p','Checking administrator session…'),panel=el('div'),secret=el('article');
 status.setAttribute('role','status');secret.hidden=true;
 root.append(style,el('h1','Admin console'),status,secret,panel);
 let section='Accounts',asOf=0,blocked=[];
 const selected=new Set();
 const category=a=>!a.revoked?'Accounts':Date.parse(a.archive_after)<=asOf?'Archive':'Revoked accounts';
 let busy=false,accounts=[],settings,filter='',query='',timer;
 async function run(fn){
  if(busy)return;
  busy=true;
  try{await fn()}catch(e){status.textContent=e.message||'Request failed. Try again.'}finally{busy=false}
 }
 function button(parent,label,fn,cls){
  const b=el('button',label,cls);b.type='button';
  b.onclick=()=>run(async()=>{b.disabled=true;try{await fn()}finally{b.disabled=false}});
  parent.append(b);return b;
 }
 async function call(body){
  if(!MM.account.isAdmin())throw Error('Sign in again.');
  const r=await client.functions.invoke('jacquot-admin',{body});
  if(r.error){
   let msg;try{msg=(await r.error.context.json()).error}catch{}
   throw Error(msg||'Request failed. Check your connection and authenticator.');
  }
  return r.data;
 }
 function clear(){secret.hidden=true;secret.replaceChildren();clearTimeout(timer)}
 function reveal(name,password){
  clear();secret.hidden=false;
  secret.append(el('strong','Copy privately. These credentials disappear in 60 seconds.'),el('pre',name+'\n'+password));
  button(secret,'Hide now',clear);timer=setTimeout(clear,60000);secret.scrollIntoView({block:'nearest'});
 }
 const date=v=>v?new Date(v).toLocaleString():'Never';
 const state=a=>a.revoked?'Revoked':!a.plan?(settings.pilot?'Pilot':'No plan'):Date.parse(a.expires_at)<=Date.now()?'Expired':a.plan==='trial'?'Trial':'Premium';
 async function load(message='Accounts refreshed.'){
  let page=1,data;const rows=[];
  do{data=await call({action:'directory',page:page++});rows.push(...data.accounts)}while(data.more);
  blocked=(await call({action:'blocks'})).emails;
  asOf=data.asOf;selected.clear();
  accounts=rows;settings=data.settings;panel.replaceChildren();status.textContent=message;
  const tools=el('article'),list=el('div'),search=el('input'),select=el('select'),summary=el('p');
  const tabs=el('div');
  for(const title of ['Accounts','Revoked accounts','Archive','Blocked emails']){
   const count=title==='Blocked emails'?blocked.length:rows.filter(a=>category(a)===title).length;
   const tab=button(tabs,title+' ('+count+')',async()=>{
    section=title;filter='';query='';await load('Showing '+title.toLowerCase());
   });
   tab.setAttribute('aria-pressed',String(section===title));
   if(section===title)tab.style.background='#173351';
  }
  tools.append(tabs,el('h2',section),summary);
  button(tools,'Refresh',()=>load());
  async function block(email){
   if(!email||!confirm('Block future registration for '+email+'? Existing access is unchanged.'))return;
   await call({action:'block',email});await load('Registration blocked for '+email);
  }
  if(section==='Blocked emails'){
   summary.textContent='Blocks apply to the exact email, including after account deletion. They do not revoke an existing subscription.';
   const input=el('input');input.type='email';input.placeholder='Email to block';input.required=true;tools.append(input);
   button(tools,'Block registration',()=>input.reportValidity()&&block(input.value.trim()));
  }else if(section==='Accounts'){
   const states=['Premium','Trial','Expired','Pilot','No plan'];
   summary.textContent=states.map(s=>s+' '+rows.filter(a=>state(a)===s).length).join(' · ');
   button(tools,'Create 24-hour trial',async()=>{
    const r=await call({action:'create_trial'});reveal(r.username,r.password);await load('Trial expires '+date(r.expires_at));
   });
   select.setAttribute('aria-label','Filter accounts');
   select.append(new Option('All current accounts',''),...states.map(s=>new Option(s,s)));select.value=filter;
   select.onchange=()=>{filter=select.value;render()};tools.append(select);
  }else{
   summary.textContent='Revoked accounts move to the archive after 30 days. Returning one to the revoked list starts a new 30-day period. Neither action grants access.';
   if(section==='Revoked accounts')button(tools,'Archive all revoked accounts',async()=>{
    if(!confirm('Archive all revoked accounts, including those outside this search? Progress is preserved.'))return;
    const result=await call({action:'archive_all',confirm:'ARCHIVE ALL'});await load('Archived '+result.count+' accounts.');
   });
  }
  search.placeholder='Search email, trial username or account ID';search.type='search';search.value=query;
  search.oninput=()=>{query=search.value;selected.clear();render()};tools.append(search);
  let remove;
  if(section==='Archive'||section==='Revoked accounts'){
   remove=button(tools,'Delete selected permanently',async()=>{
    const chosen=rows.filter(a=>selected.has(a.id)&&category(a)===section);
    if(!chosen.length)return;
    const phrase='DELETE '+chosen.length;
    const answer=prompt('Permanently erase these accounts, subscriptions and saved progress? This cannot be undone. Unblocked emails may register again.\n'+chosen.map(a=>a.email).join('\n')+'\nType '+phrase+' to confirm.');
    if(answer!==phrase)return;
    let done=0;
    for(const a of chosen){
     try{await call({action:'delete',user_id:a.id,version:a.archive_after,email:a.email,confirm:'DELETE '+a.id});done++}
     catch(e){await load('Deleted '+done+' of '+chosen.length+'. Stopped at '+a.email+'. '+e.message);return}
    }
    await load('Permanently deleted '+done+' accounts.');
   },'danger');
   remove.disabled=true;
  }
  const site=el('details'),notice=el('textarea'),fields=el('fieldset');
  site.append(el('summary','Site settings'+(settings.maintenance?' · Maintenance active':'')),fields);
  notice.maxLength=240;notice.value=settings.notice;notice.placeholder='Announcement for signed-in users';
  fields.append(el('label','Site announcement'),notice);
  function toggle(title,value){
   const input=el('input'),label=el('label',title);input.type='checkbox';input.checked=value;label.prepend(input);fields.append(label);return input;
  }
  const pilot=toggle(' Allow practice for accounts without a plan',settings.pilot);
  const maintenance=toggle(' Pause practice for everyone during maintenance',settings.maintenance);
  button(fields,'Save site settings',async()=>{
   if(!confirm('Apply these settings to all accounts?'))return;
   await call({action:'settings',notice:notice.value,pilot:pilot.checked,maintenance:maintenance.checked});
   await load('Site settings saved. Changes appear within 30 seconds.');
  });
  panel.append(site,tools,list);
  function render(){
   list.replaceChildren();
   if(remove){remove.disabled=true;remove.textContent='Delete selected permanently';}
   if(section==='Blocked emails'){
    for(const email of blocked.filter(e=>e.includes(query.trim().toLowerCase()))){
     const card=el('article',email);list.append(card);
     button(card,'Unblock',async()=>{
      if(!confirm('Allow future registration for '+email+'?'))return;
      await call({action:'unblock',email});await load('Unblocked '+email);
     });
    }
    if(!list.children.length)list.append(el('p','No matching blocked emails.'));
    return;
   }
   for(const a of accounts){
    if(category(a)!==section)continue;
    const trial=a.email?.endsWith('@trial.invalid'),name=trial?a.email.split('@')[0]:a.email||a.id;
    if(filter&&state(a)!==filter||![a.email,a.id].join(' ').toLowerCase().includes(query.trim().toLowerCase()))continue;
    const card=el('article');list.append(card);
    card.append(el('strong',name),el('p',state(a)+(a.expires_at?' · Expiry '+date(a.expires_at):'')),el('small','Last sign-in '+date(a.last)),el('small',a.id));
    if(a.revoked){
     card.append(el('small',a.revoked_at?'Revoked '+date(a.revoked_at):'Revocation date unknown · legacy account'),
      el('small',(section==='Archive'?'Archived ':'Archives ')+date(a.archive_after)));
     action(section==='Archive'?'Return to revoked list':'Archive',section==='Archive'?'unarchive':'archive');
     if(a.email){
      const label=el('label',' Select for permanent deletion'),box=el('input');box.type='checkbox';
      box.onchange=()=>{if(box.checked)selected.add(a.id);else selected.delete(a.id);remove.disabled=!selected.size;remove.textContent='Delete selected permanently ('+selected.size+')'};
      label.prepend(box);card.append(label);
      if(blocked.includes(a.email.toLowerCase()))card.append(el('small','Registration blocked'));
      else button(card,'Block future registration',()=>block(a.email));
     }
    }
    function action(label,key,cls){
     button(card,label,async()=>{
      if(!confirm(label+' for '+name+'?'))return;
      const r=await call({action:key,user_id:a.id,version:a.archive_after});
      if(r.password)reveal(name,r.password);
      await load(key==='reset'?'Password reset requested for '+name:'Updated '+name);
     },cls);
    }
    action(a.plan==='premium'?'Renew +6 months':'Activate 6 months',a.plan==='premium'?'renew':'activate');
    if(!a.revoked)action('Revoke access','revoke','danger');
    else if(Date.parse(a.expires_at)>Date.now())action('Restore access','restore');
    if(trial)action('Replace trial password','trial_password');
    else if(a.confirmed)action('Send password reset','reset');
    else card.append(el('small','Email confirmation pending'));
   }
   if(!list.children.length)list.append(el('p','No matching accounts.'));
  }
  render();
 }
 async function init(){
  const mfa=client.auth.mfa,level=await mfa.getAuthenticatorAssuranceLevel();
  if(level.error)throw level.error;
  if(level.data.currentLevel==='aal2')return load();
  const factors=await mfa.listFactors();if(factors.error)throw factors.error;
  let id=factors.data.totp.find(f=>f.status==='verified')?.id;
  status.textContent='Verify your authenticator to manage Jacquot Math.';
  const code=el('input');code.placeholder='6-digit authenticator code';code.inputMode='numeric';code.autocomplete='one-time-code';
  if(!id)button(panel,'Set up authenticator',async()=>{
   const r=await mfa.enroll({factorType:'totp',friendlyName:'Jacquot '+Date.now()});if(r.error)throw r.error;
   id=r.data.id;const img=el('img');img.alt='Scan with your authenticator';img.src=r.data.totp.qr_code;img.style.maxWidth='220px';panel.firstChild.replaceWith(img);
  });
  panel.append(code);
  button(panel,'Verify authenticator',async()=>{
   if(!id||!/^\d{6}$/.test(code.value.trim()))throw Error('Set up your authenticator and enter six digits.');
   const r=await mfa.challengeAndVerify({factorId:id,code:code.value.trim()});if(r.error)throw r.error;
   code.value='';await load();
  });
 }
 run(init);return root;
}
MM.admin={view};
})();
