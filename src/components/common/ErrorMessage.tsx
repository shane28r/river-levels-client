import type { ProblemMessage } from '../../api/errors';
import './ErrorMessage.css';

interface ErrorMessageProps {
  message: ProblemMessage;
  onRetry?: () => void;
}

/** An error, with a Retry button when retrying could help. */
const ErrorMessage = ({ message, onRetry }: ErrorMessageProps) => (
  <div className="error-message" role="alert">
    <p>{message.text}</p>
    {message.canRetry && onRetry && (
      <button type="button" onClick={onRetry}>
        Retry
      </button>
    )}
  </div>
);

export default ErrorMessage;
