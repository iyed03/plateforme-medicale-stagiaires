import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // You can log the error to an external service here
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem' }}>
          <h2>Une erreur est survenue dans l'application.</h2>
          <pre style={{ whiteSpace: 'pre-wrap', color: '#b00020' }}>{String(this.state.error)}</pre>
          <p>Ouvrez la console du navigateur et partagez moi les erreurs pour que je puisse corriger.</p>
        </div>
      );
    }

    return this.props.children;
  }
}

