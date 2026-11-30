import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { agendaSlots, validSignature } from '../integration/admin-server/patientAgendaRoutes.mjs'
const input = { from:'2030-01-01T09:00:00Z',to:'2030-01-01T12:00:00Z',duration:60,now:0, available:[{inicioIso:'2030-01-01T09:00:00Z',finIso:'2030-01-01T12:00:00Z'}],bookings:[],blocks:[] }
test('agenda uses actual availability, full duration, reservations and blocks',()=>{
  const slots=agendaSlots({...input,bookings:[{inicioIso:'2030-01-01T09:30:00Z',finIso:'2030-01-01T10:30:00Z',estado:'confirmada'}]})
  assert.deepEqual(slots,[{start:'2030-01-01T11:00:00.000Z',end:'2030-01-01T12:00:00.000Z'}])
  assert.equal(agendaSlots({...input,blocks:input.available}).length,0)
  assert.equal(agendaSlots({...input,available:[]}).length,0)
  assert.equal(agendaSlots({...input,bookings:[{...input.available[0],estado:'cancelada'}]}).length,3)
})
test('range and duration validation prevents unbounded slot generation',()=>{
  assert.throws(()=>agendaSlots({...input,duration:0}))
  assert.throws(()=>agendaSlots({...input,to:'2031-01-01'}))
})
test('agenda request signature binds payload and expires',()=>{
  const body='{"uid":"u1"}', ts='2000000000', secret='test-only'
  const sig=createHmac('sha256',secret).update(`${ts}.${body}`).digest('hex')
  assert.equal(validSignature(body,ts,sig,secret,Number(ts)*1000),true)
  assert.equal(validSignature(body+' ',ts,sig,secret,Number(ts)*1000),false)
  assert.equal(validSignature(body,ts,sig,secret,Number(ts)*1000+61000),false)
  assert.equal(validSignature(body,ts,sig,'',Number(ts)*1000),false)
})
