import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        readable = parsed.error;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App boundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#0F1B12] text-[#FBF7EC] flex items-center justify-center p-6">
          <div className="w-full max-w-sm rounded-3xl bg-[#221914] border border-amber-500/25 p-6 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/15 text-red-400">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-bold text-[#FBF7EC] mb-2">Bastion Sync Interrupted</h2>
            <p className="text-sm text-[#D6C7B2] mb-5 leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1F150F] font-bold text-sm inline-flex items-center justify-center gap-2 transition-transform active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              Reload Game
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
