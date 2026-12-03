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
