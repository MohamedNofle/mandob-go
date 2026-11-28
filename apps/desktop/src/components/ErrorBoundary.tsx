import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI crashed:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="login-wrap">
          <div className="card login-card">
            <h1>Something went wrong</h1>
            <p className="muted">{this.state.error.message}</p>
            <button
              onClick={() => {
                localStorage.removeItem('mandob_token');
                localStorage.removeItem('mandob_refresh');
                window.location.reload();
              }}
            >
              Reset &amp; reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
