# ARCHITECTURE.md — Journal online privado

Mapa general del proyecto. Se actualiza cada vez que se agrega o cambia un módulo.

Estado: Fase 2 en curso (Paso 5 hecho). Página de prueba publicada en GitHub Pages; sin funcionalidad todavía.

## Despliegue

- **Repositorio:** https://github.com/Droweh/journalcrisma (público, rama `main`).
- **URL publicada:** https://droweh.github.io/journalcrisma/ (HTTPS forzado por Pages; sin dominio propio).
- **Ruta base:** `/journalcrisma/` en `vite.config.ts`. Debe repetirse en `start_url`/`scope` del manifiesto, scope del service worker e íconos (Fase 6).
- **Automatización:** `.github/workflows/deploy.yml` se dispara en cada push a `main` (y a mano): `npm ci` → `npm run build` → publica `dist/` con `actions/deploy-pages`. Node 24 en CI.
- **Enrutamiento:** `HashRouter` al añadir pantallas (Paso 12); hoy la página de prueba no tiene rutas.
- **Secretos:** ninguno en el repositorio; las claves públicas de Supabase irán en variables de entorno del build (Paso 6).

## Resumen

Journal privado de un solo usuario, pensado como regalo para una persona: el registro público está desactivado y su cuenta se crea a mano en Supabase. Es una SPA en React + Vite + TypeScript publicada como archivos estáticos en GitHub Pages. Supabase aporta autenticación por contraseña, PostgreSQL y almacenamiento privado de archivos. No hay backend propio: el navegador habla directo con Supabase usando la clave pública (`anon`), y Row Level Security decide qué filas y archivos puede tocar.

## Módulos y archivos

| Módulo | Responsabilidad | Archivos previstos |
|---|---|---|
| App | Montaje de React y página de prueba | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/App.css` |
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
2. La SPA crea el cliente de Supabase con la URL del proyecto y la clave `anon` (variables de entorno del build).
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
| 16 dic 2026 | Login por contraseña | Funciona dentro de la app instalada, sin depender del correo ni saltar a Safari. El reset por correo sigue disponible. |
| 16 dic 2026 | Sin cifrado extremo a extremo por ahora | RLS impide el acceso de otros usuarios; se prioriza búsqueda en servidor, reset y export simple. Riesgo aceptado: Supabase técnicamente puede leer el contenido. Migración futura: cifrar el contenido en el navegador, mover la búsqueda al cliente y reescribir las filas una vez; el esquema no cambia. |
| 16 dic 2026 | Fechas `entry_date` + `created_at` | `entry_date` es el día local elegido (una entrada de las 23:30 no cae al día siguiente); `created_at` es auditoría. |
| 16 dic 2026 | Búsqueda con `ilike` en el MVP | Volumen de un journal personal; full-text en español solo si se vuelve lento. |
| 16 dic 2026 | Markdown como formato recomendado (confirmar en Paso 13) | Exporta limpio y no encierra el texto en HTML propietario. |
| 16 dic 2026 | Journal solo para ella | Registro público desactivado; cuenta única creada manualmente desde el panel de Supabase. Nadie más puede registrarse aunque encuentre la URL. |
| 16 dic 2026 | Dirección visual «cálido de cuaderno» | Papel crema, tinta marrón y acento terracota; Fraunces para títulos e Inter para cuerpo; sensación íntima y tranquila. Detalle en «Dirección visual». |
| 16 dic 2026 | Repo público `Droweh/journalcrisma` con GitHub Actions | Pages gratuito exige repo público; el repo solo contiene código y configuración, nunca claves ni datos reales. Ruta base `/journalcrisma/`. |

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
