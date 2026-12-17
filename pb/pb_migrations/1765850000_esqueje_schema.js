/// <reference path="../pb_data/types.d.ts" />
// Esquema base de Esqueje: catálogo, jardines, swipes, matches, chat y moderación.
migrate((app) => {
  const AUTH = "@request.auth.id != ''";

  // ---- users: campos extra ----
  const users = app.findCollectionByNameOrId("users");
  users.fields.add(new TextField({ name: "comuna", max: 80 }));
  // ubicación aproximada (redondeada a ~1 km). Oculta: solo el servidor la lee.
  // El cliente la envía como `position` {lat, lon} y el hook la redondea y guarda aquí.
  users.fields.add(new GeoPointField({ name: "location", hidden: true }));
  users.fields.add(new SelectField({ name: "wants", maxSelect: 5, values: ["colgante", "grandes", "suculenta", "flor", "finas"] }));
  users.fields.add(new BoolField({ name: "adult" }));
  users.fields.add(new BoolField({ name: "banned" }));
  users.listRule = "id = @request.auth.id";
  users.viewRule = AUTH;
  app.save(users);

  // ---- species ----
  const species = new Collection({
    type: "base",
    name: "species",
    listRule: "banned = false",
    viewRule: "banned = false",
    fields: [
      { type: "text", name: "name", required: true, max: 80 },
      { type: "text", name: "scientific", required: true, max: 120 },
      { type: "text", name: "aliases", max: 300 },
      { type: "select", name: "where", maxSelect: 2, values: ["interior", "exterior"] },
      { type: "select", name: "light", maxSelect: 3, values: ["sol", "indirecta", "poca"] },
      { type: "select", name: "form", maxSelect: 1, values: ["colgante", "grandes", "suculenta", "flor", "finas"] },
      { type: "select", name: "kind", maxSelect: 1, values: ["potus", "monstera", "cactus", "lavanda", "suculenta", "helecho"] },
      { type: "bool", name: "banned" },
      { type: "text", name: "banned_reason", max: 200, hidden: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_species_scientific ON species (scientific)"],
  });
  app.save(species);

  // ---- varieties ----
  const varieties = new Collection({
    type: "base",
    name: "varieties",
    listRule: "approved = true || suggested_by = @request.auth.id",
    viewRule: "approved = true || suggested_by = @request.auth.id",
    createRule: AUTH,
    fields: [
      { type: "relation", name: "species", required: true, collectionId: species.id, maxSelect: 1, cascadeDelete: true },
      { type: "text", name: "name", required: true, max: 80 },
      { type: "bool", name: "approved" },
      { type: "relation", name: "suggested_by", collectionId: users.id, maxSelect: 1 },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_varieties_species_name ON varieties (species, name)"],
  });
  app.save(varieties);

  // ---- plants (lo que cada persona ofrece) ----
  const plants = new Collection({
    type: "base",
    name: "plants",
    listRule: AUTH,
    viewRule: AUTH,
    createRule: AUTH + " && @request.body.owner = @request.auth.id",
    updateRule: "owner = @request.auth.id && status = 'active'",
    fields: [
      { type: "relation", name: "owner", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "species", required: true, collectionId: species.id, maxSelect: 1 },
      { type: "relation", name: "variety", required: true, collectionId: varieties.id, maxSelect: 1 },
      { type: "file", name: "photo", required: true, maxSelect: 1, maxSize: 5242880,
        mimeTypes: ["image/webp", "image/jpeg", "image/png", "image/avif"], thumbs: ["400x400", "800x0"] },
      { type: "text", name: "note", max: 200 },
      { type: "select", name: "status", maxSelect: 1, values: ["active", "exchanged", "removed"] },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE INDEX idx_plants_owner_status ON plants (owner, status)"],
  });
  app.save(plants);

  // ---- locks: variedades que alguien ya intercambió y no puede volver a publicar ----
  const locks = new Collection({
    type: "base",
    name: "locks",
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    fields: [
      { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "variety", required: true, collectionId: varieties.id, maxSelect: 1 },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_locks_user_variety ON locks (user, variety)"],
  });
  app.save(locks);

  // ---- swipes (solo se crean por /api/esqueje/swipe) ----
  const swipes = new Collection({
    type: "base",
    name: "swipes",
    listRule: "user = @request.auth.id",
    viewRule: "user = @request.auth.id",
    fields: [
      { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "plant", required: true, collectionId: plants.id, maxSelect: 1, cascadeDelete: true },
      { type: "select", name: "action", required: true, maxSelect: 1, values: ["like", "pass"] },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_swipes_user_plant ON swipes (user, plant)"],
  });
  app.save(swipes);

  // ---- matches ----
  const PARTY = "user_a = @request.auth.id || user_b = @request.auth.id";
  const matches = new Collection({
    type: "base",
    name: "matches",
    listRule: PARTY,
    viewRule: PARTY,
    fields: [
      { type: "relation", name: "user_a", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "user_b", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      // plant_a es la planta de A que le gustó a B; plant_b la de B que le gustó a A.
      { type: "relation", name: "plant_a", required: true, collectionId: plants.id, maxSelect: 1 },
      { type: "relation", name: "plant_b", required: true, collectionId: plants.id, maxSelect: 1 },
      { type: "select", name: "status", maxSelect: 1, values: ["open", "confirmed", "closed"] },
      { type: "bool", name: "confirmed_a" },
      { type: "bool", name: "confirmed_b" },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
  });
  app.save(matches);

  // ---- messages ----
  const messages = new Collection({
    type: "base",
    name: "messages",
    listRule: "match.user_a = @request.auth.id || match.user_b = @request.auth.id",
    viewRule: "match.user_a = @request.auth.id || match.user_b = @request.auth.id",
    createRule: AUTH + " && @request.body.sender = @request.auth.id",
    fields: [
      { type: "relation", name: "match", required: true, collectionId: matches.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "sender", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "text", name: "text", required: true, max: 1000 },
      { type: "autodate", name: "created", onCreate: true },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
    indexes: ["CREATE INDEX idx_messages_match ON messages (match, created)"],
  });
  app.save(messages);

  // ---- reports ----
  const reports = new Collection({
    type: "base",
    name: "reports",
    createRule: AUTH + " && @request.body.reporter = @request.auth.id",
    fields: [
      { type: "relation", name: "reporter", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "reported", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "relation", name: "match", collectionId: matches.id, maxSelect: 1 },
      { type: "select", name: "reason", required: true, maxSelect: 1, values: ["venta", "drogas", "acoso", "estafa", "otro"] },
      { type: "text", name: "detail", max: 500 },
      { type: "select", name: "status", maxSelect: 1, values: ["pending", "reviewed"] },
      { type: "autodate", name: "created", onCreate: true },
    ],
  });
  app.save(reports);

  // ---- moderation_terms (lista editable desde el panel) ----
  const terms = new Collection({
    type: "base",
    name: "moderation_terms",
    fields: [
      { type: "text", name: "term", required: true, max: 80 },
      { type: "select", name: "category", maxSelect: 1, values: ["drogas", "venta", "contacto", "otro"] },
      { type: "bool", name: "active" },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_terms_term ON moderation_terms (term)"],
  });
  app.save(terms);

  // ---- flags: lo que encuentra el cron para revisión humana ----
  const flags = new Collection({
    type: "base",
    name: "flags",
    fields: [
      { type: "text", name: "source", required: true, max: 40 },
      { type: "text", name: "source_id", required: true, max: 40 },
      { type: "relation", name: "user", collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "text", name: "excerpt", max: 500 },
      { type: "json", name: "terms" },
      { type: "select", name: "status", maxSelect: 1, values: ["pending", "ok", "action"] },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_flags_source ON flags (source, source_id)"],
  });
  app.save(flags);
}, (app) => {
  for (const name of ["flags", "moderation_terms", "reports", "messages", "matches", "swipes", "locks", "plants", "varieties", "species"]) {
    try { app.delete(app.findCollectionByNameOrId(name)); } catch (_) {}
  }
});
