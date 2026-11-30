import { useEffect, useMemo, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { usePsychologist } from '../hooks/usePsychologists'
import ReviewStars from '../components/ReviewStars'
import ScheduleGrid from '../components/ScheduleGrid'
import { toPeso } from '../lib/dates'
import { useBookingStore } from '../lib/store'

export default function PsicologoPerfil(){
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: p, isLoading, error, refetch } = usePsychologist(id)
  const { setPsicologo, setServicio, setFechaHoraIso } = useBookingStore()

  const servicios = useMemo(() => {
    const duraciones = Array.isArray(p?.duraciones) && p.duraciones.length
      ? p.duraciones
      : (p?.precio_base ? [{ minutos: 50, precio: p.precio_base }] : [])
    const modalidades = Array.isArray(p?.modalidades) && p.modalidades.length
      ? p.modalidades
      : ['online']
    return modalidades.flatMap(modalidad =>
      duraciones.map(d => ({
        duracionMin: Number(d.minutos),
        precio: d.precio,
        modalidad
      }))
    )
  }, [p])

  const [selectedService, setSelectedService] = useState(null)

  useEffect(() => {
    if (!servicios.length) {
      setSelectedService(null)
      return
    }
    setSelectedService(prev => {
      if (prev && servicios.some(s => s.modalidad === prev.modalidad && s.duracionMin === prev.duracionMin)) {
        return prev
      }
      return servicios[0]
    })
  }, [servicios])

  if (isLoading) return <div className="container py-10 text-sm text-surface-muted">Cargando perfil…</div>
  if (error) {
    return (
      <div className="container py-10">
        <div role="alert" className="card p-4 border border-red-200 bg-red-50 text-sm text-red-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>No se pudo cargar el perfil del profesional: {error.message || 'Error de conexión'}</div>
          <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
        </div>
      </div>
    )
  }
  if (!p) return <div className="container py-10">No encontrado</div>

  const activeService = selectedService || servicios[0] || {
    duracionMin: Number(p?.duraciones?.[0]?.minutos) || 50,
    precio: p?.duraciones?.[0]?.precio ?? p?.precio_base ?? 0,
    modalidad: p?.modalidades?.[0] || 'online'
  }

  const handleSelectSlot = (slot) => {
    setPsicologo(p)
    setServicio(activeService)
    setFechaHoraIso(slot.start)
    navigate(`/reservar/${p.id}`)
  }

  const jsonLd = {
    '@context': 'https://schema.org', '@type':'Physician',
    name: p.nombre,
    description: p.bio,
    medicalSpecialty: p.especialidades,
    areaServed: p.comuna,
  }

  return (
    <div className="container py-8">
      <div className="grid md:grid-cols-[1fr_320px] gap-8">
        <section>
          <div className="flex items-start gap-4">
            <img src={p.fotoUrl} alt={p.nombre} className="h-24 w-24 rounded-full object-cover" />
            <div>
              <h1 className="text-2xl font-semibold">{p.nombre}</h1>
              <div className="text-surface-muted">{p.enfoques?.join(', ')}</div>
              <ReviewStars value={p.ratingAvg||0} count={p.ratingCount||0} />
              <div className="mt-2 flex flex-wrap gap-2">
                {p.especialidades?.slice(0,6).map(s => <span key={s} className="badge">{s}</span>)}
                {p.modalidades?.map(m => <span key={m} className="badge">{m}</span>)}
                <span className="badge">{p.comuna}</span>
              </div>
            </div>
          </div>
          <div className="mt-6 grid md:grid-cols-2 gap-6">
            <div className="card p-4">
              <div className="font-semibold mb-2">Acerca del profesional</div>
              <p className="text-sm text-surface-muted">{p.bio}</p>
            </div>
            <div className="card p-4">
              <div className="font-semibold mb-2">Información práctica</div>
              <div className="text-sm text-surface-muted space-y-1">
                <div><span className="text-surface">Modalidades:</span> {p.modalidades?.join(', ')}</div>
                <div><span className="text-surface">Comuna:</span> {p.comuna}</div>
                {p.ubicacion && <div><span className="text-surface">Ubicación:</span> {p.ubicacion}</div>}
                {p.idiomas?.length ? <div><span className="text-surface">Idiomas:</span> {p.idiomas.join(', ')}</div> : null}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div className="text-sm text-surface-muted">Disponibilidad</div>
              {servicios.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {servicios.map(s => {
                    const key = `${s.modalidad}-${s.duracionMin}`
                    const isActive = activeService?.modalidad === s.modalidad && activeService?.duracionMin === s.duracionMin
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedService(s)}
                        className={`px-3 py-1 rounded-full text-xs border transition ${isActive ? 'bg-brand text-white border-brand' : 'bg-white text-surface hover:border-brand'}`}
                      >
                        {s.modalidad} · {s.duracionMin} min
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
            <ScheduleGrid
              psicologoUid={p.uid}
              duration={activeService.duracionMin}
              modality={activeService.modalidad}
              onSelect={handleSelectSlot}
            />
          </div>
        </section>
        <aside className="flex flex-col gap-4">
          <div className="card p-4">
            <h3 className="font-semibold mb-3">Servicios y precios</h3>
            <div className="flex flex-col gap-2">
              {servicios.map(s => (
                <div key={`${s.modalidad}-${s.duracionMin}`} className="flex items-center justify-between text-sm">
                  <div>Consulta {s.modalidad} ({s.duracionMin} min)</div>
                  <div className="font-semibold">{toPeso(s.precio)}</div>
                </div>
              ))}
            </div>
            <Link to={`/reservar/${p.id}`} className="btn btn-brand w-full mt-4">Reservar</Link>
          </div>
          <div className="card p-4 text-sm text-surface-muted">
            <div className="font-medium text-surface mb-2">Política de cancelación</div>
            <p>Debes cancelar con al menos 24 horas de anticipación para evitar cobros asociados.</p>
          </div>
        </aside>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  )
}
