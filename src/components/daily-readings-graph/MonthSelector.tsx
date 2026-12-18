import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { PiArrowSquareLeftFill, PiArrowSquareRightFill } from 'react-icons/pi';
import { toPickerDate } from '../../lib/dateWindow';

interface MonthSelectorProps {
  /** First day of the selected month, `YYYY-MM-DD`. */
  start: string;
  /** Earliest and latest allowed starts, `YYYY-MM-DD`. */
  earliest: string;
  latest: string;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  onPick: (picked: Date) => void;
}

/** Choose the first month of the window, with arrows to step a month at a time. */
const MonthSelector = ({
  start,
  earliest,
  latest,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  onPick,
}: MonthSelectorProps) => (
  <div className="month-selector">
    <span className="selector-text" id="start-month">
      Start month
    </span>
    <button
      type="button"
      className="selector-button"
      aria-label="Previous month"
      disabled={!canGoBack}
      onClick={onBack}
    >
      <PiArrowSquareLeftFill />
    </button>
    <DatePicker
      wrapperClassName="datepicker"
      selected={toPickerDate(start)}
      minDate={toPickerDate(earliest)}
      maxDate={toPickerDate(latest)}
      onChange={(date: Date | null) => {
        if (date) {
          onPick(date);
        }
      }}
      dateFormat="MMMM yyyy"
      showMonthYearPicker
      ariaLabelledBy="start-month"
    />
    <button
      type="button"
      className="selector-button"
      aria-label="Next month"
      disabled={!canGoForward}
      onClick={onForward}
    >
      <PiArrowSquareRightFill />
    </button>
  </div>
);

export default MonthSelector;
