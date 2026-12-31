import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ListingsPage from './pages/ListingsPage.jsx';
import ListingDetailPage from './pages/ListingDetailPage.jsx';

// Loaded only when someone opens them, so the first page stays fast
const MapPage     = lazy(() => import('./pages/MapPage.jsx'));
const SharedPage  = lazy(() => import('./pages/SharedPage.jsx'));
const FindsPage   = lazy(() => import('./pages/FindsPage.jsx'));
const FindPage    = lazy(() => import('./pages/FindPage.jsx'));
const ComparePage = lazy(() => import('./pages/ComparePage.jsx'));

export default function App() {
  return (
    <Suspense fallback={<p style={{ padding: 40, color: 'var(--text-2)', fontFamily: 'var(--sans)' }}>Loading…</p>}>
      <Routes>
        <Route path="/" element={<ListingsPage />} />
        <Route path="/listings" element={<Navigate to="/" replace />} />
        <Route path="/listing/:listingKey" element={<ListingDetailPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/mapsearch" element={<Navigate to="/map" replace />} />
        <Route path="/h/:code" element={<SharedPage />} />
        <Route path="/finds" element={<FindsPage />} />
        <Route path="/finds/:slug" element={<FindPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
