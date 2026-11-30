import { Component } from "react";
import { ChefHat } from "lucide-react";
import EmptyState from "./EmptyState.jsx";

class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error("UI crashed:", error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-bg p-4 pt-16">
          <EmptyState
            icon={<ChefHat size={28} />}
            title="Something went wrong"
            message="Please go back home and try again."
            actionLabel="Go home"
            onAction={() => {
              window.location.href = "/";
            }}
          />
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;