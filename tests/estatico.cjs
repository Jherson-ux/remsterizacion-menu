const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const root = path.resolve(process.argv[2] || ".");
const entry = process.argv[3] || "index.html";
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const base = new URL("https://example.test/carta-virtual/");
function relativeFile(resource, parent = base) {
  const resolved = new URL(resource, parent);
  assert.equal(resolved.origin, base.origin);
  assert.ok(resolved.pathname.startsWith(base.pathname), resource);
  const filename = resolved.pathname.slice(base.pathname.length);
  let directory = root;
  for (const part of filename.split("/")) {
    assert.ok(fs.readdirSync(directory).includes(part), filename);
    directory = path.join(directory, part);
  }
  return filename;
}

const html = read(entry);
const scripts = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(([, file]) => relativeFile(file));
assert.equal(scripts.length, 4);
for (const [, file] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)) {
  const stylesheet = relativeFile(file);
  for (const [, url] of read(stylesheet).matchAll(/url\("([^"]+)"\)/g)) {
    if (!url.startsWith("data:")) relativeFile(url, new URL(file, base));
  }
}

const variants = JSON.parse(read(relativeFile("config/temas.json"))).temporadas;
for (const { css, animacion } of Object.values(variants)) {
  relativeFile(css);
  relativeFile(animacion);
}
const products = JSON.parse(read(relativeFile("data/productos.json")));
const categories = JSON.parse(read(relativeFile("data/categorias.json")));
const ids = new Set(categories.map(category => category.id));
assert.equal(new Set(products.map(product => product.id)).size, products.length);
for (const product of products) {
  assert.ok(ids.has(product.categoria_id), product.nombre);
  const sizes = product["tama\u00f1os"];
  const prices = sizes ? sizes.map(size => size.precio) : [product.precio];
  assert.ok(prices.length && prices.every(Number.isInteger), product.nombre);
  if (product.imagen) relativeFile("assets/img/productos/" + product.imagen);
}
const store = new Map([["ec_cart", '[{"id":"1","quantity":2,"price":12000,"name":"Sencilla"}]']]);
const fakeElement = { addEventListener(){} };
const context = vm.createContext({
  document: { getElementById: () => fakeElement },
  window: { addEventListener(){} },
  localStorage: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value)
  },
  businessConfig: JSON.parse(read(relativeFile("config/comercio.json"))),
  variants, URL
});
for (const script of scripts) vm.runInContext(read(script), context, { filename: script });
const evaluate = code => vm.runInContext(code, context);
assert.equal(evaluate("cart.length"), 1);
evaluate("saveOrderHistory()");
const [order] = JSON.parse(store.get("ec_order_history"));
assert.equal(order.total, 24000);
assert.deepEqual(Object.keys(order).sort(), ["date", "items", "total"]);
evaluate("business = businessConfig; SCHEDULE_DAYS = business.horarios");
assert.equal(evaluate("business.siempreAbierto"), false);
for (let day = 0; day < 7; day++) {
  const open = day < 5 ? 18 : 17;
  const close = day < 5 ? 23 : 24;
  const status = (hour, minute) => evaluate(`getOpenStatus(new Date(Date.UTC(2026, 11, ${7 + day}, ${hour + 5}, ${minute})))`);
  assert.equal(status(open - 1, 59).isOpen, false);
  assert.equal(status(open - 1, 59).minsLeft, 1);
  assert.equal(status(open, 0).isOpen, true);
  assert.equal(status(close - 1, 59).isOpen, true);
  assert.equal(status(close, 0).isOpen, false);
  assert.equal(status(close, 0).nextOpening.label, context.businessConfig.horarios[(day + 1) % 7].label);
}
store.set("ec_manual_close", "1");
assert.equal(evaluate('getOpenStatus(new Date("2026-12-07T23:00Z")).isOpen'), false);
store.delete("ec_manual_close");
assert.equal(evaluate('getBusinessClock(new Date("2026-12-05T22:00:00Z")).minutes'), 1020);
for (const [date, expected] of [
  ["2026-12-01T04:59Z", "normal"], ["2026-12-01T05:00Z", "navidad"],
  ["2026-12-07T05:00Z", "velitas"], ["2026-12-31T05:00Z", "ano-nuevo"],
  ["2027-01-06T05:00Z", "navidad"], ["2027-01-07T05:00Z", "normal"],
  ["2026-09-19T05:00Z", "amor-amistad"], ["2026-05-10T05:00Z", "dia-madre"]
]) assert.equal(evaluate(`selectSeason(variants, null, new Date("${date}"))`), expected);
assert.equal(evaluate('selectSeason(variants, "halloween")'), "halloween");
const prepared = new URL(evaluate('buildWhatsAppUrl("Pedido de prueba & recogida")'));
assert.equal(prepared.hostname, "wa.me");
assert.match(prepared.pathname, /^\/\d{10,15}$/);
assert.equal(prepared.searchParams.get("text"), "Pedido de prueba & recogida");
console.log("OK: static paths, catalog, cart restoration, order history, business clock and seasons");
