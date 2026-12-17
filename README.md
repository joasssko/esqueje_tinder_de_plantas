# Esqueje · intercambio de plantas

Miniapp web (PWA) para hacer match con gente cercana e intercambiar plantas. Aquí nada se vende: todo se comparte.

- **Backend:** [PocketBase](https://pocketbase.io) v0.40.6 (base de datos SQLite, usuarios, archivos, tiempo real y cron en un solo binario).
- **Frontend:** Svelte 5 + Vite, compilado y servido por el mismo PocketBase.
- **Despliegue:** un solo contenedor Docker con un volumen para los datos.

![presentacion](images/presentacion.png)

### Importante: HTTPS

Los navegadores **solo entregan la ubicación en HTTPS** (o en `localhost`). Publica la app detrás de tu proxy con certificado
(Nginx Proxy Manager, Caddy, Traefik o Cloudflare Tunnel) apuntando al puerto 8090. Sin HTTPS el registro no puede pedir la ubicación.

###
## Avisos

- **Dentro de la app (siempre):** match en vivo con animación, aviso de mensaje nuevo, contador en *Charlas* y en cada conversación, y número en el ícono de la app instalada donde el sistema lo permite. Si alguien hace match contigo con la app cerrada, la animación aparece la próxima vez que la abres.

## Reglas principales

| Reglas |  |
|---|---|
| Máximo 3 plantas activas por persona |  |
| No repetir una variedad activa ni publicar una variedad ya intercambiada (se bloquea la **variedad**, no la especie) |  |
| Especies vetadas (psicoactivas, cactus nativos protegidos, invasoras) no aparecen ni se pueden publicar |  |
| Ubicación redondeada a ~1 km, oculta para otros usuarios; solo se muestra comuna y km |  |
| El like es a **una planta**; hay match cuando ambos le dieron like a una planta del otro |  |
| El intercambio se confirma en el chat; con las dos confirmaciones se bloquean las variedades y las plantas quedan “intercambiadas” |  |
| Solo las dos personas del match leen y escriben el chat |  |
| Registro solo para mayores de 18 |  |
| Cuentas suspendidas (`banned`) no pueden entrar ni aparecen en el feed |  |


## Moderación

- **Cron cada hora** (`esqueje_moderacion`): revisa mensajes, notas de plantas, nombres, comunas y variedades sugeridas
  de las últimas 2 horas, buscando los términos de la colección `moderation_terms` (palabras completas, sin importar tildes; emojis como 🍁 ❄️ 💊 🔌).
  Lo que encuentra queda en **`flags`** con estado `pending` para que lo revises.
- La lista de términos se edita en el panel (`moderation_terms`): agrega, desactiva o borra sin tocar código.
- **Reportes** de usuarios en `reports`. Para suspender a alguien: en `users`, marca `banned`.
- **Variedades sugeridas** por usuarios quedan con `approved = false` hasta que las apruebes en `varieties`.
- Puedes correr el cron a mano desde el panel: *Settings → Crons*.

## Fotos

- Antes de subirla, el navegador la achica a 1600 px y la convierte a formátos útiles para la app,  y al re-dibujarla **se borran los metadatos EXIF, incluida la ubicación GPS**. 
- La app genera miniaturas `400x400` y `800x800` al vuelo para ubicaciones específicas. 

## Catálogo de plantas

- 142 especies (en crecimiento permanente) comunes en Chile con nombres locales (cardenal, malamadre, lengua de suegra…), 513 variedades y 19 especies vetadas.
- Cada especie tiene la variedad “Sin variedad” (en la app: “No sé cuál”), que es lo que se bloquea si alguien no sabe la variedad.

## Identificación por foto (opcional)

La app utiliza la API de [my.plantnet.org](https://my.plantnet.org) para el reconocimiento de plantas en el caso de que no encuentres la tuya.

**Especies nuevas desde Pl@ntNet.** Si la API reconoce una planta que no está en el catálogo, la persona puede tocar
“Sumar al catálogo”. La especie se crea con los datos de Pl@ntNet (nombre común, nombre científico, familia, género)
