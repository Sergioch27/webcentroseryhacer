import { useQuery } from '@tanstack/react-query'
import { Api } from '../lib/api'

export function usePsychologists(filters){
  return useQuery({
    queryKey: ['psicologos', filters],
    queryFn: () => Api.listPsychologists(filters).then(r => r.items),
  })
}

export function usePsychologist(id){
  return useQuery({
    queryKey: ['psicologo', id],
    queryFn: () => Api.getPsychologist(id),
    enabled: !!id,
  })
}

export function usePsychologistReviews(id){
  return useQuery({
    queryKey: ['psicologo-reviews', id],
    queryFn: () => Api.getReviews(id),
    enabled: !!id,
  })
}
