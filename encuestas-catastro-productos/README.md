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
   Para restringir también en la base de datos las comunas seleccionadas a
   Metropolitana, ejecutar
   [supabase/restrict_comuna_metropolitana.sql](supabase/restrict_comuna_metropolitana.sql).
   Si la tabla de encuestas ya existe, ejecutar esta migración idempotente para
   agregar `region` y `comuna` si faltan y ordenar el catálogo por `orden`:
   [supabase/add_region_comuna_order.sql](supabase/add_region_comuna_order.sql).
   También agrega `orden` a la respuesta del RPC y habilita el guardado anónimo
   de ambos campos sin borrar respuestas.
   Requiere los catálogos existentes `public.regiones` (`id`, `nombre`, `orden`) y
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
- El formulario muestra Patente, Producto, Región y Comuna. Nombre y Local están
  ocultos; sus columnas se conservan y se envían como `null` en nuevas encuestas.
- El interruptor «¿Hortalizas?» comienza encendido y permite buscar y agregar varias
  hortalizas, que se pueden quitar individualmente. Al apagarlo permite ingresar
  productos libremente, separados por comas. La lista permanece abierta
  al seleccionar. Se guardan separadas por comas en `producto`. Ambos modos
  conservan su valor al alternar y se guarda únicamente el contenido visible.
- `patente`: opcional, con formato `AB1234` o `ABCD12` si se ingresa. Se convierte a
  mayúsculas y se quitan espacios y guiones antes de validar y guardar.
  Si queda vacía después de normalizar se guarda como `null`.
  La validación comprueba el formato, no la existencia de la patente.
  Se permiten varias encuestas con la misma patente.
- Región se carga del catálogo `public.regiones`; comuna se filtra del catálogo
  `public.comunas`. Metropolitana queda seleccionada por defecto, también al
  guardar una encuesta y comenzar la siguiente. Ambos campos
  permiten buscar; los desplegables muestran hasta 15 opciones y permiten
  desplazarse por las demás. Comuna solo se habilita cuando el nombre de la
  región contiene “Metropolitana”; al cambiar de región se limpia la comuna.
  Ambos campos son opcionales y se guardan como identificadores de sus tablas.
- El orden del selector de regiones respeta `public.regiones.orden`.
- La base valida que una comuna pertenezca a la región y solo acepta comunas
  cuando la región asociada se llama Metropolitana.
- El formulario carga los catálogos mediante `catastro_productos_catalogos()`,
  una función definida por el SQL inicial. No expone permiso de lectura anónima
  directa a las tablas de respuestas.
- Todos los campos son opcionales; se permiten encuestas vacías.
- La migración conserva las encuestas anteriores sin inventar patentes. Usa
  una restricción `NOT VALID`: las inserciones nuevas y las filas que se
  actualicen deben tener una patente válida o `null`, pero los registros
  históricos no se modifican.
- Cada fila cuenta como una persona; no se deduplican nombres.
- Los KPI están temporalmente ocultos y no se consultan al abrir ni al guardar.
  El indicador `mostrarKpis` en `src/App.tsx` permite volver a habilitarlos.
- La función de KPI se conserva. Reconoce `norte`, `centro` y `sur`, sin
  distinguir mayúsculas ni espacios exteriores. Para encuestas sin zona,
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
