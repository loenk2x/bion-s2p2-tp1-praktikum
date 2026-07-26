import ReactGA from 'react-ga4';
import LogRocket from 'logrocket';

// Tanpa variabel lingkungan, semua fungsi di berkas ini tidak melakukan
// apa-apa. Efeknya: development lokal dan `npm test` tidak pernah mengirim
// data ke Google Analytics maupun LogRocket.
const GA_MEASUREMENT_ID = process.env.REACT_APP_GA_MEASUREMENT_ID;
const LOGROCKET_APP_ID = process.env.REACT_APP_LOGROCKET_APP_ID;

let gaReady = false;
let logRocketReady = false;

export function initAnalytics() {
  if (GA_MEASUREMENT_ID && !gaReady) {
    ReactGA.initialize(GA_MEASUREMENT_ID);
    gaReady = true;
  }

  if (LOGROCKET_APP_ID && !logRocketReady) {
    LogRocket.init(LOGROCKET_APP_ID, {
      dom: {
        // Diset eksplisit, bukan mengandalkan default: halaman Masuk dan
        // Daftar berisi password dan LogRocket merekam ketikan.
        inputSanitizer: true,
        textSanitizer: false,
      },
      network: {
        // Jangan sampai JWT ikut terekam di header request.
        requestSanitizer: (request) => {
          if (request.headers && request.headers.Authorization) {
            request.headers.Authorization = '[dibuang]';
          }
          return request;
        },
        responseSanitizer: (response) => {
          if (response.body && typeof response.body === 'object' && response.body.token) {
            return { ...response, body: { ...response.body, token: '[dibuang]' } };
          }
          return response;
        },
      },
    });
    logRocketReady = true;
  }
}

// Aplikasi satu halaman hanya memuat satu halaman nyata, jadi tanpa panggilan
// ini Google Analytics cuma mencatat satu kunjungan per sesi.
export function trackPageView(path) {
  if (!gaReady) return;
  ReactGA.send({ hitType: 'pageview', page: path });
}

// Hanya id akun yang dikirim - tidak ada nama atau email.
export function identifyUser(accountId) {
  if (!accountId) return;
  if (gaReady) ReactGA.set({ userId: accountId });
  if (logRocketReady) LogRocket.identify(accountId);
}

export function resetIdentity() {
  if (gaReady) ReactGA.set({ userId: undefined });
}

export function isAnalyticsEnabled() {
  return { googleAnalytics: gaReady, logRocket: logRocketReady };
}
