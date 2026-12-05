import { useQuery } from '@tanstack/react-query'
import { Api } from '../lib/api'

export function useSlots(psicologoUid, range){
  return useQuery({
    queryKey: [
      'slots',
      psicologoUid || null,
      range?.from || null,
      range?.to || null,
      range?.duration || null,
      range?.modality || null,
      range?.fonasa ? 'fonasa' : 'all',
    ],
    queryFn: () => Api.getSlots({ psicologoUid, ...range }),
    enabled: !!psicologoUid && !!range?.from && !!range?.to && !!range?.duration && !!range?.modality,
    staleTime: 0,
    gcTime: 60 * 1000,
    refetchOnMount: 'always',
  })
}
