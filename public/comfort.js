/* MAISON 3.7 – lépéses összeállítás, szerkeszthető kosár és érthető döntések. */
let comfortStep=0,comfortPrefix=null,cartEditId=null,comfortCartCache=[],comfortAlternativeRequest=0;
let comfortExtraFilters={vendegek:1,medence:false,terasz:false,garazs:false};
const comfortAmenities={medence:'Medence',terasz:'Terasz',garazs:'Garázs'};
const comfortTitles=['Mikor és kikkel?','Hol és mivel?','A személyes stílusotok','Utolsó részletek'];
const comfortT=s=>window.maisonT?window.maisonT(s):s;
function comfortSkeletons(){return '<div class="comfort-skeleton-grid" role="status" aria-label="Kínálat betöltése">'+Array.from({length:3},()=>'<div class="comfort-skeleton" aria-hidden="true"><div></div><i></i><i></i></div>').join('')+'</div>';}
function comfortEditLink(item){
 const selection=item.valasztas||{},p=PACKAGES.find(p=>p.dbId===Number(selection.csomag_id));
 return p?'csomag.html?id='+encodeURIComponent(p.id)+'&kosar='+item.id:'osszeallito.html?kosar='+item.id;
}
function comfortSelection(){
 const p=comfortPrefix;if(!p)return null;
 const pkg=PACKAGES.find(x=>x.id===new URLSearchParams(location.search).get('id'));
 const selection=selectionBody(p==='custom',pkg);
 if(p==='detail')Object.assign(selection,{ingatlan_id:pkg.itemIds.stay,auto_id:pkg.itemIds.car,ruha_id:pkg.itemIds.style,ekszer_id:pkg.itemIds.jewel});
 return selection;
}
function comfortFieldError(el){
 let message='';
 if(!el.validity.valid){
  if(el.validity.valueMissing)message='Ezt a mezőt töltsd ki.';
  else if(el.validity.rangeOverflow)message='A megengedett legnagyobb érték: '+el.max+'.';
  else if(el.validity.rangeUnderflow)message='A megengedett legkisebb érték: '+el.min+'.';
  else if(el.validity.typeMismatch)message='Ellenőrizd a megadott formátumot.';
  else message='Ellenőrizd a mező értékét.';
 }
 const label=el.closest('label');if(!label)return;
 let error=label.querySelector('.comfort-field-error');
 if(!error){error=document.createElement('span');error.className='comfort-field-error';error.id='field-error-'+(el.id||crypto.randomUUID());error.setAttribute('aria-live','polite');label.append(error);}
 error.textContent=comfortT(message);error.hidden=!message;
 const described=(el.getAttribute('aria-describedby')||'').split(' ').filter(x=>x&&x!==error.id);
 if(message)described.push(error.id);if(described.length)el.setAttribute('aria-describedby',described.join(' '));else el.removeAttribute('aria-describedby');
 el.setAttribute('aria-invalid',String(!!message));el.dataset.comfortTouched='true';
}
function comfortRevealField(el){
 const stage=el.closest('[data-comfort-stage]');if(stage)showComfortStep(Number(stage.dataset.comfortStage),false);
 for(let parent=el.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
 el.focus();
}
function comfortValidate(fields){
 const invalid=fields.filter(el=>!el.disabled&&!el.validity.valid);
 fields.forEach(comfortFieldError);
 if(invalid.length){comfortRevealField(invalid[0]);return false;}return true;
}
function validateComfortBooking(prefix){
 const fields=['date','days','departure','guests','flight'].map(k=>document.getElementById(prefix+'-'+k));
 fields.push(...document.querySelectorAll(`#${prefix}-people select`));
 if(prefix==='custom')for(const key of ['stay','car','style','jewel'])fields.push(document.querySelector(`.option input[name="${key}"]:checked`)||document.querySelector(`.option input[name="${key}"]`));
 return comfortValidate(fields.filter(Boolean));
}
function enhanceGuests(prefix){
 const host=document.getElementById(prefix+'-people');if(!host)return;
 [...host.querySelectorAll('[data-guest-gender]')].forEach((gender,i)=>{
  let guest=gender.closest('.comfort-guest');
  if(!guest){
   const label=gender.closest('label'),wardrobe=label.nextElementSibling;
   guest=document.createElement('details');guest.className='comfort-guest';guest.open=i===0;guest.dataset.guestIndex=i;
   const summary=document.createElement('summary');guest.append(summary);label.before(guest);guest.append(label);if(wardrobe?.classList.contains('guest-wardrobe'))guest.append(wardrobe);
   if(i){const copy=document.createElement('button');copy.type='button';copy.className='text-button comfort-copy';copy.dataset.copyGuest=i;copy.textContent='Az előző vendég választásainak másolása';guest.append(copy);}
  }
  const size=guest.querySelector('[data-guest-size]')?.value||'',jewel=CUSTOM.jewel.find(x=>x.id===Number(guest.querySelector('[data-guest-jewel]')?.value));
  const ready=!!gender.value&&!!guest.querySelector('[data-guest-clothes]')?.value&&!!guest.querySelector('[data-guest-jewel]')?.value;guest.classList.toggle('guest-incomplete',!ready);
  guest.querySelectorAll('select').forEach(el=>el.required=true);
  guest.querySelector('summary').innerHTML=`<strong>${i+1}. <span>vendég</span></strong><span>${ready?comfortT(gender.value==='no'?'Nő':'Férfi')+' · '+escapeHtml(size)+' · '+(jewel?.name||''):comfortT(gender.value?'Válassz megfelelő ruhát és ékszert':'Még hiányzik a nem kiválasztása')}</span><span class="guest-state">${ready?'✓':comfortT('Hiányos')}</span>`;
 });
}
function comfortAttachWizard(prefix){
 const panel=document.querySelector('.booking-panel:has(#'+prefix+'-date)');if(!panel)return;
 comfortPrefix=prefix;comfortStep=0;
 const customMode=prefix==='custom',layout=document.querySelector(customMode?'.custom-layout':'.detail-layout');
 let shell=layout;
 if(!customMode){shell=document.createElement('section');shell.className='container comfort-layout';layout.before(shell);shell.append(panel);layout.classList.add('comfort-detail-info');}
 shell.classList.add('comfort-layout');
 const flow=document.createElement('div');flow.className='comfort-flow';
 flow.innerHTML=`<nav class="comfort-progress" aria-label="Az összeállítás lépései">${comfortTitles.map((t,i)=>`<button type="button" data-comfort-step="${i}"><span>${i+1}</span><strong>${t}</strong></button>`).join('')}</nav><p class="comfort-step-count" role="status" aria-live="polite"></p>${comfortTitles.map((t,i)=>`<section class="comfort-stage" data-comfort-stage="${i}" aria-labelledby="comfort-title-${i}"><span class="eyebrow">A SAJÁT RITMUSOTOKBAN</span><h2 id="comfort-title-${i}" tabindex="-1">${t}</h2><div class="comfort-stage-body"></div></section>`).join('')}<div class="comfort-step-actions"><button class="btn btn-outline" type="button" id="comfort-back">Vissza</button><button class="btn btn-gold" type="button" id="comfort-next">Tovább</button></div>`;
 shell.prepend(flow);
 const bodies=[...flow.querySelectorAll('.comfort-stage-body')];
 const move=(selector,stage)=>{const el=panel.querySelector(selector);if(el)bodies[stage].append(el.closest('label')||el);};
 move('#'+prefix+'-date',0);move('#'+prefix+'-days',0);
 const options=panel.querySelector('.booking-options');
 ['departure','guests'].forEach(k=>move('#'+prefix+'-'+k,0));
 const guests=options?.querySelector('.guest-details');if(guests)bodies[2].append(guests);
 ['travel','flight'].forEach(k=>move('#'+prefix+'-'+k,3));
 const travelNote=options?.querySelector('.fine-print');if(travelNote)bodies[3].append(travelNote);options?.remove();
 const calendar=panel.querySelector('.availability-calendar');if(calendar)bodies[0].append(calendar);
 if(customMode){
  const old=layout.querySelector(':scope > div:not(.comfort-flow)');
  old?.querySelectorAll('.config-group').forEach(group=>{const key=group.querySelector('.option input')?.name;bodies[['stay','car'].includes(key)?1:2].append(group);group.querySelectorAll('.option input').forEach(el=>el.required=true)});old?.remove();
 }else{
  const s=comfortSelection();bodies[1].innerHTML='<p>A válogatott csomag apartmanja és autója.</p><div class="comfort-fixed-items">'+[['stay',s.ingatlan_id],['car',s.auto_id]].map(([key,id])=>{const item=CUSTOM[key].find(x=>x.id===id);return `<article><img src="${item.image}" alt="${item.name}" loading="lazy"><h3>${item.name}</h3></article>`}).join('')+'</div><p class="fine-print">Másik apartmant vagy autót a személyre szabott összeállítóban választhatsz, 10% személyre szabási díjjal.</p><button class="btn btn-outline" type="button" id="comfort-customize">Tételeket cserélek, a részleteket megtartom</button>';
 }
 const alt=document.createElement('section');alt.className='comfort-alternatives';alt.innerHTML='<button class="btn btn-outline" type="button" id="comfort-find-alternatives">Szabad időpontok és hasonló tételek keresése</button><div id="comfort-alternatives-results" aria-live="polite"></div>';bodies[1].append(alt);
 const finish=document.createElement('div');finish.className='comfort-final-review';finish.id='comfort-final-review';bodies[3].prepend(finish);
 const guestNote=document.createElement('p');guestNote.className='fine-print';guestNote.textContent='Nyisd meg a vendégkártyát a ruházat, a méret és az ékszer módosításához.';bodies[2].prepend(guestNote);
 const buttons=[...panel.querySelectorAll('[data-cart],#custom-cart,[data-book],#custom-book,.reset-config,.save-journey')];
 buttons.forEach(el=>{el.dataset.comfortFinal='true'});
 const price=document.createElement('section');price.id='comfort-price';price.className='comfort-price';price.setAttribute('aria-label','Részletes árösszesítő');panel.prepend(price);
 panel.querySelector('#config-summary')?.classList.add('comfort-old-summary');
 panel.querySelector('#config-price')?.classList.add('comfort-old-summary');
 const oldTotal=panel.querySelector('#detail-total')?.closest('.price-line');if(oldTotal)oldTotal.classList.add('comfort-old-summary');
 panel.querySelectorAll(':scope > h2,:scope > h3,:scope > .eyebrow').forEach(el=>el.classList.add('comfort-old-summary'));
 const note=panel.querySelector('#'+prefix+'-wardrobe-price');if(note)note.classList.add('comfort-old-summary');
 showComfortStep(0,false);enhanceGuests(prefix);refreshComfortPrice();
}
function showComfortStep(step,focus=true){
 const flow=document.querySelector('.comfort-flow');if(!flow)return;
 comfortStep=Math.max(0,Math.min(3,step));
 flow.querySelectorAll('[data-comfort-stage]').forEach((el,i)=>el.hidden=i!==comfortStep);
 flow.querySelectorAll('[data-comfort-step]').forEach((b,i)=>{b.setAttribute('aria-current',i===comfortStep?'step':'false');b.classList.toggle('is-current',i===comfortStep);b.classList.toggle('is-complete',i<comfortStep)});
 flow.querySelector('.comfort-step-count').textContent=(comfortStep+1)+' / 4 · '+comfortT(comfortTitles[comfortStep]);
 document.getElementById('comfort-back').hidden=comfortStep===0;document.getElementById('comfort-next').hidden=comfortStep===3;
 document.querySelectorAll('[data-comfort-final]').forEach(el=>el.hidden=comfortStep!==3);
 if(focus)flow.querySelector('#comfort-title-'+comfortStep).focus();
 refreshComfortPrice();
}
function comfortCanAdvance(){
 const fields=[...document.querySelectorAll(`[data-comfort-stage="${comfortStep}"] input,[data-comfort-stage="${comfortStep}"] select`)];
 if(comfortStep===1)fields.push(document.getElementById(comfortPrefix+'-guests'));
 return comfortValidate(fields);
}
function refreshComfortPrice(){
 const host=document.getElementById('comfort-price'),prefix=comfortPrefix;if(!host||!document.getElementById(prefix+'-date'))return;
 const selection=comfortSelection();if(!selection)return;
 const ids={stay:selection.ingatlan_id,car:selection.auto_id,style:selection.ruha_id,jewel:selection.ekszer_id};
 const item=key=>CUSTOM[key].find(x=>x.id===Number(ids[key]));
 const nights=Number(document.getElementById(prefix+'-days').value)||1,people=selectedWardrobes(prefix);
 const wardrobe=people.length?people.reduce((s,w)=>s+(CUSTOM.style.find(x=>x.id===w.ruha_id)?.price||0)+(CUSTOM.jewel.find(x=>x.id===w.ekszer_id)?.price||0),0):(item('style').price+item('jewel').price);
 const assets=item('stay').price+item('car').price;
 const pkg=PACKAGES.find(p=>p.id===new URLSearchParams(location.search).get('id'));
 const correction=prefix==='detail'?pkg.price-assets-item('style').price-item('jewel').price:0;
 const base=assets+wardrobe+correction,fee=prefix==='custom'?Math.round(base*.1):0,travel=selectedTravelFee(prefix),total=(base+fee)*nights+travel;
 const complete=people.length===Number(selection.vendegszam)&&people.every(w=>w.ruha_id>0&&w.ekszer_id>0)&&selection.vendegek.every(g=>['no','ferfi'].includes(g));
 const line=(label,n)=>`<div class="price-line"><span>${label}</span><span>${money(n)}</span></div>`;
 host.innerHTML=`<span class="eyebrow">MINDEN RÉSZLET SZÁMÍT</span><h2>Az élmény <em>ára.</em></h2><div class="comfort-price-nights">${nights} <span>éjszaka</span> · ${selection.vendegszam} <span>vendég</span></div>${line('Apartman / éj',item('stay').price)}${line('Autó / éj',item('car').price)}${people.map((w,i)=>line(`${i+1}. <span>vendég ruházata és ékszere / éj</span>`,(CUSTOM.style.find(x=>x.id===w.ruha_id)?.price||0)+(CUSTOM.jewel.find(x=>x.id===w.ekszer_id)?.price||0))).join('')}${correction?line('Csomagár korrekciója / éj',correction):''}${line('Személyre szabás / éj',fee)}${line('Egyszeri reptéri szolgáltatás',travel)}<div class="price-line total"><span>Teljes időszak</span><strong>${complete?money(total):'—'}</strong></div>${!complete?'<p class="fine-print" role="status">A pontos árhoz minden vendégnek válassz nemet, ruházatot és ékszert.</p>':''}<p class="fine-print">Tájékoztató összeg. Mentéskor az aktuális árat és elérhetőséget a szerver is ellenőrzi.</p>`;
 document.querySelectorAll('.option-with-gallery').forEach(box=>{
  const radio=box.querySelector('input'),key=radio?.name;if(!key)return;
  const candidate=CUSTOM[key][Number(radio.value)],first=people[0];
  const previous=key==='style'&&first?CUSTOM.style.find(x=>x.id===first.ruha_id):key==='jewel'&&first?CUSTOM.jewel.find(x=>x.id===first.ekszer_id):CUSTOM[key][config[key]];
  const difference=candidate.price-(previous?.price||0),nextBase=base+difference;
  const delta=difference+(prefix==='custom'?Math.round(nextBase*.1)-fee:0);
  let badge=box.querySelector('.comfort-price-delta');if(!badge){badge=document.createElement('span');badge.className='comfort-price-delta';box.querySelector('.option div').append(badge)}
  badge.textContent=delta===0?comfortT('Jelenlegi árhoz képest változatlan'):(delta>0?'+':'−')+money(Math.abs(delta))+comfortT(' / éj a teljes napi díjban');
 });
 const mobile=document.getElementById('mobile-journey-total');if(mobile&&!complete)mobile.textContent='—';
 const review=document.getElementById('comfort-final-review');if(review)review.innerHTML=`<h3>A választásotok egy helyen</h3><p>${escapeHtml(selection.erkezes)} – ${escapeHtml(plusDays(selection.erkezes,nights))}</p><p>${['stay','car'].map(k=>item(k).name).join(' · ')}</p>${wardrobeSummary({vendeg_ruhazat:people.map(w=>({...w,ruha_nev:CUSTOM.style.find(x=>x.id===w.ruha_id)?.name||'Választásra vár',ekszer_nev:CUSTOM.jewel.find(x=>x.id===w.ekszer_id)?.name||'Választásra vár'}))})}<p class="fine-print">A jobb oldali árösszesítő minden vendég választását tartalmazza.</p>`;
}
function comfortRestoreSelection(selection){
 const prefix=comfortPrefix;if(!prefix)return;
 let missing=false;
 if(prefix==='custom')for(const [key,column] of [['stay','ingatlan_id'],['car','auto_id'],['style','ruha_id'],['jewel','ekszer_id']]){
  const index=CUSTOM[key].findIndex(x=>x.id===Number(selection[column]));if(index<0){missing=true;document.querySelectorAll(`.option input[name="${key}"]`).forEach(el=>el.checked=false);continue;}config[key]=index;document.querySelector(`.option input[name="${key}"][value="${index}"]`).checked=true;
 }
 document.getElementById(prefix+'-date').value=selection.erkezes;
 const days=document.getElementById(prefix+'-days');if(days.tagName==='SELECT'&&![...days.options].some(o=>Number(o.value)===Number(selection.ejszakak)))days.add(new Option(selection.ejszakak+' éjszaka',selection.ejszakak));days.value=selection.ejszakak;
 if(prefix==='custom')config.days=Number(selection.ejszakak);
 const guests=document.getElementById(prefix+'-guests');if(prefix==='custom')guests.max=CUSTOM.stay[config.stay].capacity;guests.value=selection.vendegszam;
 const host=document.getElementById(prefix+'-people');renderPeople(prefix);
 host.querySelectorAll('[data-guest-gender]').forEach((el,i)=>el.value=selection.vendegek?.[i]||'');host._wardrobes=selection.vendeg_ruhazat||[];renderWardrobes(prefix);
 host.querySelectorAll('.guest-wardrobe').forEach((box,i)=>{
  const w=selection.vendeg_ruhazat?.[i];if(!w)return;
  for(const [key,column,attr]of [['style','ruha_id','clothes'],['jewel','ekszer_id','jewel']])if(!CUSTOM[key].some(x=>x.id===Number(w[column]))){box.querySelector('[data-guest-'+attr+']').value='';missing=true;}
 });
 document.getElementById(prefix+'-travel').value=selection.utazas||'nincs';document.getElementById(prefix+'-flight').value=selection.jarat||'';document.getElementById(prefix+'-flight-wrap').hidden=!selection.utazas||selection.utazas==='nincs';
 syncDeparture(prefix);if(prefix==='custom')updateConfig();refreshJourneyPrice(prefix);enhanceGuests(prefix);
 const month=document.querySelector('#'+prefix+'-calendar [data-calendar-month]');if(month){month.value=selection.erkezes.slice(0,7);loadAvailability(prefix)}
 if(prefix==='custom'){syncGuestBase(prefix);filterWardrobe('style');filterWardrobe('jewel');}
 if(missing)toast('Egy korábbi tétel már nem elérhető. Válassz helyette új tételt az összeállítóban.');
}
async function showComfortAlternatives(){
 const host=document.getElementById('comfort-alternatives-results');if(!host)return;
 showComfortStep(1);const selection=comfortSelection();
 if(!comfortValidate(['date','days','departure','guests'].map(k=>document.getElementById(comfortPrefix+'-'+k))))return;
 const request=++comfortAlternativeRequest;host.innerHTML='<p role="status">Szabad lehetőségeket keresünk…</p>';
 const r=await apiCall('/api/alternativak',jsonRequest('POST',selection));if(request!==comfortAlternativeRequest)return;
 if(!r.ok){host.innerHTML='<p role="alert">'+escapeHtml(r.json.error)+'</p>';return;}
 const data=r.json.data;
 host.innerHTML=`<p class="fine-print">${data.szabad.ingatlan&&data.szabad.auto?'A jelenlegi apartman és autó ebben az időszakban szabad.':'A jelenlegi választásban foglalt vagy túl kis férőhelyű tétel van.'}</p><h3>Másik közös időpont</h3><div class="comfort-alternative-dates">${data.idopontok.length?data.idopontok.map(d=>`<button type="button" class="btn btn-outline" data-alternative-date="${d.erkezes}">${d.erkezes} – ${d.tavozas}</button>`).join(''):'<p>A következő 30 napban nincs közös szabad időpont.</p>'}</div><p class="fine-print">A vendégadatok, az éjszakák és a ruházat megmaradnak. A lehetőségeket a szerver a mentéskor újra ellenőrzi.</p>${comfortPrefix==='detail'?'<p class="fine-print">Tételcseréhez személyre szabott összeállításra váltasz; annak díja 10%.</p>':''}${[['ingatlanok','stay','Hasonló apartmanok'],['autok','car','Hasonló autók']].map(([table,key,title])=>`<h3>${title}</h3><div class="comfort-alternative-items">${data[table].length?data[table].map(o=>{const item=CUSTOM[key].find(x=>x.id===o.id);return `<button type="button" class="comfort-alternative" data-alternative-type="${key}" data-alternative-id="${o.id}"><img src="${item?.image||''}" alt=""><span>${escapeHtml(o.nev)}<small>${money(o.ar)} / <span>éj</span></small></span><span>Választom</span></button>`}).join(''):'<p>Most nincs másik elérhető tétel.</p>'}</div>`).join('')}<p class="fine-print">A hasonló tételek napi árkülönbség szerint rendezettek. Ha mindkét eredeti tétel foglalt, mindkettőt cseréld.</p>`;
}
function comfortToCustom(selection){
 sessionStorage.setItem('maison-comfort-transfer',JSON.stringify(selection));
 location.href='osszeallito.html'+(cartEditId?'?kosar='+cartEditId:'');
}
function comfortSearchParams(){return {vendegek:String(comfortExtraFilters.vendegek),...Object.fromEntries(Object.keys(comfortAmenities).map(k=>[k,comfortExtraFilters[k]?'1':'0']))};}
function updateFilterChips(){
 const host=document.getElementById('comfort-filter-chips');if(!host)return;
 const chips=[];
 if(filter.tier!=='all')chips.push(['tier',TIERS[filter.tier]?.name||filter.tier]);
 if(filter.location!=='all')chips.push(['location',filter.location]);
 if(comfortExtraFilters.vendegek>1)chips.push(['vendegek',comfortExtraFilters.vendegek+' '+comfortT('vendég')]);
 for(const [key,name]of Object.entries(comfortAmenities))if(comfortExtraFilters[key])chips.push([key,comfortT(name)]);
 if(availableSelection){const f=document.getElementById('availability-filter');chips.push(['dates',f.elements.erkezes.value+' · '+f.elements.ejszakak.value+' '+comfortT('éjszaka')]);}
 host.innerHTML=chips.map(([key,label])=>`<button type="button" data-clear-comfort-filter="${key}" aria-label="${escapeHtml(comfortT('Szűrő törlése')+': '+label)}">${escapeHtml(label)} <span aria-hidden="true">×</span></button>`).join('');
 const visible=[...document.querySelectorAll('#package-results .package-card')].filter(c=>!c.hidden).length;
 const count=document.getElementById('results-count');if(count&&!count.textContent.includes('Keresés')&&!document.querySelector('#package-results [role="alert"]'))count.textContent=visible+' '+comfortT('válogatott élmény');
}
function initComfortFilters(){
 const filters=document.querySelector('.filters');if(!filters)return;
 const extra=document.createElement('div');extra.className='comfort-extra-filters';extra.innerHTML=`<label>Vendégek száma<input type="number" id="comfort-filter-guests" min="1" max="30" value="${comfortExtraFilters.vendegek}" required></label><fieldset><legend>Felszereltség</legend>${Object.entries(comfortAmenities).map(([key,name])=>`<label class="comfort-checkbox"><input type="checkbox" data-comfort-amenity="${key}" ${comfortExtraFilters[key]?'checked':''}><span>${name}</span></label>`).join('')}</fieldset><p class="fine-print">Bemutató felszereltségi adatok; a fotók illusztrációk.</p>`;filters.after(extra);
 const chips=document.createElement('div');chips.id='comfort-filter-chips';chips.className='comfort-filter-chips';chips.setAttribute('aria-label','Aktív szűrők');extra.after(chips);
 updateFilterChips();
}
async function initComfort(){
 comfortPrefix=null;cartEditId=null;
 const prefix=route()==='osszeallito.html'?'custom':route()==='csomag.html'?'detail':null;
 if(route()==='csomagok.html')initComfortFilters();
 if(prefix&&document.getElementById(prefix+'-date')){
  comfortAttachWizard(prefix);
  const id=new URLSearchParams(location.search).get('kosar');
  let transfer=null;try{transfer=JSON.parse(sessionStorage.getItem('maison-comfort-transfer'));sessionStorage.removeItem('maison-comfort-transfer')}catch{}
  if(id){
   const button=document.querySelector('[data-cart],#custom-cart');button.disabled=true;
   if(!currentUser){const note=document.createElement('p');note.setAttribute('role','alert');note.textContent='A kosártétel szerkesztéséhez jelentkezz be.';document.querySelector('.comfort-flow').prepend(note);return;}
   const r=await apiCall('/api/kosar/'+encodeURIComponent(id));
   if(!r.ok){toast(r.json.error);return;}
   const selectedPackage=PACKAGES.find(p=>p.dbId===Number(r.json.data.valasztas.csomag_id));
   if(prefix==='detail'&&selectedPackage?.id!==new URLSearchParams(location.search).get('id')){location.replace(comfortEditLink({id:Number(id),valasztas:r.json.data.valasztas}));return;}
   cartEditId=Number(id);comfortRestoreSelection(transfer||r.json.data.valasztas);button.disabled=false;button.textContent='Kosártétel módosításainak mentése';
   const note=document.createElement('div');note.className='comfort-edit-banner';note.innerHTML='<strong>Meglévő kosártétel szerkesztése</strong><p>A mentés ezt a tételt frissíti, nem hoz létre új csomagot.</p><a href="kosar.html" class="underlined">Mégsem, vissza a kosárhoz</a>';document.querySelector('.comfort-flow').prepend(note);
  }else if(transfer)comfortRestoreSelection(transfer);
  refreshComfortPrice();
 }
}
document.addEventListener('invalid',event=>{const el=event.target;if(!el.closest('label'))return;event.preventDefault();comfortFieldError(el);if(!document.activeElement?.matches('[aria-invalid="true"]'))comfortRevealField(el);},true);
document.addEventListener('input',event=>{if(event.target.dataset.comfortTouched)comfortFieldError(event.target)});
document.addEventListener('change',event=>{
 const el=event.target;
 if(el.matches('.option input'))document.querySelectorAll(`.option input[name="${el.name}"]`).forEach(r=>{if(r.dataset.comfortTouched)comfortFieldError(r)});
 if(el.closest('.comfort-guest')){enhanceGuests(comfortPrefix);refreshComfortPrice();}
 if(el.id==='comfort-filter-guests'||el.hasAttribute('data-comfort-amenity')){
  if(!el.validity.valid){comfortFieldError(el);return;}
  if(el.id==='comfort-filter-guests')comfortExtraFilters.vendegek=Number(el.value);else comfortExtraFilters[el.dataset.comfortAmenity]=el.checked;
  updateResults();
 }
 if(comfortPrefix&&el.closest('.comfort-layout')){refreshComfortPrice();document.getElementById('comfort-alternatives-results')?.replaceChildren();comfortAlternativeRequest++;if(el.dataset.comfortTouched)comfortFieldError(el);}
});
document.addEventListener('click',async event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.id==='comfort-back')showComfortStep(comfortStep-1);
 if(b.id==='comfort-next'&&comfortCanAdvance())showComfortStep(comfortStep+1);
 if(b.hasAttribute('data-comfort-step')){
  const next=Number(b.dataset.comfortStep);
  if(next<=comfortStep)showComfortStep(next);
  else{while(comfortStep<next){if(!comfortCanAdvance())break;showComfortStep(comfortStep+1,false)}document.getElementById('comfort-title-'+comfortStep)?.focus();}
 }
 if(b.hasAttribute('data-copy-guest')){
  const rows=[...document.querySelectorAll('#'+comfortPrefix+'-people .comfort-guest')],index=Number(b.dataset.copyGuest),source=rows[index-1],dest=rows[index];
  const choices=selectedWardrobes(comfortPrefix);dest.querySelector('[data-guest-gender]').value=source.querySelector('[data-guest-gender]').value;choices[index]={...choices[index-1]};
  const host=document.getElementById(comfortPrefix+'-people');host._wardrobes=choices;renderWardrobes(comfortPrefix);dest.open=true;
  dest.querySelectorAll('select').forEach(el=>{if(el.dataset.comfortTouched)comfortFieldError(el)});refreshJourneyPrice(comfortPrefix);toast('Vendégválasztások átmásolva.');
 }
 if(b.id==='comfort-find-alternatives')await showComfortAlternatives();
 if(b.dataset.alternativeDate){document.getElementById(comfortPrefix+'-date').value=b.dataset.alternativeDate;syncDeparture(comfortPrefix);document.getElementById(comfortPrefix+'-date').dispatchEvent(new Event('change',{bubbles:true}));showComfortStep(0);toast('Új időpont kiválasztva. A többi választás megmaradt.');}
 if(b.dataset.alternativeType){
  const key=b.dataset.alternativeType,id=Number(b.dataset.alternativeId);
  if(comfortPrefix==='detail'){const selection=comfortSelection();delete selection.csomag_id;selection[key==='stay'?'ingatlan_id':'auto_id']=id;comfortToCustom(selection);}
  else{const index=CUSTOM[key].findIndex(x=>x.id===id);const radio=document.querySelector(`.option input[name="${key}"][value="${index}"]`);radio.checked=true;radio.dispatchEvent(new Event('change',{bubbles:true}));toast('Tétel lecserélve. A vendégadatok megmaradtak.');}
 }
 if(b.id==='comfort-customize'){const selection=comfortSelection();delete selection.csomag_id;comfortToCustom(selection);}
 if(b.hasAttribute('data-clear-comfort-filter')){
  const key=b.dataset.clearComfortFilter;
  if(key==='tier'){filter.tier='all';document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('selected',x.dataset.filter==='all');x.setAttribute('aria-pressed',String(x.dataset.filter==='all'))});}
  else if(key==='location'){filter.location='all';document.getElementById('location-filter').value='all';}
  else if(key==='vendegek'){comfortExtraFilters.vendegek=1;document.getElementById('comfort-filter-guests').value=1;}
  else if(key==='dates')availableSelection=null;
  else{comfortExtraFilters[key]=false;document.querySelector('[data-comfort-amenity="'+key+'"]').checked=false;}
  updateResults();
 }
 if(b.id==='reset-filters'){comfortExtraFilters={vendegek:1,medence:false,terasz:false,garazs:false};availableSelection=null;}
 if(b.id==='clear-availability')updateFilterChips();
 if(b.id==='open-mobile-summary')document.getElementById('comfort-price')?.scrollIntoView({block:'start',behavior:'smooth'});
});
document.addEventListener('submit',event=>{if(event.target.id==='availability-filter')setTimeout(updateFilterChips,0)});
window.addEventListener('maison-languagechange',()=>{refreshComfortPrice();if(comfortPrefix)enhanceGuests(comfortPrefix);updateFilterChips();});

let comfortLightboxState=null;
function comfortOpenLightbox(urls,title,index=0){
 let dialog=document.getElementById('comfort-lightbox');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='comfort-lightbox';dialog.className='comfort-lightbox';dialog.setAttribute('aria-label','Teljes képernyős galéria');document.body.append(dialog)}
 comfortLightboxState={urls,title,index,returnFocus:document.activeElement};
 dialog.innerHTML='<header><strong id="comfort-lightbox-title"></strong><button class="icon-btn" type="button" data-close-lightbox aria-label="Galéria bezárása">'+icon('close')+'</button></header><div class="comfort-lightbox-stage"><button class="icon-btn" data-lightbox-move="-1" aria-label="Előző kép">‹</button><img id="comfort-lightbox-image" referrerpolicy="no-referrer" alt=""><button class="icon-btn" data-lightbox-move="1" aria-label="Következő kép">›</button></div><footer><p id="comfort-lightbox-count" aria-live="polite"></p><span>Mobilon lapozz oldalra, billentyűzettel használd a nyilakat.</span></footer>';
 dialog.querySelector('#comfort-lightbox-title').textContent=title;comfortMoveLightbox(0);dialog.showModal();dialog.querySelector('[data-close-lightbox]').focus();
 dialog.onclose=()=>comfortLightboxState?.returnFocus?.focus();
 let start=null;
 dialog.querySelector('img').addEventListener('touchstart',e=>{if(e.touches.length===1)start={x:e.touches[0].clientX,y:e.touches[0].clientY};else start=null},{passive:true});
 dialog.querySelector('img').addEventListener('touchend',e=>{if(!start||!e.changedTouches.length)return;const x=e.changedTouches[0].clientX-start.x,y=e.changedTouches[0].clientY-start.y;if(Math.abs(x)>60&&Math.abs(x)>Math.abs(y)*1.5)comfortMoveLightbox(x<0?1:-1);start=null},{passive:true});
}
function comfortMoveLightbox(delta){
 const state=comfortLightboxState;if(!state)return;state.index=(state.index+delta+state.urls.length)%state.urls.length;
 const image=document.getElementById('comfort-lightbox-image');image.src=imageUrl(state.urls[state.index]);image.alt=state.title+' · '+(state.index+1)+'/'+state.urls.length;
 document.getElementById('comfort-lightbox-count').textContent=(state.index+1)+' / '+state.urls.length;
 document.querySelectorAll('[data-lightbox-move]').forEach(b=>b.hidden=state.urls.length<2);
}
document.addEventListener('click',event=>{
 if(event.target.matches('[data-close-lightbox]')||event.target.closest('[data-close-lightbox]'))document.getElementById('comfort-lightbox').close();
 const move=event.target.closest('[data-lightbox-move]');if(move)comfortMoveLightbox(Number(move.dataset.lightboxMove));
 const expand=event.target.closest('[data-expand-gallery]');
 if(expand){const gallery=expand.closest('[data-gallery]'),urls=[...gallery.querySelectorAll('[data-gallery-index]')].map(b=>b.dataset.url);comfortOpenLightbox(urls,gallery.querySelector('.gallery-main').alt,Number(gallery.dataset.index)||0);}
 if(event.target.id==='product-cover'){
  const item=CUSTOM[new URLSearchParams(location.search).get('tipus')]?.find(x=>x.id===Number(new URLSearchParams(location.search).get('id')));if(item)comfortOpenLightbox(item.images,item.name,Math.max(0,item.images.indexOf(event.target.src)));
 }
});
document.addEventListener('keydown',event=>{
 if(!document.getElementById('comfort-lightbox')?.open)return;
 if(event.key==='ArrowRight'||event.key==='ArrowLeft'){event.preventDefault();comfortMoveLightbox(event.key==='ArrowRight'?1:-1);}
});

function syncGuestBase(prefix){
 if(prefix!=='custom')return;const first=selectedWardrobes(prefix)[0];if(!first)return;
 for(const [key,column]of [['style','ruha_id'],['jewel','ekszer_id']]){const index=CUSTOM[key].findIndex(x=>x.id===first[column]);if(index>=0){config[key]=index;document.querySelector(`.option input[name="${key}"][value="${index}"]`).checked=true;}}
 updateConfig();
}
