const endpoint='https://wishfully-inbox.vercel.app/api/wish';
const vapid='BKhwkgdCfhETAopOZ2RclsoNHeTtevJync4SoFVNoCfaFKNRRwiZgYL-GT0kMTuTJiQgI6nXykpbtnLrv3-i2I8';
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
const secret=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const fromHex=value=>Uint8Array.from(value.match(/../g),v=>parseInt(v,16));
const inboxKey='wishfully.receipts.v1';
const entries=()=>{try{return JSON.parse(localStorage.getItem(inboxKey)||'[]')}catch{return []}};
async function api(action,id,extra={}){
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id,...extra}),signal:AbortSignal.timeout(14000)});
  if(!response.ok)throw new Error(String(response.status));
  return response.json();
}
async function digest(value){
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
}
async function unwrapLetter(token){
  if(!/^[A-Za-z0-9]{22}$/.test(token))throw Error('404');
  const {sealed}=await api('unwrap',await digest('find:'+token));
  return JSON.parse(await cryptReply(await digest('open:'+token),sealed,true));
}
async function registerWish(w){
  const key=secret();
  const id=await digest(key);
  const cipher=secret();
  let token='';
  while(token.length<22)token+=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(18)))).replace(/[^a-zA-Z0-9]/g,'');
  token=token.slice(0,22);
  const locator=await digest('find:'+token);
  const sealed=await cryptReply(await digest('open:'+token),JSON.stringify({...w,id,cipher}));
  const {keep}=await api('create',id,{key,count:w.gifts.length,locator,sealed,keep:true});
  const rec={id,key,cipher,to:w.to,gifts:w.gifts,date:Date.now(),note:w.note,from:w.from,occasion:w.occasion,keep};
  localStorage.setItem(inboxKey,JSON.stringify([rec,...entries()]));
  return {...w,id,cipher,token,keep};
}
async function cryptReply(cipher,text,decrypt=false){
  const key=await crypto.subtle.importKey('raw',fromHex(cipher),'AES-GCM',false,['encrypt','decrypt']);
  if(decrypt){
    const bytes=Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
    return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12)));
  }
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...iv,...new Uint8Array(data))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
}
function whatsappDraft(text){
  return (matchMedia('(pointer:coarse)').matches?'https://wa.me/?text=':'https://web.whatsapp.com/send?text=')+encodeURIComponent(text);
}
const thankYouReply='Thank you for the surprise! I can’t wait to celebrate with you. 💌';
async function replyReceipt(w,gift,text=''){
  const box=$('#giftReply');
  if(!box||(w.id&&!w.answered))return;
  if(!text&&w.id){
    try{
      const saved=localStorage.getItem('wishfully.sent.'+w.id);
      if(saved)text=await cryptReply(w.cipher,saved,true);
    }catch{} // A sent reply is private to the device that composed it.
  }
  if(!box.isConnected)return;
  const message=text||'Thank you for my birthday surprise, '+w.from+'! 💗';
  box.innerHTML=`<div class="sentCard" role="status" tabindex="-1"><b>${w.id?'Reply sent ♡':'Preview only ♡'}</b>
    ${text?'<blockquote>'+escapeText(text)+'</blockquote>':''}
    <small>${w.id?'Saved in '+escapeText(w.from)+'’s inbox.':'No reply was sent.'}</small></div>
    <p class="nextChoice">Where to next?</p>
    <a id="whatsapp" target="_blank" rel="noopener noreferrer">Continue to WhatsApp ↗</a>
    <small>Choose their chat to send a copy.</small>${button('wishHome','Back to Wishfully',true)}`;
  // Older saved replies may contain the previous gift-specific quick reply.
  const oldSuggestion='Thank you for the surprise! I can’t wait for '+gift+' with you. 💌';
  $('#whatsapp').href=whatsappDraft(message.replaceAll(oldSuggestion,thankYouReply));
  $('#wishHome').onclick=()=>{
    history.replaceState(null,'',location.pathname+location.search);
    modal.close();
    window.scrollTo(0,0);
  };
}
function replyTo(w,back,gift){
  const inline=$('#giftReply');
  const composer=`<form><label>Send a little love back to ${escapeText(w.from)}<textarea id="answer" required maxlength="350" rows="2" placeholder="You made my day…"></textarea></label>
    <div class="chips"><button type="button" class="secondary">Love you ❤️</button><button type="button" class="secondary">Thank you 💌</button><button type="button" class="secondary">नेपाली</button></div>
    <button type="submit" id="reply">${w.id?'Send reply ♡':'Preview reply ♡'}</button><small role="alert" id="error"></small>
    <small>${!w.id?'Preview only · No message will be sent.':inline?'Send your private reply first. Then choose WhatsApp or home.':'One private reply to their inbox.'}</small></form>`;
  if(inline)inline.innerHTML=composer;
  else show('Reply to '+w.from,composer,['← Back',back]);
  const messages=['My favorite gift is still you. I love you! ❤️',gift?thankYouReply:'You made my day. Thank you! 💌','तिम्रो मायाले आजको दिन झन् विशेष बनायो। धेरै माया! ❤️'];
  document.querySelectorAll('form .chips button').forEach((chip,i)=>chip.onclick=()=>{
    const answer=$('#answer');
    if(!answer.value||messages.includes(answer.value))answer.value=messages[i];
    else answer.value=(answer.value+' '+messages[i]).slice(0,350);
  });
  let last='',payload;
  $('form').onsubmit=async e=>{
    e.preventDefault();
    const text=$('#answer').value.trim(),control=$('#reply'),error=$('#error');
    if(!text){error.textContent='Write a message first.';return}
    if(control.disabled)return;
    const form=e.currentTarget;
    const lock=busy=>{
      form.setAttribute('aria-busy',String(busy));
      for(const field of form.elements)field.disabled=busy;
    };
    error.textContent='';
    lock(true);
    try{
      if(w.id){
        control.textContent='Sending…';
        if(last!==text){payload=await cryptReply(w.cipher,text);last=text}
        const result=await api('reply',w.id,{reply:payload});
        if(!result.ok)throw Error('Unconfirmed reply');
        w.answered=true;
        try{localStorage.setItem('wishfully.sent.'+w.id,payload)}catch{}
      }
      if(!control.isConnected||!modal.open)return;
      const title=w.id?'Reply sent ♡':'Preview only ♡';
      if(inline){
        await replyReceipt(w,gift,text);
        birthdaySound.finish();
        inline.querySelector('.sentCard').focus({preventScroll:true});
        inline.scrollIntoView({block:'nearest'});
        celebrate();
      }else show(title,'<p>'+escapeText(text)+'</p>',['Back to your wish',back]);
    }catch(err){
      error.textContent=err.message==='409'?'This wish already has a reply.':err.message==='404'?'The reply window has closed.':'Could not send. Check your connection and retry.';
      lock(false);control.textContent='Retry reply';
    }
  };
}
async function alerts(control,id){
  const rec=entries().find(entry=>entry.id===id);
  const status=control.nextElementSibling;
  control.disabled=true;
  try{
    if(!('PushManager' in window)||!('serviceWorker' in navigator)||!('Notification' in window))throw Error();
    if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')throw Error();
    await navigator.serviceWorker.register('./sw.js');
    const reg=await navigator.serviceWorker.ready;
    const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapid});
    await api('subscribe',id,{key:rec.key,sub:sub.toJSON(),giftAlerts:true});
    control.hidden=true;
    status.textContent='Automatic alerts on · Opens, gifts and replies';
  }catch{
    control.disabled=false;
    status.textContent='Push unavailable. Check Inbox here for updates. On iPhone, add Wishfully to your Home Screen before creating a wish.';
  }
}
function inbox(){
  show('Your inbox','<p>Wishes created in this browser</p><section id="receipts"></section>'+button('refresh','Refresh',true));
  $('#refresh').onclick=()=>syncInbox(true);
  const records=entries();
  if(records.some(r=>r.unread)){
    localStorage.setItem(inboxKey,JSON.stringify(records.map(r=>({...r,unread:false}))));
    $('#inbox').classList.remove('unread');
  }
  renderInbox();
  syncInbox(true);
}
function renderInbox(){
  if(!$('#receipts'))return;
  const expanded=new Set(Array.from(document.querySelectorAll('.receipt details[open]'),d=>d.dataset.id));
  const stamp=time=>time?'<small>'+new Date(time).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})+'</small>':'';
  $('#receipts').innerHTML=entries().map(rec=>`<article class="receipt">${stamp(rec.date)}<b>${escapeText(rec.to)}</b>
  <p>💌 ${rec.opened?'Opened your wish':'Waiting to be opened'}</p>${stamp(rec.opened)}
  ${Number.isInteger(rec.winner)?'<p>🎁 Won: <strong>'+escapeText(rec.gifts[rec.winner])+'</strong></p>'+stamp(rec.wonAt):''}
  ${rec.message?'<p>💬 Replied</p>'+stamp(rec.answered)+'<blockquote>'+escapeText(rec.message)+'</blockquote>':''}
  <details data-id="${rec.id}" ${expanded.has(rec.id)?'open':''}><summary>${rec.note?'Original wish & gifts':'Gift options'}</summary>
  ${rec.note?'<p>'+escapeText(rec.occasion)+' · From '+escapeText(rec.from)+'</p><blockquote>'+escapeText(rec.note)+'</blockquote>':''}
  ${rec.gifts.map(g=>'<p>'+giftEmoji(g)+' '+escapeText(g)+'</p>').join('')}
  ${button('save-'+rec.id,'Save a keepsake ↓',true)}</details>
  ${rec.expired?'<small>Updates expired</small>':!rec.subscribed&&!rec.answered?button('notify-'+rec.id,'Enable alerts',true)+'<small></small>':''}</article>`).join('')||'<small>Create a wish to see openings and replies here.</small>';
  document.querySelectorAll('[id^="notify-"]').forEach(b=>b.onclick=()=>alerts(b,b.id.slice(7)));
  document.querySelectorAll('.receipt [id^="save-"]').forEach(b=>b.onclick=()=>{
    const r=entries().find(item=>item.id===b.id.slice(5));
    if(!r)return;
    const lines=[r.occasion||'Wishfully','For '+r.to,new Date(r.date).toLocaleString(),r.note,r.from&&'With love, '+r.from,
      'Gift options: '+r.gifts.join(' · '),r.opened&&'Opened: '+new Date(r.opened).toLocaleString(),
      Number.isInteger(r.winner)&&'Gift: '+r.gifts[r.winner],r.message&&'Reply from '+r.to+':\n'+r.message];
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([lines.filter(Boolean).join('\n\n')],{type:'text/plain;charset=utf-8'}));
    link.download='Wishfully-keepsake.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  });
}
let syncing=false;
async function syncInbox(force=false){
  if(syncing||document.hidden||location.protocol==='file:')return;
  syncing=true;
  let failed=false;
  try{
    for(const rec of entries()){
      if(rec.expired||(!force&&rec.message&&Number.isInteger(rec.winner)))continue;
      try{
        const state=await api('read',rec.id,{key:rec.key});
        // A successful read is a complete snapshot. Reset cached activity only
        // when the server confirms a reset, never on an offline/failed read.
        if(typeof state.subscribed!=='boolean')throw Error('Incomplete inbox snapshot');
        if(rec.opened!==state.opened||rec.answered!==state.answered){
          if(rec.opened!==state.opened)rec.opened=undefined;
          if(rec.answered!==state.answered){
            rec.answered=undefined;
            rec.message=undefined;
          }
          rec.unread=false;
        }
        if(rec.wonAt!==state.wonAt||!Number.isInteger(state.winner)){
          rec.winner=undefined;
          rec.wonAt=undefined;
        }
        if(state.reply){
          try{state.message=await cryptReply(rec.cipher,state.reply,true)}catch{failed=true}
          delete state.reply;
        }
        const update=state.answered&&!rec.answered?' sent you a reply':Number.isInteger(state.winner)&&!Number.isInteger(rec.winner)?' unwrapped '+rec.gifts[state.winner]:state.opened&&!rec.opened?' opened your wish':'';
        const live=$('#liveUpdates');
        if(live?.dataset.id===rec.id){
          live.textContent=state.message?rec.to+' replied: '+state.message:Number.isInteger(state.winner)?rec.to+' unwrapped '+rec.gifts[state.winner]+' ♡':state.opened?rec.to+' opened your wish ♡':'Waiting for your love to open the wish…';
        }
        if(update&&!modal.open){
          const toast=$('#toast');toast.textContent=rec.to+update+' ♡';toast.hidden=false;
          setTimeout(()=>toast.hidden=true,6500);
        }
        if(!state.subscribed&&!state.answered&&window.Notification?.permission==='granted'&&'serviceWorker' in navigator){
          try{
            const sub=await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
            if(sub){
              await api('subscribe',rec.id,{key:rec.key,sub:sub.toJSON(),giftAlerts:true});
              state.subscribed=true;
            }
          }catch{ /* Inbox updates work without push. */ }
        }
        Object.assign(rec,state);
        if(update)rec.unread=true;
      }catch(err){if(err.message==='404')rec.expired=true;else failed=true}
      if($('#receipts')&&modal.open)rec.unread=false;
      localStorage.setItem(inboxKey,JSON.stringify(entries().map(item=>item.id===rec.id?{...item,...rec}:item)));
    }
    $('#inbox').classList.toggle('unread',entries().some(e=>e.unread));
    renderInbox();
    if($('#refresh'))$('#refresh').textContent=failed?'Offline · Retry':'Refresh';
  }finally{syncing=false}
}
function initInbox(){
  $('nav').insertAdjacentHTML('afterbegin','<button id="inbox" aria-label="Inbox"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/></svg><span>Inbox</span></button>');
  document.body.insertAdjacentHTML('beforeend','<button id="toast" role="status" hidden></button>');
  $('#inbox').onclick=$('#toast').onclick=inbox;
  window.addEventListener('storage',e=>{
    if(e.key!==inboxKey)return;
    renderInbox();
    $('#inbox').classList.toggle('unread',entries().some(r=>r.unread));
  });
  if(location.hash==='#inbox')inbox();
  syncInbox(true);
  document.addEventListener('visibilitychange',()=>syncInbox());
  navigator.serviceWorker?.addEventListener('message',e=>{if(e.data==='wish-update')syncInbox(true)});
  setInterval(()=>{if(!document.hidden&&entries().length)syncInbox()},15000);
}
