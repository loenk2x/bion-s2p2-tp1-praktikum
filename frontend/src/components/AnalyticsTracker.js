import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '../analytics';

// Komponen tanpa tampilan. Dipasang di dalam router supaya tiap perpindahan
// halaman tercatat sebagai kunjungan terpisah.
function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    trackPageView(location.pathname + location.search);
  }, [location.pathname, location.search]);

  return null;
}

export default AnalyticsTracker;
