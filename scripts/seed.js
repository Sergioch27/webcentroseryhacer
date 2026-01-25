/**
 * Seed script (optional): prints example docs to seed Firestore.
 * Usage: node scripts/seed.js
 */

const psicologos = [
  {
    id: 'p1', uid: 'p1',
    nombre: 'María López',
    fotoUrl: 'https://images.unsplash.com/photo-1554151228-14d9def656e4?w=256&h=256&fit=crop',
    bio: 'Psicóloga clínica con enfoque cognitivo-conductual y experiencia en ansiedad y estrés laboral.',
    especialidades: ['Ansiedad','Estrés','Depresión'],
    enfoques: ['Cognitivo-Conductual'],
    modalidades: ['online','presencial'],
    comuna: 'Providencia',
    precio_base: 30000,
    duraciones: [ { minutos: 45, precio: 30000 }, { minutos: 60, precio: 38000 } ],
    ratingAvg: 4.8, ratingCount: 61,
    agendaConfig: { intervaloMin:30, horarioSemana: { lun:['09:00-13:00','15:00-19:00'], mar:['09:00-13:00','15:00-19:00'], mie:['09:00-13:00','15:00-19:00'], jue:['09:00-13:00'], vie:['09:00-13:00','14:00-18:00'], sab:[], dom:[] }, bloqueos: [] }
  },
  {
    id: 'p2', uid:'p2', nombre:'Javier Torres', fotoUrl:'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=256&h=256&fit=crop',
    bio:'Psicólogo con enfoque sistémico, trabajo con parejas y familias.', especialidades:['Pareja','Familia'], enfoques:['Sistémico'], modalidades:['online'], comuna:'Ñuñoa', precio_base: 32000, duraciones:[{minutos:60,precio:40000}], ratingAvg:4.6, ratingCount:33,
    agendaConfig: { intervaloMin:30, horarioSemana: { lun:['10:00-18:00'], mar:['10:00-18:00'], mie:['10:00-14:00'], jue:['14:00-18:00'], vie:['10:00-14:00'], sab:[], dom:[] }, bloqueos: [] }
  },
  {
    id: 'p3', uid:'p3', nombre:'Camila Reyes', fotoUrl:'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=256&h=256&fit=crop',
    bio:'Terapeuta con enfoque humanista y experiencia en duelo y autoestima.', especialidades:['Duelo','Autoestima','Ansiedad'], enfoques:['Humanista'], modalidades:['presencial'], comuna:'Santiago Centro', precio_base: 28000, duraciones:[{minutos:45,precio:28000},{minutos:60,precio:35000}], ratingAvg:4.9, ratingCount:48,
    agendaConfig: { intervaloMin:30, horarioSemana: { lun:[], mar:['09:00-17:00'], mie:['09:00-17:00'], jue:['09:00-13:00'], vie:['09:00-13:00'], sab:[], dom:[] }, bloqueos: [] }
  }
]

console.log('Seed — coleccion psicologos:')
for (const p of psicologos){
  console.log(JSON.stringify(p, null, 2))
}

console.log('\nEstructura de reservas ejemplo:')
const ejemploReserva = {
  psicologoUid: 'p1',
  pacienteNombre: 'Juan Pérez', pacienteEmail: 'juan@example.com', pacienteTel: '+56 9 1234 5678',
  servicio: { duracionMin: 60, precio: 38000, modalidad: 'online' },
  inicioIso: '2025-01-15T14:00:00-03:00', finIso: '2025-01-15T15:00:00-03:00', timezone: 'America/Santiago',
  estado: 'confirmada', origen: 'web_public', createdAt: Date.now(), createdAtIso: new Date().toISOString(),
}
console.log(JSON.stringify(ejemploReserva, null, 2))

