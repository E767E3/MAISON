const orderStates={beerkezett:'Beérkezett',egyeztetes:'Egyeztetés alatt',jovahagyva:'Jóváhagyva',lemondva:'Lemondva'};
const wardrobeSizes=['XS','S','M','L','XL','XXL'];
const journeyJson=value=>typeof value==='string'?JSON.parse(value):value;
let availableSelection=null;
function applyAvailabilityFilters(){
 if(!availableSelection){if(typeof updateFilterChips==='function')updateFilterChips();return;}
 let count=0;
 document.querySelectorAll('.package-card').forEach(card=>{
  const id=new URL(card.querySelector('a').href).searchParams.get('id');const p=PACKAGES.find(p=>p.id===id);
  card.hidden=!p||!availableSelection.ingatlanok.includes(p.itemIds.stay)||!availableSelection.autok.includes(p.itemIds.car);
  if(!card.hidden)count++;
 });
 if(typeof updateFilterChips==='function')updateFilterChips();
 const host=document.getElementById('availability-status');if(host)host.textContent=count?`${count} megjelenített csomag szabad a kiválasztott időszakban.`:'A jelenlegi szűrők mellett nincs szabad csomag. Válassz másik időpontot vagy kategóriát.';
}
let compared=read('maison-compare',[]);
if(!Array.isArray(compared))compared=[];
compared=compared.filter(x=>typeof x==='string').slice(0,3);
const jsonRequest=(method,body)=>({method,headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
function baseWardrobe(prefix){
 if(prefix==='custom')return {ruha_id:CUSTOM.style[config.style]?.id,ekszer_id:CUSTOM.jewel[config.jewel]?.id};
 const p=PACKAGES.find(p=>p.id===new URLSearchParams(location.search).get('id'));
 return {ruha_id:p?.itemIds.style,ekszer_id:p?.itemIds.jewel};
}
function selectedWardrobes(prefix){
 return [...document.querySelectorAll(`#${prefix}-people .guest-wardrobe`)].map(row=>({ruha_id:Number(row.querySelector('[data-guest-clothes]').value),ekszer_id:Number(row.querySelector('[data-guest-jewel]').value),meret:row.querySelector('[data-guest-size]').value}));
}
function renderWardrobes(prefix,syncBase=false){
 const host=document.getElementById(prefix+'-people');if(!host)return;
 const previous=host._wardrobes||[];const base=baseWardrobe(prefix);
 host.querySelectorAll('[data-guest-gender]').forEach((gender,i)=>{
  const label=gender.closest('label');let box=gender.closest('.comfort-guest')?.querySelector('.guest-wardrobe')||(label.nextElementSibling?.classList.contains('guest-wardrobe')?label.nextElementSibling:null);
  if(!box){box=document.createElement('div');box.className='guest-wardrobe';label.after(box);box.dataset.person=i;}
  let value=previous[i]||{...base,meret:'M'};
  if(syncBase&&i===0)value={...value,...base};
  const selectedGender=gender.value;
  const options=(key,id)=>{const list=['no','ferfi'].includes(selectedGender)?CUSTOM[key].filter(o=>o.gender===selectedGender):[];return (list.some(o=>o.id===Number(id))?'':'<option value="" selected>'+(!selectedGender?'Előbb válassz nemet':'Válassz…')+'</option>')+list.map(o=>`<option value="${o.id}" ${Number(id)===o.id?'selected':''}>${o.name} · ${money(o.price)}/éj</option>`).join('')};
  box.innerHTML=`<label>Ruházat<select required ${!selectedGender?'disabled':''} data-guest-clothes aria-label="${i+1}. vendég ruházata">${options('style',value.ruha_id)}</select></label><label>Méret<select data-guest-size aria-label="${i+1}. vendég ruhamérete">${wardrobeSizes.map(size=>`<option ${size===value.meret?'selected':''}>${size}</option>`).join('')}</select></label><label>Ékszer<select required ${!selectedGender?'disabled':''} data-guest-jewel aria-label="${i+1}. vendég ékszere">${options('jewel',value.ekszer_id)}</select></label>`;
 });
 host._wardrobes=selectedWardrobes(prefix);refreshJourneyPrice(prefix);if(typeof enhanceGuests==='function')enhanceGuests(prefix);
}
function wardrobeDailyExtra(prefix){
 const rows=selectedWardrobes(prefix);if(!rows.length)return 0;const b=baseWardrobe(prefix);
 const price=(list,id)=>Number(list.find(o=>o.id===Number(id))?.price||0);
 return rows.reduce((sum,row)=>sum+price(CUSTOM.style,row.ruha_id)+price(CUSTOM.jewel,row.ekszer_id),0)-price(CUSTOM.style,b.ruha_id)-price(CUSTOM.jewel,b.ekszer_id);
}
function journeyTotal(prefix){
 const nights=Number(document.getElementById(prefix+'-days')?.value)||1;
 if(prefix==='custom')return configTotal().total;
 const p=PACKAGES.find(p=>p.id===new URLSearchParams(location.search).get('id'));
 return ((p?.price||0)+wardrobeDailyExtra(prefix))*nights+selectedTravelFee(prefix);
}
function refreshJourneyPrice(prefix){
 if(typeof refreshComfortPrice==='function')queueMicrotask(refreshComfortPrice);
 if(prefix==='custom'&&document.getElementById('config-price'))updateConfig();
 if(prefix==='detail'&&document.getElementById('detail-total'))document.getElementById('detail-total').textContent=money(journeyTotal(prefix));
 const bar=document.getElementById('mobile-journey-total');if(bar)bar.textContent=money(journeyTotal(prefix));
 const extra=document.getElementById(prefix+'-wardrobe-price');if(extra)extra.textContent='Vendégek ruházati különbözete: '+money(wardrobeDailyExtra(prefix))+'/éj'+(prefix==='custom'?' · a 10% személyre szabási díj erre is érvényes.':'.');
}
const calendarRequests={};
async function loadAvailability(prefix){
 const host=document.getElementById(prefix+'-calendar');if(!host)return;
 const month=host.querySelector('[data-calendar-month]').value;
 const ids=prefix==='custom'?{stay:CUSTOM.stay[config.stay].id,car:CUSTOM.car[config.car].id}:(PACKAGES.find(p=>p.id===new URLSearchParams(location.search).get('id'))?.itemIds);
 if(!ids)return;const request=(calendarRequests[prefix]||0)+1;calendarRequests[prefix]=request;
 const grid=host.querySelector('.calendar-grid');grid.textContent='Foglaltság betöltése…';
 const results=await Promise.all(['stay','car'].map(type=>apiCall(`/api/foglaltsag?tipus=${type}&id=${ids[type]}&honap=${month}`)));
 if(request!==calendarRequests[prefix])return;
 if(results.some(r=>!r.ok)){grid.textContent='A naptár nem tölthető be. A pénztár az időpontot újra ellenőrzi.';return;}
 const ranges=results.flatMap(r=>r.json.data),parts=month.split('-').map(Number),days=new Date(parts[0],parts[1],0).getDate(),offset=(new Date(parts[0],parts[1]-1,1).getDay()+6)%7;
 grid.innerHTML=['H','K','Sze','Cs','P','Szo','V'].map(d=>`<span class="calendar-weekday">${d}</span>`).join('')+'<span></span>'.repeat(offset)+Array.from({length:days},(_,i)=>{
  const date=month+'-'+String(i+1).padStart(2,'0'),busy=ranges.some(r=>r.erkezes<=date&&r.tavozas>date),past=date<today();
  return `<button type="button" data-calendar-day="${date}" class="${busy?'busy-day':''}" ${busy||past?'disabled':''} aria-label="${date}: ${busy?'foglalt':past?'elmúlt nap':'érkezés kiválasztása'}">${i+1}</button>`;
 }).join('');
}
function comparePage(){
 const list=compared.map(id=>PACKAGES.find(p=>p.id===id)).filter(Boolean);
 return `<section class="container page-heading"><span class="eyebrow">EGYMÁS MELLETT</span><h1>A részletek<br><em>segítenek dönteni.</em></h1><p>Legfeljebb három csomagot hasonlíthatsz össze. A feltüntetett árak a vendégenkénti ruházat módosítása előtti alapárak.</p></section><section class="container selection">${list.length?`<div class="compare-scroll"><table class="compare-table"><thead><tr><th>Szempont</th>${list.map(p=>`<th><img src="${p.image}" alt="${p.stay}"><h3>${p.name}</h3><button data-compare="${p.id}" class="text-button">Eltávolítás</button></th>`).join('')}</tr></thead><tbody>${[['Alapár / éj',p=>money(p.price)],['Kategória',p=>TIERS[p.tier].name],['Helyszín',p=>p.location],['Férőhely',p=>p.guests+' fő'],['Apartman',p=>p.stay],['Autó',p=>p.car],['Ruházat',p=>p.style],['Ékszer',p=>p.jewel]].map(([label,value])=>`<tr><th>${label}</th>${list.map(p=>`<td>${value(p)}</td>`).join('')}</tr>`).join('')}<tr><th>Felfedezem</th>${list.map(p=>`<td><a class="btn btn-gold" href="csomag.html?id=${p.id}">Részletek ↗</a></td>`).join('')}</tr></tbody></table></div>`:'<p>Még nem választottál csomagot. Az Élménycsomagok oldalon kattints az „Összehasonlítom” gombra.</p>'}<a class="underlined" href="csomagok.html">Vissza a csomagokhoz</a></section>`;
}
function productPage(){
 const params=new URLSearchParams(location.search),key=params.get('tipus'),item=['stay','car','style','jewel'].includes(key)?CUSTOM[key].find(o=>o.id===Number(params.get('id'))):null;
 if(!item)return '<section class="container empty"><h1>Ez a tétel nem található.</h1><a href="osszeallito.html" class="btn btn-gold">Vissza az összeállítóhoz</a></section>';
 return `<section class="container page-heading"><span class="eyebrow">MAISON KOLLEKCIÓ · ${TIERS[item.tier]?.name||''}</span><h1>${item.name}</h1></section><section class="container product-layout"><div><img id="product-cover" src="${item.image}" alt="${item.name}" class="product-cover"><div class="product-thumbs">${item.images.map((url,i)=>`<button data-product-photo="${imageUrl(url)}" aria-label="${i+1}. kép"><img src="${imageUrl(url)}" alt="${i+1}. hangulatfotó"></button>`).join('')}</div></div><aside class="booking-panel"><span class="eyebrow">A RÉSZLETEK</span><h2>${money(item.price)}<small> / éj</small></h2><p>${item.description}</p>${key==='stay'?`<p>Férőhely: ${item.capacity} fő</p>`:''}${key==='style'?`<p>Választható demóméretek: ${wardrobeSizes.join(', ')}.</p>`:''}${['style','jewel'].includes(key)?`<p>Kollekció: ${{ferfi:'férfi',no:'női',uniszex:'uniszex'}[item.gender]||'uniszex'}.</p>`:''}<p class="fine-print">A fotók stílus- és hangulatinspirációk. A megadott méretek és szolgáltatások a helyi bemutatórendszer részei; a képek nem igazolják a konkrét termék tulajdonságait.</p><a class="btn btn-gold" href="osszeallito.html">Összeállítom az élményem ↗</a></aside></section>`;
}
function updateCompareBar(){
 compared=compared.filter(id=>PACKAGES.some(p=>p.id===id));save('maison-compare',compared);
 let bar=document.getElementById('compare-bar');if(!bar){bar=document.createElement('aside');bar.id='compare-bar';document.body.append(bar)}
 bar.hidden=!compared.length||route()==='osszehasonlitas.html';
 bar.innerHTML=`<span>${compared.length}/3 kiválasztott csomag</span><a class="btn btn-gold" href="osszehasonlitas.html">Összehasonlítás ↗</a>`;
 document.querySelectorAll('[data-compare]').forEach(b=>b.setAttribute('aria-pressed',String(compared.includes(b.dataset.compare))));
}
async function loadTrackedOrders(){
 const host=document.getElementById('my-orders');if(!host||!currentUser)return;
 const result=await apiCall('/api/kovetett-rendelesek');
 if(!result.ok){host.textContent=result.json.error;return;}
 host.innerHTML=result.json.data.length?result.json.data.map(row=>{
  let items=[];try{items=journeyJson(row.tetelek_json)}catch{}
  return `<article class="journey-record"><span class="status-pill status-${row.allapot}">${orderStates[row.allapot]||'Beérkezett'}</span><h3>Rendelés #${row.id} · ${money(row.osszeg)}</h3>${items.map(a=>`<p>${escapeHtml(a.nev)} · ${escapeHtml(a.erkezes)} – ${escapeHtml(a.tavozas)}</p>${wardrobeSummary(a.opciok)}`).join('')}<a class="btn btn-outline" data-pdf-order="${row.id}" href="/api/rendelesek/${row.id}/pdf?lang=${window.maisonLanguage||'hu'}">PDF-visszaigazolás</a>${row.allapot!=='lemondva'?`<button class="btn btn-outline" data-cancel-order="${row.id}">Rendelés lemondása</button>`:''}</article>`;
 }).join(''):'<p>Még nincs rendelésed.</p>';
}
async function loadPersonalJourney(){
 if(!currentUser)return;
 const section=document.createElement('section');section.className='container personal-journey';
 section.innerHTML=`<h2>A személyes <em>MAISON-fiókod.</em></h2><div class="profile-grid"><form id="profile-form" class="journey-form"><h3>Profil és jelszó</h3><label>Neved<input name="nev" value="${escapeHtml(currentUser.nev)}" minlength="2" maxlength="80" autocomplete="name" required></label><p>${escapeHtml(currentUser.email)}</p><details><summary>Jelszó módosítása</summary><label>Jelenlegi jelszó<input name="jelenlegi_jelszo" type="password" autocomplete="current-password"></label><label>Új jelszó<input name="uj_jelszo" type="password" minlength="8" autocomplete="new-password"></label><label>Új jelszó újra<input name="uj_jelszo_ujra" type="password" autocomplete="new-password"></label></details><div id="profile-status" aria-live="polite"></div><button class="btn btn-gold" type="submit">Változtatások mentése</button></form><div><h3>Mentett összeállítások</h3><div id="saved-journeys" aria-live="polite">Betöltés…</div></div></div><h2>Üzenetek és <em>válaszok.</em></h2><p>A belépve küldött kapcsolatfelvételi üzeneteid itt követhetők.</p><div id="personal-messages" aria-live="polite">Betöltés…</div>`;
 document.getElementById('main').append(section);
 const [saved,messages]=await Promise.all([apiCall('/api/mentett-elmenyek'),apiCall('/api/uzeneteim')]);
 section.querySelector('#saved-journeys').innerHTML=saved.ok?(saved.json.data.length?saved.json.data.map(s=>`<article class="journey-record"><h3 translate="no">${escapeHtml(s.nev)}</h3><a class="underlined" href="osszeallito.html?mentett=${s.id}">Betöltöm ↗</a><button class="text-button" data-delete-saved="${s.id}">Törlés</button></article>`).join(''):'<p>Az összeállítóban névvel mentheted a saját élményeidet.</p>'):escapeHtml(saved.json.error);
 section.querySelector('#personal-messages').innerHTML=messages.ok?(messages.json.data.length?messages.json.data.map(m=>`<article class="journey-record"><h3 translate="no">${escapeHtml(m.targy)}</h3><p class="preserve-text" translate="no">${escapeHtml(m.uzenet)}</p><div class="message-answer"><span class="eyebrow">MAISON VÁLASZA</span><p class="preserve-text" translate="no">${escapeHtml(m.valasz||'Az üzeneted beérkezett, válaszra vár.')}</p>${m.valasz_datum?`<small>${escapeHtml(m.valasz_datum)}</small>`:''}</div></article>`).join(''):'<p>Még nem küldtél üzenetet belépve. <a class="underlined" href="kapcsolat.html">Kapcsolat</a></p>'):escapeHtml(messages.json.error);
}
async function initJourney(){
 updateCompareBar();
 if(route()==='csomagok.html'){
  const form=document.createElement('form');form.id='availability-filter';form.className='availability-filter';form.innerHTML=`<label>Érkezés<input type="date" name="erkezes" min="${today()}" value="${today()}" required></label><label>Éjszakák<input type="number" name="ejszakak" min="1" max="14" value="2" required></label><button class="btn btn-gold" type="submit">Szabad csomagok keresése</button><button class="btn btn-outline" type="button" id="clear-availability">Időszűrés törlése</button><p id="availability-status" class="fine-print" aria-live="polite">Válassz időpontot, hogy csak a szabad apartmannal és autóval rendelkező csomagokat lásd.</p>`;document.querySelector('.filters')?.before(form);
 }
 document.querySelectorAll('.option-with-gallery').forEach(box=>{
  const button=box.querySelector('[data-open-gallery]');if(!button||box.querySelector('.product-link'))return;
  const link=document.createElement('a');link.className='product-link';link.href=`termek.html?tipus=${button.dataset.openGallery}&id=${button.dataset.itemId}`;link.textContent='Adatlap és képek ↗';box.append(link);
 });
 const prefix=route()==='osszeallito.html'?'custom':route()==='csomag.html'?'detail':null;
 if(prefix&&document.getElementById(prefix+'-people')){
  const panel=document.getElementById(prefix+'-people').closest('.booking-panel');
  const note=document.createElement('p');note.className='fine-print';note.id=prefix+'-wardrobe-price';panel.append(note);
  const calendar=document.createElement('section');calendar.id=prefix+'-calendar';calendar.className='availability-calendar';calendar.innerHTML=`<h3>Foglaltsági naptár</h3><p class="fine-print">Az apartman és az autó közös elérhetősége. A távozás napja már szabad lehet.</p><label>Hónap<input type="month" data-calendar-month value="${today().slice(0,7)}" min="${today().slice(0,7)}" max="${Number(today().slice(0,4))+2}-12"></label><div class="calendar-grid" aria-live="polite"></div><p class="fine-print">Áthúzott nap: foglalt. Szabad napra kattintva érkezést választhatsz. A pénztár újra ellenőrzi az időpontot.</p>`;panel.append(calendar);
  if(prefix==='custom'){const saveBox=document.createElement('div');saveBox.className='save-journey';saveBox.innerHTML='<label>Az összeállítás neve<input id="saved-journey-name" required placeholder="Például: Balatoni hétvége" minlength="2" maxlength="80"></label><button class="btn btn-outline" id="save-journey">Saját összeállítás mentése</button>';panel.append(saveBox)}
  let mobile=document.getElementById('mobile-journey');if(!mobile){mobile=document.createElement('div');mobile.id='mobile-journey';mobile.innerHTML='<button type="button" id="open-mobile-summary"><span>Teljes összeállítás</span><strong id="mobile-journey-total"></strong><span>Részletek ↑</span></button>';document.body.append(mobile)}
  refreshJourneyPrice(prefix);loadAvailability(prefix);
  const savedId=new URLSearchParams(location.search).get('mentett');
  if(prefix==='custom'&&savedId&&currentUser){
   const result=await apiCall('/api/mentett-elmenyek');const row=result.ok?result.json.data.find(s=>s.id===Number(savedId)):null;
   if(row){try{
    const data=journeyJson(row.valasztas_json);
    for(const [key,column] of [['stay','ingatlan_id'],['car','auto_id'],['style','ruha_id'],['jewel','ekszer_id']]){const index=CUSTOM[key].findIndex(x=>x.id===data[column]);if(index<0)throw Error('Egy tétel már nem elérhető.');config[key]=index;document.querySelector(`.option input[name="${key}"][value="${index}"]`).checked=true;}
    config.days=data.ejszakak;document.getElementById('custom-days').value=config.days;
    document.getElementById('custom-date').value=data.erkezes>=today()?data.erkezes:today();
    const guests=document.getElementById('custom-guests');guests.max=CUSTOM.stay[config.stay].capacity;guests.value=Math.min(data.vendegszam,Number(guests.max));renderPeople('custom');
    document.querySelectorAll('#custom-people [data-guest-gender]').forEach((el,i)=>el.value=data.vendegek[i]||'');
    document.getElementById('custom-people')._wardrobes=data.vendeg_ruhazat||[];renderWardrobes('custom');
    document.getElementById('custom-travel').value=data.utazas;document.getElementById('custom-flight').value=data.jarat||'';document.getElementById('custom-flight-wrap').hidden=data.utazas==='nincs';document.getElementById('saved-journey-name').value=row.nev;
    syncDeparture('custom');updateConfig();loadAvailability('custom');toast('Összeállítás betöltve. Az időpontot és az aktuális árakat ellenőrizd.');
   }catch(e){toast(e.message)}}else toast('A mentett összeállítás nem található.');
  }
 }
 if(route()==='fiok.html'&&currentUser)await loadPersonalJourney();
}
document.addEventListener('change',event=>{
 const el=event.target;const box=el.closest('.guest-wardrobe');
 if(el.matches('[data-guest-gender]')){const host=el.closest('[id$="-people"]');const prefix=host.id.split('-')[0];host._wardrobes=selectedWardrobes(prefix);renderWardrobes(prefix);if(typeof filterWardrobe==='function'&&prefix==='custom'){filterWardrobe('style');filterWardrobe('jewel');}}
 if(box){const host=box.closest('[id$="-people"]');const prefix=host.id.split('-')[0];host._wardrobes=selectedWardrobes(prefix);if(typeof syncGuestBase==='function')syncGuestBase(prefix);refreshJourneyPrice(prefix);}
 const prefix=el.id.startsWith('custom-')?'custom':el.id.startsWith('detail-')?'detail':null;
 if(prefix&&document.getElementById(prefix+'-people')){refreshJourneyPrice(prefix);if(el.id.endsWith('-date')){const month=document.querySelector(`#${prefix}-calendar [data-calendar-month]`);if(month)month.value=el.value.slice(0,7);loadAvailability(prefix);}}
 if(el.matches('[data-calendar-month]'))loadAvailability(el.closest('.availability-calendar').id.split('-')[0]);
 if(el.matches('.option input')){renderWardrobes('custom',['style','jewel'].includes(el.name));if(['stay','car'].includes(el.name))loadAvailability('custom');}
});
document.addEventListener('click',async event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.dataset.compare){const id=b.dataset.compare;if(compared.includes(id))compared=compared.filter(x=>x!==id);else if(compared.length<3)compared.push(id);else return toast('Legfeljebb három csomagot válassz.');updateCompareBar();if(route()==='osszehasonlitas.html')document.getElementById('main').innerHTML=comparePage();}
 if(b.dataset.productPhoto)document.getElementById('product-cover').src=b.dataset.productPhoto;
 if(b.dataset.calendarDay){const prefix=b.closest('.availability-calendar').id.split('-')[0];document.getElementById(prefix+'-date').value=b.dataset.calendarDay;syncDeparture(prefix);refreshJourneyPrice(prefix);}
 if(b.id==='open-mobile-summary'){document.querySelector('.booking-panel')?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});}
 if(b.id==='save-journey'){
  if(!currentUser)return toast('Az összeállítás mentéséhez jelentkezz be.');
  if(!validateBookingFields('custom'))return;
  const name=document.getElementById('saved-journey-name');if(!name.reportValidity())return;
  b.disabled=true;const result=await apiCall('/api/mentett-elmenyek',jsonRequest('POST',{nev:name.value,valasztas:selectionBody(true)}));b.disabled=false;toast(result.ok?'Összeállítás elmentve a fiókodba.':result.json.error);
 }
 if(b.dataset.cancelOrder&&confirm(window.maisonT('Lemondod ezt a rendelést? Az időszak felszabadul.'))){b.disabled=true;const result=await apiCall(`/api/rendelesek/${b.dataset.cancelOrder}/lemondas`,jsonRequest('POST',{}));if(result.ok)await loadTrackedOrders();else{b.disabled=false;toast(result.json.error)}}
 if(b.dataset.deleteSaved&&confirm(window.maisonT('Törlöd a mentett összeállítást?'))){const result=await apiCall('/api/mentett-elmenyek/'+b.dataset.deleteSaved,{method:'DELETE'});if(result.ok)b.closest('article').remove();else toast(result.json.error);}
 if(b.id==='clear-availability'){availableSelection=null;document.querySelectorAll('.package-card').forEach(c=>c.hidden=false);document.getElementById('availability-status').textContent='Időszűrés törölve.';}
});
document.addEventListener('submit',async event=>{
 if(event.target.id==='availability-filter'){
  event.preventDefault();const form=event.target;if(!form.reportValidity())return;
  const b=form.querySelector('[type=submit]');b.disabled=true;const query=new URLSearchParams(new FormData(form));const result=await apiCall('/api/elerheto?'+query);b.disabled=false;
  if(result.ok){availableSelection=result.json.data;applyAvailabilityFilters();}else document.getElementById('availability-status').textContent=result.json.error;
  return;
 }
 if(event.target.id!=='profile-form')return;event.preventDefault();const form=event.target;if(!form.reportValidity())return;const button=form.querySelector('button');button.disabled=true;
 const body=Object.fromEntries(new FormData(form));const result=await apiCall('/api/profil',jsonRequest('POST',body));button.disabled=false;
 showStatus('profile-status',result.ok,result.ok?'Profil mentve. Jelszócsere esetén a többi munkamenetet lezártuk.':result.json.error);
 if(result.ok){currentUser.nev=result.json.data.nev;const title=document.querySelector('.page-heading h1 em');if(title)title.textContent=currentUser.nev+'.';form.querySelectorAll('[type=password]').forEach(el=>el.value='');}
});
new MutationObserver(records=>{
 if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('.package-card')||n.querySelector?.('.package-card'))))){
  document.querySelectorAll('[data-compare]').forEach(b=>b.setAttribute('aria-pressed',String(compared.includes(b.dataset.compare))));applyAvailabilityFilters();
 }
}).observe(document.getElementById('main'),{childList:true,subtree:true});

function wardrobeSummary(options){return (options?.vendeg_ruhazat||[]).map((w,i)=>`<p class="fine-print">${i+1}. vendég: ${escapeHtml(w.ruha_nev)} · ${escapeHtml(w.meret)} · ${escapeHtml(w.ekszer_nev)}</p>`).join('');}
