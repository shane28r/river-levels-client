import VisuallyHidden from './VisuallyHidden';
import './LoadingSpinner.css';

/** Shown while something loads. */
const LoadingSpinner = () => (
  <div className="loading-container" role="status">
    <span className="loading-spinner" aria-hidden="true" />
    <VisuallyHidden>Loading…</VisuallyHidden>
  </div>
);

export default LoadingSpinner;
