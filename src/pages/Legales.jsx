export default function Legales({ view }){
  return (
    <div className="container py-10">
      <h1 className="text-2xl font-semibold mb-6">{view === 'privacidad' ? 'Política de Privacidad' : 'Términos y Condiciones'}</h1>
      <div className="container-prose card p-6">
        {view === 'privacidad' ? (
          <>
            <p>Respetamos tu privacidad. Usamos tus datos para gestionar reservas, notificaciones y mejorar el servicio. No compartimos tu información con terceros sin tu consentimiento, salvo requerimientos legales.</p>
            <p>Puedes solicitar la eliminación de tus datos escribiendo a nuestro contacto.</p>
          </>
        ) : (
          <>
            <p>Al reservar aceptas la política de cancelación indicada por cada profesional y te comprometes a asistir a la hora agendada.</p>
            <p>El servicio puede reprogramarse según disponibilidad del profesional.</p>
          </>
        )}
      </div>
    </div>
  )
}

