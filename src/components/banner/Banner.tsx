import { FaChartLine, FaWater } from 'react-icons/fa';
import { IoWaterOutline } from 'react-icons/io5';
import { Link } from 'react-router';
import './Banner.css';

interface BannerProps {
  title: string;
}

const Banner = ({ title }: BannerProps) => (
  <header className="banner">
    <div className="banner-content">
      <div className="header">
        <FaWater className="header-icon" aria-hidden="true" />
        <span className="header-text">{title}</span>
        <FaChartLine className="header-icon" aria-hidden="true" />
      </div>
      <nav className="menu">
        <Link to="/">Home</Link>
        <Link to="/map">Map</Link>
        <Link to="/about">About</Link>
      </nav>
    </div>
    <div className="wave-container" aria-hidden="true">
      <IoWaterOutline className="wave-icon wave-1" />
      <IoWaterOutline className="wave-icon wave-2" />
      <IoWaterOutline className="wave-icon wave-3" />
    </div>
  </header>
);

export default Banner;
