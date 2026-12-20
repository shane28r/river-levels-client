import './AboutPage.css';

const OGL_URL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
const EA_API_URL = 'https://environment.data.gov.uk/flood-monitoring/doc/reference';
const CLAUDE_CODE_URL = 'https://claude.com/claude-code';

const AboutPage = () => (
  <div className="about-page">
    <div className="about-content">
      <h1>About River Levels</h1>
      <p>
        River Levels finds the Environment Agency&apos;s monitoring stations by name, river, town or
        reference from the search box on the home page, and shows them all on a map. Each
        station&apos;s page lists its details, plots its readings over the last 48 hours, and plots
        the highest reading of each day over a 12-month window that you can move back to January
        2022.
      </p>
      <p>
        Station details and daily highs come from the River Levels API, which serves stored
        Environment Agency&apos;s readings. The last 48 hours come straight from the Environment
        Agency.
      </p>
      <h2>Data</h2>
      <p>
        This uses Environment Agency flood and river level data from the{' '}
        <a href={EA_API_URL}>real-time data API (Beta)</a>, available under the{' '}
        <a href={OGL_URL}>Open Government Licence v3.0</a>.
      </p>
      <p>Map tiles © CARTO, map data © OpenStreetMap contributors.</p>
      <h2>Tech stack</h2>
      <ul className="about-list">
        <li>
          <strong>Client:</strong> React 18 and TypeScript, built with Vite; React Router; MapLibre
          GL and deck.gl for the maps; Google Charts for the graphs; Vitest and Testing Library for
          tests; ESLint and Prettier.
        </li>
        <li>
          <strong>River Levels API:</strong> Python and FastAPI over PostgreSQL.
        </li>
      </ul>
      <h2>Built with Claude Code</h2>
      <p>
        This project, both this client and the River Levels API, was built with{' '}
        <a href={CLAUDE_CODE_URL}>Claude Code</a>, Anthropic&apos;s AI coding tool. Each feature
        went through written requirements, a design and a task plan, reviewed and approved before
        any code was written, and every change was reviewed before it was committed.
      </p>
    </div>
  </div>
);

export default AboutPage;
