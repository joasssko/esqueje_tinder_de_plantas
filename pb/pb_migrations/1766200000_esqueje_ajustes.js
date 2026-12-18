/// <reference path="../pb_data/types.d.ts" />
// Ajustes de la app editables desde el panel /_/ (una sola fila).
migrate((app) => {
  const ajustes = new Collection({
    type: "base",
    name: "ajustes",
    // sin reglas: solo administración puede verla y editarla; la app la lee desde el servidor
    fields: [
      { type: "bool", name: "todo_el_mundo", help: "Modo testing: agrega 'Todo el mundo' al selector de distancia y muestra jardines sin límite de km. Al apagarlo, la distancia vuelve a 1 km." },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ],
  });
  app.save(ajustes);
  const r = new Record(ajustes);
  r.set("todo_el_mundo", true);
  app.save(r);
}, (app) => {
  try { app.delete(app.findCollectionByNameOrId("ajustes")); } catch (_) {}
});
