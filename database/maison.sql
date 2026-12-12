-- MAISON 3.3 – EGYETLEN IMPORTFÁJL
-- Új telepítéshez és 2.x/3.x frissítéshez is. A saját adatokról import előtt készíts mentést.
-- Nem töröl táblákat, fiókokat vagy rendeléseket. A hiányzó mintarekordokat INSERT IGNORE tölti fel.


-- MAISON 2.0 - XAMPP MySQL / MariaDB, phpMyAdmin import
-- Táblák létrehozása; a meglévő adatok megmaradnak.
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


-- MAISON 2.1: meglévő adatbázis képlinkjeinek átállítása.
-- Nem töröl felhasználót, érdeklődést vagy saját, már internetes képlinket.
USE maison_projekt;
SET NAMES utf8mb4;
ALTER TABLE ingatlanok MODIFY kep VARCHAR(2048) NOT NULL;
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=82' WHERE id=1 AND kep='/kepek/ingatlanok-1.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=82' WHERE id=2 AND kep='/kepek/ingatlanok-2.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1000&q=82' WHERE id=3 AND kep='/kepek/ingatlanok-3.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=1000&q=82' WHERE id=4 AND kep='/kepek/ingatlanok-4.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1000&q=82' WHERE id=5 AND kep='/kepek/ingatlanok-5.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=82' WHERE id=6 AND kep='/kepek/ingatlanok-6.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=82' WHERE id=7 AND kep='/kepek/ingatlanok-7.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=82' WHERE id=8 AND kep='/kepek/ingatlanok-8.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600607687644-c7171b42498f?auto=format&fit=crop&w=1000&q=82' WHERE id=9 AND kep='/kepek/ingatlanok-9.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=82' WHERE id=10 AND kep='/kepek/ingatlanok-10.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=82' WHERE id=11 AND kep='/kepek/ingatlanok-11.jpg';
UPDATE ingatlanok SET kep='https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1000&q=82' WHERE id=12 AND kep='/kepek/ingatlanok-12.jpg';
ALTER TABLE autok MODIFY kep VARCHAR(2048) NOT NULL;
UPDATE autok SET kep='https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=82' WHERE id=1 AND kep='/kepek/autok-1.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1000&q=82' WHERE id=2 AND kep='/kepek/autok-2.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?auto=format&fit=crop&w=1000&q=82' WHERE id=3 AND kep='/kepek/autok-3.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1494905998402-395d579af36f?auto=format&fit=crop&w=1000&q=82' WHERE id=4 AND kep='/kepek/autok-4.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1000&q=82' WHERE id=5 AND kep='/kepek/autok-5.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=82' WHERE id=6 AND kep='/kepek/autok-6.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?auto=format&fit=crop&w=1000&q=82' WHERE id=7 AND kep='/kepek/autok-7.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=82' WHERE id=8 AND kep='/kepek/autok-8.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=1000&q=82' WHERE id=9 AND kep='/kepek/autok-9.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1542362567-b07e54358753?auto=format&fit=crop&w=1000&q=82' WHERE id=10 AND kep='/kepek/autok-10.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1000&q=82' WHERE id=11 AND kep='/kepek/autok-11.jpg';
UPDATE autok SET kep='https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=1000&q=82' WHERE id=12 AND kep='/kepek/autok-12.jpg';
ALTER TABLE ruhak MODIFY kep VARCHAR(2048) NOT NULL;
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=82' WHERE id=1 AND kep='/kepek/ruhak-1.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=82' WHERE id=2 AND kep='/kepek/ruhak-2.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=82' WHERE id=3 AND kep='/kepek/ruhak-3.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1000&q=82' WHERE id=4 AND kep='/kepek/ruhak-4.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=82' WHERE id=5 AND kep='/kepek/ruhak-5.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1000&q=82' WHERE id=6 AND kep='/kepek/ruhak-6.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=82' WHERE id=7 AND kep='/kepek/ruhak-7.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1551232864-3f0890e580d9?auto=format&fit=crop&w=1000&q=82' WHERE id=8 AND kep='/kepek/ruhak-8.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=82' WHERE id=9 AND kep='/kepek/ruhak-9.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=82' WHERE id=10 AND kep='/kepek/ruhak-10.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=82' WHERE id=11 AND kep='/kepek/ruhak-11.jpg';
UPDATE ruhak SET kep='https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=82' WHERE id=12 AND kep='/kepek/ruhak-12.jpg';
ALTER TABLE ekszerek MODIFY kep VARCHAR(2048) NOT NULL;
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1000&q=82' WHERE id=1 AND kep='/kepek/ekszerek-1.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=82' WHERE id=2 AND kep='/kepek/ekszerek-2.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=82' WHERE id=3 AND kep='/kepek/ekszerek-3.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=82' WHERE id=4 AND kep='/kepek/ekszerek-4.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1000&q=82' WHERE id=5 AND kep='/kepek/ekszerek-5.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1000&q=82' WHERE id=6 AND kep='/kepek/ekszerek-6.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1000&q=82' WHERE id=7 AND kep='/kepek/ekszerek-7.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1000&q=82' WHERE id=8 AND kep='/kepek/ekszerek-8.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1000&q=82' WHERE id=9 AND kep='/kepek/ekszerek-9.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1000&q=82' WHERE id=10 AND kep='/kepek/ekszerek-10.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1000&q=82' WHERE id=11 AND kep='/kepek/ekszerek-11.jpg';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=82' WHERE id=12 AND kep='/kepek/ekszerek-12.jpg';


-- MAISON 2.2: többképes galéria. Meglévő adatokat és borítókat megőriz.
USE maison_projekt;
SET NAMES utf8mb4;
SET @gallery_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'ingatlanok' AND column_name = 'kepek_json') = 0, 'ALTER TABLE ingatlanok ADD COLUMN kepek_json LONGTEXT NULL', 'SELECT 1');
PREPARE gallery_stmt FROM @gallery_sql;
EXECUTE gallery_stmt;
DEALLOCATE PREPARE gallery_stmt;
UPDATE ingatlanok SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;
SET @gallery_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'autok' AND column_name = 'kepek_json') = 0, 'ALTER TABLE autok ADD COLUMN kepek_json LONGTEXT NULL', 'SELECT 1');
PREPARE gallery_stmt FROM @gallery_sql;
EXECUTE gallery_stmt;
DEALLOCATE PREPARE gallery_stmt;
UPDATE autok SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;
SET @gallery_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'ruhak' AND column_name = 'kepek_json') = 0, 'ALTER TABLE ruhak ADD COLUMN kepek_json LONGTEXT NULL', 'SELECT 1');
PREPARE gallery_stmt FROM @gallery_sql;
EXECUTE gallery_stmt;
DEALLOCATE PREPARE gallery_stmt;
UPDATE ruhak SET kepek_json = JSON_ARRAY(kep) WHERE kepek_json IS NULL;
SET @gallery_sql = IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'ekszerek' AND column_name = 'kepek_json') = 0, 'ALTER TABLE ekszerek ADD COLUMN kepek_json LONGTEXT NULL', 'SELECT 1');
PREPARE gallery_stmt FROM @gallery_sql;
EXECUTE gallery_stmt;
DEALLOCATE PREPARE gallery_stmt;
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


-- MAISON 3.2: meglevő adatokat megőrző frissítés. Előtte készíts mentést.
USE maison_projekt;
SET NAMES utf8mb4;
SET @ddl=IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='ruhak' AND column_name='nem')=0,"ALTER TABLE ruhak ADD nem ENUM('ferfi','no','uniszex') NOT NULL DEFAULT 'uniszex'","SELECT 1");
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl=IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='ekszerek' AND column_name='nem')=0,"ALTER TABLE ekszerek ADD nem ENUM('ferfi','no','uniszex') NOT NULL DEFAULT 'uniszex'","SELECT 1");
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;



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



-- MAISON 3.2: meglevő adatokat megőrző frissítés. Előtte készíts mentést.
USE maison_projekt;
SET NAMES utf8mb4;
SET @ddl=IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='ruhak' AND column_name='nem')=0,"ALTER TABLE ruhak ADD nem ENUM('ferfi','no','uniszex') NOT NULL DEFAULT 'uniszex'","SELECT 1");
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
SET @ddl=IF((SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='ekszerek' AND column_name='nem')=0,"ALTER TABLE ekszerek ADD nem ENUM('ferfi','no','uniszex') NOT NULL DEFAULT 'uniszex'","SELECT 1");
PREPARE stmt FROM @ddl; EXECUTE stmt; DEALLOCATE PREPARE stmt;
UPDATE ruhak SET nem='ferfi' WHERE id=1 AND nev='City Smart Casual' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/30878183/pexels-photo-30878183.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/30878183/pexels-photo-30878183.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/27496865/pexels-photo-27496865.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/30916976/pexels-photo-30916976.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/3613388/pexels-photo-3613388.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=1 AND nev='City Smart Casual' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/30878183/pexels-photo-30878183.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='ferfi' WHERE id=2 AND nev='Coastal Linen Set' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/26110308/pexels-photo-26110308.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/26110308/pexels-photo-26110308.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/14958229/pexels-photo-14958229.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19330260/pexels-photo-19330260.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/17049790/pexels-photo-17049790.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=2 AND nev='Coastal Linen Set' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/26110308/pexels-photo-26110308.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='uniszex' WHERE id=3 AND nev='Urban Weekend' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/17049790/pexels-photo-17049790.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/17049790/pexels-photo-17049790.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/24740626/pexels-photo-24740626.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/15551995/pexels-photo-15551995.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/18450572/pexels-photo-18450572.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=3 AND nev='Urban Weekend' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/17049790/pexels-photo-17049790.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='no' WHERE id=4 AND nev='Minimal Evening' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/9767827/pexels-photo-9767827.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/9767827/pexels-photo-9767827.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9767828/pexels-photo-9767828.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/6539163/pexels-photo-6539163.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/15383680/pexels-photo-15383680.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=4 AND nev='Minimal Evening' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/9767827/pexels-photo-9767827.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='no' WHERE id=5 AND nev='Mediterranean Edit' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/24740626/pexels-photo-24740626.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/24740626/pexels-photo-24740626.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/15551995/pexels-photo-15551995.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/18450572/pexels-photo-18450572.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/28755716/pexels-photo-28755716.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=5 AND nev='Mediterranean Edit' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/24740626/pexels-photo-24740626.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='ferfi' WHERE id=6 AND nev='Tailored Business' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/5264954/pexels-photo-5264954.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/5264954/pexels-photo-5264954.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29352975/pexels-photo-29352975.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/6050428/pexels-photo-6050428.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9566438/pexels-photo-9566438.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=6 AND nev='Tailored Business' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/5264954/pexels-photo-5264954.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='no' WHERE id=7 AND nev='Silk Evening Dress' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/20410884/pexels-photo-20410884.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/20410884/pexels-photo-20410884.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19488417/pexels-photo-19488417.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/10085705/pexels-photo-10085705.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/36767751/pexels-photo-36767751.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=7 AND nev='Silk Evening Dress' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/20410884/pexels-photo-20410884.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='uniszex' WHERE id=8 AND nev='Quiet Luxury Weekend' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/9566438/pexels-photo-9566438.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/9566438/pexels-photo-9566438.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/20410884/pexels-photo-20410884.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19488417/pexels-photo-19488417.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/10085705/pexels-photo-10085705.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=8 AND nev='Quiet Luxury Weekend' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1551232864-3f0890e580d9?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/9566438/pexels-photo-9566438.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='uniszex' WHERE id=9 AND nev='Bold Streetwear' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/36767751/pexels-photo-36767751.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/36767751/pexels-photo-36767751.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/5264954/pexels-photo-5264954.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29352975/pexels-photo-29352975.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/6050428/pexels-photo-6050428.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=9 AND nev='Bold Streetwear' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/36767751/pexels-photo-36767751.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='ferfi' WHERE id=10 AND nev='Executive Blue Suit' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/27496865/pexels-photo-27496865.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/27496865/pexels-photo-27496865.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/30916976/pexels-photo-30916976.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/3613388/pexels-photo-3613388.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/30878183/pexels-photo-30878183.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=10 AND nev='Executive Blue Suit' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/27496865/pexels-photo-27496865.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='no' WHERE id=11 AND nev='Couture Weekend' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/9767828/pexels-photo-9767828.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/9767828/pexels-photo-9767828.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/6539163/pexels-photo-6539163.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/15383680/pexels-photo-15383680.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9767827/pexels-photo-9767827.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=11 AND nev='Couture Weekend' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/9767828/pexels-photo-9767828.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ruhak SET nem='no' WHERE id=12 AND nev='Blue Summer Dress' AND nem='uniszex';
UPDATE ruhak SET kep='https://images.pexels.com/photos/15551995/pexels-photo-15551995.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/15551995/pexels-photo-15551995.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/18450572/pexels-photo-18450572.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/28755716/pexels-photo-28755716.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/24740626/pexels-photo-24740626.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=12 AND nev='Blue Summer Dress' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/15551995/pexels-photo-15551995.jpeg?auto=compress&cs=tinysrgb&w=1200');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(13,'Ivory Linen Gentleman','essential',23000,'Világos férfi lenvászon összeállítás nyári programokhoz. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/14958229/pexels-photo-14958229.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/14958229/pexels-photo-14958229.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19330260/pexels-photo-19330260.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/17049790/pexels-photo-17049790.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/26110308/pexels-photo-26110308.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'ferfi');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(14,'Soft City Dress','essential',25000,'Könnyed női városi összeállítás semleges árnyalatokkal. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/19488417/pexels-photo-19488417.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/19488417/pexels-photo-19488417.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/10085705/pexels-photo-10085705.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/36767751/pexels-photo-36767751.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/20410884/pexels-photo-20410884.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(15,'Weekend Tailoring','essential',27000,'Férfi zakós hétvégi megjelenés. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/29352975/pexels-photo-29352975.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/29352975/pexels-photo-29352975.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/6050428/pexels-photo-6050428.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9566438/pexels-photo-9566438.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/5264954/pexels-photo-5264954.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'ferfi');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(16,'Rose Evening Edit','signature',43000,'Női alkalmi kollekció lágy rózsaszín hangulattal. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/6539163/pexels-photo-6539163.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/6539163/pexels-photo-6539163.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/15383680/pexels-photo-15383680.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9767827/pexels-photo-9767827.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9767828/pexels-photo-9767828.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(17,'Midnight Gentleman','signature',46000,'Sötét férfi esti elegancia. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/30916976/pexels-photo-30916976.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/30916976/pexels-photo-30916976.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/3613388/pexels-photo-3613388.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/30878183/pexels-photo-30878183.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/27496865/pexels-photo-27496865.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'ferfi');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(18,'Modern Silk Mood','signature',47000,'Női selyemhatású alkalmi összeállítás. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/18450572/pexels-photo-18450572.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/18450572/pexels-photo-18450572.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/28755716/pexels-photo-28755716.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/24740626/pexels-photo-24740626.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/15551995/pexels-photo-15551995.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(19,'Grand Hotel Suit','signature',49000,'Férfi öltönykollekció ünnepi eseményekhez. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/19330260/pexels-photo-19330260.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/19330260/pexels-photo-19330260.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/17049790/pexels-photo-17049790.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/26110308/pexels-photo-26110308.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/14958229/pexels-photo-14958229.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'ferfi');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(20,'Golden Hour Dress','prive',81000,'Női alkalmi kollekció aranyszínű részletekkel. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/10085705/pexels-photo-10085705.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/10085705/pexels-photo-10085705.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/36767751/pexels-photo-36767751.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/20410884/pexels-photo-20410884.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19488417/pexels-photo-19488417.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(21,'Private Club Tailoring','prive',83000,'Karakteres férfi öltönyös megjelenés. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/6050428/pexels-photo-6050428.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/6050428/pexels-photo-6050428.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9566438/pexels-photo-9566438.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/5264954/pexels-photo-5264954.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29352975/pexels-photo-29352975.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'ferfi');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(22,'Riviera Evening Dress','prive',87000,'Női estélyi hangulat prémium kiegészítőkkel. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/15383680/pexels-photo-15383680.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/15383680/pexels-photo-15383680.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9767827/pexels-photo-9767827.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9767828/pexels-photo-9767828.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/6539163/pexels-photo-6539163.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(23,'Signature Gentleman','prive',89000,'Férfi eseményruhatár visszafogott eleganciával. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/3613388/pexels-photo-3613388.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/3613388/pexels-photo-3613388.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/30878183/pexels-photo-30878183.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/27496865/pexels-photo-27496865.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/30916976/pexels-photo-30916976.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'ferfi');
INSERT IGNORE INTO ruhak(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(24,'Suite Celebration Dress','prive',92000,'Női ünnepi megjelenés különleges alkalmakra. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/28755716/pexels-photo-28755716.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/28755716/pexels-photo-28755716.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/24740626/pexels-photo-24740626.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/15551995/pexels-photo-15551995.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/18450572/pexels-photo-18450572.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
UPDATE ekszerek SET nem='uniszex' WHERE id=1 AND nev='Minimal Silver Set' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.pexels.com/photos/5380900/pexels-photo-5380900.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/5380900/pexels-photo-5380900.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/4550853/pexels-photo-4550853.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29502923/pexels-photo-29502923.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=1 AND nev='Minimal Silver Set' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/5380900/pexels-photo-5380900.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ekszerek SET nem='ferfi' WHERE id=2 AND nev='Classic Leather Watch' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=85\"]' WHERE id=2 AND nev='Classic Leather Watch' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85');
UPDATE ekszerek SET nem='no' WHERE id=3 AND nev='Green Stone Accent' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1200&q=85\"]' WHERE id=3 AND nev='Green Stone Accent' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=85');
UPDATE ekszerek SET nem='uniszex' WHERE id=4 AND nev='Modern Smartwatch Set' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.pexels.com/photos/4550853/pexels-photo-4550853.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/4550853/pexels-photo-4550853.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29502923/pexels-photo-29502923.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/16562978/pexels-photo-16562978.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=4 AND nev='Modern Smartwatch Set' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/4550853/pexels-photo-4550853.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ekszerek SET nem='no' WHERE id=5 AND nev='Mediterranean Gold' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85\"]' WHERE id=5 AND nev='Mediterranean Gold' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=85');
UPDATE ekszerek SET nem='ferfi' WHERE id=6 AND nev='Executive Watch' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=85\",\"https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=6 AND nev='Executive Watch' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85');
UPDATE ekszerek SET nem='no' WHERE id=7 AND nev='Sapphire Evening' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=85\"]' WHERE id=7 AND nev='Sapphire Evening' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1200&q=85');
UPDATE ekszerek SET nem='no' WHERE id=8 AND nev='Rose Gold Selection' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1200&q=85\"]' WHERE id=8 AND nev='Rose Gold Selection' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=1200&q=85');
UPDATE ekszerek SET nem='uniszex' WHERE id=9 AND nev='Digital Luxury Watch' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.pexels.com/photos/29502923/pexels-photo-29502923.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/29502923/pexels-photo-29502923.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/16562978/pexels-photo-16562978.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29502435/pexels-photo-29502435.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=9 AND nev='Digital Luxury Watch' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/29502923/pexels-photo-29502923.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ekszerek SET nem='no' WHERE id=10 AND nev='Diamond Mood' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=85\"]' WHERE id=10 AND nev='Diamond Mood' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=1200&q=85');
UPDATE ekszerek SET nem='uniszex' WHERE id=11 AND nev='Golden Link Collection' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.pexels.com/photos/29502435/pexels-photo-29502435.jpeg?auto=compress&cs=tinysrgb&w=1200',kepek_json='[\"https://images.pexels.com/photos/29502435/pexels-photo-29502435.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/8100401/pexels-photo-8100401.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85\"]' WHERE id=11 AND nev='Golden Link Collection' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1000&q=82','https://images.pexels.com/photos/29502435/pexels-photo-29502435.jpeg?auto=compress&cs=tinysrgb&w=1200');
UPDATE ekszerek SET nem='no' WHERE id=12 AND nev='Pearl Evening' AND nem='uniszex';
UPDATE ekszerek SET kep='https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=85',kepek_json='[\"https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=85\",\"https://images.pexels.com/photos/27954777/pexels-photo-27954777.jpeg?auto=compress&cs=tinysrgb&w=1200\"]' WHERE id=12 AND nev='Pearl Evening' AND (kepek_json IS NULL OR JSON_LENGTH(kepek_json)<=1) AND kep IN ('https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=82','https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=1200&q=85');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(13,'City Gold Pendant','essential',16000,'Finom nyaklánc női városi megjelenéshez. A képek valós fotókból álló stílusinspirációk.','https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1200&q=85','[\"https://images.unsplash.com/photo-1602173574767-37ac01994b2a?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=85\",\"https://images.pexels.com/photos/27954777/pexels-photo-27954777.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/12534702/pexels-photo-12534702.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(14,'Gentleman Steel Watch','essential',18000,'Acélszínű férfi óra inspirálta kollekció. A képek valós fotókból álló stílusinspirációk.','https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1200&q=85','[\"https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=85\",\"https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/16562978/pexels-photo-16562978.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'ferfi');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(15,'Pearl Daylight','essential',19000,'Világos gyöngyhatású női kiegészítők. A képek valós fotókból álló stílusinspirációk.','https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=85','[\"https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1200&q=85\",\"https://images.pexels.com/photos/27954777/pexels-photo-27954777.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/12534702/pexels-photo-12534702.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9429420/pexels-photo-9429420.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(16,'Layered Gold Edit','signature',27000,'Rétegezett női nyakláncok hangulata. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/27954777/pexels-photo-27954777.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/27954777/pexels-photo-27954777.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/12534702/pexels-photo-12534702.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9429420/pexels-photo-9429420.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19288678/pexels-photo-19288678.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(17,'Classic Wrist Selection','signature',29000,'Klasszikus férfi órás összeállítás. A képek valós fotókból álló stílusinspirációk.','https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=85','[\"https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=1200&q=85\",\"https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/16562978/pexels-photo-16562978.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85\"]',1,'ferfi');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(18,'Evening Crystal Details','signature',32000,'Csillogó női alkalmi részletek. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/12534702/pexels-photo-12534702.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/12534702/pexels-photo-12534702.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/9429420/pexels-photo-9429420.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19288678/pexels-photo-19288678.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29502924/pexels-photo-29502924.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(19,'Golden Statement','signature',36000,'Hangsúlyos aranyszínű női ékszerválogatás. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/9429420/pexels-photo-9429420.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/9429420/pexels-photo-9429420.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/19288678/pexels-photo-19288678.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29502924/pexels-photo-29502924.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/5380900/pexels-photo-5380900.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(20,'Minimal Link Duo','signature',38000,'Uniszex karkötő- és lánchangulat. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/8100401/pexels-photo-8100401.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/8100401/pexels-photo-8100401.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=85\"]',1,'uniszex');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(21,'Private Watch Collection','prive',58000,'Férfi óraválogatás exkluzív alkalmakra. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/9261533/pexels-photo-9261533.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/16562978/pexels-photo-16562978.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85\"]',1,'ferfi');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(22,'Black Tie Timepiece','prive',64000,'Férfi alkalmi óra inspirálta kiegészítők. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/16562978/pexels-photo-16562978.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/16562978/pexels-photo-16562978.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=85\",\"https://images.unsplash.com/photo-1547996160-81dfa63595aa?auto=format&fit=crop&w=1200&q=85\"]',1,'ferfi');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(23,'Gold Leaf Selection','prive',71000,'Női levélmintás aranyszínű ékszerek. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/19288678/pexels-photo-19288678.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/19288678/pexels-photo-19288678.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29502924/pexels-photo-29502924.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/5380900/pexels-photo-5380900.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/4550853/pexels-photo-4550853.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
INSERT IGNORE INTO ekszerek(id,nev,kategoria,ar,leiras,kep,kepek_json,aktiv,nem) VALUES(24,'Vintage Pearl Collection','prive',84000,'Női vintage gyöngy- és aranyszínű összeállítás. A képek valós fotókból álló stílusinspirációk.','https://images.pexels.com/photos/29502924/pexels-photo-29502924.jpeg?auto=compress&cs=tinysrgb&w=1200','[\"https://images.pexels.com/photos/29502924/pexels-photo-29502924.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/5380900/pexels-photo-5380900.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/4550853/pexels-photo-4550853.jpeg?auto=compress&cs=tinysrgb&w=1200\",\"https://images.pexels.com/photos/29502923/pexels-photo-29502923.jpeg?auto=compress&cs=tinysrgb&w=1200\"]',1,'no');
