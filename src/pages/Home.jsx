import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SearchBar from '../components/SearchBar'
import PsychCard from '../components/PsychCard'
import { usePsychologists } from '../hooks/usePsychologists'

export default function Home(){
  const { data: psicologos, isLoading, error, refetch } = usePsychologists({ orden: 'rating' })
  const featured = (psicologos || []).slice(0, 3)
  const bannerImages = [
    'https://www.espacioseryhacer.com/wp-content/uploads/2026/01/BOX-PENSADOS_EN_TU_COMODIDAD.jpg',
  ]
  const [activeBanner, setActiveBanner] = useState(0)

  useEffect(() => {
    if (bannerImages.length <= 1) return undefined
    const id = setInterval(() => {
      setActiveBanner((idx) => (idx + 1) % bannerImages.length)
    }, 6000)
    return () => clearInterval(id)
  }, [bannerImages.length])

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MedicalClinic',
    name: 'Centro Ser y Hacer',
    url: '/',
    medicalSpecialty: 'Psychology',
    department: featured.map(p => ({ '@type':'Physician', name: p.nombre }))
  }
  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="relative h-[360px] md:h-[440px]">
          {bannerImages.map((src, index) => (
            <img
              key={`${src}-${index}`}
              src={src}
              alt="Consulta de psicologia"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${index === activeBanner ? 'opacity-100' : 'opacity-0'}`}
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          ))}
          <div className="container relative z-10 h-full py-12 md:py-16 flex items-center md:justify-end">
            <div className="w-full max-w-3xl space-y-4 md:ml-auto">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand/10 text-brand px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                Agenda segura
                <span className="h-2 w-2 rounded-full bg-secondary inline-block" />
              </div>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-surface mb-2">Encuentra a tu psicologo y reserva tu hora</h1>
              <p className="text-surface-muted mb-4">Atencion presencial y online. Agenda simple, confirmacion inmediata y recordatorios. Zona horaria: America/Santiago.</p>
              <div className="card p-4 shadow-lg border border-brand/20 bg-white/95 backdrop-blur" style={{ maxWidth: 'fit-content' }}>
                <SearchBar />
              </div>
              <div className="text-sm text-surface-muted">No sabes por donde empezar? <Link to="/psicologos" className="text-brand hover:underline">Ver directorio completo</Link></div>
            </div>
          </div>
          {bannerImages.length > 1 ? (
            <div className="absolute bottom-4 right-6 flex gap-2" aria-hidden="true">
              {bannerImages.map((_, index) => (
                <span
                  key={`dot-${index}`}
                  className={`h-2.5 w-2.5 rounded-full ${index === activeBanner ? 'bg-brand' : 'bg-white/70'}`}
                />
              ))}
            </div>
          ) : null}
        </div>
      </section>

      <section className="bg-white border-t border-surface-border">
        <div className="container py-12">
          <h2 className="text-xl font-semibold mb-4 text-surface flex items-center gap-2">
            <span className="inline-block h-2 w-8 rounded-full bg-secondary" aria-hidden="true" />
            Psicologos destacados
          </h2>
          {isLoading ? (
            <div className="text-sm text-surface-muted">Cargando profesionales...</div>
          ) : error ? (
            <div role="alert" className="card p-4 border border-red-200 bg-red-50 text-sm text-red-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>No se pudo cargar el directorio de profesionales: {error.message || 'Error de conexión'}</div>
              <button type="button" onClick={() => refetch()} className="btn btn-outline shrink-0">Reintentar</button>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-4">
              {featured.length === 0
                ? <div className="text-sm text-surface-muted">Pronto veras aqui a los profesionales con agenda disponible.</div>
                : featured.map(p => <PsychCard key={p.id} p={p} />)}
            </div>
          )}
        </div>
      </section>

      <section className="container py-12">
        <h2 className="text-xl font-semibold mb-4 text-surface flex items-center gap-2">
          <span className="inline-block h-2 w-8 rounded-full bg-accent" aria-hidden="true" />
          Preguntas frecuentes
        </h2>
        <div className="grid md:grid-cols-3 gap-4 text-sm text-surface-muted">
          <div className="card p-4">
            <div className="font-medium text-surface mb-2">Como reservo?</div>
            <p>Busca un profesional, elige un horario disponible y confirma tus datos. Recibiras un email de confirmacion.</p>
          </div>
          <div className="card p-4">
            <div className="font-medium text-surface mb-2">Es online o presencial?</div>
            <p>Ambas modalidades. Cada psicologo indica sus modalidades y comunas de atencion.</p>
          </div>
          <div className="card p-4">
            <div className="font-medium text-surface mb-2">Como cancelo?</div>
            <p>Desde el email de confirmacion podras cancelar o reprogramar segun la politica del profesional.</p>
          </div>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </div>
  )
}
