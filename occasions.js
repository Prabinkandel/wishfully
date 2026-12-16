// Stable IDs and field order are part of the shared-link format.
const occasions={
  wedding:{en:'Wedding',ne:'शुभ विवाह',label:'बिहेको निम्तो',color:'#8d1220',ink:'#581e14'},
  pasni:{en:'Pasni',ne:'शुभ अन्नप्राशन',label:'पास्नी',tile:0,color:'#ab2e43',ink:'#663327',
    person:['शिशुको नाम','Baby’s name','आर्या थापा'],extra:['अन्नप्राशनको साइत','Rice feeding time','दिउँसो १२ बजे'],
    note:'हाम्रो नानीको पास्नीको शुभ अवसरमा यहाँ सपरिवार उपस्थित भई माया र आशीर्वाद प्रदान गरिदिनुहुन हार्दिक अनुरोध गर्दछौँ।'},
  bratabandha:{en:'Bratabandha',ne:'शुभ व्रतबन्ध',label:'व्रतबन्ध',tile:1,color:'#983713',ink:'#642b13',
    person:['बटुकको नाम','Child’s name','आदित्य थापा'],extra:['शुभ साइत','Ceremony time','बिहान १० बजे'],
    note:'हाम्रा सुपुत्रको व्रतबन्धको पावन अवसरमा यहाँ सपरिवार उपस्थित भई बटुकलाई आशीर्वाद प्रदान गरिदिनुहुन सादर अनुरोध गर्दछौँ।'},
  home:{en:'Housewarming',ne:'शुभ गृह प्रवेश',label:'गृह प्रवेश',tile:2,color:'#125844',ink:'#263e30',
    person:['घर वा परिवारको नाम','Home or family name','थापा निवास'],extra:['पूजा','Puja details','वास्तु पूजा · बिहान ९ बजे'],
    note:'हाम्रो नयाँ घरमा पहिलो पाइला राख्ने यस सुखद अवसरमा यहाँ सपरिवार उपस्थित भई हाम्रो खुसीमा सहभागी भइदिनुहुन हार्दिक निमन्त्रणा गर्दछौँ।'},
  birthday:{en:'Birthday',ne:'जन्मदिनको निम्तो',label:'जन्मदिन',tile:3,color:'#5b318b',ink:'#402f58',
    person:['नाम','Birthday person','आरोही थापा'],extra:['उत्सव','Birthday milestone','पाँचौँ जन्मदिन'],
    note:'जन्मदिनको खुसी सँगै बाँडौँ! गीत, खेल र केकसहितको रमाइलो साँझमा यहाँ सपरिवारलाई हार्दिक निमन्त्रणा छ।'}
};
function occasionFields(item){
  const afternoon=item.tile===3;
  return [
    ['निमन्त्रणा',[
      ['guest','आमन्त्रित पाहुना','Guest or family','श्री शर्मा परिवार',60],
      ['person',...item.person,64,true],
      ['extra',...item.extra,90],
      ['note','निमन्त्रणा सन्देश','Invitation wording',item.note,220,true]
    ]],
    ['कार्यक्रम',[
      ['date','मिति','Date · B.S.','२०८३ साल फागुन १२ गते',60,true],
      ['ad','अङ्ग्रेजी मिति','A.D. · optional','24 February 2027',45],
      ['time','समय','Start time',afternoon?'साँझ ५ बजे':item.tile===0?'बिहान ११ बजे':'बिहान ८ बजे',55,true],
      ['place','स्थान','Venue and address',item.tile===2?'थापा निवास, बानेश्वर, काठमाडौं':'ललितपुर, नेपाल',90,true],
      ['meal','भोज','Meal or gathering',afternoon?'केक काट्ने समय · साँझ ६ बजे':'दिवा भोज · दिउँसो १ बजे',100]
    ]],
    ['आयोजक',[
      ['hosts','निमन्त्रक','Invited by','समस्त थापा परिवार',100,true],
      ['contact','सम्पर्क','Phone · optional','',40]
    ]]
  ];
}
function eventRows(v,item){
  const row=(text,size,weight=550,color=item.ink,gap=9,serif=false)=>({text,size,weight,color,gap,serif});
  return [
    row('॥ सादर निमन्त्रणा ॥',30,650,item.color,9,true),
    row(item.ne,62,850,item.color,12,true),
    v.guest&&row(v.guest,32,600),
    row(v.person||'…',48,750,item.color,7,true),
    v.extra&&row(v.extra,32,620),
    row(v.note,32,500,item.ink,16),
    row(v.date+(v.ad?'  ('+v.ad+')':''),33,730,item.color,6),
    row([v.time,v.place].filter(Boolean).join('  •  '),32,620),
    v.meal&&row(v.meal,31),
    v.hosts&&row('निमन्त्रक : '+v.hosts,33,720,item.color,6),
    v.contact&&row('सम्पर्क : '+v.contact,30)
  ].filter(r=>r&&r.text);
}
function paintEvent(ctx,sheet,item,values,cover){
  const {tile,color}=item;
  const x=tile%2*512,y=Math.floor(tile/2)*768;
  if(!cover){
    ctx.drawImage(sheet,x,y,512,768,0,0,1024,1536);
    return;
  }
  ctx.fillStyle=color;ctx.fillRect(0,0,1536,1024);
  ctx.strokeStyle='#ebc789';
  for(const inset of [26,38]){
    ctx.lineWidth=inset===26?5:2;
    ctx.strokeRect(inset,inset,1536-inset*2,1024-inset*2);
  }
  for(const x of [38,1498])for(const y of [38,986]){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(x===38?1:-1,y===38?1:-1);
    ctx.strokeStyle='#f3d49d';ctx.lineWidth=2.5;
    for(let i=0;i<=6;i++){
      ctx.beginPath();ctx.ellipse(85,0,82,13,0,0,Math.PI*2);ctx.stroke();
      ctx.rotate(Math.PI/12);
    }
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();ctx.ellipse(768,270,371,193,0,0,Math.PI*2);ctx.clip();
  ctx.drawImage(sheet,x+25,y+7,462,237,390,76,756,388);
  ctx.restore();ctx.lineWidth=8;ctx.stroke();
  ctx.fillStyle='#ffe1a3';ctx.font='800 108px Nepali';ctx.fillText(item.ne,768,622,1290);
  ctx.font='600 49px Nepali';ctx.fillText('॥ सादर निमन्त्रणा ॥',768,742);
  ctx.fillStyle='#fffae9';ctx.font='650 63px Nepali, Fraunces';ctx.fillText(values.guest||values.person,768,870,1300);
}
