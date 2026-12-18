const $ = selector => document.querySelector(selector);
const modal = $('dialog'), panel = $('#panel');
const escapeText = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const button = (id,label,secondary=false) => `<button type="button" id="${id}" class="${secondary?'secondary':''}">${label}</button>`;
const sample = {to:'Maya',from:'Alex',occasion:'Happy Birthday',note:'I still smile when I see your name light up my phone. I love our sleepy mornings, our terrible singing in the car, and every little moment in between.\n\nHappy birthday, my love. I’d choose you all over again.',gifts:['Movie night','Bed & breakfast','Sunset picnic','Dinner for two','Red roses','Ice cream date']};
let draft = {...sample,to:'',from:'',note:'',gifts:sample.gifts.slice(0,4)};
let timer;
// Schedule on the audio clock so the tune stays in time during animations.
const birthdaySound=(()=>{
  const Context=window.AudioContext||window.webkitAudioContext;
  let ctx,output,enabled=false,muted=false,opened=false,lastTick=0;
  let nextSong;
  function stop(){
    clearTimeout(nextSong);
    enabled=opened=false;
    if(ctx)ctx.close().catch(()=>{});
    ctx=output=null;
  }
  function note(midi,time,length,volume){
    const bell=ctx.createOscillator(),gain=ctx.createGain();
    bell.frequency.value=440*2**((midi-69)/12);
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(volume,time+Math.min(.009,length/5));
    gain.gain.exponentialRampToValueAtTime(.00001,time+length);
    bell.connect(gain).connect(output);
    bell.start(time);
    bell.stop(time+length);
  }
  // Alternate the birthday tune with a softer waltz on the same audio clock.
  function score(start,romance){
    const beat=.53;
    if(romance){
      const bars=[
        [48,76,79,83,81],[45,79,76,72,76],[41,77,81,84,81],[43,79,74,71,74],
        [40,76,79,83,86],[45,84,81,76,72],[41,77,76,74,71],[48,72,76,79,72]
      ];
      bars.forEach(([bass,...line],i)=>{
        const at=start+i*3*beat;
        note(bass,at,2.8,.06);
        note(bass+7,at+beat,2,.035);
        line.forEach((pitch,j)=>{
          const time=at+[0,1,1.5,2][j]*beat;
          note(pitch,time,2,.075);
          note(pitch-12,time+.025,2.2,.035);
        });
      });
    }else birthdayTune(start,beat);
    const end=start+24*beat;
    nextSong=setTimeout(()=>score(Math.max(end,ctx.currentTime+.02),!romance),(end-ctx.currentTime-.4)*1000);
  }
  function play(){
    if(!enabled||muted)return;
    try{
      if(!ctx){
        ctx=new Context();
        lastTick=-1;
      }
      // Retire the previous arrangement before replaying, without stacking songs.
      output?.disconnect();
      output=ctx.createGain();
      output.connect(ctx.destination);
      ctx.resume().catch(()=>{});
      clearTimeout(nextSong);
      score(ctx.currentTime+.05,false);
    }catch{stop();$('#sound')?.remove();$('#replaySong')?.remove()}
  }
  function birthdayTune(start,beat){
      const phrases=[
        [67,67,69,67,72,71],[67,67,69,67,74,72],
        [67,67,79,76,72,71,69],[77,77,76,72,74,72]
      ];
      phrases.forEach((line,i)=>{
        const offsets=i===2?[0,.75,1,2,3,4,5]:[0,.75,1,2,3,4];
        line.forEach((pitch,j)=>{
          const at=start+(6*i+offsets[j])*beat;
          note(pitch,at,j===1?.48:1.8,.14);
          note(pitch+12,at,.65,.024);
        });
      });
      // Soft broken chords underneath the melody.
      [48,43,43,48,48,41,43,48].forEach((root,i)=>{
        const at=start+(1+3*i)*beat;
        note(root,at,2.5,.05);
        note(root+7,at+beat,1.7,.032);
        note(root+16,at+beat*2,1.5,.022);
      });
  }
  function control(){
    if(!enabled)return;
    const toggle=document.createElement('button');
    toggle.id='sound';
    toggle.type='button';
    function paint(){
      toggle.title=muted?'Turn on birthday sound':'Mute birthday sound';
      toggle.setAttribute('aria-label',toggle.title);
      toggle.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(muted?'M16 10l5 5m0-5-5 5':'M16 9q3 3 0 6m3-9q6 6 0 12')+'"/></svg>';
    }
    toggle.onclick=()=>{
      muted=!muted;
      paint();
      if(output)output.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.015);
      if(opened&&!muted&&!ctx)play();
      else if(ctx&&!muted)ctx.resume().catch(()=>{});
    };
    paint();
    panel.prepend(toggle);
    if(opened){
      const replay=document.createElement('button');
      replay.type='button';
      replay.id='replaySong';
      replay.textContent='♫  Replay song';
      replay.onclick=()=>{
        muted=false;
        paint();
        play();
      };
      toggle.after(replay);
    }
  }
  return {
    setup(birthday){stop();enabled=!!Context&&birthday},
    open(){opened=true;play()},stop,control,
    finish(){
      clearTimeout(nextSong);
      if(!ctx)return;
      output.gain.setTargetAtTime(0,ctx.currentTime,.22);
      const final=output;
      nextSong=setTimeout(()=>{if(final===output){ctx.close().catch(()=>{});ctx=output=null}},1300);
    },
    chime(pitches){
      if(!ctx||muted)return;
      pitches.forEach((pitch,i)=>note(pitch,ctx.currentTime+i*.095,1.25,.056));
    },
    tick(){
      if(!ctx||muted||ctx.currentTime-lastTick<.065)return;
      lastTick=ctx.currentTime;
      note(81,lastTick,.04,.035);
    }
  };
})();
addEventListener('pagehide',birthdaySound.stop);
function show(title,content,back){
  clearTimeout(timer);
  panel.innerHTML = `<button class="close" aria-label="Close">×</button><h2 tabindex="-1" id="title">${escapeText(title)}</h2>`+content;
  $('.close').onclick=()=>modal.close();
  birthdaySound.control();
  if(back){panel.insertAdjacentHTML('beforeend',button('back',back[0],true));$('#back').onclick=back[1]}
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  $('#title').focus({preventScroll:true});
}
modal.onclose=()=>{
  birthdaySound.stop();
  clearTimeout(timer);
  if($('#note')){
    for(const key of ['to','from','note'])draft[key]=$('#'+key).value;
    draft.occasion=($('#greeting')||$('#occasion')).value;
  }
};
const field=(key,label,placeholder,max=36)=>`<label>${label}<input required pattern=".*\\S.*" id="${key}" maxlength="${max}" placeholder="${placeholder}" value="${escapeText(draft[key])}"></label>`;
const occasions=['Happy Birthday','Happy Anniversary','Happy Valentine’s Day','Just because','Custom'];
const starters={
  Sweet:'You make even the quiet days feel special. Today, I want you to feel every bit as loved as you make me feel. ❤️',
  Playful:'Birthday rule: you get the first bite of cake, the last slice, and as many kisses as you want. I get to steal one. 😘',
  Romantic:'If I could keep one moment forever, it would be you reaching for my hand without even thinking. Here’s to another year of finding each other in all the little things.',
  नेपाली:'जन्मदिनको धेरै धेरै शुभकामना, मेरो माया! तिम्रो मुस्कान सधैँ यसरी नै चम्किरहोस्। तिमीसँग बिताएको हरेक पल मेरा लागि विशेष छ। ❤️'
};
const isBirthday=w=>/birthday|जन्मदिन/i.test(w.occasion);
function stepLabel(step){
  return '<div class="wishSteps" aria-label="Step '+step+' of 3">'+['Note','Gifts','Share'].map((name,i)=>'<span '+(i+1===step?'aria-current="step"':'')+'>'+name+'</span>').join('')+'</div>';
}
function edit(){
  show('Write your wish',`${stepLabel(1)}<form><div class="row">${field('to','To','Their name')}${field('from','From','Your name')}</div>
  <label>Occasion<select id="occasion">${occasions.map(s=>'<option>'+s+'</option>').join('')}</select></label>
  <div id="custom"></div><label>Your message<textarea required id="note" rows="4" maxlength="600" placeholder="You make ordinary days feel special…">${escapeText(draft.note)}</textarea></label>
  <div id="starters"><div class="quickLabel">Message starters <button type="button" id="undo" hidden>Undo</button></div><div class="chips">${Object.keys(starters).map(s=>button('tone-'+s,s,true)).join('')}</div></div>
  <button>Pick the gifts →</button></form>`);
  const select=$('#occasion');
  select.value=occasions.includes(draft.occasion)?draft.occasion:'Custom';
  select.onchange=()=>{
    $('#starters').hidden=select.value!=='Happy Birthday';
    $('#custom').innerHTML=select.value==='Custom'?'<label>Greeting<input id="greeting" required pattern=".*\\S.*" maxlength="60" placeholder="Congratulations"></label>':'';
    if($('#greeting')&&!occasions.includes(draft.occasion))$('#greeting').value=draft.occasion;
  };
  select.onchange();
  const note=$('#note');
  let saved=note.value;
  note.oninput=()=>{
    saved=note.value;
    $('#undo').hidden=true;
    note.setCustomValidity(note.value.trim()?'':'Please write a message.');
  };
  for(const [tone,message] of Object.entries(starters)){
    $('#tone-'+tone).onclick=()=>{
      note.value=message;note.setCustomValidity('');$('#undo').hidden=false;
      note.scrollTop=0;
    };
  }
  $('#undo').onclick=()=>{note.value=saved;note.oninput()};
  $('form').onsubmit=e=>{
    e.preventDefault();
    for(const key of ['to','from','note'])draft[key]=$('#'+key).value.trim();
    draft.occasion=($('#greeting')||select).value.trim();
    gifts();
  };
}
const dateIdeas=[
  ['🌹','Red roses'],['💌','Handwritten letter'],['🕯️','Candlelight dinner'],['💋','A hundred kisses'],
  ['🌙','Stargazing date'],['🫶','Cuddle night'],['🍓','Dessert for two'],['📸','Photo booth date'],
  ['🎬','Movie night'],['🥐','Breakfast in bed'],['🌅','Sunset picnic'],['🍝','Dinner for two'],
  ['🧺','A picnic for two'],['☕','Coffee date'],['💐','A surprise bouquet'],['🍦','Ice cream date']
];
function giftEmoji(name){
  const match=dateIdeas.find(([,label])=>label.toLowerCase()===name.trim().toLowerCase());
  return match?.[0]||(/breakfast/i.test(name)?'🥐':/dinner/i.test(name)?'🕯️':/movie/i.test(name)?'🎬':/kiss/i.test(name)?'💋':/flower|rose/i.test(name)?'🌹':'💝');
}
function gifts(){
  show('Pick their surprises',`${stepLabel(2)}<p>Choose 2–8 gifts you’d love to give. One spin decides which one.</p><form><div id="list"></div>
  <div class="ideasHead"><b>More date ideas</b>${button('shuffle','Shuffle ↻',true)}</div>
  <div class="chips" id="ideas"></div>
  <small id="error" role="alert"></small><small>Links have no scheduled expiry. Share only with your person.</small><button>Create link →</button>${button('preview','Preview wish',true)}</form>`,['← Edit wish',edit]);
  let ideaOffset=0;
  $('#shuffle').onclick=()=>{ideaOffset=(ideaOffset+3)%dateIdeas.length;ideas()};
  function ideas(){
    const list=$('#ideas');
    list.innerHTML='';
    $('.ideasHead').hidden=draft.gifts.length>=8;
    if(draft.gifts.length>=8)return;
    const selected=draft.gifts.map(s=>s.trim().toLowerCase());
    const choices=[...dateIdeas.slice(ideaOffset),...dateIdeas.slice(0,ideaOffset)].filter(([,s])=>!selected.includes(s.toLowerCase())).slice(0,3);
    for(const [emoji,choice] of [...choices,['＋','']]){
      const add=document.createElement('button');
      add.type='button';add.className='secondary';add.textContent=emoji+' '+(choice||'Your own gift');
      if(!choice)add.id='add';
      add.onclick=()=>{
        const empty=draft.gifts.findIndex(s=>!s.trim());
        const index=empty===-1?draft.gifts.length:empty;
        draft.gifts[index]=choice;render();
        if(!choice)$('#list').children[index].querySelector('input').focus();
      };
      list.append(add);
    }
  }
  function render(){
    $('#list').innerHTML=draft.gifts.map((s,i)=>`<div class="row"><input required aria-label="Gift ${i+1}" maxlength="45" placeholder="Gift ${i+1}" value="${escapeText(s)}"><button type="button" class="secondary" aria-label="Remove gift ${i+1}" ${draft.gifts.length<=2?'disabled':''}>×</button></div>`).join('');
    document.querySelectorAll('#list input').forEach((input,i)=>{
      const icon=document.createElement('span');icon.className='giftEmoji';icon.setAttribute('aria-hidden','true');
      icon.textContent=giftEmoji(input.value);input.before(icon);
      input.oninput=()=>{draft.gifts[i]=input.value;icon.textContent=giftEmoji(input.value);ideas()};
      input.nextElementSibling.onclick=()=>{draft.gifts.splice(i,1);render()};
    });
    ideas();
  }
  render();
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
  const saved=entries().find(r=>r.id===w.id);
  if(saved&&!saved.note){
    try{localStorage.setItem(inboxKey,JSON.stringify(entries().map(r=>r.id===w.id?{...r,note:w.note,from:w.from,occasion:w.occasion}:r)))}catch{}
  }
  const code=btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(w)))).replaceAll('/','_').replaceAll('+','-');
  const url='https://prabinkandel.github.io/wishfully/#xo-'+w.token;
  const message=`${w.occasion}, ${w.to}!\n\n${w.note}\n\nWith love, ${w.from}\n\nP.S. Tap to unwrap your surprise ↓\n${url}`;
  show('Sealed with love',`<div class="postcard"><img src="bears.webp" alt=""><div><small>ESPECIALLY FOR</small><b>${escapeText(w.to)}</b><span>With love, ${escapeText(w.from)}</span>${button('view','Preview letter ↗',true)}</div></div>
  <div class="linkBar"><span>💌</span><div><b>Your surprise link</b><small>${url.slice(8)}</small></div>${button('linkOnly','Copy link',true)}</div>
  <a id="whatsapp" target="_blank" rel="noopener noreferrer">Send on WhatsApp ↗</a>
  <div class="sendRow">${navigator.share?button('send','Share…'):''}${button('copy','Copy message & link',true)}</div>
  <div id="liveUpdates" role="status">Waiting for your love to open the wish…</div>
  ${button('alerts','Allow phone notifications',true)}<small>Inbox updates automatically on this browser.</small>
  <details><summary>View message & download</summary><textarea aria-label="Message and wish link" rows="5" readonly id="url"></textarea><small>Anyone with the link can read and reply. ${w.keep?'No scheduled expiry.':'This link lasts 30 days.'}</small></details>`,['← Edit gifts',gifts]);
  $('#url').value=message;
  $('#alerts').onclick=e=>alerts(e.currentTarget,w.id);
  $('#liveUpdates').dataset.id=w.id;
  if(window.Notification?.permission==='granted')alerts($('#alerts'),w.id);
  else if(!window.PushManager||window.Notification?.permission==='denied')$('#alerts').hidden=true;
  $('#whatsapp').href=whatsappDraft(message);
  if(location.protocol!=='file:'){
    $('#url').closest('details').insertAdjacentHTML('beforeend',button('download','Download offline wish',true)+'<small>Offline files don’t send updates or replies.</small>');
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
        const cake=await inline('cake.webp');
        const doc=await (await read('index.html')).text();
        const html=doc.replace(/<link rel="stylesheet"[^>]*>(?:<script defer[^>]*><\/script>)+/,()=>'<style>'+css+'</style>')
          .replace(/<a class="bihe".*?<\/a>/,'')
          .replace(/<link rel="manifest"[^>]*>/,'')
          .replace('</body>',()=>'<script>location.hash="wish='+code+'";'+script+'<\/script></body>')
          .replaceAll('src="bears.webp"','src="'+art+'"')
          .replaceAll('src="cake.webp"','src="'+cake+'"');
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
    catch{const box=$('#url');box.closest('details').open=true;box.focus();box.setSelectionRange(message.length-value.length,message.length);control.textContent='Copy the selected message'}
  };
  $('#copy').onclick=e=>copy(e.currentTarget,message);
  $('#linkOnly').onclick=e=>copy(e.currentTarget,url);
  if($('#send'))$('#send').onclick=async()=>{try{await navigator.share({title:'A wish for you',text:message})}catch(e){if(e.name!=='AbortError')$('#send').textContent='Use Copy message & link instead'}};
  $('#view').onclick=()=>openWish({...w,id:null},['← Back to link',()=>share(w)]);
}
function openWish(w,back){
  const birthday=isBirthday(w);
  birthdaySound.setup(birthday);
  if(birthday&&back){
    const exit=back[1];
    back=[back[0],()=>{birthdaySound.stop();exit()}];
  }
  if(birthday){const preload=new Image();preload.src="cake.webp"}
  const envelope=`<button type="button" id="envelope" aria-label="Break the seal and open your wish">
    <span class="slip"><span>${birthday?'Happy Birthday,<br>'+escapeText(w.to)+'!<br>♡':escapeText(w.note)}</span></span>
    <span class="pocket"></span>
    <span class="lid"><span></span></span>
    <span class="wax">♥</span>
  </button>`;
  show('For '+w.to+' ♡',envelope+`<p>A little surprise from ${escapeText(w.from)}</p>${button('open','Open your wish')}${birthday&&(window.AudioContext||window.webkitAudioContext)?'<small class="songHint">♫ Turn up your volume for a birthday tune</small>':''}${w.id?'<small>Opening tells the sender you’ve read their wish. They’ll also see your gift.</small>':''}`,back);
  const letter=$('#envelope');
  $('#open').onclick=letter.onclick=async()=>{
    if(letter.disabled)return;
    letter.disabled=$('#open').disabled=true;
    if(birthday)birthdaySound.open();
    if(w.id)w.opening=api('open',w.id).then(state=>{
      w.answered=state.answered;w.winner=state.winner;
      if(!state.answered){
        try{localStorage.removeItem('wishfully.sent.'+w.id)}catch{}
      }
    }).catch(err=>{
      if(err.message==='404')w.id=null;
      if($('#delivery'))$('#delivery').textContent=w.id?'Opening alert unavailable.':'Updates expired. You can still enjoy this wish.';
    });
    if(matchMedia('(prefers-reduced-motion: reduce)').matches||!letter.animate){
      if(birthday)birthdayCake(w,back);else readWish(w,back);
      return;
    }
    letter.classList.add('unsealed');
    const slip=letter.querySelector('.slip');
    const pull=slip.animate([
      {transform:'translateY(0)',offset:0},
      {transform:'translateY(0)',offset:.48},
      {transform:'translateY(-76%) rotate(-3deg)',offset:.9},
      {transform:'translateY(-74%) rotate(-2deg)'}
    ],{duration:1260,easing:'ease-in-out',fill:'forwards'});
    await pull.finished.catch(()=>{});
    if(!letter.isConnected||!modal.open)return;
    if(birthday){birthdayCake(w,back);return}
    const from=slip.getBoundingClientRect();
    readWish(w,back);
    const note=$('.note');
    note.style.animation='none';
    const to=note.getBoundingClientRect();
    const offset=from.left+from.width/2-to.left-to.width/2;
    note.animate([
      {transform:'translate('+offset+'px,'+(from.top-to.top)+'px) rotate(-2deg) scale('+from.width/to.width+')',clipPath:'inset(0 0 '+Math.max(0,100-from.height/to.height*100)+'% 0)'},
      {transform:'rotate(-1.5deg)',clipPath:'inset(0 0 0% 0)'}
    ],{duration:520,easing:'cubic-bezier(.19,.84,.32,1)'});
    for(const el of panel.children){
      if(el!==note&&!el.matches('.close'))el.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:400,delay:140,fill:'backwards'});
    }
  };
}
function birthdayCake(w,back){
  show('Happy Birthday, '+w.to+'!',`
    <p id="candleHint" role="status">Make a wish, then tap the three flames.</p>
    <div class="cakeScene">
      <img src="cake.webp" alt="Strawberry birthday cake" width="900" height="600">
      <div class="candles">${[1,2,3].map(i=>`<button class="candle" aria-label="Blow out candle ${i}"><span class="wick"></span></button>`).join('')}</div>
    </div>
    ${button('blow','Blow out all candles')}${button('readNow','Read my note →',true)}`,back);
  const candles=Array.from(document.querySelectorAll('.candle'));
  const next=$('#readNow'),hint=$('#candleHint');
  next.onclick=()=>readWish(w,back);
  function blow(targets){
    for(const candle of targets)candle.disabled=true;
    const left=candles.filter(c=>!c.disabled).length;
    birthdaySound.chime(left?[88-left*2]:[84,88,91,96]);
    if(left){
      hint.textContent=left===1?'One last candle!':'Two more to go!';
      return;
    }
    hint.textContent='May your wish come true! ♡';
    $('#blow').remove();
    next.classList.remove('secondary');
    next.focus({preventScroll:true});
    celebrate();
    timer=setTimeout(()=>{if(modal.open&&next.isConnected)readWish(w,back)},1600);
  }
  for(const candle of candles)candle.onclick=()=>blow([candle]);
  $('#blow').onclick=()=>blow(candles);
}
function readWish(w,back){
  if(isBirthday(w)){
    show('My dearest '+w.to+',',`<div class="stationery"><div class="loveMark">♥</div><p class="note">${escapeText(w.note)}</p><p class="signed">With love, ${escapeText(w.from)}</p></div>${button('play','Unwrap my surprise →')}`,back);
  }else{
    show(w.occasion+', '+w.to+'!',`<p class="note">${escapeText(w.note)}</p><p>With love, ${escapeText(w.from)} ♡</p>${button('play','See your gift wheel →')}`,back);
  }
  $('#play').onclick=()=>spin(w,back);
  if(w.id&&!isBirthday(w)){
    $('#play').insertAdjacentHTML('afterend','<small id="delivery"></small>'+button('reply','Send a reply',true));
    $('#reply').onclick=()=>replyTo(w,()=>readWish(w,back));
    const control=$('#reply');
    w.opening.then(()=>{if(w.answered||!w.id)control.remove()});
  }
}
function giftSymbol(name){
  const symbols=[
    [/movie|cinema|film/i,'M3 9h26v19H3zM3 9l-1-5 26-3 1 5zM9 4l4 4m5-5 4 4M13 14l8 5-8 5z'],
    [/flower|rose|bouquet/i,'M16 30V17M16 27Q6 27 5 19Q13 19 16 27Q19 19 27 19Q26 27 16 27M16 18C5 18 6 9 7 4l5 4 4-6 4 6 5-4c1 5 2 14-9 14Z'],
    [/cream/i,'M8 16l8 14 8-14M7 16a4 4 0 0 1 1-8 8 8 0 0 1 16 0 4 4 0 0 1 1 8ZM12 16l7 8m1-8-7 8'],
    [/breakfast|coffee|tea/i,'M4 12h20v7a10 9 0 0 1-20 0zM24 14h3a4 4 0 0 1-3 8M3 29h25M10 8c-5-4 4-4 0-7m8 7c-5-4 4-4 0-7'],
    [/dinner|lunch|food/i,'M2 26h28M4 22a12 12 0 0 1 24 0ZM16 10V6m-3 0h6M9 19q1-4 5-5'],
    [/picnic/i,'M3 13h26l-4 15H7zM7 13l7-10m11 10L18 3M5 18h22M12 19l1 8m7-8-1 8'],
    [/letter|note/i,'M2 6h28v21H2zM2 7l14 12L30 7M2 27l10-11m18 11L20 16'],
    [/cake/i,'M3 28h26M5 27V14h22v13M5 18q4 6 8 0 3 6 7 0 4 6 7 0M16 14V9m0-2q-5-1 0-6 5 5 0 6Z']
  ];
  const path=symbols.find(([pattern])=>pattern.test(name))?.[1]||'M3 11h26v6H3zM5 17v12h22V17M16 11v18M16 11C-3 10 10-7 16 11C22-7 35 10 16 11Z';
  return `<svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
function wheelArt(gifts){
  const angle=360/gifts.length;
  const half=Math.PI/gifts.length,x=270*Math.sin(half),y=-270*Math.cos(half);
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.font='700 24px DM';
  const width=Math.min(207,296*Math.tan(half)-12);
  function label(name){
    const lines=[''];
    for(const ch of Array.from(name)){
      if(ctx.measureText(lines.at(-1)+ch).width>width){
        const space=lines.at(-1).lastIndexOf(' ');
        if(space>1&&ch!==' '){
          const tail=lines.at(-1).slice(space+1);
          lines[lines.length-1]=lines.at(-1).slice(0,space);lines.push(tail);
        }else lines.push('');
      }
      lines[lines.length-1]+=ch;
    }
    if(lines.length>2)lines[1]=Array.from(lines[1]).slice(0,-2).join('')+'…';
    return lines.slice(0,2).map((line,i)=>`<text y="${-162+i*28}" text-anchor="middle" fill="currentColor" font-size="24" font-weight="700">${escapeText(line.trim())}</text>`).join('');
  }
  return `<svg class="roseDial" viewBox="-300 -300 600 600" aria-hidden="true">
  <defs><radialGradient id="ruby"><stop stop-color="#ad133f"/><stop offset=".72" stop-color="#d52f56"/><stop offset="1" stop-color="#bc1b45"/></radialGradient>
  <linearGradient id="gold" x2=".3" y2="1"><stop stop-color="#fff3bf"/><stop offset=".45" stop-color="#e5a052"/><stop offset=".72" stop-color="#fff1ba"/><stop offset="1" stop-color="#b96530"/></linearGradient></defs>
  <circle r="300" fill="url(#gold)"/><circle r="293" fill="#901433"/>
  ${Array.from({length:40},(_,i)=>`<circle transform="rotate(${i*9})" cy="-284" r="${i%2?3:5}" fill="#ffe6a9"/>`).join('')}
  ${gifts.map((name,i)=>{
    const pale=i%2===0;
    return `<g class="petal" transform="rotate(${i*angle})" color="${pale?'#821937':'#fff6df'}">
      <path d="M0 0L${-x} ${y}A270 270 0 0 1 ${x} ${y}Z" fill="${pale?(i&&i===gifts.length-1?'#ffc1c8':'#fff1df'):'url(#ruby)'}" stroke="#f6c17c" stroke-width="3"/>
      <g class="sliceLabel" transform="rotate(${i*angle>90&&i*angle<270?180:0} 0 -183)"><g transform="translate(-26 -237) scale(1.625)">${giftSymbol(name)}</g>${label(name)}</g></g>`;
  }).join('')}
  <circle r="271" fill="none" stroke="url(#gold)" stroke-width="6"/></svg>`;
}
function spin(w,back){
  const angle=360/w.gifts.length;
  show(isBirthday(w)?'One wish, my love':'A little surprise',`<p class="dedication">Handpicked for you by ${escapeText(w.from)}</p>
  <div class="roseWheel">
    <div class="twinkles" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i></div>
    ${wheelArt(w.gifts)}<div class="pin"></div>
    <button id="heartSpin" aria-label="Spin the gift wheel">
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <path fill="#fff1d4" d="M30 52C26 49 5 35 5 21C5 7 22 4 30 16C38 4 55 7 55 21C55 35 34 49 30 52Z"/>
        <path d="M11 21Q12 14 18 14" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>
        <g fill="#ff9c9e"><ellipse cx="17" cy="31" rx="4" ry="2.5"/><ellipse cx="43" cy="31" rx="4" ry="2.5"/></g>
        <g stroke="#6d2535" fill="none" stroke-width="3" stroke-linecap="round">
          <path d="M21 25v3"/><path class="openEye" d="M39 25v3"/><path class="closedEye" d="m42 24-6 3 6 2"/><path d="M26 32q4 6 8 0"/>
        </g>
      </svg>
    </button>
  </div>
  <div class="spinCaption"><div role="status" id="result"></div>${button('spin','Spin for my surprise')}</div>
  <div class="wheelLinks"><details class="possibilities"><summary>All ${w.gifts.length} gifts</summary>${w.gifts.map(s=>'<div>'+giftSymbol(s)+escapeText(s)+'</div>').join('')}</details>
  ${button('again','Read the note',true)}</div>`,back);
  $('#again').onclick=()=>readWish(w,back);
  const control=$('#spin'),hub=$('#heartSpin'),wheel=$('.roseWheel'),dial=$('.roseDial');
  control.onclick=hub.onclick=async()=>{
    if(control.disabled)return;
    control.disabled=hub.disabled=true;control.textContent='Choosing your gift…';
    $('.possibilities').open=false;
    wheel.classList.add('turning');
    $('#result').textContent='';
    try{
      await w.opening;
      if(w.id)w.winner=(await api('spin',w.id)).winner;
      else if(!Number.isInteger(w.winner))w.winner=Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*w.gifts.length);
    }catch{
      if(control.isConnected){
        wheel.classList.remove('turning');
        hub.disabled=control.disabled=false;control.textContent='Try again';
        $('#result').textContent='Check your connection to spin.';
      }
      return;
    }
    if(!control.isConnected||!modal.open)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const active=()=>control.isConnected&&modal.open;
    const petals=dial.querySelectorAll('.petal');
    function land(index){
      wheel.classList.remove('turning');
      petals.forEach((el,i)=>{
        el.classList.toggle('dimmed',i!==index);
        const position=((i-index)*angle+360)%360;
        el.querySelector('.sliceLabel').setAttribute('transform','rotate('+(position>90&&position<270?180:0)+' 0 -183)');
      });
    }
    let start=0;
    async function roll(index,rounds,duration){
      wheel.classList.add('turning');
      petals.forEach(el=>el.classList.remove('dimmed'));
      const end=(Math.ceil(start/360)+rounds)*360-index*angle;
      dial.style.transform='rotate('+end+'deg)';
      if(reduced||!dial.animate)return;
      const turn=dial.animate([
        {transform:'rotate('+start+'deg)',easing:'cubic-bezier(.2,.54,.29,1)'},
        {transform:'rotate('+(end+3)+'deg)',offset:.91,easing:'ease-out'},
        {transform:'rotate('+end+'deg)'}
      ],{duration});
      start=end;
      // Reset the lower labels at speed so the eventual winner reads upright.
      const tick=()=>{
        if(!active()||turn.playState!=='running')return;
        const matrix=new DOMMatrix(getComputedStyle(dial).transform);
        const notch=Math.floor(Math.atan2(matrix.b,matrix.a)*180/Math.PI/angle+.5);
        if(notch!==last){
          birthdaySound.tick();
          wheel.querySelector('.pin').animate([{transform:'rotate(-12deg)'},{transform:'rotate(0deg)'}],{duration:105});
          last=notch;
        }
        if(!reset&&turn.currentTime>100){
          dial.querySelectorAll('.sliceLabel').forEach(el=>el.removeAttribute('transform'));
          reset=true;
        }
        requestAnimationFrame(tick);
      };
      let last=0,reset=false;
      requestAnimationFrame(tick);
      await turn.finished.catch(()=>{});
    }
    // The playful stop is visual only. Never request a second prize.
    const alternatives=w.gifts.map((_,i)=>i).filter(i=>w.gifts[i]!==w.gifts[w.winner]);
    const tease=isBirthday(w)&&alternatives.length&&!reduced&&dial.animate;
    const status=$('#result');
    control.textContent='Spinning…';
    if(tease){
      const almost=alternatives[Math.floor(Math.random()*alternatives.length)];
      status.textContent='Which one are you hoping for? 🤭';
      control.textContent='I wish I could see your smile right now…';
      await roll(almost,5,3900);
      if(!active())return;
      land(almost);
      wheel.classList.add('almost');
      status.textContent=w.gifts[almost]+'…?';
      control.textContent='Is this the one? 👀';
      await new Promise(resolve=>setTimeout(resolve,1850));
      if(!active())return;
      wheel.classList.remove('almost');
      status.textContent='जिस्केको हो, माया 😜';
      status.classList.add('wink');
      wheel.classList.add('teasing');
      control.textContent='Just teasing! One more spin…';
      birthdaySound.chime([79,84,81]);
      await new Promise(resolve=>setTimeout(resolve,1600));
      if(!active())return;
      status.textContent='A kiss for good luck 😘';
      control.textContent='Catch it, my love…';
      birthdaySound.chime([72,76,79,83,84]);
      wheel.classList.remove('teasing');
      wheel.classList.add('kisses');
    }
    const finalTurn=roll(w.winner,5,tease?4600:4080);
    if(tease){
      await new Promise(resolve=>setTimeout(resolve,2300));
      if(!active())return;
      status.textContent='My favorite gift is you 💗';
      control.textContent='And yours is…';
      wheel.classList.add('glowing');
    }
    await finalTurn;
    if(!active())return;
    land(w.winner);
    wheel.classList.remove('kisses','glowing');
    status.classList.remove('wink');
    status.textContent=w.gifts[w.winner];
    control.textContent='Yours to keep ♡';
    timer=setTimeout(()=>{
      const gift=w.gifts[w.winner];
      show('For you, '+w.to+' ♡',`<div class="loveTicket prize"><div class="ticketArt">${giftSymbol(gift)}</div><div class="ticketLabel">${isBirthday(w)?'BIRTHDAY':'LOVE'} GIFT</div><div id="result" role="status">${escapeText(gift)}</div><div class="signature">With love, ${escapeText(w.from)}</div><div class="tear">♥</div></div>${w.id&&!w.answered?button('reply','Send a little love back ♡'):''}${button('again','Read the note',true)}`,back);
      if(!w.id&&back)$('#again').insertAdjacentHTML('beforebegin',button('reply','Preview a reply ♡'));
      if(w.id&&w.answered&&isBirthday(w)){
        $('.loveTicket').insertAdjacentHTML('afterend','<div id="giftReply"></div>');
        replyReceipt(w,gift);
      }else if($('#reply')){
        const ticket=$('.loveTicket');
        $('#reply').onclick=()=>replyTo(w,()=>readWish(w,back),gift);
        if(isBirthday(w)){
          $('#reply').remove();
          ticket.insertAdjacentHTML('afterend','<div id="giftReply"></div>');
          replyTo(w,()=>readWish(w,back),gift);
        }
      }
      $('#again').onclick=()=>readWish(w,back);
      birthdaySound.chime([72,76,79,84,91]);
      celebrate();
      modal.scrollTop=0;
    },reduced?0:tease?1450:900);
  };
}
document.querySelectorAll('[data-create]').forEach(b=>b.onclick=edit);
$('#demo').onclick=()=>openWish({...sample},['Create your own wish',edit]);
async function loadWish(){
  const hash=location.hash;
  if(!hash.startsWith('#wish=')&&!hash.startsWith('#xo-'))return;
  try{
    let w;
    if(hash.startsWith('#xo-')){
      show('A little love for you','<div class="openingSeal">💌</div><p role="status">Finding your letter…</p>');
      const seal=$('.openingSeal');
      try{w=await unwrapLetter(hash.slice(4))}
      catch(err){
        if(!seal.isConnected||!modal.open)return;
        if(err.message==='404')show('Letter unavailable','<p>This link is incomplete or has expired. Ask your love for a new one.</p>');
        else{
          show('Your letter is waiting','<p>Check your connection and try again.</p>'+button('retry','Try again'));
          $('#retry').onclick=loadWish;
        }
        return;
      }
      if(hash!==location.hash||!seal.isConnected||!modal.open)return;
    }else{
      const data=atob(hash.slice(6).replaceAll('_','/').replaceAll('-','+'));
      w=JSON.parse(new TextDecoder().decode(Uint8Array.from(data,c=>c.charCodeAt(0))));
    }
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
