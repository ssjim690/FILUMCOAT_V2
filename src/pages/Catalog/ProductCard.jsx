import { Link } from 'react-router-dom'
import './ProductCard.css'

export default function ProductCard({ product }) {
  return (
    <article className="product-card">
      <Link to={`/catalog/${product.id}`} className="product-card__media">
        <img
          src={product.image}
          alt={product.name}
          className="product-card__img"
        />
      </Link>

      <div className="product-card__body">
        <span className="product-card__tag">{product.type}</span>
        <h3 className="product-card__name">{product.name}</h3>
        <p className="product-card__desc">{product.shortDescription}</p>

        <Link to={`/catalog/${product.id}`} className="product-card__btn">
          Ver Producto
        </Link>
      </div>
    </article>
  )
}