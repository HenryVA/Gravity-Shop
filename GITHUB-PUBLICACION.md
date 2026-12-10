# Publicación de Gravity Shop en GitHub Pages

## Cambios incluidos
- Vite configurado con `base: '/Gravity-Shop/'` para el repositorio `henryva/Gravity-Shop`.
- Workflow de GitHub Actions en `.github/workflows/deploy.yml` para instalar dependencias, compilar y publicar `dist`.
- Copia de `index.html` como `404.html` para ayudar con rutas SPA en GitHub Pages.
- `.gitignore` excluye `node_modules`, `dist` y archivos `.env`.
- Compatibilidad con `VITE_SUPABASE_PUBLISHABLE_KEY` y con el nombre anterior `VITE_SUPABASE_ANON_KEY`.
- Corrección de comprobación de nulidad al limpiar canales realtime.
- Fotografías de prendas añadidas a los diez productos semilla mediante URLs de imágenes de Unsplash.

## Activación en GitHub
1. Sube todos los archivos de este ZIP al repositorio `henryva/Gravity-Shop`, reemplazando los archivos anteriores. No subas `node_modules`, `dist` ni `.env.local`.
2. En GitHub abre Settings > Pages y selecciona **GitHub Actions** como Source.
3. En Settings > Secrets and variables > Actions crea:
   - `VITE_SUPABASE_URL`: URL del proyecto Supabase.
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: clave pública `sb_publishable_...`.
4. En Actions revisa el workflow. La URL publicada será `https://henryva.github.io/Gravity-Shop/` si la compilación termina correctamente.

## Supabase y productos
- La clave publishable/anon es apta para el cliente cuando las políticas RLS están correctamente configuradas. Nunca publiques `service_role`, secret keys ni contraseña de base de datos.
- La app acepta localmente cualquiera de estos nombres: `VITE_SUPABASE_PUBLISHABLE_KEY` o `VITE_SUPABASE_ANON_KEY`.
- Tras desplegar, inicia sesión con el usuario administrador existente y utiliza el botón **Importar 10 productos demo** solo si el catálogo remoto está vacío.
- Las fotos de demostración usan URLs de Unsplash y requieren conexión a Internet. Los productos ya existentes en Supabase no se sobrescriben automáticamente: la importación demo solo se ofrece si el catálogo está vacío.

## Estado de validación
El ZIP se ha preparado y su estructura se revisó. La compilación local no pudo completarse en este entorno porque la instalación de dependencias agotó el tiempo disponible; por tanto, el resultado definitivo de `npm run build` debe confirmarse en la ejecución de GitHub Actions. No se afirma que la app haya superado pruebas funcionales completas.
