#!/bin/sh
set -e
PB="/pb/pocketbase"
FLAGS="--dir=/pb/pb_data --hooksDir=/pb/pb_hooks --migrationsDir=/pb/pb_migrations --publicDir=/pb/pb_public --automigrate=false"

# Aplica migraciones (esquema + catálogo) antes de arrancar.
$PB migrate up $FLAGS

# Crea o actualiza la cuenta de administración si se definieron las variables.
if [ -n "$PB_ADMIN_EMAIL" ] && [ -n "$PB_ADMIN_PASSWORD" ]; then
  $PB superuser upsert "$PB_ADMIN_EMAIL" "$PB_ADMIN_PASSWORD" $FLAGS >/dev/null
  echo "Administración lista para $PB_ADMIN_EMAIL"
fi

exec $PB serve --http=0.0.0.0:8090 $FLAGS
