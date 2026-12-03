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
