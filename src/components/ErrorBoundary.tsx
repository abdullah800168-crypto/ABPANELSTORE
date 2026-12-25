import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090909] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#181818] border border-[#292929] rounded-xl p-8 text-center">
            <AlertTriangle className="w-10 h-10 text-[#E50920] mx-auto mb-4" />
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide mb-2">Something went wrong</h1>
            <p className="text-sm text-[#A1A1AA] mb-6 leading-relaxed">
              The page encountered an unexpected issue. Please refresh to continue shopping.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#E50920] hover:bg-[#FF263D] text-white text-sm font-semibold rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
