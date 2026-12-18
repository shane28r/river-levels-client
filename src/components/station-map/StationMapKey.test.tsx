import { render, screen, within } from '@testing-library/react';
import StationMapKey from './StationMapKey';

describe('StationMapKey', () => {
  it('lists each station type, in order, with its icon', () => {
    render(<StationMapKey />);
    const key = screen.getByRole('list', { name: 'Key' });
    const rows = within(key).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'River level',
      'Flow',
      'Rainfall',
      'Other',
    ]);
    for (const row of rows) {
      expect(row.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);
    }
  });
});
