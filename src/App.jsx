import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ListingsPage from './pages/ListingsPage.jsx';
import ListingDetailPage from './pages/ListingDetailPage.jsx';

// Loaded only when someone opens them, so the first page stays fast
const MapPage     = lazy(() => import('./pages/MapPage.jsx'));
const ComparePage = lazy(() => import('./pages/ComparePage.jsx'));

export default function App() {
  return (
    <Suspense fallback={<p style={{ padding: 40, color: '#A6ABB5', fontFamily: 'DM Sans, sans-serif' }}>Loading…</p>}>
      <Routes>
        <Route path="/" element={<ListingsPage />} />
        <Route path="/listings" element={<Navigate to="/" replace />} />
        <Route path="/listing/:listingKey" element={<ListingDetailPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/mapsearch" element={<Navigate to="/map" replace />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
