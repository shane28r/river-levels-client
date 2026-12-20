import type { Segment } from '../../lib/highlight';

/** Text with its matched pieces in `<mark>`. */
const HighlightedText = ({ segments }: { segments: Segment[] }) => (
  <>
    {segments.map((segment, index) =>
      segment.match ? <mark key={index}>{segment.text}</mark> : segment.text,
    )}
  </>
);

export default HighlightedText;
