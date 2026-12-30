import { Component } from 'react'
import { AlertTriangle, RefreshCw, Home } from 'lucide-react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary] Render error:', error, errorInfo)
  }

  handleReload = () => {
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container py-16 max-w-lg text-center">
          <div role="alert" className="card p-8 space-y-4 border-amber-200 bg-white">
            <div className="mx-auto h-12 w-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertTriangle size={24} aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-surface-fg">
              Ocurrió un problema al cargar esta sección
            </h1>
            <p className="text-sm text-surface-muted leading-relaxed">
              No te preocupes, tus datos están seguros. Intenta recargar la página o volver al inicio.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="btn btn-brand text-sm"
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Recargar página</span>
              </button>
              <a href="/" className="btn btn-outline text-sm">
                <Home size={15} aria-hidden="true" />
                <span>Volver al inicio</span>
              </a>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
