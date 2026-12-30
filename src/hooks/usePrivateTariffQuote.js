import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Api } from '../lib/api'
import { isEmail, isValidChileanRut, cleanRut } from '../lib/validation'
import { normalizeTariffQuote } from '../lib/tariffHelpers'

const DEFAULT_DEBOUNCE_MS = 450

/**
 * Cotización dinámica sin inicio de sesión (correo + RUT válidos).
 * - Solo consulta cuando medio de pago es Particular/Isapre (enabled=true),
 *   existe profesional + modalidad y tanto el correo como el RUT son válidos.
 * - Aplica debounce (~450ms) para evitar llamadas por cada tecla, con soporte
 *   de disparo inmediato al salir del campo (flushKey en onBlur).
 * - Si cambia correo, RUT, modalidad, duración o profesional, descarta el quoteId
 *   anterior inmediatamente (staleTime: 0, gcTime: 0) y vuelve a cotizar.
 */
export function usePrivateTariffQuote({
  psicologoUid,
  modalidad,
  duracionMin,
  pacienteEmail = '',
  pacienteRut = '',
  serviceKey = 'psicoterapia_individual',
  enabled = true,
  debounceMs = DEFAULT_DEBOUNCE_MS,
  flushKey = 0,
}) {
  const normalizedEmail = String(pacienteEmail || '').trim().toLowerCase()
  const normalizedRut = cleanRut(pacienteRut || '')
  const inputsValid = Boolean(
    enabled &&
      psicologoUid &&
      modalidad &&
      isEmail(normalizedEmail) &&
      isValidChileanRut(pacienteRut)
  )

  const [debouncedIdentity, setDebouncedIdentity] = useState(() =>
    inputsValid ? { email: normalizedEmail, rut: normalizedRut } : null
  )

  useEffect(() => {
    if (!inputsValid) {
      setDebouncedIdentity(null)
      return undefined
    }
    const timer = setTimeout(() => {
      setDebouncedIdentity({ email: normalizedEmail, rut: normalizedRut })
    }, debounceMs)
    return () => clearTimeout(timer)
  }, [inputsValid, normalizedEmail, normalizedRut, debounceMs])

  // Si el usuario sale del campo (onBlur), actualizar inmediatamente sin esperar el debounce
  useEffect(() => {
    if (flushKey > 0 && inputsValid) {
      setDebouncedIdentity({ email: normalizedEmail, rut: normalizedRut })
    }
  }, [flushKey, inputsValid, normalizedEmail, normalizedRut])

  const identityMatchesCurrent = Boolean(
    inputsValid &&
      debouncedIdentity &&
      debouncedIdentity.email === normalizedEmail &&
      debouncedIdentity.rut === normalizedRut
  )

  const query = useQuery({
    queryKey: [
      'private-tariff-quote',
      psicologoUid || '',
      modalidad || '',
      Number(duracionMin) || 50,
      serviceKey,
      debouncedIdentity?.email || '',
      debouncedIdentity?.rut || '',
    ],
    enabled: identityMatchesCurrent,
    staleTime: 0,
    gcTime: 0,
    retry: 1,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const raw = await Api.quotePrivateTariff({
        psicologoUid,
        modalidad,
        duracionMin,
        serviceKey,
        pacienteEmail: debouncedIdentity.email,
        pacienteRut: debouncedIdentity.rut,
      })
      const normalized = normalizeTariffQuote(raw)
      if (!normalized || !normalized.quoteId) {
        throw new Error('La respuesta tarifaria del servidor no es válida.')
      }
      return normalized
    },
  })

  // Si el usuario editó correo/RUT y aún está dentro del debounce, no exponer el quoteId anterior
  const activeQuote = identityMatchesCurrent ? (query.data || null) : null
  const isWaitingDebounce = inputsValid && !identityMatchesCurrent

  return {
    ...query,
    data: activeQuote,
    isDebouncing: isWaitingDebounce,
    inputsValid,
  }
}
