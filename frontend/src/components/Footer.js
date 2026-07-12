import '../styles/footer.css';

function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="footer">
      <p>&copy; {year} 919 Nineteen &mdash; sepatu lari untuk performa maksimal.</p>
    </footer>
  );
}

export default Footer;
