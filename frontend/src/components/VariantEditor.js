import '../styles/admin.css';

const emptySize = () => ({ size: '', stock: 0, sku: '', priceOverride: '' });
const emptyColor = () => ({ name: '', imagesText: '', sizes: [emptySize()] });

function VariantEditor({ colors, onChange }) {
  function updateColor(index, patch) {
    onChange(colors.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  }

  function addColor() {
    onChange([...colors, emptyColor()]);
  }

  function removeColor(index) {
    onChange(colors.filter((_, i) => i !== index));
  }

  function updateSize(colorIndex, sizeIndex, patch) {
    const color = colors[colorIndex];
    updateColor(colorIndex, {
      sizes: color.sizes.map((s, i) => (i === sizeIndex ? { ...s, ...patch } : s)),
    });
  }

  function addSize(colorIndex) {
    const color = colors[colorIndex];
    updateColor(colorIndex, { sizes: [...color.sizes, emptySize()] });
  }

  function removeSize(colorIndex, sizeIndex) {
    const color = colors[colorIndex];
    updateColor(colorIndex, { sizes: color.sizes.filter((_, i) => i !== sizeIndex) });
  }

  return (
    <div className="variant-editor">
      <p className="picker__label">Warna &amp; Ukuran</p>
      {colors.map((color, colorIndex) => (
        <div key={colorIndex} className="variant-editor__color">
          <div className="variant-editor__color-header">
            <input
              type="text"
              placeholder="Nama warna (mis. Hitam / Putih)"
              value={color.name}
              onChange={(e) => updateColor(colorIndex, { name: e.target.value })}
            />
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => removeColor(colorIndex)}
            >
              Hapus Warna
            </button>
          </div>
          <input
            type="text"
            placeholder="Path gambar, pisahkan dengan koma"
            value={color.imagesText}
            onChange={(e) => updateColor(colorIndex, { imagesText: e.target.value })}
          />

          <table className="variant-editor__sizes">
            <thead>
              <tr>
                <th>Ukuran</th>
                <th>Stok</th>
                <th>SKU</th>
                <th>Harga Override</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {color.sizes.map((size, sizeIndex) => (
                <tr key={sizeIndex}>
                  <td>
                    <input
                      type="text"
                      placeholder="Ukuran"
                      value={size.size}
                      onChange={(e) => updateSize(colorIndex, sizeIndex, { size: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      placeholder="Stok"
                      value={size.stock}
                      onChange={(e) =>
                        updateSize(colorIndex, sizeIndex, { stock: Number(e.target.value) })
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      placeholder="SKU"
                      value={size.sku}
                      onChange={(e) => updateSize(colorIndex, sizeIndex, { sku: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      placeholder="Opsional"
                      value={size.priceOverride}
                      onChange={(e) =>
                        updateSize(colorIndex, sizeIndex, { priceOverride: e.target.value })
                      }
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => removeSize(colorIndex, sizeIndex)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="btn btn-secondary" onClick={() => addSize(colorIndex)}>
            + Tambah Ukuran
          </button>
        </div>
      ))}
      <button type="button" className="btn btn-secondary" onClick={addColor}>
        + Tambah Warna
      </button>
    </div>
  );
}

export default VariantEditor;
