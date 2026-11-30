import { useQuery } from '@tanstack/react-query'
import { Api } from '../lib/api'

export function useSlots(psicologoUid, range){
  return useQuery({
    queryKey: ['slots', psicologoUid, range],
    queryFn: () => Api.getSlots({ psicologoUid, ...range }),
    enabled: !!psicologoUid && !!range?.from && !!range?.to && !!range?.duration && !!range?.modality,
  })
}
