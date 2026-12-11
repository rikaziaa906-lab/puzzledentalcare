import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kendala tak terduga.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      let friendlyMsg = 'Maaf, terjadi gangguan sementara saat memuat aplikasi.';
      if (this.state.errorMessage.includes('insufficient permissions') || this.state.errorMessage.includes('permission-denied')) {
        friendlyMsg = 'Akses data ditolak oleh sistem keamanan. Pastikan Anda login dengan akun Google yang terverifikasi.';
      }

      return (
        <div className="min-h-screen bg-[#EAF3FF] dark:bg-slate-950 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-[#FFFDF9] dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-amber-200 dark:border-slate-800 shadow-lg text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Ups, Ada Sedikit Gangguan
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {friendlyMsg}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Muat Ulang Media</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
