/// <reference path="../pb_data/types.d.ts" />
// Especies sugeridas desde Pl@ntNet: entran al catálogo como "por aprobar",
// con los datos que entregó la API (no escritos por la persona).
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  const species = app.findCollectionByNameOrId("species");

  species.fields.add(new BoolField({ name: "approved" }));
  species.fields.add(new SelectField({ name: "source", maxSelect: 1, values: ["catalogo", "plantnet"] }));
  species.fields.add(new RelationField({ name: "suggested_by", collectionId: users.id, maxSelect: 1 }));
  species.fields.add(new TextField({ name: "family", max: 80 }));
  species.fields.add(new TextField({ name: "genus", max: 80 }));
  species.fields.add(new TextField({ name: "gbif", max: 20 }));
  species.fields.add(new AutodateField({ name: "created", onCreate: true }));
  // Las pendientes solo las ve quien las sugirió en el listado; por id las ve cualquiera
  // (para que su planta aparezca en el feed y en el chat).
  species.listRule = "banned = false && (approved = true || suggested_by = @request.auth.id)";
  species.viewRule = "banned = false";
  app.save(species);

  app.db().newQuery("UPDATE species SET approved = TRUE, source = 'catalogo'").execute();

  // Resultados de Pl@ntNet guardados en el servidor, para que nadie pueda inventar
  // una especie: solo se puede sumar algo que la API devolvió de verdad.
  const ids = new Collection({
    type: "base",
    name: "identifications",
    fields: [
      { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
      { type: "json", name: "results" },
      { type: "autodate", name: "created", onCreate: true },
    ],
    indexes: ["CREATE INDEX idx_identifications_user ON identifications (user, created)"],
  });
  app.save(ids);
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("identifications")); } catch (_) {}
  const species = app.findCollectionByNameOrId("species");
  for (const f of ["approved", "source", "suggested_by", "family", "genus", "gbif", "created"]) species.fields.removeByName(f);
  species.listRule = "banned = false";
  species.viewRule = "banned = false";
  app.save(species);
});
