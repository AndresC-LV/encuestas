# Catastro de productos

Proyecto React + TypeScript + Vite independiente, sin login. Conserva el logo,
colores, tarjetas, diseño adaptable y modo día/noche de la aplicación original.
No importa código ni variables de entorno de la aplicación principal.

## Preparación

Los scripts SQL mencionados se mantienen solo localmente y están excluidos de Git.

1. En el SQL Editor del **mismo proyecto Supabase**, ejecutar una sola vez
   [supabase/create_encuestas_catastro_productos.sql](supabase/create_encuestas_catastro_productos.sql).
   Si la tabla ya fue creada, ejecutar
   [supabase/allow_zona_texto_libre.sql](supabase/allow_zona_texto_libre.sql)
   para permitir cualquier texto en `zona`, sin borrar respuestas.
   Si todavía no tiene la columna `zona`, ejecutar antes
   [supabase/add_zona_catastro_productos.sql](supabase/add_zona_catastro_productos.sql).
   Para agregar la patente opcional a una tabla existente, ejecutar
   [supabase/add_patente_catastro_productos.sql](supabase/add_patente_catastro_productos.sql).
   Si se ejecutó la versión que la hacía obligatoria, volver a ejecutar este
   script actualizado para permitir `null` y quitar el `NOT NULL`, si existe.
   Requiere los catálogos existentes `public.regiones` (`id`, `nombre`) y
   `public.comunas` (`id`, `id_region`, `nombre_comuna`). Se asumen los códigos
   regionales oficiales de Chile: Metropolitana = 13, Los Ríos = 14,
   Arica y Parinacota = 15 y Ñuble = 16, como en la aplicación original.
2. Copiar `.env.example` a `.env` **dentro de este proyecto**. Configurar la URL
   del mismo Supabase y su clave pública `sb_publishable_...` o la clave
   heredada `anon`. **Nunca usar `service_role` ni una clave secreta en Vite.**
   No copiar el `.env` completo de la aplicación anterior.
   Vite no carga `.env.example`: editar solo ese archivo no configura la app.
   Después de crear o modificar `.env`, reiniciar el servidor de desarrollo.
3. Desde esta carpeta:

   ```powershell
   npm install
   npm run dev
   ```

   Disponible en `http://localhost:5174`, sin interferir con el puerto 5173.

## Datos y acceso

- Tabla nueva: `public.encuestas_catastro_productos`.
- `nombre`, `local` y `producto`: texto opcional, máximo 500 caracteres.
- El formulario muestra Patente, Producto y Zona. Nombre y Local están
  ocultos; sus columnas se conservan y se envían como `null` en nuevas encuestas.
- `patente`: opcional, con formato `AB1234` o `ABCD12` si se ingresa. Se convierte a
  mayúsculas y se quitan espacios y guiones antes de validar y guardar.
  Si queda vacía después de normalizar se guarda como `null`.
  La validación comprueba el formato, no la existencia de la patente.
  Se permiten varias encuestas con la misma patente.
- `zona`: campo de texto libre opcional, sin lista de valores permitidos.
  Se recortan espacios al inicio y final; vacío se guarda como `null`.
- Región y comuna no se muestran ni se envían desde el formulario; sus columnas
  se conservan para los datos anteriores. Ya no se consultan catálogos al abrir.
- Todos los campos son opcionales; se permiten encuestas vacías.
- La migración conserva las encuestas anteriores sin inventar patentes. Usa
  una restricción `NOT VALID`: las inserciones nuevas y las filas que se
  actualicen deben tener una patente válida o `null`, pero los registros
  históricos no se modifican.
- Cada fila cuenta como una persona; no se deduplican nombres.
- Los KPI están temporalmente ocultos y no se consultan al abrir ni al guardar.
  El indicador `mostrarKpis` en `src/App.tsx` permite volver a habilitarlos.
- La función de KPI se conserva. Reconoce `norte`, `centro` y `sur`, sin
  distinguir mayúsculas ni espacios exteriores. Para encuestas sin `zona`,
  conservan la clasificación por región:
- Norte: Arica y Parinacota, Tarapacá, Antofagasta, Atacama y Coquimbo.
- Centro: Valparaíso, Metropolitana, O'Higgins, Maule, Ñuble y Biobío.
- Sur: La Araucanía, Los Ríos, Los Lagos, Aysén y Magallanes.
- La respuesta RPC mantiene el nombre `sin_region` por compatibilidad para
  encuestas sin zona clasificada, incluidos textos distintos de esas tres zonas.
  Se incluyen en el total. Los conteos se calculan en SQL sobre toda la tabla.
- Si se habilitan los KPI, en móvil su tarjeta inicia colapsada; en escritorio
  permanece visible.
- El rol `anon` solo puede insertar los campos del formulario y los campos
  geográficos anteriores. No puede leer respuestas, modificarlas ni borrarlas.
  La función RPC de KPI expone únicamente conteos agregados. Se conserva la
  función de catálogos geográficos para compatibilidad con la versión anterior.
- Al ser una encuesta pública, cualquier visitante puede enviar respuestas,
  incluso repetidas. Antes de una difusión masiva, considerar protección contra
  abuso en una capa servidor; la clave pública no identifica a una persona.

## Validación y despliegue

```powershell
npm test
npm run lint
npm run build
```

Las pruebas usan Node.js 22.18 o superior con soporte para TypeScript.
Publicar esta carpeta como raíz de un proyecto separado; comando de build
`npm run build`, salida `dist`. Configurar las dos variables de entorno en
el hosting antes de compilar. El SQL debe instalarse antes de usar la app;
las variables de entorno no crean tablas ni permisos.
