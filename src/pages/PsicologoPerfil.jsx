import { useParams, Link } from 'react-router-dom'
import { usePsychologist } from '../hooks/usePsychologists'
import ReviewStars from '../components/ReviewStars'
import ScheduleGrid from '../components/ScheduleGrid'
import { toPeso } from '../lib/dates'

export default function PsicologoPerfil(){
  const { id } = useParams()
  const { data: p, isLoading } = usePsychologist(id)

  if (isLoading) return <div className="container py-10 text-sm text-surface-muted">Cargando perfil…</div>
  if (!p) return <div className="container py-10">No encontrado</div>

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
            <div className="mb-3 text-sm text-surface-muted">Disponibilidad</div>
            <ScheduleGrid psicologoUid={p.uid} onSelect={(slot)=>{ /* deep-link anchor for reservar */ }} />
          </div>

          <div className="mt-8">
            <ScheduleGrid psicologoUid={p.uid} onSelect={(slot)=>{ /* anchor for future deep-link to reservar */ }} />
          </div>
        </section>
        <aside className="flex flex-col gap-4">
          <div className="card p-4">
            <h3 className="font-semibold mb-3">Servicios y precios</h3>
            <div className="flex flex-col gap-2">
              {p.duraciones?.map(d => (
                <div key={d.minutos} className="flex items-center justify-between text-sm">
                  <div>Consulta {d.minutos} min</div>
                  <div className="font-semibold">{toPeso(d.precio)}</div>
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
