import { Component } from 'react';

export default class AdminErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Admin dashboard render error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <section className="w con">
          <div className="con-notice error" role="alert">
            <h2>The admin section could not be displayed.</h2>
            <p>The page encountered a display error instead of going blank. Your submissions are not deleted.</p>
            <details>
              <summary>Technical details</summary>
              <pre style={{ whiteSpace: 'pre-wrap' }}>{this.state.error.message}</pre>
            </details>
            <button className="btn" onClick={() => window.location.reload()}>Reload admin page</button>
          </div>
        </section>
      );
    }
    return this.props.children;
  }
}
