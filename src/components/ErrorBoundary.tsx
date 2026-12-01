import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error occurred.' };
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-slate-900 p-6 text-white">
          <div className="max-w-md rounded-2xl border-2 border-rose-400 bg-slate-800 p-6 shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-rose-300">Oops! SWIS hit a bump</h2>
            <p className="mt-2 text-sm text-slate-300 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-xl bg-sky-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-300"
            >
              Reload SWIS
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
