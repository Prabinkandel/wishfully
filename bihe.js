const $=selector=>document.querySelector(selector);
const canvas=$('#card'), ctx=canvas.getContext('2d'), form=$('#editor');
const requested=new URLSearchParams(location.search).get('event');
const kind=Object.hasOwn(occasions,requested)?requested:'wedding';
const item=occasions[kind],wedding=kind==='wedding';
const draftKey='wishfully.nimto.v1.'+kind;
const groups=wedding?[
  ['निमन्त्रणा',[
    ['guest','आमन्त्रित पाहुना','Guest or family','श्री शर्मा परिवार',60],
    ['side','निमन्त्रक पक्ष','Hosts','संयुक्त',0],
    ['groom','वर','Groom','आयुष पोखरेल',40,true],
    ['gparents','वरका आमाबुबा','Groom’s parents','श्रीमती सीता तथा श्री हरि पोखरेल',90],
    ['bride','वधू','Bride','अनुष्का अधिकारी',40,true],
    ['bparents','वधूका आमाबुबा','Bride’s parents','श्रीमती माया तथा श्री राम अधिकारी',90]
  ]],
  ['विवाह कार्यक्रम',[
    ['date','विवाह मिति','Wedding date · B.S.','२०८३ साल फागुन १२ गते',60,true],
    ['ad','अङ्ग्रेजी मिति','A.D. · optional','24 February 2027',45],
    ['janti','जन्ती','Arrival or departure time','बिहान ९:०० बजे',70],
    ['time','शुभ साइत','Wedding time','बिहान ११:३० बजे',55,true],
    ['place','विवाह स्थल','Venue and address','गोकर्णेश्वर, काठमाडौं',90,true],
    ['feast','प्रीतिभोज','Reception date, time and place','फागुन १३ गते, साँझ ५ बजे · बौद्ध, काठमाडौं',115]
  ]],
  ['हार्दिक निमन्त्रणा',[
    ['note','निमन्त्रणा सन्देश','Invitation wording','यस शुभ अवसरमा यहाँ सपरिवार उपस्थित भई नवदम्पतीलाई आशीर्वाद प्रदान गरिदिनुहुन हार्दिक अनुरोध गर्दछौँ।',220,true],
    ['family','दर्शनाभिलाषी','Family members','समस्त पोखरेल तथा अधिकारी परिवार',90],
    ['hosts','निमन्त्रक','Invited by','सीता र हरि पोखरेल, माया र राम अधिकारी',100,true],
    ['contact','सम्पर्क','Phone · optional','',40]
  ]]
]:occasionFields(item);
const fields=groups.flatMap(g=>g[1]);
const sides=['संयुक्त','वर पक्ष','वधू पक्ष'];
const sample=Object.fromEntries(fields.map(([k,,,v])=>[k,v]));
const images={};
for(const key of wedding?['dhaka','nimto']:['occasions']){
  const im=new Image();im.src=key+'.webp';images[key]=im;
}
let cover=false,guest=false,values=sample,ready=false,edited=false;
const clean=s=>s.replace(/\s+/g,' ').trim();
const narrow=matchMedia('(max-width:790px)');
let step=0;
function setStep(index,scroll=true){
  step=index;
  [...$('#fields').children].forEach((section,i)=>{
    section.hidden=narrow.matches&&i!==index;
    $('.stepsNav').children[i].setAttribute('aria-pressed',String(i===index));
  });
  $('#previous').textContent=index?'← Back':'Preview';
  $('button.primary').textContent=narrow.matches&&index<groups.length-1?'Next →':'Preview & share →';
  if(scroll){
    document.activeElement?.blur();
    $('.stepsNav').scrollIntoView({block:'start'});
  }
}
function submitEditor(e){
  e.preventDefault();
  if(!ready)return;
  const last=!narrow.matches||step===groups.length-1;
  const invalid=(last?form:$('#fields').children[step]).querySelector(':invalid');
  if(invalid){
    if(narrow.matches)setStep(Number(invalid.closest('section').dataset.step));
    invalid.reportValidity();
    return;
  }
  if(last)share(e);
  else setStep(step+1);
}
function setup(){
  for(const [index,[heading,items]] of groups.entries()){
    const section=document.createElement('section');
    section.dataset.step=index;
    $('#fields').append(section);
    const tab=document.createElement('button');
    tab.type='button';
    tab.textContent=['1. Names','2. Event','3. Hosts'][index];
    tab.onclick=()=>setStep(index);
    $('.stepsNav').append(tab);
    const h=document.createElement('h3');h.textContent=heading;section.append(h);
    for(const [key,name,label,,max,required] of items){
      const wrap=document.createElement('label');
      wrap.innerHTML=name+(required?' *':'')+' <span> / '+label+'</span>';
      const input=document.createElement(key==='side'?'select':key==='note'?'textarea':'input');
      input.name=key;
      if(key==='side')sides.forEach(s=>input.add(new Option(s)));
      else input.maxLength=max;
      if(key==='note')input.rows=4;
      input.required=!!required;
      if(key==='contact')input.inputMode='tel';
      wrap.append(input);section.append(wrap);
    }
  }
  fill(sample);
  setStep(0,false);
  narrow.addEventListener('change',()=>setStep(step,false));
  $('#previous').onclick=()=>step?setStep(step-1):mode(false);
}
function fill(data){
  for(const [key] of fields)form.elements[key].value=data[key]??(key==='side'?sides[0]:key==='note'?sample.note:'');
  update();
}
function update(){
  values=Object.fromEntries(fields.map(([k])=>[k,clean(form.elements[k].value)]));
  for(const [k,,,,,required] of fields)if(required)form.elements[k].setCustomValidity(values[k]?'':'Please fill in this detail.');
  if(ready)draw();
}
function blocks(v){
  if(!wedding)return eventRows(v,item);
  const couple=v.side==='वधू पक्ष'?['bride','groom']:['groom','bride'];
  const line=(text,size=32,weight=520,color='#581e14',gap=5,serif=false)=>({text,size,weight,color,gap,serif});
  const red='#a00916';
  const rows=[
    line('॥ श्री गणेशाय नमः ॥',30,680,red,7,true),
    line('शुभ विवाह',72,850,red,8,true),
    v.guest&&line('सादर निमन्त्रणा : '+v.guest,32,650),
    ...couple.map((k,i)=>{
      const parents=k==='bride'?v.bparents:v.gparents;
      const desc=k==='bride'?'सुपुत्री':'सुपुत्र';
      return [parents&&line(parents+(k==='bride'?'की ':'का ')+desc,28,520),line((v[k]||'…')+(i===0?'  र':''),43,780,red,5,true)];
    }).flat(),
    line(v.note,31,530,'#511c18',11),
    line('❧  विवाह कार्यक्रम  ❧',36,760,red,5,true),
    line(v.date+(v.ad?'  ('+v.ad+')':''),32,720),
    line([v.janti&&((v.side==='वर पक्ष'?'जन्ती प्रस्थान':'जन्ती आगमन')+' : '+v.janti),v.time&&'शुभ साइत : '+v.time].filter(Boolean).join('   •   '),30),
    v.place&&line('स्थान : '+v.place,31,650),
    v.feast&&line('प्रीतिभोज : '+v.feast,30),
    v.family&&line('दर्शनाभिलाषी : '+v.family,28,570,'#742015',4),
    v.hosts&&line('निमन्त्रक : '+v.hosts,30,730,red),
    v.contact&&line('सम्पर्क : '+v.contact,28)
  ];
  return rows.filter(row=>row&&row.text);
}
function layout(rows,scale){
  let y=0;
  const out=[];
  for(const row of rows){
    const size=row.size*scale;
    ctx.font=row.weight+' '+size+'px '+(row.serif?'Nepali, Fraunces':'BodyNepali, DM')+', serif';
    const lines=[];
    let current='';
    for(const word of row.text.split(' ')){
      const joined=current?current+' '+word:word;
      if(current&&ctx.measureText(joined).width>880){lines.push(current);current=word}
      else current=joined;
    }
    lines.push(current);
    for(const text of lines){
      out.push({text,font:ctx.font,color:row.color,y:y+size*1.04});
      y+=size*1.36;
    }
    y+=row.gap*scale;
  }
  return {height:y,lines:out};
}
function draw(){
  const v=values,rows=blocks(v);
  canvas.width=cover?1536:1024;canvas.height=cover?1024:1536;
  ctx.textAlign='center';
  if(wedding)ctx.drawImage(cover?images.dhaka:images.nimto,0,0);
  else paintEvent(ctx,images.occasions,item,v,cover);
  const transcript=rows.map(r=>r.text).join('\n');
  $('#words').textContent=cover?item.ne+' · '+v.guest:transcript;
  canvas.setAttribute('aria-label',item.ne+' · '+(cover?v.guest:wedding?v.groom+' र '+v.bride:v.person));
  if(cover&&wedding){
    ctx.fillStyle='#ffe49c';ctx.font='600 47px Nepali, Fraunces';ctx.fillText('॥ सादर निमन्त्रणा ॥',768,807);
    ctx.fillStyle='#fff3ca';ctx.font='650 54px Nepali, Fraunces';ctx.fillText(v.guest||v.groom+' र '+v.bride,768,900,1020);
  }else if(!cover){
    const height=wedding?827:765;
    let scale=1.16,result=layout(rows,scale);
    while(result.height>height&&scale>.36)result=layout(rows,scale-=.018);
    const start=(wedding?309:477)+(height-result.height)/2;
    for(const line of result.lines){
      ctx.font=line.font;ctx.fillStyle=line.color;
      ctx.fillText(line.text,512,start+line.y,880);
    }
  }
  document.body.classList.toggle('cover',cover);
  $('#outside').setAttribute('aria-pressed',String(cover));
  $('#inside').setAttribute('aria-pressed',String(!cover));
  $('#open').hidden=!cover;
  $('#zoom').hidden=cover;
  $('#readable').hidden=cover;
  $('#returnCover').hidden=cover||!guest;
  $('#map').hidden=cover||!v.place||!guest;
  $('#map').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v.place);
  $('#hint').textContent=guest?'हजुरलाई हार्दिक निमन्त्रणा छ।':!form.hidden&&!edited?'Sample invitation · Replace the example details':cover?'Tap the cover to open':form.hidden?'Ready to share':'Live preview · Changes appear here';
}
// Keep the original print canvas untouched while two physical leaves turn over it.
let activeFold;
function snapshot(){
  const copy=document.createElement('canvas');
  copy.width=canvas.width;copy.height=canvas.height;
  copy.getContext('2d').drawImage(canvas,0,0);
  return copy;
}
function foldCard(front,inner,closed,opened,closing){
  const scene=document.createElement('div');
  scene.className='foldScene';
  scene.setAttribute('aria-hidden','true');
  scene.innerHTML='<div class="foldBase"><div class="bottomLeaf"></div><div class="turnLeaf"><div class="outerFace"></div><div class="innerFace"></div></div></div>';
  const base=scene.firstChild, bottom=base.firstChild, flap=base.lastChild;
  flap.firstChild.append(front);
  const half=inner.height/2;
  for(const [i,target] of [flap.lastChild,bottom].entries()){
    const sheet=document.createElement('canvas');
    sheet.width=inner.width;sheet.height=half;
    sheet.getContext('2d').drawImage(inner,0,i*half,inner.width,half,0,0,inner.width,half);
    target.append(sheet);
  }
  const w=opened.width,h=opened.height/2;
  Object.assign(base.style,{width:w+'px',height:h+'px',left:opened.left+'px',top:opened.top+h+'px',perspective:Math.max(w*3.6,950)+'px'});
  const dx=closed.left+closed.width/2-opened.left-w/2,dy=closed.top-opened.top-h;
  const initial='translate('+dx+'px,'+dy+'px) scale('+closed.width/w+','+closed.height/h+')';
  document.body.append(scene);
  document.body.classList.add('folding');
  const animations=[];
  function play(el,frames,easing='linear'){
    const a=el.animate(frames,{duration:1450,fill:'both',direction:closing?'reverse':'normal',easing});
    animations.push(a);
    return a;
  }
  const motion=play(base,[
    {transform:initial},
    {transform:'translate('+dx*.55+'px,'+dy*.55+'px) scale(.81)',offset:.44},
    {transform:'translate(0,0) scale(1)'}
  ],'cubic-bezier(.32,0,.23,1)');
  play(flap,[
    {transform:'rotateX(0deg)'},{transform:'rotateX(12deg)',offset:.16},
    {transform:'rotateX(90deg)',offset:.44},{transform:'rotateX(166deg)',offset:.77},
    {transform:'rotateX(180deg)'}
  ],'cubic-bezier(.32,0,.35,1)');
  // Only shade the paper, not the 3D container (a filter there flattens the hinge).
  play(flap.firstChild,[{filter:'brightness(1)'},{filter:'brightness(1.15)',offset:.24},{filter:'brightness(.63)',offset:.44},{filter:'brightness(.63)'}]);
  play(flap.lastChild,[{filter:'brightness(.52)'},{filter:'brightness(.52)',offset:.35},{filter:'brightness(1.06)',offset:.7},{filter:'brightness(1)'}]);
  play(flap.lastChild,[{boxShadow:'0 14px 28px #310e1844',offset:.5},{boxShadow:'0 0 0 transparent'}]);
  const shade=document.createElement('div');
  shade.className='foldShade';bottom.append(shade);
  play(shade,[{opacity:.82,transform:'scaleY(1)'},{opacity:.48,transform:'scaleY(.7)',offset:.27},{opacity:.24,transform:'scaleY(.09)',offset:.54},{opacity:0,transform:'scaleY(0)'}]);
  const finish=()=>{
    if(activeFold!==finish)return;
    activeFold=null;
    animations.forEach(a=>a.cancel());
    scene.remove();
    document.body.classList.remove('folding');
    window.removeEventListener('resize',finish);
    window.removeEventListener('scroll',finish);
    window.removeEventListener('keydown',finish);
  };
  activeFold=finish;
  motion.onfinish=finish;
  scene.onclick=finish;
  window.addEventListener('resize',finish);
  window.addEventListener('scroll',finish);
  window.addEventListener('keydown',finish);
}
function switchPage(value,animate=false){
  activeFold?.();
  const turn=animate&&value!==cover&&canvas.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const before=canvas.getBoundingClientRect(),old=turn?snapshot():null;
  cover=value;draw();
  const after=canvas.getBoundingClientRect();
  if(!turn||!before.width||!after.width)return;
  if(value)foldCard(snapshot(),old,after,before,true);
  else foldCard(old,snapshot(),before,after,false);
}
function download(){
  const a=document.createElement('a');a.download=(wedding?'Bihe':item.en)+'-Nimto'+(cover?'-cover':'')+'.png';a.href=canvas.toDataURL('image/png');a.click();
}
async function encode(v){
  const list=fields.map(([k])=>v[k]);
  const bytes=new TextEncoder().encode(JSON.stringify(wedding?list:{kind,list}));
  const compressed=typeof CompressionStream!=='undefined';
  const payload=compressed?new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()):bytes;
  return (compressed?'z':'u')+btoa(String.fromCharCode(...payload)).replaceAll('/','_').replaceAll('+','-').replaceAll('=','');
}
async function decode(code){
  if(code.length>14000||!/^([zu])[\w-]+$/.test(code))throw Error();
  let bytes=Uint8Array.from(atob(code.slice(1).replaceAll('_','/').replaceAll('-','+')),c=>c.charCodeAt(0));
  if(code[0]==='z'){
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const data=[];
    while(true){
      const {done,value}=await reader.read();if(done)break;
      if(data.length+value.length>10000){await reader.cancel();throw Error()}
      data.push(...value);
    }
    bytes=new Uint8Array(data);
  }
  const payload=JSON.parse(new TextDecoder().decode(bytes));
  const list=wedding?payload:payload?.kind===kind?payload.list:null;
  if(!Array.isArray(list)||list.length!==fields.length)throw Error();
  return Object.fromEntries(fields.map(([k,,,,max,required],i)=>{
    const s=list[i];if(typeof s!=='string'||(required&&!s.trim())||(k==='side'?!sides.includes(s):s.length>max))throw Error();
    return [k,clean(s)];
  }));
}
async function share(e){
  e.preventDefault();update();
  if(!form.reportValidity())return;
  const v=values;
  const base='https://prabinkandel.github.io/wishfully/bihe.html'+(wedding?'':'?event='+kind);
  const url=base+'#nimto='+await encode(v);
  const title=wedding?v.groom+' र '+v.bride+'को शुभ विवाह':item.ne+' · '+v.person;
  const message=['🙏 सादर निमन्त्रणा',v.guest,title,v.extra,v.note,v.date+' · '+v.time,v.place,v.meal,v.feast&&'प्रीतिभोज : '+v.feast,'निमन्त्रक : '+v.hosts,'\nनिम्तो हेर्नुहोस् 👇',url].filter(Boolean).join('\n');
  $('#sharing textarea').value=message;
  $('#wa').href='https://wa.me/?text='+encodeURIComponent(message);
  $('#copy').textContent='Copy message & link';
  $('#copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(message);$('#copy').textContent='Copied ✓'}
    catch{$('#sharing textarea').select();$('#copy').textContent='Copy the selected message'}
  };
  $('#native').hidden=!navigator.share;
  $('#native').onclick=async()=>{try{await navigator.share({title:item.ne,text:message})}catch(err){if(err.name!=='AbortError')$('#copy').click()}};
  form.hidden=true;$('#sharing').hidden=false;document.body.classList.add('viewer');switchPage(true);
  $('#sharing').scrollIntoView({block:'nearest'});
}
function mode(editing){
  document.body.classList.toggle('editing',editing);
  $('#editMode').setAttribute('aria-pressed',String(editing));
  $('#previewMode').setAttribute('aria-pressed',String(!editing));
  if(matchMedia('(max-width:790px)').matches)window.scrollTo(0,0);
}
function saveDraft(){
  edited=true;update();
  try{
    sessionStorage.setItem(draftKey,JSON.stringify(values));
    $('#draftStatus').textContent='Draft saved in this tab';
  }catch{$('#draftStatus').textContent='Draft storage unavailable.'}
}
async function start(){
  document.title=item.label+' · '+item.en+' — Wishfully';
  document.body.style.setProperty('--accent',item.color);
  $('.eyebrow').textContent='✦　'+item.en.toUpperCase()+'　✦';
  $('h1').textContent=item.label;
  $('.intro p').textContent='Personalize your invitation and share it with your guests.';
  $('form h2').textContent=item.en+' details';
  setup();
  $('#previewMode').onclick=()=>mode(false);
  $('#editMode').onclick=()=>mode(true);
  form.oninput=saveDraft;
  form.onsubmit=submitEditor;
  $('#sample').onclick=()=>{edited=false;fill(sample);try{sessionStorage.removeItem(draftKey)}catch{}$('#draftStatus').textContent=''};
  $('#clear').onclick=()=>{fill({});saveDraft();setStep(0,false);form.elements.guest.focus()};
  const hash=location.hash;
  if(requested&&!Object.hasOwn(occasions,requested)){
    $('main').innerHTML='<section class="intro"><h2>Invitation unavailable</h2><a href="invitations.html">Browse invitations →</a></section>';
    return;
  }
  if(hash.startsWith('#nimto=')){
    try{values=await decode(hash.slice(7))}
    catch{$('main').innerHTML='<section class="intro"><h2>अधुरो निम्तो</h2><p>Please request the complete invitation link or open it in a current browser.</p></section>';return}
    guest=cover=true;form.hidden=true;document.body.classList.add('viewer','guest');
    $('#home').textContent='Create your own';
  }else{
    try{
      const saved=JSON.parse(sessionStorage.getItem(draftKey));
      if(saved){edited=true;fill(saved);$('#draftStatus').textContent='Draft restored in this tab'}
    }catch{}
  }
  await Promise.all([...Object.values(images).map(im=>im.decode()),...['Nepali','BodyNepali','Fraunces','DM'].map(f=>document.fonts.load('600 32px '+f))]);
  ready=true;draw();
  $('#outside').onclick=$('#returnCover').onclick=()=>{switchPage(true,true);if(guest)window.scrollTo(0,0)};
  $('#inside').onclick=$('#open').onclick=()=>switchPage(false,true);
  const enlarged=$('#enlarged');
  $('#zoom').onclick=()=>{
    const image=$('#enlarged img');
    image.src=canvas.toDataURL();
    enlarged.showModal();
    const viewport=$('.zoomWindow');
    viewport.scrollTo((viewport.scrollWidth-viewport.clientWidth)/2,0);
  };
  $('#shrink').onclick=()=>enlarged.close();
  canvas.onclick=()=>cover?switchPage(false,true):$('#zoom').click();
  $('#print').onclick=()=>window.print();
  $('#save').onclick=download;
  $('button.primary').disabled=false;
  $('#edit').onclick=()=>{form.hidden=false;$('#sharing').hidden=true;document.body.classList.remove('viewer');switchPage(false);mode(true);if(!matchMedia('(max-width:790px)').matches)form.scrollIntoView()};
}
window.addEventListener('hashchange',()=>{if(guest||location.hash.startsWith('#nimto='))location.reload()});
start().catch(()=>{$('#hint').textContent='Unable to load the card. Check your connection and refresh.'});
