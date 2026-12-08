import { Component } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

/**
 * Top-level React Error Boundary preventing blank screens on unexpected UI exceptions.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "An unexpected rendering error occurred."
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen bg-[#f5f5f5] flex items-center justify-center p-6"
        >
          <div className="cf-card max-w-md w-full p-6 border-red-200 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle
                className="h-5 w-5 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h1 className="text-base font-semibold text-slate-900">
                  Something went wrong
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {this.state.errorMessage}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <a href="/" className="cf-btn-secondary text-xs">
                Return Home
              </a>
              <button
                type="button"
                onClick={this.handleReload}
                className="cf-btn-primary text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
