import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

type ErrorBoundaryProps = {
  children: ReactNode
}

type ErrorBoundaryState = {
  failed: boolean
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Solo el fallo técnico; nunca el contenido de las entradas que haya en el árbol.
    console.error('Error al mostrar la pantalla:', error.name, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="page page-centered">
        <p className="eyebrow">Journal privado</p>
        <h1>Algo salió mal al mostrar esta pantalla.</h1>
        <p className="lead">
          Lo que ya estaba guardado sigue en tu journal. Si estabas escribiendo, tu borrador local
          sigue en este dispositivo.
        </p>
        <div className="form-error editor-error" role="alert">
          <span>Recarga la app para volver a intentarlo.</span>
          <button
            type="button"
            className="button-primary button-compact"
            onClick={() => window.location.reload()}
          >
            Recargar
          </button>
        </div>
      </main>
    )
  }
}
