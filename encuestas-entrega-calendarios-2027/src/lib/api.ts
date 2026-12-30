export interface EncuestaCalendario {
  nombre: string
  local: string
  telefono: string
  mail: string
  calendarioEntregado: boolean | null
}

export function validarMail(mail: string): boolean {
  return mail.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim())
}

export function validarTelefono(telefono: string): boolean {
  return telefono === '' || /^\+56[29]\d{8}$/.test(telefono)
}

export function createCalendariosApi(
  url: string | undefined,
  publicKey: string | undefined,
  fetcher: typeof fetch = fetch,
) {
  return {
    async guardar(encuesta: EncuestaCalendario): Promise<void> {
      if (!url || !publicKey) {
        throw new Error('Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY para conectar Supabase.')
      }
      if (!validarTelefono(encuesta.telefono)) {
        throw new Error('El teléfono debe tener formato chileno: +56, prefijo 2 o 9 y 8 dígitos.')
      }
      if (!validarMail(encuesta.mail)) {
        throw new Error('Ingresa un mail válido.')
      }

      const response = await fetcher(
        `${url.replace(/\/$/, '')}/rest/v1/encuestas_entrega_calendarios_2027`,
        {
          method: 'POST',
          headers: {
            apikey: publicKey,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            nombre: encuesta.nombre.trim() || null,
            local: encuesta.local.trim() || null,
            telefono: encuesta.telefono.trim() || null,
            mail: encuesta.mail.trim() || null,
            calendario_entregado: encuesta.calendarioEntregado,
          }),
        },
      )

      if (!response.ok) {
        throw new Error(`Supabase respondió HTTP ${response.status}. Verifica la conexión y la instalación del script SQL.`)
      }
    },
  }
}
