import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { api } from '../services/api';

const Home = ({ view = 'home' }) => {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get('q') || '').trim().toLowerCase();

  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [showOffersOnly, setShowOffersOnly] = useState(view === 'offers');

  // FIX: Cargar productos desde la API del backend
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    api.getProductos()
      .then((data) => {
        if (isMounted) setProductos(data);
      })
      .catch((err) => {
        if (isMounted) setError(err.message || 'Error al cargar los productos');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, []);

  // Extraer categorías únicas (usando el objeto categoría del backend)
  const categoryList = ['Todas', ...new Set(productos.map((p) => p.categoria?.nombre || p.categoria))].filter(Boolean);

  const handleScrollToCatalog = () => {
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOffers = () => {
    setSelectedCategory('Todas');
    setShowOffersOnly(true);
    handleScrollToCatalog();
  };

  const handleCatalog = () => {
    setSelectedCategory('Todas');
    setShowOffersOnly(false);
    handleScrollToCatalog();
  };

  // 1. Filtrar por categoría seleccionada
  const filteredByCategory = selectedCategory === 'Todas'
    ? productos
    : productos.filter((prod) => (prod.categoria?.nombre || prod.categoria) === selectedCategory);

  // 2. Filtrar por ofertas y buscador (query)
  const productsToShow = filteredByCategory.filter((prod) => {
    // Validar si tiene oferta real
    const tieneOferta = prod.precioOferta != null && prod.precioOferta > 0 && prod.precioOferta < prod.precio;
    
    if (showOffersOnly && !tieneOferta) return false;

    if (query) {
      const nombre = (prod.nombre || '').toLowerCase();
      const categoria = (prod.categoria?.nombre || prod.categoria || '').toLowerCase();
      const desc = (prod.descripcion || '').toLowerCase();
      if (!nombre.includes(query) && !categoria.includes(query) && !desc.includes(query)) {
        return false;
      }
    }

    return true;
  });

  return (
    <main className="page-shell">
      <section className="hero-banner">
        <div className="container py-5">
          <div className="row align-items-center g-4">
            <div className="col-lg-6">
              <p className="eyebrow">Novedades</p>
              <h1>Descubre los mejores juegos del momento</h1>
              <p className="lead text-muted mt-3">
                Encuentra aventuras épicas, shooters competitivos y clásicos para todas las plataformas.
              </p>
              <div className="d-flex gap-3 flex-wrap mt-4">
                <button type="button" className="btn btn-primary btn-lg" onClick={handleOffers}>Ver ofertas</button>
                <button type="button" className="btn btn-outline-dark btn-lg" onClick={handleCatalog}>Ver catálogo</button>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="hero-card">
                <span className="promo-badge">Oferta del día</span>
                <div className="game-spotlight">
                  <div>
                    <small>Juego destacado</small>
                    <h3>Cyberpunk 2077</h3>
                  </div>
                  <h2>$59.999</h2>
                </div>
                <div className="hero-visual">
                  <div className="mini-console" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-4">
        <div className="d-flex flex-wrap gap-2 justify-content-center mb-4">
          {categoryList.map((categoria) => (
            <button
              type="button"
              key={categoria}
              className={`category-pill ${selectedCategory === categoria ? 'active' : ''}`}
              onClick={() => {
                setSelectedCategory(categoria);
                setShowOffersOnly(false);
                handleScrollToCatalog();
              }}
            >
              {categoria}
            </button>
          ))}
        </div>
      </section>

      <section id="catalogo" className="container pb-5">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h2 className="section-title">
            {query ? `Resultados para: "${query}"` : showOffersOnly ? 'Ofertas destacadas' : view === 'categories' ? 'Explora las categorías' : 'Nuestros videojuegos'}
          </h2>
          {!loading && <span className="text-muted">{productsToShow.length} productos</span>}
        </div>

        {loading ? (
          <div className="text-center py-5">Cargando catálogo...</div>
        ) : error ? (
          <div className="alert alert-danger">{error}</div>
        ) : productsToShow.length === 0 ? (
          <div className="alert alert-info">No se encontraron productos que coincidan con la búsqueda.</div>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-4">
            {productsToShow.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
};

export default Home;