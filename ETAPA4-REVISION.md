# Gravity Shop — Consolidación para pruebas finales

## Cambios acumulados
- Autenticación administrativa con Supabase Auth y comprobación del rol `admin`.
- Catálogo, variantes e inventario remoto mediante Supabase.
- Pedidos mediante funciones RPC transaccionales del esquema ya instalado.
- Corrección del guardado de productos y conservación de UUID de variantes.
- Sincronización del catálogo remoto con una caché local para que el carrito pueda validar tallas, colores y stock al usar Supabase.
- Al editar un producto, las variantes retiradas sin referencias históricas se eliminan; las vinculadas a pedidos se conservan con stock 0 para no romper la reposición al cancelar.
- Importación explícita de los diez productos demo originales, únicamente si el catálogo remoto está vacío.

## Estado de validación
La integridad del ZIP fue comprobada. Se intentó instalar dependencias, pero el proceso excedió el tiempo disponible; por ello, `tsc --noEmit` no pudo validar el proyecto porque faltan React, Supabase y demás paquetes. Tampoco se pudo ejecutar la aplicación ni realizar operaciones reales contra el proyecto Supabase del usuario. La corrección de caché del catálogo se realizó por revisión estática, pero aún requiere prueba funcional en navegador.

## Configuración
Copiar `.env.example` a `.env.local` y completar `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Nunca colocar una Secret Key o contraseña de base de datos en el frontend.

## Importar catálogo demo
Iniciar sesión con la cuenta que tiene rol `admin`, abrir Administración → Productos y usar “Importar 10 productos demo”. La acción solo se habilita con la lista remota vacía y vuelve a comprobar que la tabla `products` no contenga registros. No importa pedidos de demostración.

## No ejecutar nuevamente
El esquema inicial `supabase/schema.sql` ya fue ejecutado por el usuario. No volver a ejecutar ese archivo.
