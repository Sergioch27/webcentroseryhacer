import { useQuery } from '@tanstack/react-query'
import { Api } from '../lib/api'
import { useAuthStore } from '../lib/authStore'
import { normalizeTariffQuote } from '../lib/tariffHelpers'

/**
 * Solicita una cotización privada autorizada al backend para un consultante autenticado.
 * - No se ejecuta para visitantes anónimos ni para reservas FONASA (Bono MLE).
 * - staleTime: 0 y gcTime: 0 para no cachear tarifas privadas entre sesiones o usuarios.
 * - Refresca automáticamente al cambiar profesional, modalidad, duración, horario o sesión.
 */
export function usePrivateTariffQuote({
  psicologoUid,
  modalidad,
  duracionMin,
  fechaHoraIso = null,
  serviceKey = 'psicoterapia_individual',
  enabled = true,
}) {
  const user = useAuthStore((s) => s.user)
  const getIdToken = useAuthStore((s) => s.getIdToken)

  const canQuery = Boolean(enabled && user?.uid && psicologoUid && modalidad)

  return useQuery({
    queryKey: [
      'private-tariff-quote',
      user?.uid || 'anon',
      psicologoUid || '',
      modalidad || '',
      Number(duracionMin) || 50,
      serviceKey,
      fechaHoraIso || '',
    ],
    enabled: canQuery,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      let idToken = await getIdToken(false)
      if (!idToken) {
        idToken = await getIdToken(true)
      }
      try {
        const raw = await Api.quotePrivateTariff({
          psicologoUid,
          modalidad,
          duracionMin,
          serviceKey,
          idToken,
        })
        const normalized = normalizeTariffQuote(raw)
        if (!normalized || !normalized.quoteId) {
          throw new Error('La respuesta tarifaria del servidor no es válida.')
        }
        return normalized
      } catch (err) {
        // Si el token expiró justo antes de la llamada, intentar 1 refresh silencioso
        if (err?.status === 401) {
          const freshToken = await getIdToken(true)
          if (freshToken && freshToken !== idToken) {
            const retryRaw = await Api.quotePrivateTariff({
              psicologoUid,
              modalidad,
              duracionMin,
              serviceKey,
              idToken: freshToken,
            })
            const normalized = normalizeTariffQuote(retryRaw)
            if (!normalized || !normalized.quoteId) {
              throw new Error('La respuesta tarifaria del servidor no es válida.')
            }
            return normalized
          }
        }
        throw err
      }
    },
  })
}
