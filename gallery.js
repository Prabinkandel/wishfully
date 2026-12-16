for(const [id,item] of Object.entries(occasions)){
  const card=document.createElement('a');
  card.href=id==='wedding'?'bihe.html':'bihe.html?event='+id;
  card.style.setProperty('--ink',item.color);
  const wedding=id==='wedding';
  const position=wedding?'':(item.tile%2?'100%':'0%')+' '+(item.tile>1?'var(--bottom)':'0%');
  card.className=wedding?'wedding':'occasion';
  card.innerHTML=`<div class="portrait" style="background-position:${position}"></div>
    <div class="caption"><div><h2 lang="ne">${item.label}</h2><span>${item.en}</span></div><span class="arrow">↗</span></div>`;
  document.querySelector('#collection').append(card);
}
