import { Link } from 'react-router-dom';
import '../styles/category-shortcuts.css';

function CategoryShortcuts({ categories }) {
  if (!categories || categories.length === 0) return null;

  return (
    <div className="category-shortcuts">
      {categories.map((category) => (
        <Link
          key={category}
          to={`/produk?category=${encodeURIComponent(category)}`}
          className="category-shortcuts__item"
        >
          {category}
        </Link>
      ))}
    </div>
  );
}

export default CategoryShortcuts;
