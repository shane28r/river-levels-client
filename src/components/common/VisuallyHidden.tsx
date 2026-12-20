import type { HTMLAttributes, LabelHTMLAttributes, ReactNode } from 'react';
import './VisuallyHidden.css';

type VisuallyHiddenProps =
  | ({ as?: 'span'; children?: ReactNode } & HTMLAttributes<HTMLSpanElement>)
  | ({ as: 'label'; children?: ReactNode } & LabelHTMLAttributes<HTMLLabelElement>);

/** Text for screen readers only, such as a label or a live region. */
const VisuallyHidden = ({ as = 'span', ...props }: VisuallyHiddenProps) =>
  as === 'label' ? (
    <label className="visually-hidden" {...props} />
  ) : (
    <span className="visually-hidden" {...props} />
  );

export default VisuallyHidden;
