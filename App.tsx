import React, { useEffect } from 'react';
import { HashRouter, Routes, Route, useLocation } from 'react-router-dom';
import AlbumsPage from './pages/AlbumsPage';
import AlbumPage from './pages/AlbumPage';
import CompositionPage from './pages/CompositionPage';

const HautDePage: React.FC = () => {
  const { pathname } = useLocation();
  // Avec des accolades : Chrome 158 renvoie une promesse, que React prendrait pour la fonction de nettoyage.
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

// L'étagère des partitions, en lecture seule. Les adresses passent par le # : le site n'a que des fichiers à servir.
const App: React.FC = () => (
  <HashRouter>
    <HautDePage />
    <Routes>
      <Route path="/" element={<AlbumsPage />} />
      <Route path="/album/:album" element={<AlbumPage />} />
      <Route path="/piece/:slug" element={<CompositionPage />} />
      <Route path="*" element={<AlbumsPage />} />
    </Routes>
  </HashRouter>
);

export default App;
