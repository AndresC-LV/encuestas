import assert from 'node:assert/strict'
import test from 'node:test'
import { createCatastroApi } from './api.ts'

test('guarda todos los campos opcionales como null, incluida la patente vacía', async () => {
  const api = createCatastroApi('https://example.supabase.co/', 'sb_publishable_test', async (url, init) => {
    assert.equal(url, 'https://example.supabase.co/rest/v1/encuestas_catastro_productos')
    assert.equal(init?.method, 'POST')
    const headers = new Headers(init.headers)
    assert.equal(headers.get('apikey'), 'sb_publishable_test')
    assert.equal(headers.get('Prefer'), 'return=minimal')
    assert.equal(headers.has('Authorization'), false)
    assert.equal(typeof init.body, 'string')
    assert.deepEqual(JSON.parse(String(init.body)), {
      nombre: null, local: null, producto: null, zona: null, patente: null,
    })
    return new Response(null, { status: 201 })
  })
  for (const patente of ['', '   ', ' -- ']) {
    await api.guardar({ nombre: '  ', local: '', producto: '', zona: '   ', patente })
  }
})

test('guarda zonas de texto libre sin perder acentos ni enviar región o comuna', async () => {
  for (const zona of ['norte', 'centro', 'sur', 'Patio 12 / Sector Ñuble']) {
    const api = createCatastroApi('https://example.supabase.co', 'anon-key', async (_url, init) => {
      assert.deepEqual(JSON.parse(String(init?.body)), {
        nombre: 'José', local: 'Local 12', producto: 'Limón', zona, patente: 'ABCD12',
      })
      return new Response(null, { status: 201 })
    })
    await api.guardar({ nombre: ' José ', local: ' Local 12 ', producto: ' Limón ', zona: ` ${zona} `, patente: 'ABCD12' })
  }
})

test('normaliza ambos formatos de patente sin truncar los separadores pegados', async () => {
  for (const [input, expected] of [
    ['ab 12-34', 'AB1234'],
    [' ab cd-12 ', 'ABCD12'],
    ['AB1234', 'AB1234'],
    ['ABCD12', 'ABCD12'],
  ]) {
    const api = createCatastroApi('https://example.supabase.co', 'anon-key', async (_url, init) => {
      assert.equal(JSON.parse(String(init?.body)).patente, expected)
      return new Response(null, { status: 201 })
    })
    await api.guardar({ nombre: '', local: '', producto: '', zona: '', patente: input })
  }
})

test('rechaza patentes inválidas no vacías antes de contactar Supabase', async () => {
  const api = createCatastroApi('https://example.supabase.co', 'anon-key', async () => {
    assert.fail('No debe enviar patentes inválidas')
  })
  for (const patente of ['A12345', 'ABC123', '123456', 'ABCDE1', 'AB12345', 'AB12@4', 'AB12.34', 'ÁB1234']) {
    await assert.rejects(
      api.guardar({ nombre: '', local: '', producto: '', zona: '', patente }),
      /Patente inválida/,
    )
  }
})

test('consulta conteos agregados mayores que el límite REST de 1000 filas', async () => {
  const expected = { total: 2505, norte: 1001, centro: 1002, sur: 501, sin_region: 1 }
  const api = createCatastroApi('https://example.supabase.co', 'anon-key', async (url) => {
    assert.equal(url, 'https://example.supabase.co/rest/v1/rpc/catastro_productos_kpis')
    return Response.json([expected])
  })
  assert.deepEqual(await api.kpis(), expected)
})

test('acepta los conteos de una tabla vacía', async () => {
  const expected = { total: 0, norte: 0, centro: 0, sur: 0, sin_region: 0 }
  const api = createCatastroApi('https://example.supabase.co', 'anon-key', async () => Response.json([expected]))
  assert.deepEqual(await api.kpis(), expected)
})

test('rechaza estadísticas incompletas, negativas o inconsistentes', async () => {
  for (const data of [
    [],
    [{ total: 1 }],
    [{ total: 1, norte: -1, centro: 1, sur: 1, sin_region: 0 }],
    [{ total: 2, norte: 1, centro: 0, sur: 0, sin_region: 0 }],
  ]) {
    const api = createCatastroApi('https://example.supabase.co', 'anon-key', async () => Response.json(data))
    await assert.rejects(api.kpis(), /estadísticas inválidas/)
  }
})

test('propaga errores HTTP y de red en lugar de simular un guardado exitoso', async () => {
  const encuesta = { nombre: '', local: '', producto: '', zona: '', patente: 'ABCD12' }
  const api = createCatastroApi('https://example.supabase.co', 'anon-key', async () =>
    new Response(null, { status: 403 }))
  await assert.rejects(api.guardar(encuesta), /HTTP 403/)
  const offline = createCatastroApi('https://example.supabase.co', 'anon-key', async () => {
    throw new TypeError('Failed to fetch')
  })
  await assert.rejects(offline.guardar(encuesta), /Failed to fetch/)
})

test('informa la configuración faltante antes de contactar Supabase', async () => {
  const api = createCatastroApi(undefined, undefined, async () => {
    assert.fail('No debe enviar solicitudes sin configuración')
  })
  await assert.rejects(api.kpis(), /Configura VITE_SUPABASE_URL/)
})
