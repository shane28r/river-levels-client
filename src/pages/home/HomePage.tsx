import { Link } from 'react-router';
import './HomePage.css';

const HomePage = () => (
  <div className="home-page">
    <div className="hero-section">
      <h1>Welcome to River Levels</h1>
      <p>
        Explore river, groundwater and rainfall monitoring stations across England. Find a station
        on the <Link to="/map">map</Link> to see its latest readings and its daily highs over any 12
        months since 2022.
      </p>
    </div>
  </div>
);

export default HomePage;
