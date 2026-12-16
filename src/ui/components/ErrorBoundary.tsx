import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Takhte Taamoli runtime error:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="wb-error-fallback">
          <div className="wb-error-card">
            <h1 style={{ margin: '0 0 8px', fontSize: 20 }}>خطای غیرمنتظره در نمایش برنامه</h1>
            <p style={{ margin: '0 0 16px', fontSize: 14, color: 'var(--text-muted)' }}>
              نگران نباشید؛ داده‌های تخته شما به‌صورت محلی روی دستگاه ذخیره شده‌اند. برای ادامه
              صفحه را مجدداً بارگذاری کنید.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                background: 'var(--primary)',
                color: '#ffffff',
                borderColor: 'var(--primary)',
              }}
            >
              بارگذاری مجدد صفحه
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
