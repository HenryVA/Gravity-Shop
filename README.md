# Gravity Shop

Prototipo de tienda de ropa con tienda virtual y panel administrativo.

## Tecnologías

- React 18 + TypeScript + Vite
- React Router
- CSS
- LocalStorage (modo demostración actual)
- Supabase + PostgreSQL (esquema y cliente preparados para integración)

## Ejecutar en modo demostración

```bash
npm install
npm run dev
```

Abrir la URL que indique Vite, normalmente `http://localhost:5173`.

- Tienda: `/`
- Panel: `/admin`
- Acceso demo: `admin@gravity.shop` / `gravity123`
- Pedido demo: código `GS-DEMO01`, celular `987654321`

## Corrección de inventario de demostración

Los pedidos de ejemplo que tienen stock reservado ahora descuentan las unidades correspondientes del inventario inicial. Se incorporó una migración de la semilla anterior (`gs_seed_v1`) que ajusta una sola vez el stock de los pedidos `GS-DEMO` sin reemplazar los productos ni pedidos del usuario.

## Supabase: preparación de la base de datos

El proyecto incluye:

- `supabase/schema.sql`: tablas, índices, políticas RLS y funciones RPC para crear pedidos, consultar pedidos por código + celular y cambiar estados desde administración.
- `src/lib/supabase.ts`: cliente Supabase.
- `.env.example`: variables de configuración.

### Configuración

1. Crea un proyecto en https://supabase.com/.
2. En Supabase, abre SQL Editor y ejecuta el contenido de `supabase/schema.sql`.
3. Copia `.env.example` como `.env.local`.
4. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` con los Project URL y Publishable Key de la sección Connect o API Keys.
5. Instala dependencias con `npm install`.

**Importante:** esta entrega conserva LocalStorage como fuente de datos del frontend para que el prototipo actual siga funcionando sin credenciales. El esquema SQL y el cliente están preparados, pero las pantallas todavía no han sido migradas a operaciones remotas. La conexión de datos en tiempo real entre dispositivos requiere completar esa migración en la siguiente etapa. No uses una clave `service_role` en el navegador.

## Reglas de negocio

- Cada variante (talla + color) tiene su propio stock.
- El stock se descuenta al registrar un pedido.
- Cancelar un pedido repone el stock una sola vez.
- Entregado y Cancelado son estados finales.
- Las ventas se derivan de pedidos Entregados.

## Estructura

- `src/pages/store`: tienda virtual.
- `src/pages/admin`: panel administrativo.
- `src/services/db.ts`: reglas actuales de datos locales.
- `src/services/seed.ts`: datos de demostración.
- `src/lib/supabase.ts`: cliente Supabase preparado.
- `supabase/schema.sql`: esquema PostgreSQL.

## Integración Supabase – etapa 1 (autenticación administrativa)

1. Copia `.env.example` como `.env.local` en la raíz del proyecto.
2. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` con los valores de tu proyecto Supabase.
3. En Supabase > Authentication > Users, confirma que exista el usuario administrador.
4. En `public.profiles`, confirma que el `id` coincida con el UID de ese usuario y que `role` sea `admin`.
5. Instala dependencias con `npm install` y ejecuta `npm run dev`.

El inicio de sesión administrativo ahora utiliza Supabase Auth y verifica el rol `admin` en `profiles`. Ya no utiliza las credenciales de demostración locales para autorizar el panel.

**Alcance de esta etapa:** los módulos de catálogo, inventario, pedidos y ventas aún conservan sus operaciones LocalStorage. La migración de esos módulos a Supabase se realizará en etapas posteriores; no se debe considerar terminada la sincronización entre dispositivos.

No compartas `.env.local`, contraseñas ni claves secretas. La Publishable Key está diseñada para el cliente, siempre junto con políticas RLS correctamente configuradas.

## Integración Supabase – etapa 2 (productos e inventario)

Esta etapa cambia la fuente de datos del catálogo y del inventario a las tablas `products` y `product_variants` cuando `.env.local` está configurado. Sin credenciales, el prototipo conserva el comportamiento LocalStorage anterior.

Funciones incorporadas:
- Lectura de productos y variantes desde Supabase.
- Alta y edición de productos con sus variantes de talla/color.
- Publicar u ocultar productos.
- Eliminación de productos.
- Actualización de stock por combinación talla/color.
- Suscripción a cambios de productos y variantes para refrescar el catálogo en sesiones abiertas (si Realtime está habilitado para esas tablas).

Antes de probar, configura `.env.local` con la URL y Publishable Key. El usuario que administra productos debe iniciar sesión con una cuenta cuyo perfil tenga `role = 'admin'`. Las políticas RLS del esquema son las que autorizan las escrituras.

**Migración de datos demo:** los productos guardados anteriormente en LocalStorage no se copian automáticamente a Supabase. Deben recrearse desde el panel administrativo o realizar una migración controlada. No borres los datos locales hasta verificar los registros remotos.

**Alcance pendiente:** los pedidos, checkout, consulta de pedidos, reportes de ventas y descuento/restitución transaccional del stock aún no se han migrado completamente a Supabase. Esta etapa no debe considerarse una integración total del comercio.


## Etapa 3 — Pedidos y ventas con Supabase

Esta etapa conecta el checkout con `create_public_order`, que valida disponibilidad y registra pedido, detalle y descuento de stock dentro de una única transacción PostgreSQL. La consulta pública del pedido utiliza `track_public_order` (código + celular). El panel administrativo consulta pedidos y cambia estados mediante `admin_update_order_status`; al cancelar, la función SQL restituye existencias una sola vez. La vista `sales` continúa derivando ventas de pedidos entregados.

No vuelvas a ejecutar `supabase/schema.sql`: las funciones RPC ya se crearon en la etapa inicial. Configura `.env.local` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Las operaciones administrativas requieren sesión autenticada con perfil `admin` y RLS habilitado.

**Nota de verificación:** el código de esta etapa se preparó y revisó estáticamente. No se certificó `npm run build` en este entorno porque no están instaladas las dependencias de Node.js. Antes de considerar el prototipo listo, se debe ejecutar una prueba funcional en un entorno con Node.js y dependencias instaladas.

## Etapa 4 — revisión de integración y preparación de pruebas

Esta entrega consolida las etapas anteriores y corrige hallazgos detectados al revisar el código:

- La consulta de variantes ahora incluye su UUID, necesario para enviar pedidos mediante la función `create_public_order`.
- El guardado de productos detecta correctamente productos nuevos cuyo identificador local ya tiene formato UUID. Un `UPDATE` que no encuentra filas no se interpreta como creación; ahora se inserta el producto en ese caso.
- Se conservan los UUID de variantes existentes al actualizar el producto.
- La lista de productos vuelve a consultar Supabase después de cambios locales y también escucha cambios en tiempo real.
- La consulta administrativa de pedidos incluye `product_variant_id`, conforme al esquema SQL.

### Configuración local

1. Descomprime el ZIP.
2. En la carpeta raíz del proyecto, crea un archivo llamado `.env.local`.
3. Copia estas variables y completa sus valores con la URL del proyecto y la Publishable Key:

```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_TU_CLAVE
```

4. No compartas `.env.local`, no incluyas Secret Key ni contraseña de base de datos.

### Estado y limitaciones de validación

Esta entrega es una consolidación de código para pruebas. No se pudo completar `npm install` ni certificar `npm run build` en el entorno de preparación por límite de tiempo. Por tanto, no se declara como compilación o integración probada en producción.

Antes de usarla con datos reales, probar en Supabase:
- inicio de sesión con el usuario administrador y rol `admin`;
- creación, edición, publicación y eliminación de un producto;
- lectura de tallas, colores y stock;
- creación de un pedido de prueba y descuento de stock;
- consulta del pedido por código y celular;
- cancelación y restitución de stock;
- cambio a Entregado y aparición en la vista `sales`.

No vuelvas a ejecutar el esquema SQL inicial: ya fue ejecutado en el proyecto. No borres los datos de demostración de LocalStorage hasta confirmar si necesitas migrarlos.
