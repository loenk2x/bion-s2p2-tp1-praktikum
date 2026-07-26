import ReactGA from 'react-ga4';
import LogRocket from 'logrocket';
import { initAnalytics, trackPageView, identifyUser, isAnalyticsEnabled } from './index';

jest.mock('react-ga4');
jest.mock('logrocket');

// Tes berjalan tanpa REACT_APP_GA_MEASUREMENT_ID dan REACT_APP_LOGROCKET_APP_ID,
// jadi seluruh modul harus diam sepenuhnya.
test('tidak menginisialisasi apa pun tanpa variabel lingkungan', () => {
  initAnalytics();
  expect(ReactGA.initialize).not.toHaveBeenCalled();
  expect(LogRocket.init).not.toHaveBeenCalled();
  expect(isAnalyticsEnabled()).toEqual({ googleAnalytics: false, logRocket: false });
});

test('trackPageView tidak mengirim apa pun saat analytics mati', () => {
  trackPageView('/produk');
  expect(ReactGA.send).not.toHaveBeenCalled();
});

test('identifyUser tidak mengirim apa pun saat analytics mati', () => {
  identifyUser('abc123');
  expect(LogRocket.identify).not.toHaveBeenCalled();
  expect(ReactGA.set).not.toHaveBeenCalled();
});
