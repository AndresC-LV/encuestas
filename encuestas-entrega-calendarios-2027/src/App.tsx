import { useRef, useState, type FormEvent } from 'react'
import { useTheme } from './context/ThemeContext'
import { createCalendariosApi, validarMail, validarTelefono, type EncuestaCalendario } from './lib/api'

const api = createCalendariosApi(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)

const encuestaInicial: EncuestaCalendario = {
  nombre: '',
  local: '',
  telefono: '',
  mail: '',
  calendarioEntregado: null,
}
const inputClass = 'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100'
const labelClass = 'mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300'

function mensajeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado. Intenta nuevamente.'
}

export default function App() {
  const { modoOscuro, toggleModo } = useTheme()
  const [encuesta, setEncuesta] = useState(encuestaInicial)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [success, setSuccess] = useState(false)
  const [prefijoTelefono, setPrefijoTelefono] = useState<'2' | '9'>('9')
  const submitting = useRef(false)
  const telefonoValido = validarTelefono(encuesta.telefono
    ? `+56${prefijoTelefono}${encuesta.telefono}`
    : '')
  const mailValido = validarMail(encuesta.mail)
  const datosValidos = telefonoValido && mailValido

  function cambiarCampo(campo: keyof EncuestaCalendario, value: string | boolean | null) {
    setEncuesta(current => ({ ...current, [campo]: value }))
    setSaveError('')
    setSuccess(false)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || !datosValidos) return
    submitting.current = true
    setSaving(true)
    setSaveError('')
    setSuccess(false)
    try {
      await api.guardar({
        ...encuesta,
        telefono: encuesta.telefono ? `+56${prefijoTelefono}${encuesta.telefono}` : '',
      })
      setEncuesta(encuestaInicial)
      setPrefijoTelefono('9')
      setSuccess(true)
    } catch (error) {
      setSaveError(`No se pudo guardar el registro. ${mensajeError(error)}`)
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-900">
      <header className="shadow-lg text-gray-800 dark:text-white">
        <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-3 px-4">
          <span className="flex items-center gap-2 font-bold">
          <span className="logo-texto">
            <img src="/LV_LogoMesa_header.png" alt="" className="h-8 w-auto max-w-40 object-contain" />
          </span>
        </span>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm font-medium sm:inline">Entrega de calendarios 2027</span>
            <button type="button" onClick={toggleModo}
              aria-label={modoOscuro ? 'Activar modo día' : 'Activar modo noche'}
              className="cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium hover:bg-green-600 hover:text-white">
              {modoOscuro ? 'Modo día' : 'Modo noche'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-8">
        <section aria-labelledby="form-title"
          className="mx-auto mt-4 max-w-2xl rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800 sm:mt-10 sm:p-8">
          <h1 id="form-title" className="mb-2 text-xl font-bold text-gray-800 dark:text-gray-100">
            Entrega de calendarios 2027
          </h1>
          <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
            Registra los datos del contacto y si recibió su calendario.
          </p>

          {success && (
            <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-800 dark:bg-green-900/30 dark:text-green-300">
              Registro guardado correctamente.
            </p>
          )}
          {saveError && (
            <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">{saveError}</p>
          )}

          <form onSubmit={handleSubmit}>
            <fieldset disabled={saving} className="space-y-4">
              <div>
                <label htmlFor="nombre" className={labelClass}>Nombre</label>
                <input id="nombre" name="nombre" type="text" maxLength={500}
                  autoComplete="name" value={encuesta.nombre}
                  onChange={event => cambiarCampo('nombre', event.target.value)}
                  className={inputClass} />
              </div>
              <div className="grid gap-4 min-[420px]:grid-cols-[5rem_minmax(0,1fr)]">
                <div>
                  <label htmlFor="local" className={labelClass}>Local</label>
                  <input id="local" name="local" type="text" maxLength={6}
                    autoComplete="organization" value={encuesta.local}
                    onChange={event => cambiarCampo('local', event.target.value)}
                    className={inputClass} />
                </div>
                <div className="min-w-0">
                  <label htmlFor="telefono" className={labelClass}>Teléfono</label>
                  <div className="flex gap-2">
                    <span aria-hidden="true" className="inline-flex items-center rounded-lg border border-gray-300 bg-gray-100 px-3 text-sm text-gray-700 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200">
                      +56
                    </span>
                    <label htmlFor="telefono-prefijo" className="sr-only">Prefijo de teléfono</label>
                    <select id="telefono-prefijo" value={prefijoTelefono}
                      onChange={event => setPrefijoTelefono(event.target.value === '2' ? '2' : '9')}
                      aria-label="Prefijo de teléfono: 2 para fijo, 9 para celular"
                      className="w-16 shrink-0 rounded-lg border border-gray-300 bg-white px-2 py-2 text-center text-sm text-gray-800 outline-none focus:ring-2 focus:ring-green-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100">
                      <option value="9">9</option>
                      <option value="2">2</option>
                    </select>
                    <input id="telefono" name="telefono" type="tel" inputMode="numeric"
                      maxLength={9} autoComplete="tel-national"
                      aria-invalid={Boolean(encuesta.telefono) && !telefonoValido}
                      aria-describedby="telefono-help"
                      value={encuesta.telefono.length > 4
                        ? `${encuesta.telefono.slice(0, 4)} ${encuesta.telefono.slice(4)}`
                        : encuesta.telefono}
                      onChange={event => cambiarCampo('telefono', event.target.value.replace(/\D/g, '').slice(0, 8))}
                      className={`${inputClass} min-w-0 ${encuesta.telefono && !telefonoValido ? 'border-red-500 dark:border-red-500' : ''}`} />
                  </div>
                  <p id="telefono-help" className={`mt-1 text-xs ${encuesta.telefono && !telefonoValido ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
                    {encuesta.telefono && !telefonoValido
                      ? 'Completa los 8 dígitos después del prefijo.'
                      : 'Opcional. Usa 8 dígitos después del prefijo; ejemplo: +56 9 1234 5678.'}
                  </p>
                </div>
              </div>
              <div>
                <label htmlFor="mail" className={labelClass}>Mail</label>
                <input id="mail" name="mail" type="email" maxLength={320}
                  autoComplete="email" value={encuesta.mail}
                  aria-invalid={Boolean(encuesta.mail) && !mailValido}
                  aria-describedby="mail-help"
                  onChange={event => cambiarCampo('mail', event.target.value)}
                  className={`${inputClass} ${encuesta.mail && !mailValido ? 'border-red-500 dark:border-red-500' : ''}`} />
                <p id="mail-help" className={`mt-1 text-xs ${encuesta.mail && !mailValido ? 'text-red-600 dark:text-red-400' : 'text-gray-500 dark:text-gray-400'}`}>
                  {encuesta.mail && !mailValido
                    ? 'Ingresa un mail válido, por ejemplo nombre@dominio.cl.'
                    : 'Opcional. Si lo ingresas, debe tener un formato válido.'}
                </p>
              </div>
              <fieldset>
                <legend className={labelClass}>¿Se entregó calendario?</legend>
                <label className="inline-flex cursor-pointer items-center gap-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                  <input type="checkbox" role="switch"
                    aria-label="¿Se entregó calendario 2027?"
                    aria-checked={encuesta.calendarioEntregado === true}
                    checked={encuesta.calendarioEntregado === true}
                    onChange={event => cambiarCampo('calendarioEntregado', event.target.checked)}
                    className="peer sr-only" />
                  <span aria-hidden="true" className="relative h-6 w-11 rounded-full bg-gray-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-green-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-green-500 peer-focus-visible:ring-offset-2 dark:bg-gray-600 dark:peer-checked:bg-green-600" />
                  {encuesta.calendarioEntregado === null ? 'Sin respuesta' : encuesta.calendarioEntregado ? 'Sí' : 'No'}
                </label>
              </fieldset>
              <button type="submit"
                disabled={!datosValidos}
                className="w-full cursor-pointer rounded-lg bg-green-600 px-4 py-2.5 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50">
                {saving ? 'Guardando...' : 'Grabar'}
              </button>
            </fieldset>
          </form>
        </section>
      </main>
    </div>
  )
}
