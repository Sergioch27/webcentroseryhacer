import { create } from 'zustand'
import { addMinutes } from './dates'

export const useBookingStore = create((set, get) => ({
  psicologo: null,
  servicio: null, // { duracionMin, precio, modalidad }
  fechaHoraIso: null,
  paciente: { nombre: '', email: '', tel: '', consentimiento: false },

  setPsicologo: (p) => set({ psicologo: p }),
  setServicio: (s) => set({ servicio: s }),
  setFechaHoraIso: (iso) => set({ fechaHoraIso: iso }),
  updatePaciente: (patch) => set(state => ({ paciente: { ...state.paciente, ...patch }})),
  reset: () => set({ psicologo:null, servicio:null, fechaHoraIso:null, paciente: { nombre:'', email:'', tel:'', consentimiento:false } }),

  getResumen: () => {
    const { psicologo, servicio, fechaHoraIso } = get()
    if (!psicologo || !servicio || !fechaHoraIso) return null
    const inicio = fechaHoraIso
    const fin = addMinutes(fechaHoraIso, servicio.duracionMin).toISO()
    return { psicologo, servicio, inicioIso: inicio, finIso: fin }
  }
}))

