import { useMemo, useState } from 'react'
import { Search } from 'react-bootstrap-icons'
import { useSearchParams } from 'react-router-dom'
import { FILTER_ALL, useCatalog } from '@/data/catalogApi'
import ProductCard from './ProductCard'
import './Catalog.css'

export default function Catalog() {
  const { products, loading, error } = useCatalog({ refresh: true })
  const [search, setSearch] = useState('')
  const [activeType, setActiveType] = useState(FILTER_ALL)
  const [searchParams] = useSearchParams()
  const [activeCategory, setActiveCategory] = useState(
    searchParams.get('category') || FILTER_ALL,
  )

  // Los filtros salen de los productos que realmente hay en la BD
  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b)),
    [products],
  )
  const productTypes = useMemo(
    () => [...new Set(products.map((p) => p.type))].sort((a, b) => a.localeCompare(b)),
    [products],
  )

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch = query === '' || product.name.toLowerCase().includes(query)
      const matchesCategory = activeCategory === FILTER_ALL || product.category === activeCategory
      const matchesType = activeType === FILTER_ALL || product.type === activeType

      return matchesSearch && matchesCategory && matchesType
    })
  }, [products, search, activeCategory, activeType])

  const clearFilters = () => {
    setSearch('')
    setActiveCategory(FILTER_ALL)
    setActiveType(FILTER_ALL)
  }

  let grid
  if (loading) {
    grid = (
      <div className="catalog-empty">
        <p>Cargando catálogo...</p>
      </div>
    )
  } else if (error && products.length === 0) {
    grid = (
      <div className="catalog-empty">
        <p>{error}</p>
      </div>
    )
  } else if (filteredProducts.length > 0) {
    grid = (
      <div className="row g-4">
        {filteredProducts.map((product) => (
          <div className="col-md-6 col-xl-4" key={product.id}>
            <ProductCard product={product} />
          </div>
        ))}
      </div>
    )
  } else {
    grid = (
      <div className="catalog-empty">
        <p>No se encontraron productos con los filtros seleccionados.</p>
        <button className="catalog-empty__btn" onClick={clearFilters}>
          Limpiar filtros
        </button>
      </div>
    )
  }

  return (
    <main className="catalog-page">
      <div className="container py-4">
        {/* Barra superior: buscador + contador */}
        <div className="catalog-toolbar">
          <div className="catalog-search">
            <Search className="catalog-search__icon" />
            <input
              type="text"
              className="catalog-search__input"
              placeholder="Buscar productos por nombre..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <p className="catalog-counter">
            Mostrando {filteredProducts.length} de {products.length} productos
          </p>
        </div>

        <div className="row g-4">
          {/* Sidebar de filtros */}
          <aside className="col-lg-3">
            <div className="filter-card">
              <h2 className="filter-card__title">Categorías</h2>
              <ul className="filter-list">
                <li>
                  <button
                    className={`filter-pill ${activeCategory === FILTER_ALL ? 'is-active' : ''}`}
                    onClick={() => setActiveCategory(FILTER_ALL)}
                  >
                    Todos
                  </button>
                </li>
                {categories.map((category) => (
                  <li key={category}>
                    <button
                      className={`filter-pill ${activeCategory === category ? 'is-active' : ''}`}
                      onClick={() => setActiveCategory(category)}
                    >
                      {category}
                    </button>
                  </li>
                ))}
              </ul>

              <h2 className="filter-card__title filter-card__title--spaced">Tipo de Producto</h2>
              <ul className="filter-list">
                <li>
                  <button
                    className={`filter-pill ${activeType === FILTER_ALL ? 'is-active' : ''}`}
                    onClick={() => setActiveType(FILTER_ALL)}
                  >
                    Todos
                  </button>
                </li>
                {productTypes.map((type) => (
                  <li key={type}>
                    <button
                      className={`filter-pill ${activeType === type ? 'is-active' : ''}`}
                      onClick={() => setActiveType(type)}
                    >
                      {type}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Grid de productos */}
          <section className="col-lg-9">{grid}</section>
        </div>
      </div>
    </main>
  )
}