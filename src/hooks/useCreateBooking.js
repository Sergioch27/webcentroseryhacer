import { useMutation } from '@tanstack/react-query'
import { Api } from '../lib/api'

export function useCreateBooking(){
  return useMutation({
    mutationFn: (payload) => Api.createBooking(payload),
  })
}

