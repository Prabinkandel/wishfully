const $ = selector => document.querySelector(selector);
const modal = $('dialog'), panel = $('#panel');
const escapeText = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const button = (id,label,secondary=false) => `<button type="button" id="${id}" class="${secondary?'secondary':''}">${label}</button>`;
const sample = {to:'Maya',from:'Alex',occasion:'Happy Birthday',note:'You make ordinary days feel like little adventures. I’m so lucky I get to celebrate another year of you. I love you!',gifts:['Movie night','Breakfast in bed','A picnic for two','Dinner date','A surprise bouquet','Ice cream date']};
let draft = {...sample,to:'',from:'',note:'',gifts:sample.gifts.slice(0,4)};
let timer;
function show(title,content,back){
  clearTimeout(timer);
  panel.innerHTML = `<button class="close" aria-label="Close">×</button><h2 tabindex="-1" id="title">${escapeText(title)}</h2>`+content;
  $('.close').onclick=()=>modal.close();
  if(back){panel.insertAdjacentHTML('beforeend',button('back',back[0],true));$('#back').onclick=back[1]}
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  $('#title').focus({preventScroll:true});
}
modal.onclose=()=>clearTimeout(timer);
const field=(key,label,placeholder,max=36)=>`<label>${label}<input required pattern=".*\\S.*" id="${key}" maxlength="${max}" placeholder="${placeholder}" value="${escapeText(draft[key])}"></label>`;
const occasions=['Happy Birthday','Happy Anniversary','Happy Valentine’s Day','Just because','Custom'];
function edit(){
  show('Write your wish',`<form><div class="row">${field('to','To','Their name')}${field('from','From','Your name')}</div>
  <label>Occasion<select id="occasion">${occasions.map(s=>'<option>'+s+'</option>').join('')}</select></label>
  <div id="custom"></div><label>Your message<textarea required id="note" rows="5" maxlength="600" placeholder="You make ordinary days feel special…">${escapeText(draft.note)}</textarea></label>
  <button>Pick the gifts →</button></form>`);
  const select=$('#occasion');
  select.value=occasions.includes(draft.occasion)?draft.occasion:'Custom';
  select.onchange=()=>{
    $('#custom').innerHTML=select.value==='Custom'?'<label>Greeting<input id="greeting" required pattern=".*\\S.*" maxlength="60" placeholder="Congratulations"></label>':'';
    if($('#greeting')&&!occasions.includes(draft.occasion))$('#greeting').value=draft.occasion;
  };
  select.onchange();
  $('#note').oninput=e=>e.target.setCustomValidity(e.target.value.trim()?'':'Please write a message.');
  $('form').onsubmit=e=>{
    e.preventDefault();
    for(const key of ['to','from','note'])draft[key]=$('#'+key).value.trim();
    draft.occasion=($('#greeting')||select).value.trim();
    gifts();
  };
}
function gifts(){
  show('Pick the gifts',`<p>Add 2–8 gifts you’ll give. Each has an equal chance.</p><form><div id="list"></div>${button('add','+ Add gift',true)}<small id="error" role="alert"></small><button>Create link →</button>${button('preview','Preview wish',true)}</form>`,['← Edit wish',edit]);
  function render(){
    $('#list').innerHTML=draft.gifts.map((s,i)=>`<div class="row"><input required aria-label="Gift ${i+1}" maxlength="45" placeholder="Gift ${i+1}" value="${escapeText(s)}"><button type="button" class="secondary" aria-label="Remove gift ${i+1}" ${draft.gifts.length<=2?'disabled':''}>×</button></div>`).join('');
    document.querySelectorAll('#list input').forEach((input,i)=>{
      input.oninput=()=>draft.gifts[i]=input.value;
      input.nextElementSibling.onclick=()=>{draft.gifts.splice(i,1);render()};
    });
    $('#add').disabled=draft.gifts.length>=8;
  }
  render();
  $('#add').onclick=()=>{draft.gifts.push('');render();$('#list').lastElementChild.firstElementChild.focus()};
  async function submit(preview){
    const values=draft.gifts.map(s=>s.trim());
    if(values.includes('')||new Set(values.map(s=>s.toLowerCase())).size!==values.length){
      $('#error').textContent='Give each gift a different, non-empty name.';return;
    }
    const wish={...draft,gifts:values};
    if(preview)return openWish(wish,['← Back to gifts',gifts]);
    const submitButton=$('form button:not([type])'),error=$('#error');
    submitButton.disabled=true;submitButton.textContent='Creating…';
    try{
      const created=await registerWish(wish);
      if(submitButton.isConnected)share(created);
    }catch{
      error.textContent='Could not create your inbox. Check your connection and allow site storage, then retry.';
      submitButton.disabled=false;submitButton.textContent='Create link →';
    }
  }
  $('#preview').onclick=()=>submit(true);
  $('form').onsubmit=e=>{e.preventDefault();submit(false)};
}
function share(w){
  const code=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(w)))).replaceAll('/','_').replaceAll('+','-');
  const local=['localhost','127.0.0.1',''].includes(location.hostname);
  const url=(local?'https://prabinkandel.github.io/wishfully/':location.href.split('#')[0])+'#wish='+code;
  const message=`${w.occasion}, ${w.to}! 💌\n\n${w.note}\n\nWith love, ${w.from} ❤️\n\nOpen your surprise and spin for a gift 🎁\n${url}`;
  show('Ready to send!',`<p>Your message and surprise link will be sent together.</p>
  <textarea aria-label="Message and wish link" rows="3" readonly id="url"></textarea>
  ${button('alerts','Enable opening & reply alerts',true)}<small>Check Inbox on this browser for openings, gifts and replies.</small>
  ${navigator.share?button('send','Share message & link'):''}
  ${button('copy','Copy message & link')}
  <a id="whatsapp" target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a>
  <small>Anyone with the link can open and reply. One random draw per link. Online updates last 30 days.</small>
  ${button('view','Preview wish',true)}<details><summary>More sharing options</summary>${button('linkOnly','Copy link only',true)}</details>`,['← Edit gifts',gifts]);
  $('#url').value=message;
  $('#alerts').onclick=e=>alerts(e.currentTarget,w.id);
  $('#whatsapp').href='https://wa.me/?text='+encodeURIComponent(message);
  if(location.protocol!=='file:'){
    $('#linkOnly').insertAdjacentHTML('afterend',button('download','Download offline wish',true)+'<small>Offline files don’t send updates or replies.</small>');
    $('#download').onclick=async e=>{
      const control=e.currentTarget;
      control.disabled=true;
      try{
        const read=async path=>{
          const response=await fetch(path);
          if(!response.ok)throw Error();
          return response;
        };
        const inline=async path=>new Promise(async(resolve,reject)=>{
          try{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result);
            reader.onerror=reject;
            reader.readAsDataURL(await (await read(path)).blob());
          }catch(error){reject(error)}
        });
        let css=await (await read('style.css')).text();
        for(const [,path] of css.matchAll(/url\(([^)]+)\)/g))css=css.replace(path,await inline(path));
        const script=await (await read('inbox.js')).text()+'\n'+await (await read('app.js')).text();
        const art=await inline('bears.webp');
        const doc=await (await read('index.html')).text();
        const html=doc.replace(/<link rel="stylesheet"[^>]*>(?:<script defer[^>]*><\/script>)+/,()=>'<style>'+css+'</style>')
          .replace(/<a class="bihe".*?<\/a>/,'')
          .replace(/<link rel="manifest"[^>]*>/,'')
          .replace('</body>',()=>'<script>location.hash="wish='+code+'";'+script+'<\/script></body>')
          .replaceAll('src="bears.webp"','src="'+art+'"');
        const a=document.createElement('a');
        a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));
        a.download='A-wish-for-you.html';
        a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      }catch{control.textContent='Download failed — retry'}
      finally{control.disabled=false}
    };
  }
  const copy=async (control,value)=>{
    try{await navigator.clipboard.writeText(value);control.textContent='Copied!'}
    catch{const box=$('#url');box.focus();box.setSelectionRange(message.length-value.length,message.length);control.textContent='Copy the selected text above'}
  };
  $('#copy').onclick=e=>copy(e.currentTarget,message);
  $('#linkOnly').onclick=e=>copy(e.currentTarget,url);
  if($('#send'))$('#send').onclick=async()=>{try{await navigator.share({title:'A wish for you',text:message})}catch(e){if(e.name!=='AbortError')$('#send').textContent='Use Copy message & link instead'}};
  $('#view').onclick=()=>openWish({...w,id:null},['← Back to link',()=>share(w)]);
}
function openWish(w,back){
  show('For '+w.to+' ♡',`<img src="bears.webp" alt="Love letter"><p>A little surprise from ${escapeText(w.from)}</p>${button('open','Open your wish')}${w.id?'<small>Opening tells the sender you’ve read their wish. They’ll also see your gift.</small>':''}`,back);
  $('#open').onclick=()=>{
    if(w.id)w.opening=api('open',w.id).then(state=>{w.answered=state.answered;w.winner=state.winner}).catch(err=>{
      if(err.message==='404')w.id=null;
      if($('#delivery'))$('#delivery').textContent=w.id?'Opening alert unavailable.':'Updates expired. You can still enjoy this wish.';
    });
    readWish(w,back);
  };
}
function readWish(w,back){
  show(w.occasion+', '+w.to+'!',`<p class="note">${escapeText(w.note)}</p><p>With love, ${escapeText(w.from)} ♡</p>${button('play','See your gift wheel →')}`,back);
  $('#play').onclick=()=>spin(w,back);
  if(w.id){
    $('#play').insertAdjacentHTML('afterend','<small id="delivery"></small>'+button('reply','Send a reply',true));
    $('#reply').onclick=()=>replyTo(w,()=>readWish(w,back));
    const control=$('#reply');
    w.opening.then(()=>{if(w.answered||!w.id)control.remove()});
  }
}
function spin(w,back){
  const angle=360/w.gifts.length;
  const colors=['#ffb5c6','#ffe4ac','#d4c2ff','#b9eadc','#ffcab1','#ffd3ea','#c4ddff','#fff0b3'];
  const slices=w.gifts.map((_,i)=>colors[i]+' '+i*angle+'deg '+(i+1)*angle+'deg');
  show('Your lucky spin',`<p>One spin. One surprise.</p><div class="wheel"><div class="disc" style="background:conic-gradient(${slices.join(',')})">${w.gifts.map((_,i)=>`<span style="transform:rotate(${(i+.5)*angle}deg)">${i+1}</span>`).join('')}</div></div><div role="status" id="result"></div>${button('spin','Spin the wheel')}<ol>${w.gifts.map((s,i)=>'<li><span style="background:'+colors[i]+'">'+(i+1)+'</span>'+escapeText(s)+'</li>').join('')}</ol>${button('again','Read the note',true)}`,back);
  $('#again').onclick=()=>readWish(w,back);
  const control=$('#spin');
  control.onclick=async()=>{
    control.disabled=true;control.textContent='Spinning…';
    $('#result').textContent='';
    try{
      await w.opening;
      if(w.id)w.winner=(await api('spin',w.id)).winner;
      else if(!Number.isInteger(w.winner))w.winner=Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*w.gifts.length);
    }catch{
      if(control.isConnected){
        control.disabled=false;control.textContent='Try again';
        $('#result').textContent='Check your connection to spin.';
      }
      return;
    }
    if(!control.isConnected||!modal.open)return;
    $('.disc').style.transform='rotate('+(1800-(w.winner+.5)*angle)+'deg)';
    timer=setTimeout(()=>{
      show('Your gift is…',`<div class="prize"><span>🎁</span><div id="result" role="status">${escapeText(w.gifts[w.winner])}</div><small>With love from ${escapeText(w.from)}</small></div>${w.id&&!w.answered?button('reply','Send a thank-you ♡'):''}${button('again','Read the note',true)}`,back);
      if($('#reply'))$('#reply').onclick=()=>replyTo(w,()=>readWish(w,back));
      $('#again').onclick=()=>readWish(w,back);
      celebrate();
      modal.scrollTop=0;
    },matchMedia('(prefers-reduced-motion: reduce)').matches?0:3650);
  };
}
document.querySelectorAll('[data-create]').forEach(b=>b.onclick=edit);
$('#demo').onclick=()=>openWish({...sample},['Create your own wish',edit]);
function loadWish(){
  if(!location.hash.startsWith('#wish='))return;
  try{
    const data=atob(location.hash.slice(6).replaceAll('_','/').replaceAll('-','+'));
    const w=JSON.parse(new TextDecoder().decode(Uint8Array.from(data,c=>c.charCodeAt(0))));
    if(!Array.isArray(w.gifts)||w.gifts.length<2||w.gifts.length>8||![w.to,w.from,w.occasion,w.note,...w.gifts].every(s=>typeof s==='string'&&s.trim()&&s.length<=600))throw Error();
    if(w.id&&![w.id,w.cipher].every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)))throw Error();
    if(w.id||!Number.isInteger(w.winner)||w.winner<0||w.winner>=w.gifts.length)delete w.winner;
    if(location.protocol==='file:')w.id=null;
    openWish(w);
  }catch{show('Incomplete wish','<p>Please ask the sender for the full link.</p>')}
}
addEventListener('hashchange',loadWish);
initInbox();
loadWish();

const art=$('.art');
function flip(){
  const turned=art.getAttribute('aria-pressed')!=='true';
  art.setAttribute('aria-pressed',String(turned));
  $('.turn').textContent=turned?'↻  Flip back':'↻  Tap to flip';
}
art.onclick=flip;
$('.turn').onclick=flip;
$('.stage').onpointermove=e=>{
  if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const r=e.currentTarget.getBoundingClientRect();
  art.style.setProperty('--y',((e.clientX-r.left)/r.width-.5)*18+'deg');
  art.style.setProperty('--x',(.5-(e.clientY-r.top)/r.height)*16+'deg');
};
$('.stage').onpointerleave=()=>art.removeAttribute('style');
function celebrate(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(let i=0;i<32;i++){
    const piece=document.createElement('span');
    piece.className='confetti';
    piece.textContent=i%3?'♥':'✦';
    piece.style.color=['#ef4168','#f1ac30','#ab63da'][i%3];
    panel.append(piece);
    const x=Math.random()*420-210;
    piece.animate([{transform:'translate(0,0) scale(.4)'},{transform:'translate('+x+'px,-170px) rotate(150deg)',offset:.42},{transform:'translate('+x*1.4+'px,280px) rotate(320deg)',opacity:0}],{duration:1300+Math.random()*700,easing:'ease-out'}).onfinish=()=>piece.remove();
  }
}
