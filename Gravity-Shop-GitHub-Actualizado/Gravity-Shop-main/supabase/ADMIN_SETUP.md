# Crear el usuario administrador de Gravity Shop

El esquema SQL no crea contraseñas ni usuarios administrativos automáticamente.

1. En Supabase, abre **Authentication > Users**.
2. Selecciona **Add user** y crea el correo y contraseña que utilizará el administrador.
3. Copia el UUID del usuario creado.
4. En SQL Editor, ejecuta (reemplazando el UUID):

```sql
insert into public.profiles (id, full_name, role)
values ('UUID-DEL-USUARIO', 'Administrador Gravity Shop', 'admin')
on conflict (id) do update set role = 'admin';
```

No publiques la contraseña ni uses la clave `service_role` en el frontend.

> La pantalla de acceso que viene en esta entrega todavía utiliza credenciales locales de demostración. El inicio de sesión con Supabase Auth se conectará cuando se migren las pantallas y servicios del frontend a operaciones remotas.
