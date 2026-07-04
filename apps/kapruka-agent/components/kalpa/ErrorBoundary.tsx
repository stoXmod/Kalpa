import { Component, type ReactNode } from 'react'

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  componentDidCatch(error: unknown) {
    console.error(error)
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          className="m-4 text-[13px] px-4 py-3 rounded"
          style={{ background: 'var(--color-kalpa-red-bg)', color: '#A32D2D' }}
        >
          Something didn&apos;t load — try refreshing.
        </div>
      )
    }
    return this.props.children
  }
}
