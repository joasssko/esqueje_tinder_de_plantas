/// <reference path="../pb_data/types.d.ts" />
// Avisos: matches vistos, mensajes leídos y suscripciones push.
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const matches = app.findCollectionByNameOrId("matches");
  // seen_*: la persona ya vio la animación de match. read_*: última vez que abrió la conversación.
  matches.fields.add(new BoolField({ name: "seen_a" }));
  matches.fields.add(new BoolField({ name: "seen_b" }));
  matches.fields.add(new DateField({ name: "read_a" }));
  matches.fields.add(new DateField({ name: "read_b" }));
  app.save(matches);
  // Los matches que ya existían quedan como vistos y leídos, para no llenar de avisos viejos.
  const now = new DateTime().string();
  app.db().newQuery("UPDATE matches SET seen_a = TRUE, seen_b = TRUE, read_a = {:n}, read_b = {:n}").bind({ n: now }).execute();

  const subs = new Collection({
    type: "base",
    name: "push_subscriptions",
    fields: [
      { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "text", name: "endpoint", required: true, max: 1000 },
      { type: "text", name: "p256dh", required: true, max: 200 },
      { type: "text", name: "auth", required: true, max: 100 },
      { type: "text", name: "ua", max: 200 },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE UNIQUE INDEX idx_push_endpoint ON push_subscriptions (endpoint)"],
  });
  app.save(subs);
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("push_subscriptions")); } catch (_) {}
  const matches = app.findCollectionByNameOrId("matches");
  for (const f of ["seen_a", "seen_b", "read_a", "read_b"]) matches.fields.removeByName(f);
  app.save(matches);
});
