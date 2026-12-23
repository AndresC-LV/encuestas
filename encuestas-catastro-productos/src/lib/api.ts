export interface Encuesta {
  nombre: string
  local: string
  producto: string
  patente: string
  region: string
  comuna: string
}

export interface Region {
  id: string
  nombre: string
  orden?: number | null
}

export interface Comuna extends Region {
  id_region: string
}

export interface Catalogos {
  regiones: Region[]
  comunas: Comuna[]
}

export interface Kpis {
  total: number
  norte: number
  centro: number
  sur: number
  sin_region: number
}

export const OTRA_REGION_ID = '__otra_region__'

export const patentePattern = '([A-Z]{2}[0-9]{4}|[A-Z]{4}[0-9]{2})'
const patenteRegex = new RegExp(`^${patentePattern}$`)

export function normalizarPatente(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isRegion(value: unknown): value is Region {
  return isRecord(value) && typeof value.id === 'string' && typeof value.nombre === 'string'
    && (value.orden === undefined || value.orden === null || typeof value.orden === 'number')
}

function isComuna(value: unknown): value is Comuna {
  return isRecord(value) && typeof value.id === 'string'
    && typeof value.id_region === 'string' && typeof value.nombre === 'string'
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isKpis(value: unknown): value is Kpis {
  return isRecord(value) && isCount(value.total) && isCount(value.norte)
    && isCount(value.centro) && isCount(value.sur) && isCount(value.sin_region)
    && value.total === value.norte + value.centro + value.sur + value.sin_region
}

export function createCatastroApi(
  url: string | undefined,
  publicKey: string | undefined,
  fetcher: typeof fetch = fetch,
) {
  async function request(path: string, body: unknown): Promise<Response> {
    if (!url || !publicKey) {
      throw new Error('Configura VITE_SUPABASE_URL y VITE_SUPABASE_PUBLISHABLE_KEY para conectar Supabase.')
    }

    const response = await fetcher(`${url.replace(/\/$/, '')}/rest/v1/${path}`, {
      method: 'POST',
      headers: {
        apikey: publicKey,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      throw new Error(`Supabase respondió HTTP ${response.status}. Verifica la conexión, la clave pública y la instalación del script SQL.`)
    }
    return response
  }

  return {
    async catalogos(): Promise<Catalogos> {
      const response = await request('rpc/catastro_productos_catalogos', {})
      const data: unknown = await response.json()
      if (!isRecord(data) || !Array.isArray(data.regiones) || !data.regiones.every(isRegion)
        || !Array.isArray(data.comunas) || !data.comunas.every(isComuna)) {
        throw new Error('Supabase devolvió un catálogo de regiones y comunas inválido.')
      }
      const regiones = [...data.regiones].sort((a, b) => {
        if (a.orden === undefined && b.orden === undefined) return 0
        if (a.orden == null) return b.orden == null ? 0 : 1
        if (b.orden == null) return -1
        return a.orden - b.orden || a.nombre.localeCompare(b.nombre, 'es-CL')
      })
      return { regiones, comunas: data.comunas }
    },
    async kpis(): Promise<Kpis> {
      const response = await request('rpc/catastro_productos_kpis', {})
      const data: unknown = await response.json()
      if (!Array.isArray(data) || data.length !== 1 || !isKpis(data[0])) {
        throw new Error('Supabase devolvió estadísticas inválidas.')
      }
      return data[0]
    },
    async guardar(encuesta: Encuesta): Promise<void> {
      const patente = normalizarPatente(encuesta.patente) || null
      if (patente && !patenteRegex.test(patente)) {
        throw new Error('Patente inválida. Usa el formato AB1234 o ABCD12.')
      }
      await request('encuestas_catastro_productos', {
        nombre: encuesta.nombre.trim() || null,
        local: encuesta.local.trim() || null,
        producto: encuesta.producto.trim() || null,
        patente,
        region: encuesta.region && encuesta.region !== OTRA_REGION_ID ? encuesta.region : null,
        comuna: encuesta.region === OTRA_REGION_ID ? null : (encuesta.comuna || null),
      })
    },
  }
}
