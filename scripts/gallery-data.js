// Valós fotóoldalak képei; a galériák stílus-inspirációk, nem hiteles termékfotó-sorozatok.
const pexels = id => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1200`;
const unsplash = id => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=85`;
const men = [30878183,26110308,5264954,27496865,14958229,29352975,30916976,19330260,6050428,3613388,17049790,9566438].map(pexels);
const women = [9767827,24740626,20410884,9767828,15551995,19488417,6539163,18450572,10085705,15383680,28755716,36767751].map(pexels);
const jewels = ['1617038220319-276d3cfab638','1524805444758-089113d48a6d','1535632066927-ab7c9ab60908','1523275335684-37898b6baf30','1611652022419-a9419f74343d','1547996160-81dfa63595aa','1599643477877-530eb83abc8e','1611591437281-460bfbe1220a','1508685096489-7aacd43bd3b1','1605100804763-247f67b3557e','1602173574767-37ac01994b2a','1515562141207-7a88fb7ce338'].map(unsplash).concat([27954777,12534702,9429420,19288678,29502924,5380900,4550853,29502923,9261533,16562978,29502435,8100401].map(pexels));
const clothingGender = ['ferfi','ferfi','uniszex','no','no','ferfi','no','uniszex','uniszex','ferfi','no','no'];
const jewelryGender = ['uniszex','ferfi','no','uniszex','no','ferfi','no','no','uniszex','no','uniszex','no'];
const extraClothes = [
 ['Ivory Linen Gentleman','essential',23000,'Világos férfi lenvászon összeállítás nyári programokhoz.','ferfi'],
 ['Soft City Dress','essential',25000,'Könnyed női városi összeállítás semleges árnyalatokkal.','no'],
 ['Weekend Tailoring','essential',27000,'Férfi zakós hétvégi megjelenés.','ferfi'],
 ['Rose Evening Edit','signature',43000,'Női alkalmi kollekció lágy rózsaszín hangulattal.','no'],
 ['Midnight Gentleman','signature',46000,'Sötét férfi esti elegancia.','ferfi'],
 ['Modern Silk Mood','signature',47000,'Női selyemhatású alkalmi összeállítás.','no'],
 ['Grand Hotel Suit','signature',49000,'Férfi öltönykollekció ünnepi eseményekhez.','ferfi'],
 ['Golden Hour Dress','prive',81000,'Női alkalmi kollekció aranyszínű részletekkel.','no'],
 ['Private Club Tailoring','prive',83000,'Karakteres férfi öltönyös megjelenés.','ferfi'],
 ['Riviera Evening Dress','prive',87000,'Női estélyi hangulat prémium kiegészítőkkel.','no'],
 ['Signature Gentleman','prive',89000,'Férfi eseményruhatár visszafogott eleganciával.','ferfi'],
 ['Suite Celebration Dress','prive',92000,'Női ünnepi megjelenés különleges alkalmakra.','no']
];
const extraJewels = [
 ['City Gold Pendant','essential',16000,'Finom nyaklánc női városi megjelenéshez.','no'],
 ['Gentleman Steel Watch','essential',18000,'Acélszínű férfi óra inspirálta kollekció.','ferfi'],
 ['Pearl Daylight','essential',19000,'Világos gyöngyhatású női kiegészítők.','no'],
 ['Layered Gold Edit','signature',27000,'Rétegezett női nyakláncok hangulata.','no'],
 ['Classic Wrist Selection','signature',29000,'Klasszikus férfi órás összeállítás.','ferfi'],
 ['Evening Crystal Details','signature',32000,'Csillogó női alkalmi részletek.','no'],
 ['Golden Statement','signature',36000,'Hangsúlyos aranyszínű női ékszerválogatás.','no'],
 ['Minimal Link Duo','signature',38000,'Uniszex karkötő- és lánchangulat.','uniszex'],
 ['Private Watch Collection','prive',58000,'Férfi óraválogatás exkluzív alkalmakra.','ferfi'],
 ['Black Tie Timepiece','prive',64000,'Férfi alkalmi óra inspirálta kiegészítők.','ferfi'],
 ['Gold Leaf Selection','prive',71000,'Női levélmintás aranyszínű ékszerek.','no'],
 ['Vintage Pearl Collection','prive',84000,'Női vintage gyöngy- és aranyszínű összeállítás.','no']
];
function assignCovers(genders, pools) {
 const covers = []; const used = new Set();
 for(const pass of ['ferfi','no','uniszex']) genders.forEach((gender,i)=>{
  if(gender!==pass)return;
  covers[i]=pools[gender].find(url=>!used.has(url));
  if(!covers[i])throw new Error('Nincs külön borítókép: '+gender+' '+i);
  used.add(covers[i]);
 });
 return covers;
}
function clothingGallery(index, gender) {
 const pools={ferfi:men,no:women,uniszex:men.concat(women)};
 const genders=clothingGender.concat(extraClothes.map(r=>r[4]));
 const cover=assignCovers(genders,pools)[index]; const pool=pools[gender];
 const start=pool.indexOf(cover);
 return Array.from({length:4},(_,j)=>pool[(start+j*3)%pool.length]);
}
function jewelryGallery(index) {
 const watches=[1,3,5,8,20,21].map(i=>jewels[i]);
 const pools={ferfi:watches,no:jewels.filter(url=>!watches.includes(url)),uniszex:jewels};
 const genders=jewelryGender.concat(extraJewels.map(r=>r[4]));
 const gender=genders[index];const cover=assignCovers(genders,pools)[index];const pool=pools[gender];
 const start=pool.indexOf(cover);
 return Array.from({length:4},(_,j)=>pool[(start+j)%pool.length]);
}
module.exports = {men,women,jewels,clothingGender,jewelryGender,extraClothes,extraJewels,clothingGallery,jewelryGallery};
