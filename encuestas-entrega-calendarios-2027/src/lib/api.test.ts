import assert from 'node:assert/strict'
import test from 'node:test'
import { createCalendariosApi, validarMail, validarTelefono, type EncuestaCalendario } from './api.ts'

const encuestaVacia: EncuestaCalendario = {
  nombre: '',
  local: '',
  telefono: '',
  mail: '',
  calendarioEntregado: null,
}

test('guarda los datos de entrega en la tabla de calendarios 2027', async () => {
  const api = createCalendariosApi('https://example.supabase.co/', 'sb_publishable_test', async (url, init) => {
    assert.equal(url, 'https://example.supabase.co/rest/v1/encuestas_entrega_calendarios_2027')
    assert.equal(init?.method, 'POST')
    const headers = new Headers(init?.headers)
    assert.equal(headers.get('apikey'), 'sb_publishable_test')
    assert.equal(headers.get('Prefer'), 'return=minimal')
    assert.deepEqual(JSON.parse(String(init?.body)), {
      nombre: 'Ana Pérez',
      local: 'Local 12',
      telefono: '+56912345678',
      mail: 'ana@example.com',
      calendario_entregado: true,
    })
    return new Response(null, { status: 201 })
  })

  await api.guardar({
    nombre: ' Ana Pérez ',
    local: ' Local 12 ',
    telefono: '+56912345678',
    mail: ' ana@example.com ',
    calendarioEntregado: true,
  })
})

test('guarda campos de texto vacíos como null y conserva una respuesta no entregada', async () => {
  const api = createCalendariosApi('https://example.supabase.co', 'anon-key', async (_url, init) => {
    assert.deepEqual(JSON.parse(String(init?.body)), {
      nombre: null,
      local: null,
      telefono: null,
      mail: null,
      calendario_entregado: false,
    })
    return new Response(null, { status: 201 })
  })

  await api.guardar({ ...encuestaVacia, calendarioEntregado: false })
})

test('propaga errores HTTP y reporta configuración incompleta', async () => {
  const failingApi = createCalendariosApi('https://example.supabase.co', 'anon-key', async () =>
    new Response(null, { status: 403 }))
  await assert.rejects(failingApi.guardar(encuestaVacia), /HTTP 403/)

  const unconfiguredApi = createCalendariosApi(undefined, undefined, async () => {
    assert.fail('No debe enviar solicitudes sin configuración')
  })
  await assert.rejects(unconfiguredApi.guardar(encuestaVacia), /Configura VITE_SUPABASE_URL/)
})

test('valida teléfono chileno y mail solo cuando fueron ingresados', () => {
  assert.equal(validarTelefono(''), true)
  assert.equal(validarTelefono('+56912345678'), true)
  assert.equal(validarTelefono('+56223456789'), true)
  assert.equal(validarTelefono('+5691234567'), false)
  assert.equal(validarTelefono('+56112345678'), false)
  assert.equal(validarMail(''), true)
  assert.equal(validarMail('persona@example.cl'), true)
  assert.equal(validarMail('persona@'), false)
  assert.equal(validarMail('persona sin mail'), false)
})

test('no envía teléfono ni mail inválidos a Supabase', async () => {
  const api = createCalendariosApi('https://example.supabase.co', 'anon-key', async () => {
    assert.fail('No debe enviar datos inválidos')
  })

  await assert.rejects(api.guardar({ ...encuestaVacia, telefono: '+569123' }), /formato chileno/)
  await assert.rejects(api.guardar({ ...encuestaVacia, mail: 'correo-inválido' }), /mail válido/)
})
