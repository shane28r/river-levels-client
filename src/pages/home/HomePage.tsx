import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import StationSearch, {
  type StationSearchHandle,
} from '../../components/station-search/StationSearch';
import { isEditableTarget } from '../../lib/pointer';
import './HomePage.css';

const HomePage = () => {
  const searchRef = useRef<StationSearchHandle>(null);

  // "/" jumps back to the search box, unless the visitor is typing somewhere else. There is no
  // on-screen hint: the box already has focus on load with a mouse or trackpad.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isEditableTarget(event.target)
      ) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="home-page">
      <section className="hero-section">
        <h1>Find a river level station</h1>
        <p className="hero-section__lead">
          Search England&apos;s river, groundwater and rainfall stations.
        </p>
        <StationSearch ref={searchRef} />
        <p className="hero-section__hint">
          Or <Link to="/map">browse the map</Link>
        </p>
      </section>
      <div className="home-intro">
        <p>
          Explore river, groundwater and rainfall monitoring stations across England. Search for a
          station above or find one on the <Link to="/map">map</Link> to see its latest readings and
          its daily highs over any 12 months since 2022.
        </p>
      </div>
    </div>
  );
};

export default HomePage;
