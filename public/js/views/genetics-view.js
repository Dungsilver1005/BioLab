import { toolBench,bindToolBench,renderFeedback } from './workbench.js';

const chromosomeColors=['#c87873','#5f96ae','#c87873','#5f96ae'];
function chromosome(x,y,n,double) {
  const color=chromosomeColors[n-1];
  return `<g stroke="${color}" stroke-width="7" stroke-linecap="round"><path d="M${x-7} ${y-16}l14 32"/>${double ? `<path d="M${x+7} ${y-16}l-14 32"/>` : ''}</g><text x="${x+10}" y="${y+26}" font-size="12" fill="#385d51">${n}</text>`;
}
export function mitosisArt(d) {
  let shapes='';
  if (d.daughter_cells===2) shapes='<ellipse cx="90" cy="145" rx="73" ry="108" fill="#eff0dc" stroke="#608878" stroke-width="3"/><ellipse cx="270" cy="145" rx="73" ry="108" fill="#eff0dc" stroke="#608878" stroke-width="3"/>';
  else shapes='<ellipse cx="180" cy="145" rx="164" ry="109" fill="#eff0dc" stroke="#608878" stroke-width="3"/>';
  if (d.separated) {
    for (const cx of [90,270]) for (let n=1;n<=4;n++) shapes+=chromosome(cx+(n%2? -20:20),100+Math.floor((n-1)/2)*70,n,false);
  } else {
    if (d.spindle) for (let n=1;n<=4;n++) shapes+=`<path d="M30 145L180 ${65+n*30} 330 145" fill="none" stroke="#c9bb7a" stroke-width="1.5"/>`;
    for (let n=1;n<=4;n++) shapes+=chromosome(d.aligned.includes(n)?180:70+(n%2)*195,d.aligned.includes(n)?55+n*35:100+Math.floor((n-1)/2)*85,n,d.duplicated);
  }
  return `<svg viewBox="0 0 360 290" role="img" aria-label="Sơ đồ nhiễm sắc thể trong nguyên phân">${shapes}</svg>`;
}

export function mountMitosis(container,{dispatch}) {
  const lifecycle=new AbortController();
  container.classList.add('sim-workbench');
  container.innerHTML=`<p class="eyebrow">TỪ MỘT TẾ BÀO ĐẾN HAI TẾ BÀO</p><button class="button" data-action="duplicate">Nhân đôi trước nguyên phân</button>${toolBench([...[1,2,3,4].map((n)=>[`chromosome_${n}`,`NST kép ${n}`]),['spindle','Thoi phân bào']], [['equator','Mặt phẳng xích đạo'],['cell','Tế bào']])}<div class="mitosis-field"></div><p class="mitosis-caption" aria-live="polite"></p><div class="sim-controls"><button data-action="separate">Phân li chromatid</button><button data-action="divide" class="button-primary">Chia tế bào</button></div><p class="sim-feedback" role="status" aria-live="polite"></p><p class="small">Sơ đồ minh họa tế bào động vật 2n=4, không phải bộ NST người. DNA nhân đôi ở kì trung gian trước nguyên phân. Thứ tự xếp NST/gắn thoi tùy chọn; các chromatid chị em phân li trước khi tế bào chia.</p>`;
  bindToolBench(container,dispatch,lifecycle.signal);
  container.addEventListener('click',(event)=>{const b=event.target.closest('[data-action]');if(b&&!b.disabled)dispatch({type:b.dataset.action,params:{}});},{signal:lifecycle.signal});
  return {render(snapshot) {
    const d=snapshot.state.data;
    container.querySelector('.mitosis-field').innerHTML=mitosisArt(d);
    container.querySelector('.mitosis-caption').textContent=d.daughter_cells===2?'Hai tế bào con, mỗi tế bào có 4 NST đơn (2n=4), giữ bộ NST của tế bào mẹ ban đầu.':d.separated?'Các chromatid chị em đã phân li: mỗi cực có 4 NST đơn.':d.duplicated?`4 NST kép · ${d.aligned.length}/4 đã xếp lên xích đạo · ${d.spindle?'đã gắn thoi':'chưa gắn thoi'}`:'Tế bào mẹ ban đầu: 4 NST đơn. Cần nhân đôi DNA trước nguyên phân.';
    renderFeedback(container,snapshot);
  },destroy(){lifecycle.abort();container.classList.remove('sim-workbench');container.replaceChildren();}};
}

export function dnaArt(d) {
  const colors={A:'#e0a785',T:'#b8cf85',G:'#90b7ce',C:'#bd9cc5'};
  return `<svg viewBox="0 0 320 340" role="img" aria-label="Hai mạch DNA bổ sung ngược chiều"><text x="50" y="22" fill="#365d51">5′</text><text x="250" y="22" fill="#365d51">3′</text><path d="M65 35v270m190-270v270" fill="none" stroke="#668c80" stroke-width="5"/>${d.template.map((base,i)=>{const y=50+i*45;const other=d.pairs[i];const bonds=['G','C'].includes(base)?3:2;const lines=bonds===3?`M138 ${y-5}h42m-42 5h42m-42 5h42`:`M138 ${y-3}h42m-42 6h42`;return `<g data-bonds="${other?bonds:0}"><circle cx="65" cy="${y}" r="7" fill="#668c80"/><rect x="80" y="${y-13}" width="58" height="26" rx="5" fill="${colors[base]}"/><text x="102" y="${y+5}" fill="#263e3a">${base}</text><path d="${lines}" stroke="${other?'#8e9c92':'#d2d9d0'}" stroke-width="2" stroke-dasharray="3 3"/><rect x="180" y="${y-13}" width="58" height="26" rx="5" fill="${other?colors[other]:'#f1f1e7'}" stroke="#9ba99c"/><text x="203" y="${y+5}" fill="#263e3a">${other||'?'}</text><circle cx="255" cy="${y}" r="7" fill="#668c80"/></g>`;}).join('')}<text x="50" y="332" fill="#365d51">3′</text><text x="250" y="332" fill="#365d51">5′</text></svg>`;
}

export function mountDna(container,{dispatch}) {
  const lifecycle=new AbortController();
  container.classList.add('sim-workbench','dna-workbench');
  container.innerHTML=`<p class="eyebrow">XÂY MẠCH DNA BỔ SUNG</p><p>Mạch mẫu: <strong>5′–A T G C C A–3′</strong><br>Mạch đối diện: <strong>3′→5′</strong>. Chọn nucleotide rồi chọn vị trí cần ghép.</p>${toolBench([['A','A · Adenine'],['T','T · Thymine'],['G','G · Guanine'],['C','C · Cytosine']], [1,2,3,4,5,6].map((n)=>[`position_${n}`,`Vị trí ${n}`]))}<p class="dna-caption" aria-live="polite"></p><button class="button button-primary" data-finish>Hoàn thành DNA</button><p class="sim-feedback" role="status" aria-live="polite"></p><p class="small">Mỗi base A ghép T, G ghép C. Hai mạch ngược chiều. Hình thang phẳng 6 cặp là mô hình minh họa; không phải trình tự gene thật và không mô tả đầy đủ xoắn kép hoặc enzyme tái bản.</p>`;
  bindToolBench(container,dispatch,lifecycle.signal);
  const drawing=container.ownerDocument.createElement('div');
  drawing.className='dna-field specimen-field';
  container.querySelector('.dna-caption').before(drawing);
  container.addEventListener('click',(event)=>{const b=event.target.closest('[data-finish]');if(b&&!b.disabled)dispatch({type:'finish',params:{}});},{signal:lifecycle.signal});
  return {render(snapshot){
    const d=snapshot.state.data;
    drawing.innerHTML=dnaArt(d);
    container.querySelectorAll('[data-target]').forEach((b,i)=>{b.innerHTML=`<span>Vị trí ${i+1}</span><strong class="base-pair"><span>${d.template[i]}</span><span aria-hidden="true">⇄</span><span>${d.pairs[i]||'?'}</span></strong>`;b.setAttribute('aria-label',`Vị trí ${i+1}: ${d.template[i]} ghép ${d.pairs[i]||'chưa có'}`);});
    container.querySelector('.dna-caption').textContent=`Đã ghép ${d.pairs.filter(Boolean).length}/6 cặp · Mạch bổ sung 3′–${d.pairs.map((b)=>b||'?').join(' ')}–5′`;
    renderFeedback(container,snapshot);
  },destroy(){lifecycle.abort();container.classList.remove('sim-workbench','dna-workbench');container.replaceChildren();}};
}
