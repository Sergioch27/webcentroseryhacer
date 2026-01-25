export default function FAQ(){
  return (
    <div className="container py-10">
      <h1 className="text-2xl font-semibold mb-6">Ayuda y Preguntas Frecuentes</h1>
      <div className="max-w-2xl mx-auto flex flex-col gap-6">
        <div className="card p-5">
          <div className="font-medium mb-1">¿Cómo reservo una hora?</div>
          <div className="text-sm text-surface-muted">Busca un profesional, elige un horario disponible y completa tus datos. Recibirás confirmación por email.</div>
        </div>
        <div className="card p-5">
          <div className="font-medium mb-1">¿Puedo modificar o cancelar?</div>
          <div className="text-sm text-surface-muted">Sí, desde el email de confirmación encontrarás un enlace para gestionar tu reserva.</div>
        </div>
        <div className="card p-5">
          <div className="font-medium mb-1">¿Qué pasa con mis datos?</div>
          <div className="text-sm text-surface-muted">Protegemos tu información personal. Revisa nuestras políticas de privacidad para más detalles.</div>
        </div>
      </div>
    </div>
  )
}

