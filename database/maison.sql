-- MAISON 2.0 - XAMPP MySQL / MariaDB, phpMyAdmin import
-- Nem töröl meglévő adatbázist vagy táblát. Friss adatbázisba importálandó.
CREATE DATABASE IF NOT EXISTS maison_projekt CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE maison_projekt;
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS kategoriak (
 kod VARCHAR(20) PRIMARY KEY,
 nev VARCHAR(50) NOT NULL,
 cimke VARCHAR(100) NOT NULL,
 leiras VARCHAR(255) NOT NULL,
 sorrend INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ingatlanok (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nev VARCHAR(150) NOT NULL,
 helyszin VARCHAR(100) NOT NULL,
 kategoria VARCHAR(20) NOT NULL,
 ar INT UNSIGNED NOT NULL,
 ferohely TINYINT UNSIGNED NOT NULL,
 leiras TEXT NOT NULL,
 kep VARCHAR(2048) NOT NULL,
 kepek_json LONGTEXT NULL,
 CHECK (kepek_json IS NULL OR JSON_VALID(kepek_json)),
 aktiv TINYINT NOT NULL DEFAULT 1,
 FOREIGN KEY (kategoria) REFERENCES kategoriak(kod),
 CHECK (ar > 0), CHECK (ferohely > 0), CHECK (aktiv IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS autok (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nev VARCHAR(150) NOT NULL,
 kategoria VARCHAR(20) NOT NULL,
 ar INT UNSIGNED NOT NULL,
 leiras TEXT NOT NULL,
 kep VARCHAR(2048) NOT NULL,
 kepek_json LONGTEXT NULL,
 CHECK (kepek_json IS NULL OR JSON_VALID(kepek_json)),
 aktiv TINYINT NOT NULL DEFAULT 1,
 FOREIGN KEY (kategoria) REFERENCES kategoriak(kod),
 CHECK (ar > 0), CHECK (aktiv IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ruhak (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nev VARCHAR(150) NOT NULL,
 kategoria VARCHAR(20) NOT NULL,
 ar INT UNSIGNED NOT NULL,
 leiras TEXT NOT NULL,
 kep VARCHAR(2048) NOT NULL,
 kepek_json LONGTEXT NULL,
 CHECK (kepek_json IS NULL OR JSON_VALID(kepek_json)),
 aktiv TINYINT NOT NULL DEFAULT 1,
 FOREIGN KEY (kategoria) REFERENCES kategoriak(kod),
 CHECK (ar > 0), CHECK (aktiv IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ekszerek (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nev VARCHAR(150) NOT NULL,
 kategoria VARCHAR(20) NOT NULL,
 ar INT UNSIGNED NOT NULL,
 leiras TEXT NOT NULL,
 kep VARCHAR(2048) NOT NULL,
 kepek_json LONGTEXT NULL,
 CHECK (kepek_json IS NULL OR JSON_VALID(kepek_json)),
 aktiv TINYINT NOT NULL DEFAULT 1,
 FOREIGN KEY (kategoria) REFERENCES kategoriak(kod),
 CHECK (ar > 0), CHECK (aktiv IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS csomagok (
 id INT AUTO_INCREMENT PRIMARY KEY,
 slug VARCHAR(80) NOT NULL UNIQUE,
 nev VARCHAR(150) NOT NULL,
 kategoria VARCHAR(20) NOT NULL,
 ingatlan_id INT NOT NULL,
 auto_id INT NOT NULL,
 ruha_id INT NOT NULL,
 ekszer_id INT NOT NULL,
 ar INT UNSIGNED NOT NULL,
 cimke VARCHAR(150) NOT NULL,
 leiras TEXT NOT NULL,
 aktiv TINYINT NOT NULL DEFAULT 1,
 FOREIGN KEY (kategoria) REFERENCES kategoriak(kod),
 FOREIGN KEY (ingatlan_id) REFERENCES ingatlanok(id),
 FOREIGN KEY (auto_id) REFERENCES autok(id),
 FOREIGN KEY (ruha_id) REFERENCES ruhak(id),
 FOREIGN KEY (ekszer_id) REFERENCES ekszerek(id),
 CHECK (ar > 0), CHECK (aktiv IN (0,1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS felhasznalok (
 id INT AUTO_INCREMENT PRIMARY KEY,
 nev VARCHAR(80) NOT NULL,
 email VARCHAR(150) NOT NULL UNIQUE,
 jelszo_hash VARCHAR(255) NOT NULL,
 szerep ENUM('ugyfel','admin') NOT NULL DEFAULT 'ugyfel',
 letrehozva TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS munkamenetek (
 token_hash CHAR(64) PRIMARY KEY,
 felhasznalo_id INT NOT NULL,
 lejar DATETIME NOT NULL,
 FOREIGN KEY (felhasznalo_id) REFERENCES felhasznalok(id) ON DELETE CASCADE,
 INDEX idx_lejar (lejar)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS kedvencek (
 felhasznalo_id INT NOT NULL,
 csomag_id INT NOT NULL,
 PRIMARY KEY (felhasznalo_id,csomag_id),
 FOREIGN KEY (felhasznalo_id) REFERENCES felhasznalok(id) ON DELETE CASCADE,
 FOREIGN KEY (csomag_id) REFERENCES csomagok(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS erdeklodesek (
 id INT AUTO_INCREMENT PRIMARY KEY,
 felhasznalo_id INT NULL,
 csomag_id INT NULL,
 ingatlan_id INT NOT NULL,
 auto_id INT NOT NULL,
 ruha_id INT NOT NULL,
 ekszer_id INT NOT NULL,
 nev VARCHAR(80) NOT NULL,
 email VARCHAR(150) NOT NULL,
 uzenet VARCHAR(1000) NOT NULL DEFAULT '',
 erkezes DATE NOT NULL,
 ejszakak TINYINT UNSIGNED NOT NULL,
 napi_alap INT UNSIGNED NOT NULL,
 napi_felar INT UNSIGNED NOT NULL,
 osszeg INT UNSIGNED NOT NULL,
 tetelek_json LONGTEXT NOT NULL,
 allapot ENUM('uj','feldolgozas','lezart') NOT NULL DEFAULT 'uj',
 letrehozva TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (felhasznalo_id) REFERENCES felhasznalok(id) ON DELETE SET NULL,
 FOREIGN KEY (csomag_id) REFERENCES csomagok(id),
 FOREIGN KEY (ingatlan_id) REFERENCES ingatlanok(id),
 FOREIGN KEY (auto_id) REFERENCES autok(id),
 FOREIGN KEY (ruha_id) REFERENCES ruhak(id),
 FOREIGN KEY (ekszer_id) REFERENCES ekszerek(id),
 CHECK (ejszakak BETWEEN 1 AND 14),
 CHECK (JSON_VALID(tetelek_json)),
 INDEX idx_felhasznalo_datum (felhasznalo_id,letrehozva)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Előre feltöltött kínálat. Újraimportálva az azonosítók nem duplázódnak.

INSERT IGNORE INTO kategoriak (kod,nev,cimke,leiras,sorrend) VALUES
('essential','Essential','BUDGET, ÚJRAGONDOLVA','Az első lépés is lehet emlékezetes.',1),
('signature','Signature','KÖZÉPKATEGÓRIA','Amikor minden részlet rólad szól.',2),
('prive','Privé','A LUXUS CSÚCSA','Kivételes helyek. Különleges élmények.',3);

INSERT IGNORE INTO ingatlanok (id,nev,helyszin,kategoria,ar,ferohely,leiras,kep,aktiv) VALUES
(1,'Duna Design Loft','BUDAPEST','essential',65000,2,'Világos loft a belvárosban, kényelmes nappalival és városi panorámával.','https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=82',1),
(2,'Lakeview Apartman','SIÓFOK','essential',72000,2,'Tóparti apartman erkéllyel, nyugodt reggelekhez és esti sétákhoz.','https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=82',1),
(3,'Forest Glass House','NOSZVAJ','essential',79000,2,'Üvegfelületekkel nyitott erdei ház, saját pihenőterasszal.','https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1000&q=82',1),
(4,'Marina Studio','BALATONFÜRED','essential',85000,2,'Prémium stúdió a kikötő közelében, friss, mediterrán részletekkel.','https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=1000&q=82',1),
(5,'Riviera Pool Villa','BALATONFÜRED','signature',125000,4,'Tágas villa medencével és panorámás terasszal.','https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1000&q=82',1),
(6,'Hillside Residence','ETYEK','signature',139000,4,'Modern rezidencia a dombok között, közös vacsorákhoz kialakított térrel.','https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=82',1),
(7,'Lakeside Garden Villa','TIHANY','signature',149000,4,'Kertes villa, nagy nappali és szabad levegőn tölthető esték.','https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=82',1),
(8,'Danube Sky Apartment','BUDAPEST','signature',159000,2,'Felső emeleti apartman, tágas terekkel és városi kilátással.','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=82',1),
(9,'Skyline Private Penthouse','BUDAPEST','prive',220000,4,'Privát tetőterasz, nagy belmagasság és személyes pihenőterek.','https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1000&q=82',1),
(10,'Azure Lake Estate','TIHANY','prive',259000,6,'Tágas tóparti birtokhangulat, kényelmes lakóterekkel.','https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=82',1),
(11,'Panorama Spa Villa','SZENTENDRE','prive',279000,6,'Exkluzív panorámavilla saját wellnesshangulattal.','https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=82',1),
(12,'Royal Hill Retreat','BUDAÖRS','prive',310000,6,'Csendes domboldali rezidencia különleges alkalmakra.','https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1000&q=82',1);

INSERT IGNORE INTO autok (id,nev,kategoria,ar,leiras,kep,aktiv) VALUES
(1,'Porsche Panamera','essential',55000,'Sportos prémium túraautó egy lendületes hétvégéhez.','https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=82',1),
(2,'BMW M3 Sedan','essential',59000,'Sportlimuzin városi utakhoz és panorámás kirándulásokhoz.','https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=82',1),
(3,'Audi R8 Coupé','essential',62000,'Különleges sportkupé elegáns, határozott karakterrel.','https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1000&q=82',1),
(4,'Ford Mustang GT','essential',68000,'Karakteres V8-as sportkupé, klasszikus amerikai hangulattal.','https://images.unsplash.com/photo-1494905998402-395d579af36f?auto=format&fit=crop&w=1000&q=82',1),
(5,'Ferrari 458 Italia','signature',110000,'Ikonikus olasz sportautó a kanyargós utak kedvelőinek.','https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1000&q=82',1),
(6,'Chevrolet Camaro ZL1','signature',119000,'Erős sportkupé különleges hétvégi vezetési élményhez.','https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=82',1),
(7,'Mercedes-AMG GT R','signature',129000,'Sportos elegancia, látványos megjelenéssel.','https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=82',1),
(8,'Chevrolet Camaro SS','signature',139000,'Amerikai sportautó, figyelemfelkeltő vonalakkal.','https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=82',1),
(9,'Mercedes-AMG GT 4-Door','prive',180000,'Nagy túraautós hangulat és karakteres formák.','https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=1000&q=82',1),
(10,'McLaren 720S','prive',219000,'Különleges sportautó egy megismételhetetlen naphoz.','https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1000&q=82',1),
(11,'Ferrari LaFerrari','prive',289000,'Olasz hiperautó exkluzív alkalmakra.','https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1000&q=82',1),
(12,'Lamborghini Huracán','prive',329000,'Látványos szupersportautó exkluzív összeállításokhoz.','https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1000&q=82',1);

INSERT IGNORE INTO ruhak (id,nev,kategoria,ar,leiras,kep,aktiv) VALUES
(1,'City Smart Casual','essential',18000,'Ing, nadrág és könnyed kabát városi programokhoz.','https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=82',1),
(2,'Coastal Linen Set','essential',22000,'Lenvászon hangulatú nyári összeállítás.','https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=82',1),
(3,'Urban Weekend','essential',24000,'Letisztult hétvégi megjelenés kényelmes darabokkal.','https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=82',1),
(4,'Minimal Evening','essential',26000,'Visszafogott esti öltözék semleges színekkel.','https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1000&q=82',1),
(5,'Mediterranean Edit','signature',35000,'Világos, harmonizáló kapszularuhatár tóparti pihenéshez.','https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=82',1),
(6,'Tailored Business','signature',39000,'Szabott zakó és elegáns üzleti megjelenés.','https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1000&q=82',1),
(7,'Silk Evening Dress','signature',42000,'Selyemhatású estélyi összeállítás válogatott kiegészítőkkel.','https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=82',1),
(8,'Quiet Luxury Weekend','signature',45000,'Minőségi alapdarabok visszafogott hétvégi eleganciával.','https://images.unsplash.com/photo-1551232864-3f0890e580d9?auto=format&fit=crop&w=1000&q=82',1),
(9,'Bold Streetwear','prive',65000,'Karakteres designer hangulatú ruhatár feltűnő színekkel.','https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=82',1),
(10,'Executive Blue Suit','prive',72000,'Ünnepi öltönyösszeállítás elegáns eseményhez.','https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=82',1),
(11,'Couture Weekend','prive',79000,'Különleges szabásvonalak és karakteres hétvégi megjelenés.','https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=82',1),
(12,'Blue Summer Dress','prive',85000,'Könnyed kék ruha nyári városi programokhoz.','https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=82',1);

INSERT IGNORE INTO ekszerek (id,nev,kategoria,ar,leiras,kep,aktiv) VALUES
(1,'Minimal Silver Set','essential',11000,'Visszafogott ezüstszínű kiegészítők.','https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1000&q=82',1),
(2,'Classic Leather Watch','essential',13000,'Klasszikus bőrszíjas óra, hétköznapi eleganciához.','https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=82',1),
(3,'Green Stone Accent','essential',15000,'Zöld köves hangulatú, finom női kiegészítőszett.','https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=82',1),
(4,'Modern Smartwatch Set','essential',17000,'Letisztult okosóra és modern kiegészítők.','https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=82',1),
(5,'Mediterranean Gold','signature',19000,'Meleg aranyszínű nyári ékszerválogatás.','https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1000&q=82',1),
(6,'Executive Watch','signature',24000,'Elegáns óra üzleti és esti megjelenéshez.','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1000&q=82',1),
(7,'Sapphire Evening','signature',29000,'Kék köves hangulatú alkalmi kiegészítők.','https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1000&q=82',1),
(8,'Rose Gold Selection','signature',34000,'Rózsaarany színvilágú harmonikus válogatás.','https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1000&q=82',1),
(9,'Digital Luxury Watch','prive',44000,'Prémium digitális óraválogatás a modern megjelenéshez.','https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1000&q=82',1),
(10,'Diamond Mood','prive',59000,'Csillogó alkalmi ékszerösszeállítás.','https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1000&q=82',1),
(11,'Golden Link Collection','prive',69000,'Aranyszínű kiemelt karkötő- és ékszerszett.','https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1000&q=82',1),
(12,'Pearl Evening','prive',79000,'Gyöngyhangulatú árnyalatok ünnepi alkalmakra.','https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=82',1);

INSERT IGNORE INTO csomagok (id,slug,nev,kategoria,ingatlan_id,auto_id,ruha_id,ekszer_id,ar,cimke,leiras,aktiv) VALUES
(1,'city','The City Escape','essential',1,1,1,1,149000,'A te első MAISON-élményed','Világos loft a belvárosban, kényelmes nappalival és városi panorámával. A csomag része: Porsche Panamera, City Smart Casual és Minimal Silver Set. Minden ár szemléltető, a fotók illusztrációk.',1),
(2,'marina','The Marina Drive','essential',2,2,2,2,166000,'Gondosan összeválogatva','Tóparti apartman erkéllyel, nyugodt reggelekhez és esti sétákhoz. A csomag része: BMW M3 Sedan, Coastal Linen Set és Classic Leather Watch. Minden ár szemléltető, a fotók illusztrációk.',1),
(3,'forest','The Forest Hideaway','essential',3,3,3,3,180000,'Természet és stílus','Üvegfelületekkel nyitott erdei ház, saját pihenőterasszal. A csomag része: Audi R8 Coupé, Urban Weekend és Green Stone Accent. Minden ár szemléltető, a fotók illusztrációk.',1),
(4,'harbour','The Harbour Weekend','essential',4,4,4,4,196000,'Könnyed hétvége','Prémium stúdió a kikötő közelében, friss, mediterrán részletekkel. A csomag része: Ford Mustang GT, Minimal Evening és Modern Smartwatch Set. Minden ár szemléltető, a fotók illusztrációk.',1),
(5,'riviera','The Riviera Edit','signature',5,5,5,5,289000,'A te első MAISON-élményed','Tágas villa medencével és panorámás terasszal. A csomag része: Ferrari 458 Italia, Mediterranean Edit és Mediterranean Gold. Minden ár szemléltető, a fotók illusztrációk.',1),
(6,'hills','The Hills Retreat','signature',6,6,6,6,321000,'Gondosan összeválogatva','Modern rezidencia a dombok között, közös vacsorákhoz kialakított térrel. A csomag része: Chevrolet Camaro ZL1, Tailored Business és Executive Watch. Minden ár szemléltető, a fotók illusztrációk.',1),
(7,'lake-garden','The Lake Garden','signature',7,7,7,7,349000,'Természet és stílus','Kertes villa, nagy nappali és szabad levegőn tölthető esték. A csomag része: Mercedes-AMG GT R, Silk Evening Dress és Sapphire Evening. Minden ár szemléltető, a fotók illusztrációk.',1),
(8,'danube','The Danube Suite','signature',8,8,8,8,377000,'Könnyed hétvége','Felső emeleti apartman, tágas terekkel és városi kilátással. A csomag része: Chevrolet Camaro SS, Quiet Luxury Weekend és Rose Gold Selection. Minden ár szemléltető, a fotók illusztrációk.',1),
(9,'skyline','The Skyline Suite','prive',9,9,9,9,509000,'A te első MAISON-élményed','Privát tetőterasz, nagy belmagasság és személyes pihenőterek. A csomag része: Mercedes-AMG GT 4-Door, Bold Streetwear és Digital Luxury Watch. Minden ár szemléltető, a fotók illusztrációk.',1),
(10,'azure','The Azure Escape','prive',10,10,10,10,609000,'Gondosan összeválogatva','Tágas tóparti birtokhangulat, kényelmes lakóterekkel. A csomag része: McLaren 720S, Executive Blue Suit és Diamond Mood. Minden ár szemléltető, a fotók illusztrációk.',1),
(11,'panorama','The Panorama Collection','prive',11,11,11,11,716000,'Természet és stílus','Exkluzív panorámavilla saját wellnesshangulattal. A csomag része: Ferrari LaFerrari, Couture Weekend és Golden Link Collection. Minden ár szemléltető, a fotók illusztrációk.',1),
(12,'royal','The Royal Retreat','prive',12,12,12,12,803000,'Könnyed hétvége','Csendes domboldali rezidencia különleges alkalmakra. A csomag része: Lamborghini Huracán, Blue Summer Dress és Pearl Evening. Minden ár szemléltető, a fotók illusztrációk.',1);

UPDATE ingatlanok SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;

UPDATE autok SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;

UPDATE ruhak SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;

UPDATE ekszerek SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;

-- MAISON 3.0 - adatmegőrző frissítés a korábbi 2.2 adatbázishoz.
-- phpMyAdmin / Importálás. XAMPP MySQL/MariaDB, utf8mb4.
USE maison_projekt;
SET @sql = IF((SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='erdeklodesek' AND COLUMN_NAME='opciok_json') = 0,
 'ALTER TABLE erdeklodesek ADD COLUMN opciok_json LONGTEXT NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
CREATE TABLE IF NOT EXISTS kosar_tetelek (
 id INT AUTO_INCREMENT PRIMARY KEY,
 felhasznalo_id INT NOT NULL,
 valasztas_json LONGTEXT NOT NULL CHECK (JSON_VALID(valasztas_json)),
 letrehozva TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (felhasznalo_id) REFERENCES felhasznalok(id) ON DELETE CASCADE,
 INDEX ix_kosar_felhasznalo (felhasznalo_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS demo_rendelesek (
 id INT AUTO_INCREMENT PRIMARY KEY,
 felhasznalo_id INT NOT NULL,
 nev VARCHAR(80) NOT NULL,
 email VARCHAR(150) NOT NULL,
 osszeg BIGINT NOT NULL,
 tetelek_json LONGTEXT NOT NULL CHECK (JSON_VALID(tetelek_json)),
 keres_kulcs VARCHAR(36) NOT NULL,
 letrehozva TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (felhasznalo_id) REFERENCES felhasznalok(id) ON DELETE CASCADE,
 UNIQUE KEY uq_demo_keres (felhasznalo_id,keres_kulcs)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Minden demo_rendelesek rekord kizárólag demó, nem fizetés és nem foglalás.
