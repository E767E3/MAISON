// Kitalált kínálat és illusztratív bérleti árak. A képek hangulatfotók.
const ingatlanok = [
 ['Duna Design Loft','BUDAPEST','essential',65000,2,'Világos loft a belvárosban, kényelmes nappalival és városi panorámával.'],
 ['Lakeview Apartman','SIÓFOK','essential',72000,2,'Tóparti apartman erkéllyel, nyugodt reggelekhez és esti sétákhoz.'],
 ['Forest Glass House','NOSZVAJ','essential',79000,2,'Üvegfelületekkel nyitott erdei ház, saját pihenőterasszal.'],
 ['Marina Studio','BALATONFÜRED','essential',85000,2,'Prémium stúdió a kikötő közelében, friss, mediterrán részletekkel.'],
 ['Riviera Pool Villa','BALATONFÜRED','signature',125000,4,'Tágas villa medencével és panorámás terasszal.'],
 ['Hillside Residence','ETYEK','signature',139000,4,'Modern rezidencia a dombok között, közös vacsorákhoz kialakított térrel.'],
 ['Lakeside Garden Villa','TIHANY','signature',149000,4,'Kertes villa, nagy nappali és szabad levegőn tölthető esték.'],
 ['Danube Sky Apartment','BUDAPEST','signature',159000,2,'Felső emeleti apartman, tágas terekkel és városi kilátással.'],
 ['Skyline Private Penthouse','BUDAPEST','prive',220000,4,'Privát tetőterasz, nagy belmagasság és személyes pihenőterek.'],
 ['Azure Lake Estate','TIHANY','prive',259000,6,'Tágas tóparti birtokhangulat, kényelmes lakóterekkel.'],
 ['Panorama Spa Villa','SZENTENDRE','prive',279000,6,'Exkluzív panorámavilla saját wellnesshangulattal.'],
 ['Royal Hill Retreat','BUDAÖRS','prive',310000,6,'Csendes domboldali rezidencia különleges alkalmakra.']
];
const autok = [
 ['Porsche Panamera','essential',55000,'Sportos prémium túraautó egy lendületes hétvégéhez.'],
 ['BMW M3 Sedan','essential',59000,'Sportlimuzin városi utakhoz és panorámás kirándulásokhoz.'],
 ['Audi R8 Coupé','essential',62000,'Különleges sportkupé elegáns, határozott karakterrel.'],
 ['Ford Mustang GT','essential',68000,'Karakteres V8-as sportkupé, klasszikus amerikai hangulattal.'],
 ['Ferrari 458 Italia','signature',110000,'Ikonikus olasz sportautó a kanyargós utak kedvelőinek.'],
 ['Chevrolet Camaro ZL1','signature',119000,'Erős sportkupé különleges hétvégi vezetési élményhez.'],
 ['Mercedes-AMG GT R','signature',129000,'Sportos elegancia, látványos megjelenéssel.'],
 ['Chevrolet Camaro SS','signature',139000,'Amerikai sportautó, figyelemfelkeltő vonalakkal.'],
 ['Mercedes-AMG GT 4-Door','prive',180000,'Nagy túraautós hangulat és karakteres formák.'],
 ['McLaren 720S','prive',219000,'Különleges sportautó egy megismételhetetlen naphoz.'],
 ['Ferrari LaFerrari','prive',289000,'Olasz hiperautó exkluzív alkalmakra.'],
 ['Lamborghini Huracán','prive',329000,'Látványos szupersportautó exkluzív összeállításokhoz.']
];
const ruhak = [
 ['City Smart Casual','essential',18000,'Ing, nadrág és könnyed kabát városi programokhoz.'],
 ['Coastal Linen Set','essential',22000,'Lenvászon hangulatú nyári összeállítás.'],
 ['Urban Weekend','essential',24000,'Letisztult hétvégi megjelenés kényelmes darabokkal.'],
 ['Minimal Evening','essential',26000,'Visszafogott esti öltözék semleges színekkel.'],
 ['Mediterranean Edit','signature',35000,'Világos, harmonizáló kapszularuhatár tóparti pihenéshez.'],
 ['Tailored Business','signature',39000,'Szabott zakó és elegáns üzleti megjelenés.'],
 ['Silk Evening Dress','signature',42000,'Selyemhatású estélyi összeállítás válogatott kiegészítőkkel.'],
 ['Quiet Luxury Weekend','signature',45000,'Minőségi alapdarabok visszafogott hétvégi eleganciával.'],
 ['Bold Streetwear','prive',65000,'Karakteres designer hangulatú ruhatár feltűnő színekkel.'],
 ['Executive Blue Suit','prive',72000,'Ünnepi öltönyösszeállítás elegáns eseményhez.'],
 ['Couture Weekend','prive',79000,'Különleges szabásvonalak és karakteres hétvégi megjelenés.'],
 ['Blue Summer Dress','prive',85000,'Könnyed kék ruha nyári városi programokhoz.']
];
const ekszerek = [
 ['Minimal Silver Set','essential',11000,'Visszafogott ezüstszínű kiegészítők.'],
 ['Classic Leather Watch','essential',13000,'Klasszikus bőrszíjas óra, hétköznapi eleganciához.'],
 ['Green Stone Accent','essential',15000,'Zöld köves hangulatú, finom női kiegészítőszett.'],
 ['Modern Smartwatch Set','essential',17000,'Letisztult okosóra és modern kiegészítők.'],
 ['Mediterranean Gold','signature',19000,'Meleg aranyszínű nyári ékszerválogatás.'],
 ['Executive Watch','signature',24000,'Elegáns óra üzleti és esti megjelenéshez.'],
 ['Sapphire Evening','signature',29000,'Kék köves hangulatú alkalmi kiegészítők.'],
 ['Rose Gold Selection','signature',34000,'Rózsaarany színvilágú harmonikus válogatás.'],
 ['Digital Luxury Watch','prive',44000,'Prémium digitális óraválogatás a modern megjelenéshez.'],
 ['Diamond Mood','prive',59000,'Csillogó alkalmi ékszerösszeállítás.'],
 ['Golden Link Collection','prive',69000,'Aranyszínű kiemelt karkötő- és ékszerszett.'],
 ['Pearl Evening','prive',79000,'Gyöngyhangulatú árnyalatok ünnepi alkalmakra.']
];
const photos = {
 ingatlanok:['1600210492486-724fe5c67fb0','1600607687920-4e2a09cf159d','1449158743715-0a90ebb6d2d8','1600210491892-03d54c0aaf87','1613977257363-707ba9348227','1600566753086-00f18fb6b3ea','1600047509807-ba8f99d2cdde','1600607687939-ce8a6c25118c','1600607687920-4e2a09cf159d','1600585154340-be6161a56a0c','1600566753190-17f0baa2a6c3','1600607688969-a5bfcd646154'],
 autok:['1503376780353-7e6692767b70','1555215695-3004980ad54e','1606664515524-ed2f786a0bd6','1494905998402-395d579af36f','1503736334956-4c8f8e92946d','1492144534655-ae79c964c9d7','1618843479313-40f8afb4b4d8','1552519507-da3b142c6e3d','1553440569-bcc63803a83d','1542362567-b07e54358753','1583121274602-3e2820c69888','1544829099-b9a0c07fad1a'],
 ruhak:['1591047139829-d91aecb6caea','1598033129183-c4f50c736f10','1551028719-00167b16eac5','1594633312681-425c7b97ccd1','1596755094514-f87e34085b2c','1594938298603-c8148c4dae35','1595777457583-95e059d581b8','1551232864-3f0890e580d9','1515886657613-9f3515b0c78f','1617137968427-85924c800a22','1483985988355-763728e1935b','1539109136881-3be0616acf4b'],
 ekszerek:['1617038220319-276d3cfab638','1524805444758-089113d48a6d','1535632066927-ab7c9ab60908','1523275335684-37898b6baf30','1611652022419-a9419f74343d','1547996160-81dfa63595aa','1599643477877-530eb83abc8e','1611591437281-460bfbe1220a','1508685096489-7aacd43bd3b1','1605100804763-247f67b3557e','1602173574767-37ac01994b2a','1515562141207-7a88fb7ce338']
};
// A nyolcadik és kilencedik enteriőr se ugyanazt a forrásképet használja.
photos.ingatlanok[8]='1600607687644-c7171b42498f';
const names=['The City Escape','The Marina Drive','The Forest Hideaway','The Harbour Weekend','The Riviera Edit','The Hills Retreat','The Lake Garden','The Danube Suite','The Skyline Suite','The Azure Escape','The Panorama Collection','The Royal Retreat'];
const slugs=['city','marina','forest','harbour','riviera','hills','lake-garden','danube','skyline','azure','panorama','royal'];
module.exports={ingatlanok,autok,ruhak,ekszerek,photos,names,slugs};
