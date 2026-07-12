import '../styles/picker.css';

function SizePicker({ sizes, value, onChange }) {
  return (
    <div className="picker">
      <p className="picker__label">Ukuran</p>
      <div className="picker__options">
        {sizes.map((size, index) => (
          <button
            key={size.size}
            type="button"
            disabled={size.stock === 0}
            className={`picker__option picker__option--size ${index === value ? 'active' : ''}`}
            onClick={() => onChange(index)}
          >
            {size.size}
          </button>
        ))}
      </div>
    </div>
  );
}

export default SizePicker;
