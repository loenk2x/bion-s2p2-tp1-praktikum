// Secret khusus tes. Kode produksi menolak jalan tanpa JWT_SECRET, jadi
// nilainya diset di sini alih-alih diulang di tiap berkas tes.
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-919-nineteen';
