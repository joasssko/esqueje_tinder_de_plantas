/// <reference path="../pb_data/types.d.ts" />
// Reglas de negocio de Esqueje.

// ---------------------------------------------------------------- usuarios
onRecordCreateRequest((e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  if (!e.hasSuperuserAuth()) {
    if (!e.record.getBool("adult")) throw new BadRequestError("Debes confirmar que tienes 18 años o más.");
    e.record.set("banned", false);
  }
  const body = e.requestInfo().body || {};
  if (body.position) e.record.set("location", L.roundLocation(body.position));
  e.next();
}, "users");

onRecordUpdateRequest((e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  if (!e.hasSuperuserAuth()) {
    e.record.set("banned", e.record.original().getBool("banned"));
    e.record.set("adult", e.record.original().getBool("adult"));
  }
  const body = e.requestInfo().body || {};
  if (body.position) e.record.set("location", L.roundLocation(body.position));
  e.next();
}, "users");

// Usuarios suspendidos no pueden iniciar sesión.
onRecordAuthRequest((e) => {
  if (e.record.getBool("banned")) throw new ForbiddenError("Tu cuenta está suspendida. Escríbenos si crees que es un error.");
  e.next();
}, "users");

// ---------------------------------------------------------------- plantas
onRecordCreateRequest((e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const r = e.record;
  if (!e.hasSuperuserAuth()) {
    r.set("owner", e.auth.id);
  }
  r.set("status", "active");

  const owner = r.getString("owner");
  let sp, va;
  try {
    sp = e.app.findRecordById("species", r.getString("species"));
    va = e.app.findRecordById("varieties", r.getString("variety"));
  } catch (_) {
    throw new BadRequestError("Esa planta no está en el catálogo.");
  }
  if (sp.getBool("banned")) throw new BadRequestError("Esta especie no se puede intercambiar en Esqueje.");
  if (va.getString("species") !== sp.id) throw new BadRequestError("La variedad no corresponde a esa especie.");
  if (!va.getBool("approved") && va.getString("suggested_by") !== owner) {
    throw new BadRequestError("Esa variedad todavía no está aprobada.");
  }
  if (L.activePlantsCount(e.app, owner) >= L.MAX_ACTIVE_PLANTS) {
    throw new BadRequestError("Tu jardín ya tiene 3 plantas. Saca una para sumar otra.");
  }
  if (L.isLocked(e.app, owner, va.id)) {
    throw new BadRequestError("Ya intercambiaste un " + sp.getString("name") + " " + va.getString("name") + ". Prueba con otra variedad para que circulen plantas distintas.");
  }
  const dup = e.app.findRecordsByFilter("plants", "owner = {:o} && variety = {:v} && status = 'active'", "", 1, 0, { o: owner, v: va.id });
  if (dup.length) throw new BadRequestError("Ya tienes esa variedad publicada.");
  e.next();
}, "plants");

// Solo se puede editar la nota, la foto o retirarla (status = removed).
onRecordUpdateRequest((e) => {
  if (e.hasSuperuserAuth()) return e.next();
  const o = e.record.original();
  for (const f of ["owner", "species", "variety"]) e.record.set(f, o.get(f));
  const status = e.record.getString("status");
  if (status !== "active" && status !== "removed") e.record.set("status", o.getString("status"));
  e.next();
}, "plants");

// Al retirar una planta se cierran sus matches abiertos.
onRecordAfterUpdateSuccess((e) => {
  if (e.record.getString("status") !== "removed") return e.next();
  const open = e.app.findRecordsByFilter("matches", "status = 'open' && (plant_a = {:p} || plant_b = {:p})", "", 0, 0, { p: e.record.id });
  for (const m of open) {
    m.set("status", "closed");
    e.app.save(m);
  }
  e.next();
}, "plants");

// ---------------------------------------------------------------- variedades sugeridas
onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth()) {
    e.record.set("approved", false);
    e.record.set("suggested_by", e.auth.id);
    const name = e.record.getString("name").trim();
    if (name.length < 2) throw new BadRequestError("Escribe el nombre de la variedad.");
    e.record.set("name", name);
  }
  e.next();
}, "varieties");

// ---------------------------------------------------------------- mensajes
onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth()) {
    e.record.set("sender", e.auth.id);
    let m;
    try {
      m = e.app.findRecordById("matches", e.record.getString("match"));
    } catch (_) {
      throw new BadRequestError("Esa conversación no existe.");
    }
    if (m.getString("user_a") !== e.auth.id && m.getString("user_b") !== e.auth.id) {
      throw new ForbiddenError("No participas en esta conversación.");
    }
    if (m.getString("status") === "closed") throw new BadRequestError("Esta conversación está cerrada.");
  }
  e.record.set("text", e.record.getString("text").trim());
  e.next();
}, "messages");

// Aviso push a la otra persona cuando llega un mensaje.
onRecordAfterCreateSuccess((e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  try {
    const m = e.app.findRecordById("matches", e.record.getString("match"));
    const sender = e.record.getString("sender");
    const to = m.getString("user_a") === sender ? m.getString("user_b") : m.getString("user_a");
    // quien escribe ya leyó la conversación hasta aquí
    const side = m.getString("user_a") === sender ? "a" : "b";
    m.set("read_" + side, new DateTime().string());
    e.app.unsafeWithoutHooks().save(m);
    const who = e.app.findRecordById("users", sender);
    const text = e.record.getString("text");
    L.push(to, {
      title: who.getString("name") || "Nuevo mensaje",
      body: text.length > 120 ? text.slice(0, 117) + "…" : text,
      url: "/#/charlas/" + m.id,
      tag: "chat-" + m.id,
    });
  } catch (err) {
    e.app.logger().warn("aviso de mensaje no enviado", "error", String(err));
  }
  e.next();
}, "messages");

// ---------------------------------------------------------------- reportes
onRecordCreateRequest((e) => {
  if (!e.hasSuperuserAuth()) {
    e.record.set("reporter", e.auth.id);
    e.record.set("status", "pending");
    if (e.record.getString("reported") === e.auth.id) throw new BadRequestError("No puedes reportarte a ti.");
  }
  e.next();
}, "reports");

// ---------------------------------------------------------------- feed de jardines
// GET /api/esqueje/feed?km=5
routerAdd("GET", "/api/esqueje/feed", (e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const me = e.auth;
  const loc = me.get("location") || {};
  const kmParam = e.request.url.query().get("km") || "1";
  // "all" = Todo el mundo, solo si está activo en ajustes; si no, vuelve a 1 km.
  const world = kmParam === "all" && L.worldEnabled(e.app);
  let km = parseFloat(kmParam);
  if (!isFinite(km) || km <= 0) km = 1;
  km = Math.min(km, 50);
  const hasLoc = !(Number(loc.lat) === 0 && Number(loc.lon) === 0);

  const swiped = {};
  for (const s of e.app.findRecordsByFilter("swipes", "user = {:u}", "", 0, 0, { u: me.id })) {
    swiped[s.getString("plant")] = true;
  }

  let filter = "status = 'active' && owner != {:me} && owner.banned = false";
  const params = { me: me.id };
  if (hasLoc && !world) {
    filter += " && geoDistance(owner.location.lon, owner.location.lat, {:lon}, {:lat}) <= {:km}";
    params.lon = Number(loc.lon);
    params.lat = Number(loc.lat);
    params.km = km;
  }
  const plants = e.app.findRecordsByFilter("plants", filter, "-created", 600, 0, params);

  const gardens = {};
  const order = [];
  for (const p of plants) {
    if (swiped[p.id]) continue;
    const owner = p.getString("owner");
    if (!gardens[owner]) {
      gardens[owner] = { owner: owner, plants: [] };
      order.push(owner);
    }
    if (gardens[owner].plants.length < 3) gardens[owner].plants.push(L.plantCard(e.app, p));
  }

  const out = [];
  for (const id of order) {
    const u = e.app.findRecordById("users", id);
    const uloc = u.get("location") || {};
    let distance = null;
    if (hasLoc && !(Number(uloc.lat) === 0 && Number(uloc.lon) === 0)) {
      const R = 6371, rad = Math.PI / 180;
      const dLat = (uloc.lat - loc.lat) * rad, dLon = (uloc.lon - loc.lon) * rad;
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(loc.lat * rad) * Math.cos(uloc.lat * rad) * Math.sin(dLon / 2) ** 2;
      // al estar redondeado a ~1 km, nunca decimos menos de 1 km
      distance = Math.max(1, Math.round(2 * R * Math.asin(Math.sqrt(a))));
    }
    const exchanges = e.app.findRecordsByFilter("matches", "status = 'confirmed' && (user_a = {:u} || user_b = {:u})", "", 0, 0, { u: id }).length;
    out.push({
      owner: id,
      name: u.getString("name") || "Alguien",
      comuna: u.getString("comuna"),
      distance: distance,
      wants: u.get("wants") || [],
      tip: u.getString("tip"),
      exchanges: exchanges,
      plants: gardens[id].plants,
    });
  }
  out.sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));
  return e.json(200, { km: world ? "all" : km, located: hasLoc, gardens: out.slice(0, L.FEED_LIMIT) });
}, $apis.requireAuth("users"));

// ---------------------------------------------------------------- swipe
// POST /api/esqueje/swipe { plant, action: "like"|"pass" } → { match: {...} | null }
routerAdd("POST", "/api/esqueje/swipe", (e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const me = e.auth;
  const body = e.requestInfo().body || {};
  const action = body.action === "like" ? "like" : "pass";
  let plant;
  try {
    plant = e.app.findRecordById("plants", String(body.plant || ""));
  } catch (_) {
    throw new NotFoundError("Esa planta ya no está disponible.");
  }
  if (plant.getString("status") !== "active") throw new BadRequestError("Esa planta ya no está disponible.");
  const owner = plant.getString("owner");
  if (owner === me.id) throw new BadRequestError("No puedes darle like a tu propia planta.");

  let result = { match: null };
  e.app.runInTransaction((tx) => {
    let swipe;
    try {
      swipe = tx.findFirstRecordByFilter("swipes", "user = {:u} && plant = {:p}", { u: me.id, p: plant.id });
    } catch (_) {
      swipe = new Record(tx.findCollectionByNameOrId("swipes"));
      swipe.set("user", me.id);
      swipe.set("plant", plant.id);
    }
    swipe.set("action", action);
    tx.save(swipe);
    if (action !== "like") return;

    // ¿Ya existe un match abierto entre ambos? entonces no se crea otro.
    const existing = tx.findRecordsByFilter("matches",
      "status = 'open' && ((user_a = {:me} && user_b = {:o}) || (user_a = {:o} && user_b = {:me}))", "", 1, 0, { me: me.id, o: owner });
    if (existing.length) return;

    // ¿La otra persona le dio like a alguna de mis plantas activas?
    const back = tx.findRecordsByFilter("swipes",
      "user = {:o} && action = 'like' && plant.owner = {:me} && plant.status = 'active'", "-created", 1, 0, { o: owner, me: me.id });
    if (!back.length) return;

    const m = new Record(tx.findCollectionByNameOrId("matches"));
    m.load({
      user_a: me.id, user_b: owner,
      plant_a: back[0].getString("plant"),  // mi planta que le gustó a la otra persona
      plant_b: plant.id,                    // su planta que me gustó a mí
      status: "open", confirmed_a: false, confirmed_b: false,
      // quien completa el match ya ve la animación; la otra persona la verá al abrir la app
      seen_a: true, seen_b: false, read_a: new DateTime().string(),
    });
    tx.save(m);
    const other = tx.findRecordById("users", owner);
    result.match = {
      id: m.id,
      other: { id: owner, name: other.getString("name") || "Alguien" },
      mine: L.plantCard(tx, tx.findRecordById("plants", back[0].getString("plant"))),
      theirs: L.plantCard(tx, plant),
    };
  });
  if (result.match) {
    L.push(owner, {
      title: "¡Hubo polinización! 🌱",
      body: (me.getString("name") || "Alguien") + " también quiere tu " + result.match.mine.species + ". Ya pueden conversar.",
      url: "/#/charlas/" + result.match.id,
      tag: "match-" + result.match.id,
    });
  }
  return e.json(200, result);
}, $apis.requireAuth("users"));

// ---------------------------------------------------------------- confirmar intercambio
// POST /api/esqueje/matches/{id}/confirm
routerAdd("POST", "/api/esqueje/matches/{id}/confirm", (e) => {
  const me = e.auth;
  let out = {};
  e.app.runInTransaction((tx) => {
    const m = tx.findRecordById("matches", e.request.pathValue("id"));
    const side = m.getString("user_a") === me.id ? "a" : (m.getString("user_b") === me.id ? "b" : null);
    if (!side) throw new ForbiddenError("No participas en este intercambio.");
    if (m.getString("status") !== "open") throw new BadRequestError("Este intercambio ya no está abierto.");
    m.set("confirmed_" + side, true);

    if (m.getBool("confirmed_a") && m.getBool("confirmed_b")) {
      m.set("status", "confirmed");
      const pa = tx.findRecordById("plants", m.getString("plant_a"));
      const pb = tx.findRecordById("plants", m.getString("plant_b"));
      const locks = tx.findCollectionByNameOrId("locks");
      for (const [user, plant] of [[m.getString("user_a"), pa], [m.getString("user_b"), pb]]) {
        plant.set("status", "exchanged");
        tx.save(plant);
        const exists = tx.findRecordsByFilter("locks", "user = {:u} && variety = {:v}", "", 1, 0, { u: user, v: plant.getString("variety") });
        if (!exists.length) {
          const lock = new Record(locks);
          lock.set("user", user);
          lock.set("variety", plant.getString("variety"));
          tx.save(lock);
        }
      }
      // Otros matches abiertos con esas plantas se cierran.
      const others = tx.findRecordsByFilter("matches",
        "status = 'open' && id != {:id} && (plant_a = {:a} || plant_b = {:a} || plant_a = {:b} || plant_b = {:b})", "", 0, 0,
        { id: m.id, a: pa.id, b: pb.id });
      for (const o of others) {
        o.set("status", "closed");
        tx.save(o);
      }
    }
    tx.save(m);
    out = { id: m.id, status: m.getString("status"), confirmed_a: m.getBool("confirmed_a"), confirmed_b: m.getBool("confirmed_b") };
  });
  return e.json(200, out);
}, $apis.requireAuth("users"));

// POST /api/esqueje/matches/{id}/close  (cualquiera de los dos puede cerrar)
routerAdd("POST", "/api/esqueje/matches/{id}/close", (e) => {
  const me = e.auth;
  const m = e.app.findRecordById("matches", e.request.pathValue("id"));
  if (m.getString("user_a") !== me.id && m.getString("user_b") !== me.id) throw new ForbiddenError("No participas en este intercambio.");
  if (m.getString("status") === "open") {
    m.set("status", "closed");
    e.app.save(m);
  }
  return e.json(200, { id: m.id, status: m.getString("status") });
}, $apis.requireAuth("users"));

// ---------------------------------------------------------------- identificar por foto (Pl@ntNet)
// POST /api/esqueje/identify  multipart: image (archivo), organ (leaf|flower|fruit|bark|auto)
routerAdd("POST", "/api/esqueje/identify", (e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const key = $os.getenv("PLANTNET_API_KEY");
  if (!key) return e.json(503, { message: "La identificación por foto no está configurada (falta PLANTNET_API_KEY)." });

  const files = e.findUploadedFiles("image");
  if (!files || !files.length) throw new BadRequestError("Sube una foto de la planta.");
  if (!/\.(jpe?g|png)$/i.test(String(files[0].originalName || ""))) {
    throw new BadRequestError("Para identificar, la foto debe ser JPG o PNG.");
  }
  const organ = ["leaf", "flower", "fruit", "bark", "auto"].indexOf(e.request.formValue("organ")) !== -1 ? e.request.formValue("organ") : "auto";

  const form = new FormData();
  form.append("images", files[0]);
  form.append("organs", organ);
  let res;
  try {
    res = $http.send({
      method: "POST",
      url: ($os.getenv("PLANTNET_URL") || "https://my-api.plantnet.org") + "/v2/identify/all?lang=es&nb-results=5&include-related-images=false&api-key=" + encodeURIComponent(key),
      body: form,
      timeout: 30,
    });
  } catch (err) {
    e.app.logger().warn("plantnet no disponible", "error", String(err));
    return e.json(502, { message: "El servicio de identificación no respondió. Intenta de nuevo o elige la planta con los filtros." });
  }
  if (res.statusCode === 404) return e.json(200, { results: [] });
  if (res.statusCode !== 200) {
    e.app.logger().warn("plantnet error", "status", res.statusCode, "body", toString(res.body).slice(0, 300));
    return e.json(502, { message: "El servicio de identificación no respondió. Intenta de nuevo o elige la planta con los filtros." });
  }

  const raw = [];
  const results = [];
  for (const r of (res.json.results || []).slice(0, 5)) {
    const spj = r.species || {};
    const sci = spj.scientificNameWithoutAuthor || spj.scientificName || "";
    if (!sci) continue;
    const { genus, binomial } = L.binomialOf(sci);
    const common = (spj.commonNames || []).filter((c) => typeof c === "string").slice(0, 6);
    raw.push({
      scientific: binomial,
      genus: (spj.genus && spj.genus.scientificNameWithoutAuthor) || genus,
      family: (spj.family && spj.family.scientificNameWithoutAuthor) || "",
      common: common,
      gbif: (r.gbif && r.gbif.id) ? String(r.gbif.id) : "",
    });
    const m = L.matchSpecies(e.app, sci);
    const banned = L.isBannedName(sci) || (m && m.exact && m.record.getBool("banned"));
    results.push({
      score: Math.round((r.score || 0) * 100),
      scientific: binomial,
      common: common,
      family: raw[raw.length - 1].family,
      species: m && !banned ? L.speciesInfo(m.record) : null,
      exact: !!(m && m.exact),
      banned: !!banned,
      // Se puede sumar al catálogo si no es vetada y no está ya como esa misma especie.
      addable: !banned && !(m && m.exact),
    });
  }
  let identification = "";
  if (raw.length) {
    const rec = new Record(e.app.findCollectionByNameOrId("identifications"));
    rec.load({ user: e.auth.id, results: raw });
    e.app.save(rec);
    identification = rec.id;
  }
  return e.json(200, { identification: identification, results: results });
}, $apis.requireAuth("users"), $apis.bodyLimit(12 << 20));

// POST /api/esqueje/species/suggest  {identification, index}
// Suma al catálogo, como "por aprobar", una especie que Pl@ntNet devolvió.
// Los datos salen del resultado guardado en el servidor, no del cliente.
routerAdd("POST", "/api/esqueje/species/suggest", (e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const body = e.requestInfo().body || {};
  let ident;
  try {
    ident = e.app.findRecordById("identifications", String(body.identification || ""));
  } catch (_) {
    throw new BadRequestError("Vuelve a identificar la foto para sumar esta planta.");
  }
  if (ident.getString("user") !== e.auth.id) throw new ForbiddenError("Esa identificación no es tuya.");
  if (new DateTime().unix() - ident.getDateTime("created").unix() > 60 * 60) throw new BadRequestError("La identificación expiró. Vuelve a identificar la foto.");

  const list = JSON.parse(ident.getString("results") || "[]");
  const idx = parseInt(body.index, 10);
  const item = list[idx];
  if (!item || !item.scientific) throw new BadRequestError("Ese resultado no existe.");
  if (L.isBannedName(item.scientific)) throw new BadRequestError("Esta especie no se puede intercambiar en Esqueje.");

  const m = L.matchSpecies(e.app, item.scientific);
  if (m && m.exact) {
    if (m.record.getBool("banned")) throw new BadRequestError("Esta especie no se puede intercambiar en Esqueje.");
    return e.json(200, { species: L.speciesInfo(m.record) });
  }

  const since = new DateTime().add(-24 * 60 * 60 * 1000 * 1000 * 1000).string();
  const recent = e.app.findRecordsByFilter("species", "suggested_by = {:u} && created >= {:t}", "", 6, 0, { u: e.auth.id, t: since });
  if (recent.length >= 5) throw new BadRequestError("Ya sumaste 5 especies hoy. Mañana puedes sumar más.");

  const shape = L.shapeFor(item.family);
  const common = (item.common || []).map(L.capitalize).filter(Boolean);
  const sp = new Record(e.app.findCollectionByNameOrId("species"));
  sp.load({
    name: (common[0] || item.scientific).slice(0, 80),
    scientific: item.scientific.slice(0, 120),
    aliases: common.slice(1).join(", ").slice(0, 300),
    form: shape.form,
    kind: shape.kind,
    family: String(item.family || "").slice(0, 80),
    genus: String(item.genus || "").slice(0, 80),
    gbif: String(item.gbif || "").slice(0, 20),
    banned: false,
    approved: false,
    source: "plantnet",
    suggested_by: e.auth.id,
  });
  e.app.runInTransaction((tx) => {
    tx.save(sp);
    const va = new Record(tx.findCollectionByNameOrId("varieties"));
    va.load({ species: sp.id, name: "Sin variedad", approved: true });
    tx.save(va);
  });
  e.app.logger().info("especie sugerida desde Pl@ntNet", "scientific", item.scientific, "user", e.auth.id);
  return e.json(200, { species: L.speciesInfo(sp), created: true });
}, $apis.requireAuth("users"));

// ---------------------------------------------------------------- moderación cada hora
cronAdd("esqueje_moderacion", "0 * * * *", () => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const terms = $app.findRecordsByFilter("moderation_terms", "active = true", "", 0, 0).map((t) => t.getString("term"));
  // Revisamos lo creado o editado en las últimas 2 horas (margen por si una corrida falla).
  const since = new DateTime().add(-2 * 60 * 60 * 1000 * 1000 * 1000).string();
  const flagsCol = $app.findCollectionByNameOrId("flags");
  let found = 0;

  const scan = (collection, field, userField, label) => {
    const recs = $app.findRecordsByFilter(collection, "updated >= {:since}", "", 0, 0, { since: since });
    for (const r of recs) {
      const text = r.getString(field);
      const hits = L.findTerms(text, terms);
      if (!hits.length) continue;
      const exists = $app.findRecordsByFilter("flags", "source = {:s} && source_id = {:id}", "", 1, 0, { s: label, id: r.id });
      const f = exists.length ? exists[0] : new Record(flagsCol);
      f.load({ source: label, source_id: r.id, user: userField ? r.getString(userField) : r.id, excerpt: text.slice(0, 500), terms: hits });
      if (!exists.length) f.set("status", "pending");
      $app.save(f);
      found++;
    }
  };
  scan("messages", "text", "sender", "messages");
  scan("plants", "note", "owner", "plants");
  scan("users", "name", "", "users.name");
  scan("users", "comuna", "", "users.comuna");
  scan("users", "tip", "", "users.tip");
  scan("varieties", "name", "suggested_by", "varieties");
  if (found) $app.logger().info("moderación: " + found + " registros marcados para revisar");
});

// ---------------------------------------------------------------- avisos
// GET /api/esqueje/inbox → mensajes sin leer por conversación y matches que la persona aún no vio.
routerAdd("GET", "/api/esqueje/inbox", (e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const me = e.auth.id;
  const list = e.app.findRecordsByFilter("matches", "user_a = {:me} || user_b = {:me}", "-updated", 200, 0, { me: me });
  const byMatch = {};
  let total = 0;
  const pending = [];
  for (const m of list) {
    const side = m.getString("user_a") === me ? "a" : "b";
    const read = m.getString("read_" + side);
    const filter = "match = {:m} && sender != {:me}" + (read ? " && created > {:r}" : "");
    const n = e.app.findRecordsByFilter("messages", filter, "", 100, 0, { m: m.id, me: me, r: read }).length;
    if (n) { byMatch[m.id] = n; total += n; }
    if (!m.getBool("seen_" + side) && m.getString("status") === "open") {
      try { pending.push(L.matchCard(e.app, m, me)); } catch (_) {}
    }
  }
  return e.json(200, { unread: total, byMatch: byMatch, pending: pending });
}, $apis.requireAuth("users"));

// POST /api/esqueje/matches/{id}/seen → ya vio la animación de match
routerAdd("POST", "/api/esqueje/matches/{id}/seen", (e) => {
  const me = e.auth.id;
  const m = e.app.findRecordById("matches", e.request.pathValue("id"));
  const side = m.getString("user_a") === me ? "a" : (m.getString("user_b") === me ? "b" : null);
  if (!side) throw new ForbiddenError("No participas en esta conversación.");
  m.set("seen_" + side, true);
  e.app.unsafeWithoutHooks().save(m);
  return e.json(200, { ok: true });
}, $apis.requireAuth("users"));
// POST /api/esqueje/matches/{id}/read → leyó la conversación
routerAdd("POST", "/api/esqueje/matches/{id}/read", (e) => {
  const me = e.auth.id;
  const m = e.app.findRecordById("matches", e.request.pathValue("id"));
  const side = m.getString("user_a") === me ? "a" : (m.getString("user_b") === me ? "b" : null);
  if (!side) throw new ForbiddenError("No participas en esta conversación.");
  m.set("read_" + side, new DateTime().string());
  e.app.unsafeWithoutHooks().save(m);
  return e.json(200, { ok: true });
}, $apis.requireAuth("users"));

// POST /api/esqueje/push/subscribe {endpoint, keys:{p256dh, auth}}
routerAdd("POST", "/api/esqueje/push/subscribe", (e) => {
  const b = e.requestInfo().body || {};
  const endpoint = String(b.endpoint || "");
  const keys = b.keys || {};
  if (!/^https:\/\//.test(endpoint) || !keys.p256dh || !keys.auth) throw new BadRequestError("Suscripción inválida.");
  let rec;
  try {
    rec = e.app.findFirstRecordByFilter("push_subscriptions", "endpoint = {:e}", { e: endpoint });
  } catch (_) {
    rec = new Record(e.app.findCollectionByNameOrId("push_subscriptions"));
  }
  rec.load({ user: e.auth.id, endpoint: endpoint, p256dh: String(keys.p256dh), auth: String(keys.auth),
    ua: String(e.request.header.get("User-Agent") || "").slice(0, 200) });
  e.app.save(rec);
  return e.json(200, { ok: true });
}, $apis.requireAuth("users"));

// POST /api/esqueje/push/unsubscribe {endpoint}
routerAdd("POST", "/api/esqueje/push/unsubscribe", (e) => {
  const b = e.requestInfo().body || {};
  const recs = e.app.findRecordsByFilter("push_subscriptions", "endpoint = {:e} && user = {:u}", "", 5, 0, { e: String(b.endpoint || ""), u: e.auth.id });
  for (const r of recs) e.app.delete(r);
  return e.json(200, { ok: true });
}, $apis.requireAuth("users"));

// ---------------------------------------------------------------- perfil de otra persona
// GET /api/esqueje/people/{id} → solo si tienen (o tuvieron) un match. Sin correo ni ubicación.
routerAdd("GET", "/api/esqueje/people/{id}", (e) => {
  const L = require(`${__hooks}/lib/esqueje.js`);
  const me = e.auth.id;
  const id = e.request.pathValue("id");
  if (id !== me) {
    const shared = e.app.findRecordsByFilter("matches",
      "(user_a = {:me} && user_b = {:o}) || (user_a = {:o} && user_b = {:me})", "-created", 1, 0, { me: me, o: id });
    if (!shared.length) throw new NotFoundError("Solo puedes ver el perfil de alguien con quien hiciste match.");
  }
  let u;
  try { u = e.app.findRecordById("users", id); } catch (_) { throw new NotFoundError("Esta persona ya no está en Esqueje."); }
  if (u.getBool("banned")) throw new NotFoundError("Esta persona ya no está en Esqueje.");
  const plants = e.app.findRecordsByFilter("plants", "owner = {:u} && status = 'active'", "-created", 3, 0, { u: id }).map((p) => L.plantCard(e.app, p));
  const given = e.app.findRecordsByFilter("plants", "owner = {:u} && status = 'exchanged'", "-updated", 12, 0, { u: id }).map((p) => {
    const c = L.plantCard(e.app, p);
    return { species: c.species, variety: c.variety, kind: c.kind };
  });
  const exchanges = e.app.findRecordsByFilter("matches", "status = 'confirmed' && (user_a = {:u} || user_b = {:u})", "", 0, 0, { u: id }).length;
  return e.json(200, {
    id: u.id,
    name: u.getString("name") || "Alguien",
    comuna: u.getString("comuna"),
    wants: u.get("wants") || [],
    tip: u.getString("tip"),
    since: u.getString("created").slice(0, 10),
    exchanges: exchanges,
    plants: plants,
    given: given,
  });
}, $apis.requireAuth("users"));

// ---------------------------------------------------------------- configuración pública
routerAdd("GET", "/api/esqueje/config", (e) => {
  const push = typeof $webpush !== "undefined" && $webpush.enabled();
  const L = require(`${__hooks}/lib/esqueje.js`);
  return e.json(200, { identify: !!$os.getenv("PLANTNET_API_KEY"), push: push ? $webpush.publicKey() : "", world: L.worldEnabled(e.app) });
});
