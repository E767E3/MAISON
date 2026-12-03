// Minden új hash bcrypt. A régi scrypt hash csak belépéskori átálláshoz olvasható.
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const isBcrypt = (value) => /^\$2[ab]\$/.test(String(value));
function passwordHash(password, callback) {
  if (Buffer.byteLength(password, "utf8") > 72)
    return callback(new Error("A bcrypt határa 72 UTF-8 bájt."));
  bcrypt.hash(password, 12, callback);
}
function passwordCheck(password, stored, callback) {
  if (isBcrypt(stored)) {
    if (Buffer.byteLength(password, "utf8") > 72) return callback(null, false);
    return bcrypt.compare(password, stored, callback);
  }
  const parts = String(stored).split(":");
  if (
    parts.length !== 2 ||
    !/^[a-f0-9]{32}$/.test(parts[0]) ||
    !/^[a-f0-9]{128}$/.test(parts[1])
  )
    return callback(null, false);
  crypto.scrypt(password, parts[0], 64, (err, key) =>
    callback(
      err,
      !err && crypto.timingSafeEqual(key, Buffer.from(parts[1], "hex")),
    ),
  );
}
module.exports = { passwordHash, passwordCheck, isBcrypt };
