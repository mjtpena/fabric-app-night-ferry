import { Navigate, Route, Routes } from 'react-router-dom';

import { AboutPage } from './pages/AboutPage';
import { HarbourPage } from './pages/HarbourPage';
import { HomePage } from './pages/HomePage';
import { LandingPage } from './pages/LandingPage';
import { LogPage } from './pages/LogPage';
import { ManifestPage } from './pages/ManifestPage';
import { NightBookPage } from './pages/NightBookPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/manifest" element={<ManifestPage />} />
      <Route path="/landing" element={<LandingPage />} />
      <Route path="/log" element={<LogPage />} />
      <Route path="/harbour" element={<HarbourPage />} />
      <Route path="/book" element={<NightBookPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
