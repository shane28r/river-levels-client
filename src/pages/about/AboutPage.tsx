import './AboutPage.css';

const OGL_URL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
const EA_API_URL = 'https://environment.data.gov.uk/flood-monitoring/doc/reference';

const AboutPage = () => (
  <div className="about-page">
    <div className="about-content">
      <h1>About River Levels</h1>
      <p>
        River Levels shows the Environment Agency&apos;s monitoring stations on a map. Each
        station&apos;s page lists its details, plots its readings over the last seven days, and
        plots the highest reading of each day over a 12-month window that you can move back to
        January 2022.
      </p>
      <p>
        Station details and daily highs come from the River Levels API, which serves stored
        Environment Agency&apos;s readings. The last seven days come straight from the Environment
        Agency.
      </p>
      <h2>Data</h2>
      <p>
        This uses Environment Agency flood and river level data from the{' '}
        <a href={EA_API_URL}>real-time data API (Beta)</a>, available under the{' '}
        <a href={OGL_URL}>Open Government Licence v3.0</a>.
      </p>
      <p>Map tiles © CARTO, map data © OpenStreetMap contributors.</p>
    </div>
  </div>
);

export default AboutPage;
