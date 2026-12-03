import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Cart3, Whatsapp } from "react-bootstrap-icons";
import { PLACEHOLDER_IMAGE, useCatalog } from "@/data/catalogApi";
import { useCart } from "@/context/CartContext";
import "./ProductDetail.css";

// Carga el producto desde la API y, cuando ya existe, muestra el detalle.
export default function ProductDetail() {
  const { productId } = useParams();
  const { products, loading, error } = useCatalog({ refresh: true });
  const product = products.find((p) => p.id === productId);

  if (loading) {
    return (
      <main className="product-detail">
        <div className="container py-5">
          <p className="detail-hint">Cargando producto...</p>
        </div>
      </main>
    );
  }

  if (!product) {
    if (error && products.length === 0) {
      return (
        <main className="product-detail">
          <div className="container py-5">
            <p className="detail-hint detail-hint--warning">{error}</p>
            <Link to="/catalog" className="detail-breadcrumb__link">
              Volver al catálogo
            </Link>
          </div>
        </main>
      );
    }
    return <Navigate to="/catalog" replace />;
  }

  // key: al cambiar de producto se reinicia todo el estado del detalle
  return <ProductDetailContent key={product.id} product={product} />;
}

function ProductDetailContent({ product }) {
  const { variants } = product;

  // Cada presentación del catálogo es una variante de la BD.
  const [activeRef, setActiveRef] = useState(() => (variants.find((v) => v.stock > 0) ?? variants[0]).referencia);
  const [imageIndex, setImageIndex] = useState(0);
  const [activePack, setActivePack] = useState(product.wholesalePacks[0]);
  const [customQty, setCustomQty] = useState("");
  const { addItem } = useCart();
  const [toast, setToast] = useState(null);

  const activeVariant = variants.find((v) => v.referencia === activeRef) ?? variants[0];
  const activePresentation = activeVariant.presentation;

  // Galería de la variante activa (si no tiene fotos, la del producto)
  const gallery = activeVariant.images.length ? activeVariant.images : [product.image];
  const activeImage = gallery[imageIndex] ?? gallery[0];

  // ---- Disponibilidad según la presentación activa ----
  const currentStock = activeVariant.stock;
  const currentStockInDozens = (currentStock / 12).toFixed(1);

  // Solo se muestran empaques que alcance con el stock de esa presentación
  const availablePacks = product.wholesalePacks.filter((pack) => pack.units <= currentStock);

  // Si el empaque activo ya no existe en la presentación, se usa el primero disponible
  const effectivePack = availablePacks.find((pack) => pack.units === activePack?.units) ?? availablePacks[0] ?? null;

  const handlePresentationChange = (referencia) => {
    setActiveRef(referencia);
    setImageIndex(0);
    setCustomQty("");
  };

  const selectedQty = customQty !== "" ? Number(customQty) : effectivePack?.units;
  const exceedsStock = selectedQty != null && selectedQty > currentStock;
  const isNegative = selectedQty != null && selectedQty < 0;
  const hasQtyError = exceedsStock || isNegative;

  const canAdd = selectedQty != null && Number.isInteger(selectedQty) && selectedQty >= product.minUnits && !exceedsStock;

  const showToast = (text) => {
    setToast(text);
    setTimeout(() => setToast(null), 2500);
  };

  const handleAddToCart = () => {
    if (!canAdd) return;

    const result = addItem({
      referencia: activeVariant.referencia,
      quantity: selectedQty,
    });

    if (result.ok) {
      showToast(`✓ ${product.name} (${activePresentation}) añadido al carrito`);
      setCustomQty("");
    } else if (result.reason === "stock") {
      showToast(
        result.remaining > 0 ? `⚠ Solo puedes agregar ${result.remaining} unidades más de esta presentación` : "⚠ Ya tienes en el carrito todo el stock de esta presentación",
      );
    }
  };

  const whatsappMessage = encodeURIComponent(
    `Hola, me interesa el producto ${product.name} (${activeVariant.referencia})` + ` en presentación ${activePresentation}. ¿Me pueden dar más información?`,
  );

  return (
    <main className="product-detail">
      <div className="container py-4">
        {/* Breadcrumb */}
        <nav className="detail-breadcrumb">
          <Link to="/catalog" className="detail-breadcrumb__link">
            Catálogo
          </Link>
          <span className="detail-breadcrumb__sep">›</span>
          <Link to={`/catalog?category=${encodeURIComponent(product.category)}`} className="detail-breadcrumb__link">
            {product.category}
          </Link>
          <span className="detail-breadcrumb__sep">›</span>
          <span className="detail-breadcrumb__current">{product.type}</span>
        </nav>

        <div className="row g-5">
          {/* Galería */}
          <div className="col-lg-6">
            <div className="detail-gallery">
              <img
                src={activeImage}
                alt={product.name}
                className="detail-gallery__main"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = PLACEHOLDER_IMAGE;
                }}
              />
              {gallery.length > 1 && (
                <div className="detail-gallery__thumbs">
                  {gallery.map((src, index) => (
                    <button key={`${src}-${index}`} className={`detail-thumb ${imageIndex === index ? "is-active" : ""}`} onClick={() => setImageIndex(index)}>
                      <img src={src} alt={`${product.name} vista ${index + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Información */}
          <div className="col-lg-6">
            <div className="detail-info">
              <h1 className="detail-info__name">{product.name}</h1>

              <div className="detail-info__meta">
                <p>
                  <span className="detail-info__label">CATEGORÍA:</span> {product.category}
                </p>
                <span className="detail-info__sku">{activeVariant.referencia}</span>
              </div>

              <p className="detail-info__desc">{product.description}</p>

              {/* Presentaciones */}
              <div className="detail-block">
                <h2 className="detail-block__title">PRESENTACIONES DISPONIBLES:</h2>
                <div className="detail-pills detail-pills--wrap">
                  {variants.map((variant) => (
                    <button
                      key={variant.referencia}
                      className={`detail-pill ${activeRef === variant.referencia ? "is-active" : ""}`}
                      onClick={() => handlePresentationChange(variant.referencia)}
                    >
                      {variant.presentation}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cantidad por empaque (filtrada por stock de la presentación) */}
              <div className="detail-block">
                <h2 className="detail-block__title">CANTIDAD (EMPAQUE MAYORISTA):</h2>
                <div className="detail-pills detail-pills--wrap">
                  {availablePacks.map((pack) => (
                    <button
                      key={pack.units}
                      className={`detail-pill ${effectivePack?.units === pack.units && customQty === "" ? "is-active" : ""}`}
                      onClick={() => {
                        setActivePack(pack);
                        setCustomQty("");
                      }}
                    >
                      {pack.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cantidad personalizada */}
              <div className="detail-block">
                <h2 className="detail-block__title">CANTIDAD PERSONALIZADA (OPCIONAL):</h2>
                <input
                  type="number"
                  min={product.minUnits}
                  className={`detail-qty-input ${hasQtyError ? "is-invalid" : ""}`}
                  placeholder="Ej: 30"
                  value={customQty}
                  onChange={(e) => {
                    setCustomQty(e.target.value);
                    if (e.target.value !== "") setActivePack(null);
                  }}
                />
                <p className={`detail-hint ${hasQtyError ? "detail-hint--warning" : ""}`}>
                  {isNegative
                    ? "La cantidad no puede ser negativa."
                    : exceedsStock
                      ? `Supera el stock de la presentación ${activePresentation}: solo hay ${currentStock} unidades.`
                      : `Mínimo ${product.minUnits} unidades (1 docena). Disponible: ${currentStock} unidades.`}
                </p>
              </div>

              {/* Disponibilidad: cambia según la presentación activa */}
              <p className="detail-stock">
                Disponibilidad Actual ({activePresentation}):{" "}
                <span className={`detail-stock__badge ${exceedsStock || currentStock === 0 ? "detail-stock__badge--warning" : ""}`}>
                  {currentStock} unidades ({currentStockInDozens} Doc.)
                </span>
              </p>

              {/* Botones */}
              <div className="detail-actions">
                <button className="detail-actions__cart" onClick={handleAddToCart} disabled={!canAdd}>
                  <Cart3 className="me-2" />
                  Añadir al Carrito
                </button>
                <a className="detail-actions__whatsapp" href={`https://wa.me/573000000000?text=${whatsappMessage}`} target="_blank" rel="noreferrer">
                  <Whatsapp className="me-2" />
                  Consultar Precio por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && <div className="cart-toast">{toast}</div>}
    </main>
  );
}