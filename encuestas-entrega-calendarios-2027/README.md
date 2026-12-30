# Entrega de calendarios 2027

Aplicación independiente React + TypeScript + Vite para registrar la entrega
de calendarios de Lo Valledor. Usa el mismo proyecto Supabase y las mismas
variables de conexión que las otras encuestas, pero guarda los datos en una
tabla propia.

## Preparación

1. En el SQL Editor del proyecto Supabase compartido, ejecutar
   [supabase/create_encuestas_entrega_calendarios_2027.sql](supabase/create_encuestas_entrega_calendarios_2027.sql).
2. Copiar `.env.example` a `.env` y configurar `VITE_SUPABASE_URL` y
   `VITE_SUPABASE_PUBLISHABLE_KEY` con la URL y la clave pública del mismo
   proyecto Supabase. También se puede usar la clave heredada `anon`.
   No usar `service_role` ni una clave secreta en Vite.
3. Desde esta carpeta, instalar dependencias y ejecutar:

   ```powershell
   npm install
   npm run dev
   ```

   El servidor usa `http://localhost:5175`.

## Formulario y datos

- Campos: nombre, local, teléfono, mail y switch Sí/No sobre la entrega.
- Local admite hasta seis caracteres.
- Los campos no son obligatorios; el estado de entrega sin respuesta se guarda
  como `null`.
- El teléfono muestra `+56`, permite elegir prefijo fijo `2` o celular `9` y
  requiere exactamente ocho dígitos si se completa. El mail debe tener formato
  válido si se completa. El botón Grabar se habilita cuando ambos están vacíos
  o sus valores ingresados son válidos.
- La tabla es `public.encuestas_entrega_calendarios_2027`.
- El rol `anon` puede insertar solo los campos del formulario. RLS impide leer,
  modificar o borrar registros desde la aplicación pública.

## Validación

```powershell
npm test
npm run lint
npm run build
```
