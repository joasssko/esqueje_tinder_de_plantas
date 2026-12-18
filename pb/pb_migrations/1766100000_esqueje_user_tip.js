/// <reference path="../pb_data/types.d.ts" />
// "El dato de la señora de las plantas": el mejor secreto de cuidado que conoce cada persona.
migrate((app) => {
  const users = app.findCollectionByNameOrId("users");
  users.fields.add(new TextField({ name: "tip", max: 250 }));
  app.save(users);
}, (app) => {
  const users = app.findCollectionByNameOrId("users");
  users.fields.removeByName("tip");
  app.save(users);
});
