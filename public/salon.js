const salonText=text=>window.maisonT?window.maisonT(text):text;
function salonEmpty(title,description,href,label){return `<section class="salon-empty"><span aria-hidden="true">✧</span><h3>${escapeHtml(title)}</h3><p>${escapeHtml(description)}</p>${href?`<a class="btn btn-outline" href="${href}">${escapeHtml(label)}</a>`:''}</section>`}
function recommenderPage(){
 return `<section class="container page-heading"><span class="eyebrow">A HOZZÁD ILLŐ MAISON</span><h1>Mesélj egy kicsit.<br><em>Mutatjuk az irányt.</em></h1><p>Néhány választásból megtaláljuk a keretedhez és a társaságodhoz illő élményeket.</p></section><section class="container recommender-layout"><form id="recommender-form" class="journey-form"><h2>Mire vágysz most?</h2><label>Az alkalom<select name="alkalom"><option value="pihenes">Pihenés és kikapcsolódás</option><option value="unnep">Ünneplés, különleges alkalom</option><option value="varos">Városi hétvége</option></select></label><label>Az élmény hangulata<select name="hangulat"><option value="nyugalom">Nyugalom és otthonosság</option><option value="lendulet">Lendület és felfedezés</option><option value="elegancia">Elegancia és exkluzivitás</option></select></label><div class="contact-field-grid"><label>Vendégek száma<input type="number" name="vendegszam" min="1" max="30" value="2" required></label><label>Alapcsomag napi kerete · Ft<input type="number" name="keret" min="1" max="10000000" step="1" value="350000" required></label></div><p class="fine-print">Az ajánlás az alapcsomag napi díjára vonatkozik. A vendégenkénti ruházat és a reptéri szolgáltatások módosíthatják a végösszeget.</p><div id="recommender-status" role="status" aria-live="polite"></div><button class="btn btn-gold" type="submit">Mutasd az ajánlataimat ↗</button></form><aside class="recommender-story"><img src="${MEDIA.hero}" alt="Otthonos apartman az élményajánlóhoz"><div><span class="eyebrow">NINCS KÉT EGYFORMA HÉTVÉGE.</span><h2>A tiéd legyen<br><em>személyes.</em></h2></div></aside></section><section class="container selection" id="recommendations" aria-live="polite"></section>`;
}
function previewExperience(){
 const bookingPrefix=route()==='osszeallito.html'?'custom':'detail';if(!validateBookingFields(bookingPrefix))return;
 const prefix=route()==='osszeallito.html'?'custom':'detail';const p=PACKAGES.find(p=>p.id===new URLSearchParams(location.search).get('id'));
 const ids=prefix==='custom'?Object.fromEntries(['stay','car','style','jewel'].map(k=>[k,CUSTOM[k][config[k]].id])):(p?{...p.itemIds}:null);if(!ids)return;
 const wardrobes=selectedWardrobes(prefix);if(wardrobes[0]){ids.style=wardrobes[0].ruha_id;ids.jewel=wardrobes[0].ekszer_id}
 const selected=Object.fromEntries(Object.entries(ids).map(([key,id])=>[key,CUSTOM[key].find(x=>x.id===id)]));
 let dialog=document.getElementById('experiencePreview');if(!dialog){dialog=document.createElement('dialog');dialog.id='experiencePreview';dialog.className='experience-preview';document.body.append(dialog)}
 const arrival=document.getElementById(prefix+'-date').value,nights=Number(document.getElementById(prefix+'-days').value);
 dialog.innerHTML=`<button class="icon-btn salon-close" data-close-preview aria-label="Előnézet bezárása">${icon('close')}</button><span class="eyebrow">A TE MAISON-VILÁGOD</span><h2>Együtt lesz<br><em>igazán a tiéd.</em></h2><div class="moodboard">${['stay','car','style','jewel'].map(key=>`<article class="mood-${key}"><img src="${selected[key].image}" alt="${selected[key].name}"><span>${selected[key].name}</span></article>`).join('')}</div><div class="preview-facts"><p>${escapeHtml(arrival)} — ${escapeHtml(plusDays(arrival,nights))}</p><strong>${money(journeyTotal(prefix))}</strong></div><div class="preview-people">${wardrobes.map((w,i)=>`<p>${i+1}. <span>vendég</span>: ${CUSTOM.style.find(o=>o.id===w.ruha_id)?.name} · ${escapeHtml(w.meret)} · ${CUSTOM.jewel.find(o=>o.id===w.ekszer_id)?.name}</p>`).join('')}</div><p class="fine-print">Az előnézet a jelenlegi választásodat mutatja. Az elérhetőséget és a végső árat a szerver a mentéskor újra ellenőrzi.</p><button class="btn btn-gold" data-close-preview>Folytatom az összeállítást</button>`;
 dialog.showModal();
}
let noticeData={tetelek:[],olvasatlan:0},noticeTimer,noticeError='';
async function refreshSalonNotifications(){
 const badge=document.getElementById('notification-count');if(!badge)return;
 if(!currentUser){badge.textContent='';noticeData={tetelek:[],olvasatlan:0};return;}
 const result=await apiCall('/api/ertesitesek');
 if(result.ok){noticeError='';noticeData=result.json.data;badge.textContent=noticeData.olvasatlan?String(Math.min(99,noticeData.olvasatlan)):'';document.getElementById('notificationButton').setAttribute('aria-label',salonText('Értesítések')+' · '+noticeData.olvasatlan);}
 else {noticeError=result.json.error||'Az értesítések nem tölthetők be.';if(result.status===401){currentUser=null;noticeData={tetelek:[],olvasatlan:0};badge.textContent='';}}
}
function renderNotifications(){
 const dialog=document.getElementById('notificationDialog');
 const title=salonText('Értesítéseid');
 if(currentUser&&noticeError){dialog.innerHTML=`<button class="icon-btn salon-close" data-close-notifications aria-label="Értesítések bezárása">${icon('close')}</button><h2 id="notificationTitle">Értesítéseid</h2>${salonEmpty('Az értesítések most nem érhetők el.',noticeError)}<button class="btn btn-outline" id="retry-notifications">Újrapróbálom</button>`;return;}
 dialog.innerHTML=`<button class="icon-btn salon-close" data-close-notifications aria-label="Értesítések bezárása">${icon('close')}</button><span class="eyebrow">A SZEMÉLYES MAISON-HÍREID</span><h2 id="notificationTitle">${title}</h2>${!currentUser?salonEmpty('Lépj be a saját világodba.','Belépve itt láthatod a rendeléseid és az adminválaszok értesítéseit.','bejelentkezes.html','Bejelentkezés'):noticeData.tetelek.length?`<button class="btn btn-outline" id="read-all-notifications">Mindet olvasottnak jelölöm</button><p class="fine-print">A legutóbbi 50 eseményt mutatjuk.</p><div class="notification-list">${noticeData.tetelek.map(n=>`<a href="${n.link}" class="notification-item ${n.olvasott?'':'unread'}" data-notification="${escapeHtml(n.kulcs)}"><span aria-hidden="true">${n.tipus==='valasz'?'✉':'◈'}</span><div><h3>${n.tipus==='valasz'?salonText('Válasz érkezett az üzenetedre'):salonText('Rendelés')+' #'+n.azonosito}</h3><p ${n.tipus==='valasz'?'translate="no"':''}>${n.tipus==='valasz'?escapeHtml(n.targy):salonText(orderStates[n.allapot]||'Beérkezett')}</p><small>${escapeHtml(n.datum)}</small></div></a>`).join('')}</div>`:salonEmpty('Minden csendes.','Az új rendelési állapotok és válaszok értesítései itt jelennek meg.','fiok.html','Megnézem a fiókom')}`;
}
function patchPdfLinks(){
 if(!window.document?.body)return;
 document.querySelectorAll('[data-pdf-order]').forEach(a=>a.href='/api/rendelesek/'+a.dataset.pdfOrder+'/pdf?lang='+window.maisonLanguage);
}
function initSalon(){
 const actions=document.querySelector('.nav-actions');if(actions){
  if(!document.getElementById('language-switch')){const language=document.createElement('div');language.id='language-switch';language.setAttribute('role','group');language.setAttribute('aria-label','Nyelv választása');language.innerHTML='<button data-language="hu" type="button" lang="hu" translate="no">HU</button><button data-language="en" type="button" lang="en" translate="no">EN</button>';actions.append(language)}
  if(!document.getElementById('notificationButton')){const button=document.createElement('button');button.id='notificationButton';button.className='icon-btn';button.setAttribute('aria-label','Értesítések');button.setAttribute('aria-haspopup','dialog');button.innerHTML='<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span id="notification-count"></span>';actions.prepend(button)}
 }
 if(!document.getElementById('notificationDialog')){const d=document.createElement('dialog');d.id='notificationDialog';d.setAttribute('aria-labelledby','notificationTitle');document.body.append(d)}
 const panel=document.querySelector('.booking-panel:has(.availability-calendar)');if(panel&&!panel.querySelector('#preview-experience')){const button=document.createElement('button');button.id='preview-experience';button.className='btn btn-outline';button.type='button';button.textContent='Az élményem képekben';panel.querySelector('button')?.before(button)}
 document.querySelectorAll('[data-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===window.maisonLanguage)));
 patchPdfLinks();refreshSalonNotifications();
 if(!noticeTimer)noticeTimer=setInterval(()=>{if(!document.hidden)refreshSalonNotifications()},15000);
}
document.addEventListener('submit',async event=>{
 if(event.target.id!=='recommender-form')return;event.preventDefault();const form=event.target;if(!form.reportValidity())return;
 const button=form.querySelector('button'),host=document.getElementById('recommendations');button.disabled=true;host.innerHTML='<p role="status">Keressük a hozzád illő élményeket…</p>';
 const result=await apiCall('/api/ajanlo?'+new URLSearchParams(new FormData(form)));button.disabled=false;
 if(!result.ok){host.innerHTML=salonEmpty('Most nem sikerült az ajánlás.',result.json.error,'ajanlo.html','Újrapróbálom');return;}
 if(!result.json.data.length){host.innerHTML=salonEmpty('Most nincs pontos találat.','Emeld a napi alapkeretet, vagy módosítsd a vendégszámot. A megadott kereten felüli csomagot nem ajánlunk.');return;}
 const reasons={ferohely:'Elfér a társaságod',keret:'Belefér a napi keretbe',varosi:'Városi felfedezéshez',pihenes:'Kikapcsolódáshoz illő helyszín',alkalom:'Különleges alkalomhoz',elegancia:'Exkluzív részletek',lendulet:'Lendületes városi élmény'};
 host.innerHTML='<div class="section-head"><h2>A személyes ajánlataid.</h2></div><div class="cards">'+result.json.data.map(row=>{
  const p=PACKAGES.find(p=>p.dbId===row.id);return p?'<div class="recommendation-card">'+card(p)+'<ul class="recommendation-reasons">'+row.indokok.map(code=>'<li>'+escapeHtml(reasons[code]||code)+'</li>').join('')+'</ul></div>':'';
 }).join('')+'</div>';updateCompareBar();host.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
});
document.addEventListener('click',async event=>{
 const target=event.target.closest('button,a');if(!target)return;
 if(target.dataset.language){window.setMaisonLanguage(target.dataset.language);return;}
 if(target.id==='preview-experience')previewExperience();
 if(target.hasAttribute('data-close-preview'))document.getElementById('experiencePreview').close();
 if(target.id==='notificationButton'){
  const dialog=document.getElementById('notificationDialog');dialog.innerHTML='<p role="status">Értesítések betöltése…</p>';dialog.showModal();await refreshSalonNotifications();renderNotifications();dialog.querySelector('button')?.focus();
 }
 if(target.hasAttribute('data-close-notifications'))document.getElementById('notificationDialog').close();
 if(target.id==='retry-notifications'){target.disabled=true;await refreshSalonNotifications();renderNotifications();document.querySelector('[data-close-notifications]')?.focus();}
 if(target.id==='read-all-notifications'){
  target.disabled=true;const result=await apiCall('/api/ertesitesek/olvasas',jsonRequest('POST',{osszes:true}));
  if(result.ok){await refreshSalonNotifications();renderNotifications();document.querySelector('[data-close-notifications]')?.focus()}else{target.disabled=false;toast(result.json.error)}
 }
 if(target.dataset.notification){event.preventDefault();await apiCall('/api/ertesitesek/olvasas',jsonRequest('POST',{kulcs:target.dataset.notification}));location.href=target.href;}
 if(target.matches('.mobile-menu')&&target.getAttribute('aria-expanded')==='true')document.querySelector('#nav a')?.focus();
});
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.querySelector('#nav.open')){document.getElementById('nav').classList.remove('open');const b=document.querySelector('.mobile-menu');b?.setAttribute('aria-expanded','false');b?.focus()}
});
window.addEventListener('maison-languagechange',()=>{
 document.querySelectorAll('[data-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===window.maisonLanguage)));patchPdfLinks();
});
document.addEventListener('load',event=>{if(event.target.tagName==='IMG')event.target.classList.add('salon-image-ready')},true);
document.addEventListener('error',event=>{if(event.target.tagName==='IMG')event.target.classList.add('salon-image-error')},true);
new MutationObserver(patchPdfLinks).observe(document.getElementById('main'),{childList:true,subtree:true});
