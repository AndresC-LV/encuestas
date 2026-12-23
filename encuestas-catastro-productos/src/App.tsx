import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useTheme } from './context/ThemeContext'
import { createCatastroApi, normalizarPatente, OTRA_REGION_ID, patentePattern, type Catalogos, type Encuesta, type Kpis } from './lib/api'
import SearchableSelect from './components/SearchableSelect'

const api = createCatastroApi(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)
const emptyEncuesta: Encuesta = { nombre: '', local: '', producto: '', patente: '', region: '', comuna: '' }
const mostrarKpis = false
const inputClass = 'w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-green-500 outline-none disabled:opacity-50'
const labelClass = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1'
const hortalizas = [
  'ACHICORIA', 'ACELGA', 'AJO', 'AJI', 'ALBAHACA', 'ALCACHOFA',
  'APIO', 'ARVEJA', 'BERENJENAS', 'BETARRAGA', 'BROCOLI', 'BRUSELA',
  'CEBOLLA', 'CHAMPIÑON', 'CHOCLO', 'COLIFLOR', 'ESPARRAGOS', 'ESPINACA',
  'HABAS', 'LECHUGA', 'OREGANO', 'PAPA', 'PENCA', 'PEPINO ENSALADA',
  'PIMIENTO MORRON', 'POROTO GRANADO', 'POROTO VERDE', 'PUERRO', 'REPOLLO',
  'TOMATE', 'ZANAHORIA', 'ZAPALLO',
  'ZAPALLO ITALIANO',
]
const zonas = [
  { key: 'norte', titulo: 'Zona Norte' },
  { key: 'centro', titulo: 'Zona Centro' },
  { key: 'sur', titulo: 'Zona Sur' },
] as const

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado. Intenta nuevamente.'
}

export default function App() {
  const { modoOscuro, toggleModo } = useTheme()
  const [encuesta, setEncuesta] = useState<Encuesta>(emptyEncuesta)
  const [esHortaliza, setEsHortaliza] = useState(true)
  const [productoAlternativo, setProductoAlternativo] = useState('')
  const [catalogos, setCatalogos] = useState<Catalogos>({ regiones: [], comunas: [] })
  const [catalogosLoading, setCatalogosLoading] = useState(true)
  const [catalogosError, setCatalogosError] = useState('')
  const [kpis, setKpis] = useState<Kpis | null>(null)
  const [kpisLoading, setKpisLoading] = useState(true)
  const [kpisError, setKpisError] = useState('')
  const [kpisOpen, setKpisOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const submitting = useRef(false)
  const regionMetropolitana = useRef('')
  const [saveError, setSaveError] = useState('')
  const [success, setSuccess] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<{ comuna?: string; patente?: string; producto?: string }>({})

  const cargarCatalogos = useCallback(async () => {
    setCatalogosLoading(true)
    setCatalogosError('')
    try {
      const data = await api.catalogos()
      setCatalogos(data)
      const metropolitana = data.regiones.find(region => region.nombre.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('metropolitana'))
      const regionId = metropolitana?.id ?? ''
      regionMetropolitana.current = regionId
      setEncuesta(current => current.region ? current : { ...current, region: regionId })
    } catch (error) {
      setCatalogosError(errorMessage(error))
    } finally {
      setCatalogosLoading(false)
    }
  }, [])

  const cargarKpis = useCallback(async () => {
    setKpisLoading(true)
    setKpisError('')
    try {
      setKpis(await api.kpis())
    } catch (error) {
      setKpisError(errorMessage(error))
    } finally {
      setKpisLoading(false)
    }
  }, [])

  useEffect(() => {
    if (mostrarKpis) void cargarKpis()
  }, [cargarKpis])

  useEffect(() => {
    void cargarCatalogos()
  }, [cargarCatalogos])

  function cambiarCampo(campo: keyof Encuesta, value: string) {
    setEncuesta(current => ({
      ...current,
      [campo]: value,
      ...(campo === 'region' ? { comuna: '' } : {}),
    }))
    setFieldErrors(current => campo === 'region'
      ? {}
      : { ...current, [campo]: undefined })
    setSuccess(false)
    setSaveError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    const errores: { comuna?: string; patente?: string; producto?: string } = {}
    if (comunaHabilitada) {
      if (!encuesta.comuna) errores.comuna = 'Selecciona una comuna.'
      if (!normalizarPatente(encuesta.patente)) errores.patente = 'Ingresa la patente.'
      else if (!new RegExp(`^${patentePattern}$`).test(normalizarPatente(encuesta.patente))) {
        errores.patente = 'La patente debe tener el formato AB1234 o ABCD12.'
      }
      if (!encuesta.producto.trim()) errores.producto = 'Selecciona al menos un producto.'
    }
    setFieldErrors(errores)
    if (Object.keys(errores).length > 0) return
    submitting.current = true
    setSaving(true)
    setSaveError('')
    setSuccess(false)
    try {
      await api.guardar(encuesta)
    } catch (error) {
      setSaveError(`No se pudo guardar la encuesta. ${errorMessage(error)}`)
      return
    } finally {
      submitting.current = false
      setSaving(false)
    }
    setEncuesta({ ...emptyEncuesta, region: regionMetropolitana.current })
    setEsHortaliza(true)
    setProductoAlternativo('')
    setFieldErrors({})
    setSuccess(true)
    if (mostrarKpis) await cargarKpis()
  }

  const regionSeleccionada = catalogos.regiones.find(region => region.id === encuesta.region)
  const comunaHabilitada = (regionSeleccionada?.nombre.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('metropolitana')) ?? false
  const comunasDisponibles = comunaHabilitada
    ? catalogos.comunas.filter(comuna => comuna.id_region === encuesta.region)
    : []
  const regionesDisponibles = [
    ...catalogos.regiones
      .filter(region => region.nombre.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '').toLowerCase().includes('metropolitana')),
    { id: OTRA_REGION_ID, nombre: 'Otra Región' },
  ]
  const hortalizasSeleccionadas = esHortaliza && encuesta.producto ? encuesta.producto.split(', ') : []
  const hortalizasDisponibles = hortalizas
    .filter(hortaliza => !hortalizasSeleccionadas.includes(hortaliza))
    .map(hortaliza => ({ id: hortaliza, nombre: hortaliza }))

  const count = (value: number | undefined) => (
    kpisLoading ? 'Cargando...' : kpisError || value === undefined ? 'No disponible' : value.toLocaleString('es-CL')
  )

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <header className="shadow-lg text-gray-800 dark:text-white">
        <div className="max-w-7xl mx-auto px-4 min-h-14 flex items-center justify-between gap-3">
          <span className="logo-texto">
            <img src="/LV_LogoMesa_header.png" alt="Lo Valledor" />
          </span>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-sm font-medium">Catastro de productos</span>
            <button type="button" onClick={toggleModo}
              aria-label={modoOscuro ? 'Activar modo día' : 'Activar modo noche'}
              className="px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-600 hover:text-white cursor-pointer">
              {modoOscuro ? 'Modo día' : 'Modo noche'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 py-6">
        <div className="max-w-5xl mx-auto mt-4 lg:mt-10 px-4">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            <aside hidden={!mostrarKpis} className="lg:col-span-2">
              <section aria-labelledby="kpis-title" aria-busy={kpisLoading}
                className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 lg:p-6">
                <h2 id="kpis-title" className="text-lg font-bold text-gray-800 dark:text-gray-100 mb-1">
                  <span className="hidden lg:block">Personas por zona</span>
                  <button type="button" onClick={() => setKpisOpen(open => !open)}
                    aria-expanded={kpisOpen} aria-controls="kpis-content"
                    className="lg:hidden w-full flex items-center justify-between gap-3 text-left cursor-pointer">
                    Personas por zona
                    <svg aria-hidden="true" className={`w-5 h-5 shrink-0 transition-transform ${kpisOpen ? 'rotate-180' : ''}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </h2>
                <div id="kpis-content" className={`${kpisOpen ? 'block' : 'hidden'} lg:block`}>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Cada encuesta registrada cuenta como una persona.</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                    Total de personas: <strong data-testid="kpi-total">{count(kpis?.total)}</strong>
                  </p>
                  <div className="space-y-3">
                    {zonas.map(zona => (
                      <div key={zona.key} className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg p-3">
                        <div className="flex items-center justify-between gap-2 text-green-700 dark:text-green-300">
                          <h3 className="text-sm font-semibold">{zona.titulo}</h3>
                          <span className="text-lg font-bold" data-testid={`kpi-${zona.key}`}>{count(kpis?.[zona.key])}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-4">
                    Sin zona clasificada: <strong data-testid="kpi-sin-zona">{count(kpis?.sin_region)}</strong>.
                  </p>
                  {kpisError && <p role="alert" className="text-sm text-red-600 dark:text-red-400 mt-3">No se pudieron cargar los KPI. {kpisError}</p>}
                  <button type="button" onClick={() => void cargarKpis()} disabled={kpisLoading}
                    className="mt-4 text-sm font-medium text-green-700 dark:text-green-300 underline cursor-pointer disabled:opacity-50">
                    Actualizar estadísticas
                  </button>
                </div>
              </section>
            </aside>

            <section aria-labelledby="form-title" className={`${mostrarKpis ? '' : 'lg:col-start-2'} lg:col-span-3 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 sm:p-8`}>
              <h1 id="form-title" className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">Catastro de productos</h1>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                En Región Metropolitana, comuna, patente y producto son obligatorios.
              </p>
              {success && <p role="status" className="mb-4 p-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 rounded-lg text-sm">Encuesta registrada correctamente.</p>}
              {saveError && <p role="alert" className="mb-4 text-sm text-red-600 dark:text-red-400">{saveError}</p>}
              <form onSubmit={handleSubmit}>
                <fieldset disabled={saving} className="space-y-4">
                  <div>
                    <label htmlFor="patente" className={labelClass}>Patente</label>
                    <input id="patente" name="patente" type="text" pattern={patentePattern}
                      autoComplete="off" autoCapitalize="characters" spellCheck={false}
                      aria-invalid={Boolean(fieldErrors.patente)}
                      aria-describedby={fieldErrors.patente ? 'patente-error' : 'patente-help'} title="Formato: AB1234 o ABCD12"
                      value={encuesta.patente} onChange={event => cambiarCampo('patente', normalizarPatente(event.target.value))}
                      className={`${inputClass} ${fieldErrors.patente ? 'border-red-500 dark:border-red-500 ring-1 ring-red-500' : ''}`} />
                    {fieldErrors.patente
                      ? <p id="patente-error" role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">{fieldErrors.patente}</p>
                      : <p id="patente-help" className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {comunaHabilitada ? 'Obligatorio. Formatos: AB1234 o ABCD12.' : 'Opcional. Formatos: AB1234 o ABCD12.'}
                        </p>}
                  </div>
                  <div>
                    <label className="inline-flex items-center gap-3 cursor-pointer text-sm font-medium text-gray-700 dark:text-gray-300">
                      <input type="checkbox" role="switch" checked={esHortaliza}
                        onChange={event => {
                          setProductoAlternativo(encuesta.producto)
                          cambiarCampo('producto', productoAlternativo)
                          setEsHortaliza(event.target.checked)
                        }}
                        className="sr-only peer" />
                      <span aria-hidden="true" className="relative w-11 h-6 rounded-full bg-gray-300 dark:bg-gray-600 peer-checked:bg-green-600 peer-focus-visible:ring-2 peer-focus-visible:ring-green-500 peer-focus-visible:ring-offset-2 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
                      ¿Hortalizas?
                    </label>
                  </div>
                  {esHortaliza ? (
                    <div>
                      <SearchableSelect
                        id="producto"
                        label="Productos"
                        value=""
                        items={hortalizasDisponibles}
                        onChange={value => cambiarCampo('producto', [...hortalizasSeleccionadas, value].join(', '))}
                        error={fieldErrors.producto}
                        placeholder={hortalizasDisponibles.length ? 'Buscar y agregar hortalizas...' : 'Todas las hortalizas agregadas'}
                        maxListHeight={192}
                        keepOpenOnSelect
                        inlineOptions
                      />
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Selecciona una o más hortalizas.</p>
                      {hortalizasSeleccionadas.length > 0 && (
                        <ul aria-label="Hortalizas seleccionadas" className="flex flex-wrap gap-2 mt-3">
                          {hortalizasSeleccionadas.map(hortaliza => (
                            <li key={hortaliza} className="flex items-center rounded-full bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-200 text-sm">
                              <span className="pl-3">{hortaliza}</span>
                              <button type="button" aria-label={`Quitar ${hortaliza}`}
                                onClick={() => cambiarCampo('producto', hortalizasSeleccionadas.filter(item => item !== hortaliza).join(', '))}
                                className="min-w-11 min-h-11 px-2 font-bold cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-green-600">
                                <span aria-hidden="true">×</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label htmlFor="producto" className={labelClass}>Producto</label>
                      <input id="producto" name="producto" type="text" maxLength={500}
                        autoComplete="off" aria-describedby="producto-help"
                        value={encuesta.producto} onChange={event => cambiarCampo('producto', event.target.value)}
                        aria-invalid={Boolean(fieldErrors.producto)}
                        className={`${inputClass} ${fieldErrors.producto ? 'border-red-500 dark:border-red-500 ring-1 ring-red-500' : ''}`} />
                      {fieldErrors.producto
                        ? <p role="alert" className="text-sm text-red-600 dark:text-red-400 mt-1">{fieldErrors.producto}</p>
                        : <p id="producto-help" className="text-xs text-gray-500 dark:text-gray-400 mt-1">Para ingresar varios productos, sepáralos con comas.</p>}
                    </div>
                  )}
                  <SearchableSelect
                    id="region"
                    label="Región"
                    value={encuesta.region}
                    items={regionesDisponibles}
                    onChange={value => cambiarCampo('region', value)}
                    disabled={catalogosLoading || Boolean(catalogosError)}
                    placeholder={catalogosLoading ? 'Cargando regiones...' : 'Seleccione región...'}
                  />
                  <div>
                    <SearchableSelect
                      id="comuna"
                      label="Comuna"
                      value={encuesta.comuna}
                      items={comunasDisponibles}
                      onChange={value => cambiarCampo('comuna', value)}
                      error={fieldErrors.comuna}
                      disabled={!comunaHabilitada || catalogosLoading || Boolean(catalogosError)}
                      placeholder={comunaHabilitada ? 'Seleccione comuna...' : 'Disponible solo en Región Metropolitana'}
                    />
                  </div>
                  {catalogosError && (
                    <div role="alert" className="text-sm text-red-600 dark:text-red-400">
                      <p>No se pudieron cargar las regiones y comunas. Puedes guardar sin ubicación. {catalogosError}</p>
                      <button type="button" onClick={() => void cargarCatalogos()} className="mt-2 underline cursor-pointer">Reintentar catálogos</button>
                    </div>
                  )}
                  <button type="submit"
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 px-4 rounded-lg transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                    {saving ? 'Guardando...' : 'Guardar encuesta'}
                  </button>
                </fieldset>
              </form>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
