import '../styles/picker.css';

function ColorPicker({ colors, value, onChange }) {
  return (
    <div className="picker">
      <p className="picker__label">Warna</p>
      <div className="picker__options">
        {colors.map((color, index) => (
          <button
            key={color.name}
            type="button"
            className={`picker__option ${index === value ? 'active' : ''}`}
            onClick={() => onChange(index)}
          >
            {color.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export default ColorPicker;
