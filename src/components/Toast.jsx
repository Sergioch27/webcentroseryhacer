import { useEffect, useState } from 'react'

export function showToast(message, type = 'success'){ 
  window.dispatchEvent(new CustomEvent('toast', { detail: { message, type }})) 
}

export default function Toast(){
  const [queue, setQueue] = useState([])
  useEffect(() => {
    const onToast = (e) => {
      const id = Math.random().toString(36).slice(2)
      setQueue(q => [...q, { id, ...e.detail }])
      setTimeout(() => setQueue(q => q.filter(x => x.id !== id)), 3000)
    }
    window.addEventListener('toast', onToast)
    return () => window.removeEventListener('toast', onToast)
  }, [])

  return (
    <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-[100]">
      {queue.map(t => (
        <div key={t.id} className={`rounded-md border px-4 py-2 text-sm shadow bg-white ${t.type==='error'?'border-red-200 text-red-700':'border-emerald-200 text-emerald-700'}`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}

