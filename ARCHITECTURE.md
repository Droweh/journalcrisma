# ARCHITECTURE.md — Journal online privado

Mapa general del proyecto. Se actualiza cada vez que se agrega o cambia un módulo.

Estado: Fase 3 en curso (Paso 7 hecho). Proyecto Supabase conectado a la página de prueba; login por contraseña registrado; sin funcionalidad todavía.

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
| App | Montaje de React y página de prueba con estado de conexión Supabase | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/App.css` |
| Cliente Supabase | Crear el cliente con la URL y la clave pública | `src/lib/supabase.ts` |
| Auth | Login con contraseña, sesión, cerrar sesión, ruta protegida | `src/features/auth/` |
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
| 16 dic 2026 | Sin cifrado extremo a extremo por ahora | RLS impide el acceso de otros usuarios; se prioriza búsqueda en servidor, reset y export simple. Riesgo aceptado: Supabase técnicamente puede leer el contenido. Migración futura: cifrar el contenido en el navegador, mover la búsqueda al cliente y reescribir las filas una vez; el esquema no cambia. |
| 16 dic 2026 | Fechas `entry_date` + `created_at` | `entry_date` es el día local elegido (una entrada de las 23:30 no cae al día siguiente); `created_at` es auditoría. |
| 16 dic 2026 | Búsqueda con `ilike` en el MVP | Volumen de un journal personal; full-text en español solo si se vuelve lento. |
| 16 dic 2026 | Markdown como formato recomendado (confirmar en Paso 13) | Exporta limpio y no encierra el texto en HTML propietario. |
| 16 dic 2026 | Journal solo para ella | Registro público desactivado; cuenta única creada manualmente desde el panel de Supabase. Nadie más puede registrarse aunque encuentre la URL. |
| 16 dic 2026 | Dirección visual «cálido de cuaderno» | Papel crema, tinta marrón y acento terracota; Fraunces para títulos e Inter para cuerpo; sensación íntima y tranquila. Detalle en «Dirección visual». |
| 16 dic 2026 | Repo público `Droweh/journalcrisma` con GitHub Actions | Pages gratuito exige repo público; el repo solo contiene código y configuración, nunca claves ni datos reales. Ruta base `/journalcrisma/`. |
| 16 dic 2026 | Proyecto Supabase `ejljkeqdevczmpabedlp` con clave pública `publishable` | Auth por correo/contraseña, PostgreSQL y Storage con RLS sin backend propio. La clave pública se inyecta en build; las secretas (`service_role`/`sb_secret_…`) nunca entran al repo. |

## Autenticación (Paso 7)

- **Método:** correo + contraseña larga escrita dentro de la app. Mínimo 12 caracteres; se recomienda una frase de paso guardada en un gestor de contraseñas. La contraseña no se guarda en el repo ni se escribe en logs.
- **Sin enlace mágico:** en iOS abre Safari en lugar de la app instalada y la sesión queda en el contexto equivocado (riesgo R-04).
- **Sin Google ni código de un solo uso en el MVP:** hay una sola cuenta y no aportan una ventaja que justifique configuración y dependencias extra.
- **Sin 2FA en el MVP:** valorada y aplazada. Supabase soporta TOTP y puede añadirse después sin cambiar el esquema; mientras tanto, la contraseña larga y RLS son la barrera.
- **Cuenta:** registro público desactivado; la cuenta se crea a mano desde el panel (Paso 31). El restablecimiento por correo funcionará cuando el SMTP propio esté configurado.
- **Implementación:** pantalla de login en el Paso 12; sesión persistente, expiración y rutas protegidas en el Paso 10.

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
