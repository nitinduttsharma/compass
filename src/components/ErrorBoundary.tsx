// src/components/ErrorBoundary.tsx
// ✅ FIX #12: Error boundaries so a single component crash doesn't kill the whole app.
// Wrap each super-module in <ErrorBoundary label="Dashboard"> to get a graceful fallback.

import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Human-readable name shown in the error card, e.g. "Dashboard" */
  label?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    console.error(`❌ [ErrorBoundary: ${this.props.label ?? 'Unknown'}] Uncaught error:`, error, errorInfo);
  }

  private handleReload = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const { label = 'Module' } = this.props;
    const { error, errorInfo } = this.state;

    return (
      <div className="flex items-center justify-center min-h-[400px] p-8">
        <div className="max-w-lg w-full rounded-3xl border-2 border-red-500/30 bg-red-950/20 p-8 text-center shadow-2xl">
          <div className="text-5xl mb-4">⚠️</div>
          <h2 className="text-xl font-black text-red-300 mb-2">
            {label} crashed unexpectedly
          </h2>
          <p className="text-sm text-red-400/80 mb-6">
            An error occurred in the <strong>{label}</strong> module. Your data is safe — this is a display error only.
          </p>

          {error && (
            <pre className="text-left text-xs text-red-300/60 bg-black/30 rounded-xl p-4 mb-6 overflow-auto max-h-32 whitespace-pre-wrap break-all">
              {error.message}
            </pre>
          )}

          <div className="flex gap-3 justify-center">
            <button
              onClick={this.handleReload}
              className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-bold transition-colors"
            >
              🔄 Try Again
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-2xl font-bold transition-colors"
            >
              ↺ Reload App
            </button>
          </div>

          {import.meta.env.DEV && errorInfo && (
            <details className="mt-6 text-left">
              <summary className="text-xs text-red-400/50 cursor-pointer">
                Stack trace (dev only)
              </summary>
              <pre className="text-xs text-red-300/40 mt-2 overflow-auto max-h-48 whitespace-pre-wrap break-all">
                {errorInfo.componentStack}
              </pre>
            </details>
          )}
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
