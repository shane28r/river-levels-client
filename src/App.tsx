import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import Banner from './components/banner/Banner';
import LoadingSpinner from './components/common/LoadingSpinner';
import ErrorBoundary from './components/error-boundary/ErrorBoundary';
import AboutPage from './pages/about/AboutPage';
import HomePage from './pages/home/HomePage';
import StationPage from './pages/station/StationPage';
import './App.css';

// The map libraries are large, so they load only when the map is opened.
const MapPage = lazy(() => import('./pages/map/MapPage'));

const App = () => (
  <BrowserRouter>
    <ErrorBoundary
      fallback={
        <div className="app-error">
          <h1>Something went wrong</h1>
          <p>Please refresh the page to try again.</p>
        </div>
      }
    >
      <div className="river-levels-app">
        <Banner title="River Level Analysis" />
        <div className="page">
          <main className="main-content">
            <Suspense fallback={<LoadingSpinner />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/station" element={<StationPage />} />
                <Route path="/about" element={<AboutPage />} />
              </Routes>
            </Suspense>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  </BrowserRouter>
);

export default App;
