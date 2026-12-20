import { render, screen } from '@testing-library/react';
import AboutPage from './AboutPage';

describe('AboutPage', () => {
  it('describes the tech stack and that it was built with Claude Code', () => {
    render(<AboutPage />);
    expect(screen.getByRole('heading', { name: 'Tech stack' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Built with Claude Code' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Claude Code' })).toHaveAttribute(
      'href',
      'https://claude.com/claude-code',
    );
    for (const part of ['Vite', 'React Router', 'deck.gl', 'FastAPI', 'PostgreSQL']) {
      expect(screen.getAllByText(new RegExp(part)).length).toBeGreaterThan(0);
    }
  });

  it('mentions the station search', () => {
    const { container } = render(<AboutPage />);
    expect(container.textContent).toContain('search box on the home page');
  });

  it('says 48 hours and links to no repository', () => {
    const { container } = render(<AboutPage />);
    expect(container.textContent).toContain('last 48 hours');
    expect(container.textContent).not.toContain('seven days');
    expect(container.innerHTML).not.toContain('github.com');
  });
});
