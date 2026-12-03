const travelFees = Object.freeze({
  nincs: 0,
  transzfer: 25000,
  repteri_auto: 35000,
});
const genders = ["nem_adom_meg", "no", "ferfi", "egyeb"];
function bookingOptions(body, capacity) {
  const count = body.vendegszam === undefined ? 1 : Number(body.vendegszam);
  if (!Number.isInteger(count) || count < 1 || count > capacity)
    throw Object.assign(
      new Error(`A szállás legfeljebb ${capacity} vendéget fogad.`),
      { status: 400 },
    );
  const travel = body.utazas === undefined ? "nincs" : body.utazas;
  if (!Object.hasOwn(travelFees, travel))
    throw Object.assign(new Error("Válassz érvényes reptéri szolgáltatást."), {
      status: 400,
    });
  const people =
    body.vendegek === undefined
      ? Array(count).fill("nem_adom_meg")
      : body.vendegek;
  if (
    !Array.isArray(people) ||
    people.length !== count ||
    !people.every((g) => genders.includes(g))
  )
    throw Object.assign(
      new Error(
        "Minden vendéghez érvényes, opcionális nemi beállítás szükséges.",
      ),
      { status: 400 },
    );
  if (
    body.jarat !== undefined &&
    (typeof body.jarat !== "string" || body.jarat.length > 100)
  )
    throw Object.assign(
      new Error("A járatadat legfeljebb 100 karakter lehet."),
      { status: 400 },
    );
  const end = new Date(body.erkezes + "T12:00:00Z");
  end.setUTCDate(end.getUTCDate() + Number(body.ejszakak));
  const departure = end.toISOString().slice(0, 10);
  if (body.tavozas !== undefined && body.tavozas !== departure)
    throw Object.assign(
      new Error("A távozás és az éjszakák száma nem egyezik."),
      { status: 400 },
    );
  return {
    vendegszam: count,
    vendegek: people,
    utazas: travel,
    jarat: travel === "nincs" ? "" : (body.jarat || "").trim(),
    tavozas: departure,
    utazas_dij: travelFees[travel],
  };
}
function withOptions(body, data, capacity) {
  const opciok = bookingOptions(body, Number(capacity));
  return {
    ...data,
    opciok,
    tavozas: opciok.tavozas,
    utazas_dij: opciok.utazas_dij,
    osszeg: Number(data.osszeg) + opciok.utazas_dij,
  };
}
module.exports = { bookingOptions, withOptions, travelFees };
