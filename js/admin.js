(function(){'use strict';
const MM=window.MM;
function el(tag,text){const n=document.createElement(tag);if(text)n.textContent=text;return n;}
function view(){const root=el('section');root.className='screen';root.append(el('h1','Administrator dashboard'));const status=el('p','Authenticator verification required.'),out=el('pre');out.style.whiteSpace='pre-wrap';root.append(status);const client=MM.account.client;
const button=(label,fn)=>{const b=el('button',label);b.className='btn';b.onclick=async()=>{b.disabled=true;try{await fn();}catch(e){status.textContent=e.message||'Request failed';}finally{b.disabled=false;}};root.append(b);return b;};
let factor;const code=el('input');code.placeholder='6-digit authenticator code';code.inputMode='numeric';code.autocomplete='one-time-code';
button('Set up authenticator',async()=>{const r=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'Jacquot '+Date.now()});if(r.error)throw r.error;factor=r.data.id;const img=el('img');img.alt='Authenticator setup QR code';img.src=r.data.totp.qr_code;img.style.maxWidth='220px';root.insertBefore(img,code);status.textContent='Scan QR with your authenticator app, then enter its code.';});
root.append(code);
button('Verify authenticator',async()=>{if(!factor){const r=await client.auth.mfa.listFactors();if(r.error)throw r.error;factor=r.data.totp.find(f=>f.status==='verified')?.id;}if(!factor)throw Error('Set up an authenticator first.');const r=await client.auth.mfa.challengeAndVerify({factorId:factor,code:code.value.trim()});if(r.error)throw r.error;code.value='';status.textContent='Authenticator verified.';});
async function call(body){const r=await client.functions.invoke('jacquot-admin',{body});if(r.error)throw Error('Request rejected. Verify authenticator and try again.');return r.data;}
button('Generate 24-hour trial',async()=>{const r=await call({action:'create_trial'});out.textContent='Share privately; password is shown once.\nUsername: '+r.username+'\nPassword: '+r.password+'\nExpires: '+r.expires_at+'\nAccount ID: '+r.user_id;status.textContent='Trial created.';});
button('List trial and subscription accounts',async()=>{const r=await call({action:'list'});out.textContent=r.map(x=>x.user_id+' | '+x.plan+' | '+(x.revoked?'Revoked':x.expires_at)).join('\n')||'No accounts yet.';});
const id=el('input');id.placeholder='Student account ID';root.append(id);
for(const [action,label] of [['activate','Activate 90 days'],['renew','Renew 90 days'],['revoke','Revoke access']])button(label,async()=>{if(!confirm(label+' for this account?'))return;const r=await call({action,user_id:id.value.trim()});status.textContent='Saved '+(r.expires_at||'');out.textContent='';});
root.append(out);return root;}MM.admin={view};})();