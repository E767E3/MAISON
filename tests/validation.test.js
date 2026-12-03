const test = require("node:test");
const assert = require("node:assert/strict");
const { validDates, db } = require("../server");
const next = new Date();
next.setDate(next.getDate() + 7);
const arrival = next.toISOString().slice(0, 10);
test("Érvényes időtartam és érkezés", () =>
  assert.equal(validDates({ erkezes: arrival, ejszakak: 2 }), true));
test("Tört, nulla és túl hosszú időtartam elutasítva", () => {
  for (const n of [0, 15, 2.5, "abc"])
    assert.equal(validDates({ erkezes: arrival, ejszakak: n }), false);
});
test("Hibás vagy múltbeli dátum elutasítva", () => {
  for (const d of [
    "2027-02-31",
    "2000-01-01",
    "nem-datum",
    "2027-01-01extra",
    "2026-13-01",
  ])
    assert.equal(validDates({ erkezes: d, ejszakak: 2 }), false);
});
test.after(() => db.end());
