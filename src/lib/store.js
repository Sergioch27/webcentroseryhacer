import { create } from 'zustand'
import { addMinutes } from './dates'

const INITIAL_PACIENTE = {
  nombre: '',
  rut: '',
  email: '',
  tel: '',
  prevision: 'particular', // 'particular' | 'fonasa'
  fonasaFolio: '',
  consentimiento: false,
}

export const useBookingStore = create((set, get) => ({
  psicologo: null,
  servicio: null, // { duracionMin, precio, modalidad }
  fechaHoraIso: null,
  paciente: { ...INITIAL_PACIENTE },

  setPsicologo: (p) => set((state) => {
    const prevUid = state.psicologo?.uid || state.psicologo?.id || null
    const nextUid = p?.uid || p?.id || null
    if (prevUid && nextUid && prevUid !== nextUid) {
      return { psicologo: p, servicio: null, fechaHoraIso: null }
    }
    return { psicologo: p }
  }),
  setServicio: (s) => set({ servicio: s }),
  setFechaHoraIso: (iso) => set({ fechaHoraIso: iso }),
  updatePaciente: (patch) => set(state => ({ paciente: { ...state.paciente, ...patch }})),
  reset: () => set({ psicologo: null, servicio: null, fechaHoraIso: null, paciente: { ...INITIAL_PACIENTE } }),

  getResumen: () => {
    const { psicologo, servicio, fechaHoraIso } = get()
    if (!psicologo || !servicio || !fechaHoraIso) return null
    const inicio = fechaHoraIso
    const fin = addMinutes(fechaHoraIso, servicio.duracionMin).toISO()
    return { psicologo, servicio, inicioIso: inicio, finIso: fin }
  }
}))
