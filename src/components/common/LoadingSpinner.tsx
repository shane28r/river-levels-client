import './LoadingSpinner.css';

/** Shown while something loads. */
const LoadingSpinner = () => (
  <div className="loading-container" role="status">
    <span className="loading-spinner" aria-hidden="true" />
    <span className="visually-hidden">Loading…</span>
  </div>
);

export default LoadingSpinner;
