import { Component, type ReactNode } from 'react'

/**
 * Si lo de dentro falla, no pinta nada (y lo deja en la consola). Para extras que no deben
 * tumbar la página, como el puzzle: si falla, la web sigue siendo un portfolio normal.
 */
export class QuietBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch(error: unknown) {
    console.error(error)
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}
