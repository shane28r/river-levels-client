import { unitInfo } from '../../lib/units';
import './UnitNote.css';

interface UnitNoteProps {
  unit: string | null;
}

/** A one-line explanation under a graph for units that need one, such as mASD. */
const UnitNote = ({ unit }: UnitNoteProps) => {
  const note = unitInfo(unit)?.note;
  return note ? <p className="graph-note">{note}</p> : null;
};

export default UnitNote;
