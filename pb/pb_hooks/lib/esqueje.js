// Utilidades compartidas por los hooks de Esqueje.
// Se cargan con require(`${__hooks}/lib/esqueje.js`) DENTRO de cada handler,
// porque PocketBase ejecuta cada handler en su propio contexto.

const MAX_ACTIVE_PLANTS = 3;
const FEED_LIMIT = 30;

/** Redondea coordenadas a 2 decimales (~1 km) para no guardar la casa exacta de nadie. */
function roundLocation(loc) {
  if (!loc) return loc;
  const lat = Number(loc.lat), lon = Number(loc.lon);
  if (!isFinite(lat) || !isFinite(lon) || (lat === 0 && lon === 0)) return { lat: 0, lon: 0 };
  return { lat: Math.round(lat * 100) / 100, lon: Math.round(lon * 100) / 100 };
}

function activePlantsCount(app, userId) {
  return app.findRecordsByFilter("plants", "owner = {:u} && status = 'active'", "", 0, 0, { u: userId }).length;
}

function isLocked(app, userId, varietyId) {
  try {
    app.findFirstRecordByFilter("locks", "user = {:u} && variety = {:v}", { u: userId, v: varietyId });
    return true;
  } catch (_) {
    return false;
  }
}

function fileUrl(record, field, thumb) {
  const name = record.getString(field);
  if (!name) return "";
  return "/api/files/" + record.collection().id + "/" + record.id + "/" + name + (thumb ? "?thumb=" + thumb : "");
}

function plantCard(app, plant) {
  const sp = app.findRecordById("species", plant.getString("species"));
  const va = app.findRecordById("varieties", plant.getString("variety"));
  return {
    id: plant.id,
    species: sp.getString("name"),
    scientific: sp.getString("scientific"),
    variety: va.getString("name"),
    kind: sp.getString("kind"),
    form: sp.getString("form"),
    note: plant.getString("note"),
    photo: fileUrl(plant, "photo", "800x0"),
    thumb: fileUrl(plant, "photo", "400x400"),
  };
}

/** Normaliza texto para comparar sin tildes ni mayúsculas. */
function norm(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Busca términos en un texto. Las palabras se buscan como palabra completa;
 * emojis y símbolos, como subcadena. Devuelve la lista de términos encontrados.
 */
function findTerms(text, terms) {
  const t = norm(text);
  const hits = [];
  for (const term of terms) {
    const n = norm(term);
    if (!n) continue;
    const wordy = /^[a-z0-9ñ ]+$/.test(n);
    const found = wordy ? new RegExp("(^|[^a-z0-9ñ])" + escapeRegex(n) + "($|[^a-z0-9ñ])").test(t) : t.indexOf(n) !== -1;
    if (found) hits.push(term);
  }
  return hits;
}

// Géneros vetados completos: cualquier especie de estos géneros queda fuera,
// aunque Pl@ntNet devuelva una que no está en la lista de vetadas.
const BANNED_GENERA = ["Cannabis", "Lophophora", "Trichocereus", "Brugmansia", "Datura", "Erythroxylum",
  "Banisteriopsis", "Mitragyna", "Copiapoa", "Eriosyce", "Ulex", "Teline", "Psilocybe"];
// Especies sueltas vetadas fuera de esos géneros (además de las marcadas banned en el catálogo).
const BANNED_BINOMIALS = ["Echinopsis pachanoi", "Echinopsis lageniformis", "Salvia divinorum", "Papaver somniferum",
  "Psychotria viridis", "Mimosa tenuiflora", "Mimosa hostilis", "Acacia dealbata", "Rubus ulmifolius",
  "Pontederia crassipes", "Eichhornia crassipes", "Genista monspessulana"];

function binomialOf(scientific) {
  const parts = String(scientific || "").trim().split(/\s+/);
  return { genus: parts[0] || "", binomial: parts.slice(0, 2).join(" ") };
}

function isBannedName(scientific) {
  const { genus, binomial } = binomialOf(scientific);
  return BANNED_GENERA.indexOf(genus) !== -1 || BANNED_BINOMIALS.indexOf(binomial) !== -1;
}

/**
 * Busca un nombre científico (de Pl@ntNet) en el catálogo.
 * Devuelve { record, exact } o null. "exact" es la misma especie;
 * si no, es otra especie del mismo género (nunca una vetada).
 */
function matchSpecies(app, scientific) {
  const { genus, binomial } = binomialOf(scientific);
  if (!genus) return null;
  for (const [filter, params] of [["scientific = {:s}", { s: binomial }], ["scientific ~ {:s}", { s: binomial + "%" }]]) {
    const found = app.findRecordsByFilter("species", filter, "name", 1, 0, params);
    if (found.length) return { record: found[0], exact: true };
  }
  const tries = [["scientific = {:g} && banned = false", { g: genus }], ["scientific ~ {:g} && banned = false && approved = true", { g: genus + " %" }]];
  for (const [filter, params] of tries) {
    const found = app.findRecordsByFilter("species", filter, "name", 1, 0, params);
    if (found.length) return { record: found[0], exact: false };
  }
  return null;
}

/** Datos públicos de una especie para el cliente. */
function speciesInfo(sp) {
  return {
    id: sp.id, name: sp.getString("name"), scientific: sp.getString("scientific"), aliases: sp.getString("aliases"),
    kind: sp.getString("kind"), form: sp.getString("form"), where: sp.get("where"), light: sp.get("light"),
    banned: sp.getBool("banned"), approved: sp.getBool("approved"),
  };
}

// Forma y dibujo aproximados según la familia botánica que entrega Pl@ntNet.
const FAMILY_SHAPE = {
  Cactaceae: ["suculenta", "cactus"],
  Crassulaceae: ["suculenta", "suculenta"], Aizoaceae: ["suculenta", "suculenta"], Asphodelaceae: ["suculenta", "suculenta"],
  Araceae: ["grandes", "monstera"], Marantaceae: ["grandes", "monstera"], Musaceae: ["grandes", "monstera"],
  Strelitziaceae: ["grandes", "monstera"], Moraceae: ["grandes", "monstera"], Arecaceae: ["grandes", "monstera"],
  Lamiaceae: ["finas", "lavanda"],
  Polypodiaceae: ["finas", "helecho"], Pteridaceae: ["finas", "helecho"], Aspleniaceae: ["finas", "helecho"],
  Nephrolepidaceae: ["finas", "helecho"], Dryopteridaceae: ["finas", "helecho"], Davalliaceae: ["finas", "helecho"],
  Blechnaceae: ["finas", "helecho"], Lomariopsidaceae: ["finas", "helecho"],
  Orchidaceae: ["flor", "lavanda"], Gesneriaceae: ["flor", "lavanda"], Begoniaceae: ["flor", "lavanda"],
  Rosaceae: ["flor", "lavanda"], Geraniaceae: ["flor", "lavanda"], Bromeliaceae: ["flor", "lavanda"],
  Asteraceae: ["flor", "lavanda"], Ericaceae: ["flor", "lavanda"], Solanaceae: ["flor", "lavanda"],
};
function shapeFor(family) {
  const s = FAMILY_SHAPE[family];
  return s ? { form: s[0], kind: s[1] } : { form: "", kind: "potus" };
}

function capitalize(s) {
  s = String(s || "").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

/** Datos para la animación de match, desde el punto de vista de "me". */
function matchCard(app, m, me) {
  const iAmA = m.getString("user_a") === me;
  const otherId = iAmA ? m.getString("user_b") : m.getString("user_a");
  const other = app.findRecordById("users", otherId);
  // plant_a es la planta de A que le gustó a B; plant_b la de B que le gustó a A.
  const mine = app.findRecordById("plants", m.getString(iAmA ? "plant_a" : "plant_b"));
  const theirs = app.findRecordById("plants", m.getString(iAmA ? "plant_b" : "plant_a"));
  return { id: m.id, other: { id: otherId, name: other.getString("name") || "Alguien" }, mine: plantCard(app, mine), theirs: plantCard(app, theirs) };
}

/** Aviso push a una persona (si el servidor tiene llaves VAPID). No bloquea: se envía en segundo plano. */
function push(userId, data) {
  if (typeof $webpush === "undefined" || !$webpush.enabled()) return;
  $webpush.notify(userId, JSON.stringify(data));
}

/** ¿Está activo el modo "Todo el mundo"? (colección ajustes, editable en /_/) */
function worldEnabled(app) {
  try {
    const r = app.findRecordsByFilter("ajustes", "", "", 1, 0);
    return r.length ? r[0].getBool("todo_el_mundo") : false;
  } catch (_) {
    return false;
  }
}

module.exports = {
  worldEnabled,
  matchCard, push,
  MAX_ACTIVE_PLANTS, FEED_LIMIT,
  roundLocation, activePlantsCount, isLocked, plantCard, fileUrl, findTerms, norm, matchSpecies,
  isBannedName, binomialOf, speciesInfo, shapeFor, capitalize,
};
