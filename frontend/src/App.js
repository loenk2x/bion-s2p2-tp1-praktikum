import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Beranda from './pages/Beranda';
import DaftarProduk from './pages/DaftarProduk';
import DetailProduk from './pages/DetailProduk';
import Admin from './pages/Admin';
import './styles/reset.css';
import './styles/layout.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Navbar />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Beranda />} />
            <Route path="/produk" element={<DaftarProduk />} />
            <Route path="/produk/:slug" element={<DetailProduk />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
