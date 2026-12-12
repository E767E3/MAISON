/* Közös HU/EN szótár: szöveg, címke és helyőrző fordítása, az űrlapértékek megőrzésével. */
(() => {
 let language='hu';try{language=localStorage.getItem('maison-language')==='en'?'en':'hu'}catch{}
 window.maisonLanguage=language;document.documentElement.lang=language;
 let dictionary={},reverse={},custom={};const originals=new WeakMap(),attributeOriginals=new WeakMap();let scheduled=false,titleState;
 window.registerMaisonTranslations=(hu,en)=>{custom[hu]=en;dictionary[hu]=en;reverse[en]=hu;};
 const patterns=[
  [/^(\d+)\. vendég: a kiválasztott nemhez tartozó ruhát és ékszert válassz\.$/,n=>`Guest ${n}: choose clothes and jewellery matching the selected gender.`],
  [/^A megengedett legnagyobb érték: (.+)\.$/,n=>`The maximum allowed value is ${n}.`],
  [/^A megengedett legkisebb érték: (.+)\.$/,n=>`The minimum allowed value is ${n}.`],
  [/^(\d+) \/ 4 · (.+)$/,(n,title)=>`${n} / 4 · ${dictionary[title]||title}`],
  [/^(\d+) vendég$/,n=>`${n} guests`],

  [/^(\d{4}-\d{2}-\d{2}): (elmúlt nap|érkezés kiválasztása|foglalt)$/,(date,state)=>`${date}: ${{'elmúlt nap':'past date','érkezés kiválasztása':'select arrival',foglalt:'unavailable'}[state]}`],
  [/^(\d+) éjszaka$/,n=>`${n} nights`],
  [/^(\d+) válogatott élmény$/,n=>`${n} curated experiences`],
  [/^(\d+)\. kép$/,n=>`Photo ${n}`],
  [/^(\d+)\. hangulatfotó$/,n=>`Inspiration photo ${n}`],
  [/^(.*) — (\d+)\. kép$/,(name,n)=>`${name} — photo ${n}`],
  [/^(.*)\/éj$/,name=>`${name}/night`],
  [/^Férőhely: (\d+) fő$/,n=>`Capacity: ${n} guests`],
  [/^Kollekció: (férfi|női|uniszex)\.$/,g=>`Collection: ${{férfi:'men',női:'women',uniszex:'unisex'}[g]}.`],
  [/^MAISON KOLLEKCIÓ · (.*)$/,name=>`MAISON COLLECTION · ${name}`],
  [/^Értesítések · (\d+)$/,n=>`Notifications · ${n}`],
  [/^Reptéri transzfer(.*)$/,tail=>`Airport transfer${tail}`],
  [/^Bérelt autó a repülőtéren(.*)$/,tail=>`Airport car collection${tail}`],
  [/^(\d+) fő · apartman, autó, ruhatár és ékszerek$/,n=>`${n} guests · apartment, car, wardrobe and jewellery`],
  [/^© (\d+) MAISON · Helyi adatbázisos projekt$/,year=>`© ${year} MAISON · Local database project`],
  [/^(\d+)\. vendég neme$/,n=>`Guest ${n}: gender`],
  [/^(\d+)\. vendég ruházata$/,n=>`Guest ${n}: clothing`],
  [/^(\d+)\. vendég ruhamérete$/,n=>`Guest ${n}: clothing size`],
  [/^(\d+)\. vendég ékszere$/,n=>`Guest ${n}: jewellery`],
  [/^(\d+)\. vendég$/,n=>`Guest ${n}`],
  [/^(\d+) találat$/,n=>`${n} results`],
  [/^(\d+) választható összeállítás$/,n=>`${n} available combinations`],
  [/^Stílusgaléria \((\d+) fotó\)$/,n=>`Style gallery (${n} photos)`],
  [/^(\d+)\/3 kiválasztott csomag$/,n=>`${n}/3 packages selected`],
  [/^(\d+) megjelenített csomag szabad a kiválasztott időszakban\.$/,n=>`${n} displayed packages are available for the selected dates.`],
  [/^Rendelés #(\d+)(.*)$/, (n,tail)=>`Order #${n}${tail}`],
  [/^DEMÓ RENDELÉS #(\d+)$/,n=>`DEMO ORDER #${n}`],
  [/^Legfeljebb (\d+) fő$/,n=>`Up to ${n} guests`],
  [/^Összesen · (\d+) éj$/,n=>`Total · ${n} nights`],
  [/^(.*) · (\d+) FŐRE$/, (place,n)=>`${place} · ${n} GUESTS`],
  [/^Vendégek ruházati különbözete: (.*)\/éj(.*)$/, (price,tail)=>`Guest wardrobe price difference: ${price}/night${tail.includes('10%')?' · the 10% customisation fee applies to this amount too.':'.'}`],
  [/^Köszönjük! Az üzeneted megérkezett\. Azonosító: #(\d+)\. Az adminisztrátor a helyi rendszerben olvashatja\.$/,n=>`Thank you! Your message has been received. Reference: #${n}. The administrator can read it in the local system.`]
 ];
 function translate(text){
  const trimmed=text.trim();if(!trimmed)return text;
  if(window.maisonLanguage!=='en')return reverse[trimmed]?text.replace(trimmed,reverse[trimmed]):text;
  let value=dictionary[trimmed];
  if(!value)for(const [pattern,fn]of patterns){const match=trimmed.match(pattern);if(match){value=fn(...match.slice(1));break}}
  return value?text.replace(trimmed,value):text;
 }
 window.maisonT=translate;
 function apply(){
  scheduled=false;if(!window.document?.body)return;const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  let node;
  while(node=walker.nextNode()){
   if(node.parentElement?.closest('script,style,noscript,[translate=no]'))continue;
   let state=originals.get(node);
   if(!state||node.data!==state.last)state={source:node.data,last:node.data};
   const next=translate(state.source);if(node.data!==next)node.data=next;state.last=next;originals.set(node,state);
  }
  document.querySelectorAll('[placeholder],[aria-label],[title],img[alt]').forEach(el=>{
   let states=attributeOriginals.get(el)||{};
   for(const name of ['placeholder','aria-label','title','alt']){
    if(!el.hasAttribute(name))continue;const current=el.getAttribute(name);let state=states[name];if(!state||current!==state.last)state={source:current,last:current};const next=translate(state.source);if(next!==current)el.setAttribute(name,next);state.last=next;states[name]=state;
   }
   attributeOriginals.set(el,states);
  });
  if(!titleState||document.title!==titleState.last)titleState={source:document.title,last:document.title};
  const nextTitle=titleState.source.split(' — ').map(translate).join(' — ');if(document.title!==nextTitle)document.title=nextTitle;titleState.last=nextTitle;
 }
 function schedule(){if(!scheduled){scheduled=true;queueMicrotask(apply)}}
 window.setMaisonLanguage=value=>{
  window.maisonLanguage=value==='en'?'en':'hu';document.documentElement.lang=window.maisonLanguage;
  try{localStorage.setItem('maison-language',window.maisonLanguage)}catch{}
  apply();window.dispatchEvent(new CustomEvent('maison-languagechange'));
 };
 if(document.body)new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title','alt']});
 fetch('locales/en.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{dictionary={...(data.strings||{}),...custom};reverse=Object.fromEntries(Object.entries(dictionary).map(([hu,en])=>[en,hu]));apply()}).catch(()=>{console.warn('A nyelvi szótár nem tölthető be.');});
})();
