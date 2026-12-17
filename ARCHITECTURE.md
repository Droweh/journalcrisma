# ARCHITECTURE.md — Journal online privado

Mapa general del proyecto. Se actualiza cada vez que se agrega o cambia un módulo.

Estado: Fase 3 completada (Paso 11 hecho). Proyecto Supabase con auth por contraseña, login y sesión persistente funcionando, tablas con RLS activo, bucket privado de adjuntos, prueba de aislamiento superada y decisión de cifrado documentada; sin funcionalidad de journal todavía.

## Servicios externos (Paso 6)

- **Proyecto Supabase:** `ejljkeqdevczmpabedlp` · https://ejljkeqdevczmpabedlp.supabase.co (plan gratuito).
- **Claves del frontend:** URL y clave pública (`sb_publishable_…`) inyectadas en el build como variables del repositorio `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` (definidas en GitHub Actions). En local se copian a `.env.local` (ignorado por Git); `.env.example` documenta las variables. La `service_role` y cualquier `sb_secret_…` nunca salen del panel ni entran al repo.
- **Verificación actual:** la página publicada carga el cliente con la URL y la clave pública e invoca `GET {url}/auth/v1/settings` con `apikey`; CORS admite `https://droweh.github.io` y responde 200. El build local y el workflow de Pages pasan sin errores.
- **Correo de autenticación:** proveedor Email activo y confirmación de correo obligatoria (`mailer_autoconfirm: false`); proveedores externos desactivados. El SMTP integrado de Supabase solo entrega a direcciones del equipo del proyecto y tiene límite bajo, así que no sirve para el restablecimiento de contraseña de ella: configurar SMTP propio (p. ej. Resend) antes del lanzamiento (Paso 31).
- **Pendientes manuales en el panel (el MCP/OAuth actual no tiene permisos de configuración de Auth):**
  1. ~~Desactivar registro público~~ — ✅ hecho (16 dic 2026); verificado con `/auth/v1/settings` (`disable_signup: true`).
  2. ~~Fijar Site URL y URL de redirección a `https://droweh.github.io/journalcrisma/`~~ — ✅ hecho (16 dic 2026), confirmado por el usuario (no verificable con el token del MCP).
  3. Configurar SMTP propio: Authentication → Email (Notifications) → SMTP Settings (antes del lanzamiento, Paso 31).
- **Plan gratuito (pausa por inactividad):** Supabase pausa proyectos gratuitos con poca actividad durante 7 días; avisa por correo aproximadamente una semana antes y se reactiva desde el panel hasta 1 año después de la pausa. Unas pocas peticiones al día suelen evitarlo; el plan de pago no se pausa. Revisar en el mantenimiento (Paso 32).

## Despliegue

- **Repositorio:** https://github.com/Droweh/journalcrisma (público, rama `main`).
- **URL publicada:** https://droweh.github.io/journalcrisma/ (HTTPS forzado por Pages; sin dominio propio).
- **Ruta base:** `/journalcrisma/` en `vite.config.ts`. Debe repetirse en `start_url`/`scope` del manifiesto, scope del service worker e íconos (Fase 6).
- **Automatización:** `.github/workflows/deploy.yml` se dispara en cada push a `main` (y a mano): `npm ci` → `npm run build` → publica `dist/` con `actions/deploy-pages`. Node 24 en CI.
- **Enrutamiento:** `HashRouter` al añadir pantallas (Paso 12); hoy la página de prueba no tiene rutas.
- **Secretos:** ninguno en el repositorio. La URL y la clave pública de Supabase van en variables del repositorio (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) que el workflow inyecta al compilar; `.env.local` es solo local y está ignorado.

## Resumen

Journal privado de un solo usuario, pensado como regalo para una persona: el registro público está desactivado y su cuenta se crea a mano en Supabase. Es una SPA en React + Vite + TypeScript publicada como archivos estáticos en GitHub Pages. Supabase aporta autenticación por contraseña, PostgreSQL y almacenamiento privado de archivos. No hay backend propio: el navegador habla directo con Supabase usando la clave pública (`anon`), y Row Level Security decide qué filas y archivos puede tocar.

## Módulos y archivos

| Módulo | Responsabilidad | Archivos previstos |
|---|---|---|
| App | Montaje de React y guardia de sesión: login o vista protegida provisional | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/App.css` |
| Cliente Supabase | Crear el cliente con la URL y la clave pública; sesión persistente y refresco automático | `src/lib/supabase.ts` |
| Auth | Login con contraseña, sesión persistente, expiración y cierre con limpieza local | `src/features/auth/useAuth.ts`, `src/features/auth/LoginForm.tsx` |
| Entradas | Lista, editor, vista, calendario, búsqueda, etiquetas, ánimo | `src/features/entries/` |
| Adjuntos | Subida comprimida y URLs firmadas (opcional) | `src/features/attachments/` |
| Exportación | Descarga de todo el journal | `src/features/export/` |
| Sistema de diseño | Tokens y componentes base | `src/components/`, `src/styles/` |
| App móvil / PWA | Manifiesto, íconos, service worker, instalación | `public/`, `src/lib/pwa.ts` |
| Despliegue | Build y publicación en GitHub Pages | `.github/workflows/deploy.yml` |
| Documentación | Plan, arquitectura, errores y reglas | `PLAN.md`, `ARCHITECTURE.md`, `ERRORS.md`, `AGENTS.md` |

La estructura final se confirma en el Paso 12.

## Cómo se conectan las partes

1. El navegador carga la SPA estática desde GitHub Pages.
2. La SPA crea el cliente de Supabase con la URL del proyecto y la clave pública (`publishable`, variables de entorno del build).
3. Login: contraseña → Supabase Auth devuelve una sesión (JWT + refresh token); el refresh token queda en el almacenamiento del navegador o de la app instalada.
4. Cada consulta o escritura viaja a PostgREST/Storage con el JWT; RLS comprueba `auth.uid() = owner_id` antes de devolver o aceptar la fila.
5. Los adjuntos viven en un bucket privado; se muestran con URLs firmadas de vida corta.
6. La exportación lee todas las filas del dueño y genera Markdown o JSON en el navegador.
7. El service worker cachea la cáscara de la app; los borradores locales se sincronizan al recuperar conexión. La base de datos es la fuente de verdad.

El contenido de las entradas nunca se escribe en logs.

## Decisiones tomadas

| Fecha | Decisión | Motivo |
|---|---|---|
| 16 dic 2026 | GitHub Pages + Supabase | Pages solo sirve estático; Supabase da auth, Postgres, storage y RLS sin backend propio. |
| 16 dic 2026 | React + Vite + TypeScript | Ecosistema de componentes, editores y PWA; build estático simple de publicar. |
| 16 dic 2026 | HashRouter | Pages no reescribe rutas al recargar; el hash evita el 404. |
| 16 dic 2026 | Login por contraseña larga (Paso 7) | Funciona dentro de la app instalada, sin depender del correo ni saltar a Safari. Sin enlace mágico, Google ni OTP en el MVP; 2FA aplazada. El reset por correo sigue disponible cuando el SMTP esté configurado. |
| 16 dic 2026 | Sin cifrado extremo a extremo por ahora (Paso 11) | RLS impide el acceso de otros usuarios; se prioriza búsqueda en servidor, reset y export simple. Riesgo aceptado: Supabase técnicamente puede leer el contenido. Motivo, alcance y ruta de migración en «Cifrado extremo a extremo (Paso 11)». |
| 16 dic 2026 | Fechas `entry_date` + `created_at` | `entry_date` es el día local elegido (una entrada de las 23:30 no cae al día siguiente); `created_at` es auditoría. |
| 16 dic 2026 | Búsqueda con `ilike` en el MVP | Volumen de un journal personal; full-text en español solo si se vuelve lento. |
| 16 dic 2026 | Markdown como formato recomendado (confirmar en Paso 13) | Exporta limpio y no encierra el texto en HTML propietario. |
| 16 dic 2026 | Journal solo para ella | Registro público desactivado; cuenta única creada manualmente desde el panel de Supabase. Nadie más puede registrarse aunque encuentre la URL. |
| 16 dic 2026 | Dirección visual «cálido de cuaderno» | Papel crema, tinta marrón y acento terracota; Fraunces para títulos e Inter para cuerpo; sensación íntima y tranquila. Detalle en «Dirección visual». |
| 16 dic 2026 | Repo público `Droweh/journalcrisma` con GitHub Actions | Pages gratuito exige repo público; el repo solo contiene código y configuración, nunca claves ni datos reales. Ruta base `/journalcrisma/`. |
| 16 dic 2026 | Proyecto Supabase `ejljkeqdevczmpabedlp` con clave pública `publishable` | Auth por correo/contraseña, PostgreSQL y Storage con RLS sin backend propio. La clave pública se inyecta en build; las secretas (`service_role`/`sb_secret_…`) nunca entran al repo. |
| 16 dic 2026 | RLS por dueño y bucket privado `attachments` (Paso 9) | Solo `authenticated` con `(select auth.uid()) = owner_id` accede a filas y archivos propios; sin acceso anónimo ni URLs públicas. |
| 16 dic 2026 | Sesión persistente y logout local con limpieza total (Paso 10) | `persistSession` y `autoRefreshToken` activos; `signOut({ scope: 'local' })` cierra aunque falle la red y se limpian sesión, estado y claves/cachés `journalcrisma` antes de volver al login. |

## Autenticación (Paso 7)

- **Método:** correo + contraseña larga escrita dentro de la app. Mínimo 12 caracteres; se recomienda una frase de paso guardada en un gestor de contraseñas. La contraseña no se guarda en el repo ni se escribe en logs.
- **Sin enlace mágico:** en iOS abre Safari en lugar de la app instalada y la sesión queda en el contexto equivocado (riesgo R-04).
- **Sin Google ni código de un solo uso en el MVP:** hay una sola cuenta y no aportan una ventaja que justifique configuración y dependencias extra.
- **Sin 2FA en el MVP:** valorada y aplazada. Supabase soporta TOTP y puede añadirse después sin cambiar el esquema; mientras tanto, la contraseña larga y RLS son la barrera.
- **Cuenta:** registro público desactivado; la cuenta se crea a mano desde el panel (Paso 31). El restablecimiento por correo funcionará cuando el SMTP propio esté configurado.
- **Sesión y rutas protegidas (Paso 10):**
  - `src/lib/supabase.ts` usa `persistSession: true`, `autoRefreshToken: true` y `detectSessionInUrl: false` (sin enlaces mágicos ni OAuth; el hash queda libre para `HashRouter` en el Paso 12).
  - `src/features/auth/useAuth.ts` expone `status` (`checking`/`authenticated`/`unauthenticated`), `session`, aviso de expiración, `signIn` y `signOut`. Escucha `onAuthStateChange`: cuando una sesión activa se pierde o vence emite `SIGNED_OUT` y se muestra el login con «Tu sesión venció».
  - `signIn` usa `signInWithPassword` con correo normalizado y mensajes genéricos («Correo o contraseña incorrectos») sin registrar credenciales ni datos.
  - `signOut({ scope: 'local' })` limpia primero `localStorage`/`sessionStorage` con prefijo `journalcrisma:` y Cache Storage con prefijo `journalcrisma`, luego elimina la sesión de Supabase y reinicia el estado en memoria; funciona aunque falle la red.
  - `src/App.tsx` hace de guardia provisional: sin sesión muestra `LoginForm`; con sesión muestra una vista protegida mínima con el correo y el botón «Cerrar sesión». El enrutado por hash y el mapa de pantallas llegan en el Paso 12.
  - **Verificación (16 dic 2026):** 21/21 comprobaciones en Chromium móvil (390×844) contra el build de producción: login sin sesión, error genérico, login correcto, persistencia al recargar, cierre de sesión borrando token de Supabase y datos locales/cachés de prueba, recarga posterior sin sesión, y revocación/expiración de sesión con redirección al login y aviso. Cuenta temporal creada por SQL administrativo y eliminada al terminar (0 usuarios/sesiones).

## Base de datos (Pasos 8–9)

Diseño para PostgreSQL de Supabase, tablas en `public`. RLS está activo desde el Paso 9: toda fila lleva `owner_id` y las políticas lo comparan con `auth.uid()`. Sin cifrado extremo a extremo: `content` se guarda como texto (Markdown recomendado, se confirma en el Paso 13) para permitir búsqueda y export directos. El cliente no usa `owner_id` como fuente de permisos; por defecto toma `auth.uid()`.

### `entries`

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `id` | `uuid` | PK, `default gen_random_uuid()` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()`, FK a `auth.users(id)` `on delete cascade` |
| `entry_date` | `date` | `not null`; día local elegido (YYYY-MM-DD), no usa la zona horaria del servidor |
| `title` | `text` | `not null default ''` (título opcional: vacío permitido) |
| `content` | `text` | `not null default ''`; Markdown/texto; nunca se escribe en logs |
| `mood` | `text` | `null`; clave corta de ánimo, catálogo y validación en la app (sin tabla aparte en el MVP) |
| `created_at` | `timestamptz` | `not null default now()`; auditoría |
| `updated_at` | `timestamptz` | `not null default now()`; un trigger lo actualiza en cada UPDATE |

- Índice de línea de tiempo: `(owner_id, entry_date desc, created_at desc)`.
- Índice único `(id, owner_id)` para las FK compuestas de las tablas hijas.
- Se permiten varias entradas el mismo día; el editor propone la fecha local de hoy.

### `tags`

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `id` | `uuid` | PK, `default gen_random_uuid()` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()`, FK a `auth.users(id)` `on delete cascade` |
| `name` | `text` | `not null`; `check (btrim(name) <> '' and char_length(name) <= 40)` |
| `created_at` | `timestamptz` | `not null default now()` |

- Índice único `(owner_id, lower(name))`: nombres únicos por dueño sin distinguir mayúsculas.
- Índice único `(id, owner_id)` para las FK compuestas.

### `entry_tags`

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `entry_id` | `uuid` | `not null` |
| `tag_id` | `uuid` | `not null` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()` |

- PK `(entry_id, tag_id)`.
- FK `(entry_id, owner_id)` → `entries(id, owner_id)` `on delete cascade`.
- FK `(tag_id, owner_id)` → `tags(id, owner_id)` `on delete cascade`.
- Compartir `owner_id` impide enlazar entradas o etiquetas de otro dueño.

### `attachments` (tabla aplazada al Paso 15 si se implementan fotos; el bucket privado ya existe desde el Paso 9)

| Columna | Tipo | Restricciones / uso |
|---|---|---|
| `id` | `uuid` | PK, `default gen_random_uuid()` |
| `owner_id` | `uuid` | `not null`, `default auth.uid()`, FK a `auth.users(id)` `on delete cascade` |
| `entry_id` | `uuid` | `not null` |
| `storage_path` | `text` | `not null unique`; ruta en bucket privado `attachments` (`<owner_id>/<entry_id>/<uuid>.<ext>`) |
| `mime_type` | `text` | `not null` |
| `size_bytes` | `integer` | `not null`, `check (size_bytes > 0)` |
| `width`, `height` | `integer` | `null` si no aplica |
| `created_at` | `timestamptz` | `not null default now()` |

- FK `(entry_id, owner_id)` → `entries(id, owner_id)` `on delete cascade`; índice `(owner_id, entry_id)`.
- Bucket privado, nunca URLs públicas: mostrar con URLs firmadas temporales; compresión y límite de tamaño en el navegador (Paso 15). Al borrar una entrada, la app borra también los objetos del bucket (Storage no se elimina por FK).

### Operaciones y búsqueda

- Escritura: el editor crea/edita `entries` y gestiona `entry_tags`; borrar una entrada arrastra etiquetas y adjuntos por FK.
- Búsqueda del MVP: `title ilike` / `content ilike` sobre filas propias; con poco volumen no necesita índice. Si se vuelve lenta, añadir GIN `pg_trgm` o full-text en español sin cambiar columnas.
- Exportación: lee filas propias (`owner_id = auth.uid()`); sin descifrado ni transformación de contenido.
- Migración futura a cifrado: ver «Cifrado extremo a extremo (Paso 11)».

## Cifrado extremo a extremo (Paso 11)

**Decisión (16 dic 2026): no implementar cifrado extremo a extremo en el MVP.** Se registra aquí el motivo, el alcance real de la protección actual y la ruta de migración futura; este paso no cambia código ni esquema.

### Motivo y riesgo aceptado

- RLS, cuenta única, bucket privado, URLs firmadas y HTTPS protegen frente a otros usuarios de internet. En cambio, el administrador del proyecto Supabase y quien tenga acceso técnico a la base de datos o al bucket pueden leer las entradas y ver los archivos: **no hay cifrado extremo a extremo**.
- Se acepta ese riesgo para el MVP a cambio de simplicidad, búsqueda con `ilike` en el servidor, restablecimiento de contraseña por correo y exportación directa.
- El cifrado en el navegador exigiría una frase secreta distinta de la contraseña de acceso. Si ella la olvida, los datos son irrecuperables: ni el restablecimiento de contraseña ni el soporte pueden recuperarlos. También obligaría a búsqueda, filtros y exportación en el cliente, con más complejidad y riesgo de pérdida de texto.
- La decisión se toma antes de construir el editor porque añadir cifrado después obliga a migrar todos los datos existentes.

### Alcance actual

- En tránsito: HTTPS hacia GitHub Pages y Supabase.
- En reposo: `entries.title`, `entries.content`, `entries.mood`, `tags.name` y los archivos del bucket `attachments` se guardan legibles para Supabase. La contraseña y los tokens de Auth los gestiona Supabase Auth; no son una clave de cifrado de contenido.
- Controles compensatorios: RLS por `owner_id` en todas las tablas, bucket privado con reglas por carpeta del usuario, registro público desactivado, claves secretas fuera del repositorio y contenido nunca escrito en logs.

### Ruta de migración futura (solo si se decide cambiar)

1. **Frase y clave:** pedir una frase secreta en el navegador y derivar una clave con Web Crypto (`PBKDF2-SHA-256` con sal aleatoria y muchas iteraciones, o Argon2id si se justifica una dependencia). La frase y la clave viven solo en memoria mientras la sesión esté desbloqueada; no se envían al servidor, no se guardan en el repo, logs ni `localStorage`. Se puede guardar en Supabase la sal, parámetros y un verificador no reversible. La contraseña de Supabase Auth no deriva la clave, para que un restablecimiento de contraseña no rompa el acceso.
2. **Cifrado de filas:** cifrar `title` y `content` con AES-GCM y un nonce único por escritura, guardando el sobre (versión, nonce y ciphertext en base64/JSON) en las columnas `text` existentes o en columnas nuevas de metadatos si se prefiere. Decidir si también se cifran `mood` y `tags.name`; `entry_date` puede seguir legible para ordenar el calendario o cifrarse con índice local. `created_at` y `updated_at` siguen siendo auditoría.
3. **Búsqueda y filtros:** sin `ilike` ni full-text en servidor; leer solo las filas propias, descifrar en el cliente y filtrar por texto, etiqueta o ánimo en memoria. El volumen de un journal personal lo permite.
4. **Adjuntos (Paso 15):** cifrar el archivo en el navegador antes de subirlo al bucket privado (AES-GCM) y descifrarlo en memoria tras la URL firmada; los metadatos sensibles de `attachments` también deben cifrarse o minimizarse. La ruta seguirá usando identificadores, no texto de la entrada.
5. **Exportación y respaldo:** generar la exportación descifrada en memoria; cualquier copia de respaldo debe guardarse cifrada o en un destino seguro, nunca en el repo. Un respaldo sin la clave es inútil.
6. **Migración única de datos:** hacer respaldo previo, bloquear escrituras o publicar una versión de mantenimiento, leer las filas legibles del dueño, cifrarlas en el navegador, reescribirlas con RLS y verificar conteo y descifrado antes de activar el cliente que exige la frase. No hay vuelta atrás sin descifrar.
7. **Recuperación:** si se olvida la frase, los datos se pierden para siempre; la app debe advertirlo antes de activar la función y ofrecer una frase de recuperación o respaldo guardado fuera del navegador. El correo de restablecimiento de Supabase no recupera la clave.

Si en el futuro cambia el modelo de riesgo, esta sección se actualiza con el diseño concreto antes de escribir código.

## Seguridad de datos (Paso 9)

- **Migración aplicada:** `20261217002516 · create_journal_schema_and_rls` (Supabase MCP). Crea `entries`, `tags`, `entry_tags`, el trigger `entries_set_updated_at`, los índices del Paso 8, activa RLS y crea el bucket privado `attachments`.
- **Tablas y RLS:** RLS activo en `entries`, `tags` y `entry_tags`. Una política `for all` por tabla (`entries_owner_all`, `tags_owner_all`, `entry_tags_owner_all`), solo para `authenticated`, con `using ((select auth.uid()) = owner_id)` y `with check ((select auth.uid()) = owner_id)`. `owner_id` toma `auth.uid()` por defecto y no puede cambiarse a otro dueño.
- **Permisos Data API:** `public`, `anon` y `authenticated` sin privilegios por defecto; solo `authenticated` recibe `select, insert, update, delete` sobre las tres tablas; `service_role` conserva acceso total. Sin JWT, PostgREST responde 401/42501. Las FK compuestas `(entry_id, owner_id)` y `(tag_id, owner_id)` impiden enlazar filas de otro dueño.
- **Trigger `updated_at`:** `entries_set_updated_at` llama a `public.set_updated_at()` (`security invoker`, `search_path = ''`, `EXECUTE` revocado de `public`, `anon` y `authenticated`) y fija `new.updated_at = pg_catalog.now()` en cada `UPDATE`.
- **Storage:** bucket privado `attachments` (`public = false`, límite 5 MiB, MIME `image/jpeg`, `image/png`, `image/webp`). Políticas en `storage.objects` (`attachments_select_own`, `attachments_insert_own`, `attachments_update_own`, `attachments_delete_own`), solo `authenticated`, que exigen `bucket_id = 'attachments'` y `(storage.foldername(name))[1] = (select auth.uid())::text`; las de `UPDATE` llevan `USING` y `WITH CHECK`. La ruta convenida es `<owner_id>/<entry_id>/<uuid>.<ext>`. Las URLs públicas no funcionan; la app usará URLs firmadas temporales (Paso 15).
- **Prueba de aislamiento superada (16 dic 2026):** con dos cuentas temporales creadas en `auth.users`/`auth.identities` por SQL administrativo (el MCP no expone Auth Admin y el registro público está desactivado) y sesiones reales de GoTrue, la cuenta A creó entrada, etiqueta, enlace y una imagen; la cuenta B no vio, editó, borró, enlazó, subió, descargó, firmó ni borró nada de A; tampoco pudo suplantar `owner_id`; A y B no se vieron entre sí; anon y la URL pública fueron rechazados; A y B pudieron borrar solo lo propio. Las cuentas, filas y objetos de prueba se eliminaron por completo (0 usuarios, 0 filas, 0 objetos) y el bucket `attachments` quedó vacío.
- **Advisors:** seguridad y salud sin hallazgos; rendimiento solo con avisos INFO de FK sin índice en `entry_tags` (volumen personal, no bloquea).

## Dirección visual (Paso 3)

Decisión: **«Cálido de cuaderno»**. Al abrir el journal debe sentirse como abrir un diario de papel bien cuidado: íntimo, tranquilo, cálido, sin ruido ni aires de app corporativa. El texto es el protagonista; la interfaz se aparta. Modo claro principal (día) y modo oscuro cálido (noche), ambos con el mismo acento terracota.

### Tono

- Cálido, íntimo y sereno; cercano, nunca infantil ni recargado.
- Nada de gamificación, métricas ni notificaciones estridentes.
- La fecha se trata como un encabezado sereno; los estados vacíos invitan a escribir sin presión.

### Paleta inicial

Se afina y se comprueba el contraste AA en el Paso 17.

| Uso | Claro | Oscuro cálido |
|---|---|---|
| Fondo (papel) | `#F6F0E4` | `#1E1A16` |
| Superficie / tarjeta | `#FBF7EE` | `#29231D` |
| Texto principal (tinta) | `#2B2118` | `#EFE6D8` |
| Texto secundario | `#6B5B4B` | `#B8A894` |
| Acento (terracota) | `#B4553A` | `#D97A5B` |
| Líneas / bordes | `#DFD2BF` | `#3A322A` |
| Éxito (guardado) | `#5E7155` | `#8FA882` |
| Error | `#A33A2A` | `#E0796A` |

### Tipografía

- Títulos y fechas destacadas: **Fraunces** (serif cálida, con carácter de imprenta). Alternativa: Lora.
- Cuerpo, interfaz y campos: **Inter** (sans legible). Peso 400 para texto, 600 para énfasis.
- Texto de la entrada: 17–18 px con interlineado ~1.6 y medida cómoda (65–75 caracteres por línea en escritorio).
- Campos y controles: mínimo 16 px (evita el zoom de Safari, riesgo R-06).
- Fuentes en `woff2` con subconjunto latino y `font-display: swap`; autoalojadas o desde Google Fonts con esos dos pesos.

### Forma

- Esquinas suaves (8–12 px), sombras tenues y mucho aire; iconografía de línea fina.
- Los tokens definitivos y los componentes se construyen en el Paso 17.

## Pendiente de decidir en su paso

- **Paso 13:** formato de guardado final (recomendación: Markdown).
- **Paso 27:** recordatorios.

## Actualización

Cada vez que se agrega o cambia un módulo, se actualiza la tabla de módulos, el flujo y, si aplica, la tabla de decisiones. Los errores no van aquí: van en `ERRORS.md`.
