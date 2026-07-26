import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AnalyticsTracker from './components/AnalyticsTracker';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import Beranda from './pages/Beranda';
import DaftarProduk from './pages/DaftarProduk';
import DetailProduk from './pages/DetailProduk';
import Admin from './pages/Admin';
import Login from './pages/Login';
import Register from './pages/Register';
import Akun from './pages/Akun';
import './styles/reset.css';
import './styles/layout.css';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AnalyticsTracker />
        <div className="app-shell">
          <Navbar />
          <main className="app-main">
            <Routes>
              <Route path="/" element={<Beranda />} />
              <Route path="/produk" element={<DaftarProduk />} />
              <Route path="/produk/:slug" element={<DetailProduk />} />
              <Route path="/masuk" element={<Login />} />
              <Route path="/daftar" element={<Register />} />
              <Route
                path="/akun"
                element={
                  <ProtectedRoute>
                    <Akun />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireRole="admin">
                    <Admin />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
          <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
