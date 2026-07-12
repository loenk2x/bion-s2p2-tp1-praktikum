import axios from 'axios';

// Derive the API host from whatever host the page was loaded from, so this
// works whether accessed via localhost, a LAN IP, or a Tailscale IP - not
// just the machine running Docker. REACT_APP_API_URL still overrides this
// when set at build time.
const defaultBaseURL = `${window.location.protocol}//${window.location.hostname}:5000/api`;

const client = axios.create({
  baseURL: process.env.REACT_APP_API_URL || defaultBaseURL,
});

export default client;
