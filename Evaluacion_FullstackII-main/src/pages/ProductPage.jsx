import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';

const ProductPage = () => {
  const { productId } = useParams();
  const { addToCart } = useCart();
  
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // FIX: Cargar el producto desde el backend usando el ID de la URL
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError('');
    
    api.getProducto(productId)
      .then((data) => {
        if (isMounted) setProduct(data);
      })
      .catch((err) => {
        if (isMounted) setError(err.message || 'Producto no encontrado');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
      
    return () => { isMounted = false; };
  }, [productId]);

  if (loading) {
    return <main className="container py-5 text-center">Cargando producto...</main>;
  }

  if (error || !product) {
    return (
      <main className="container py-5">
        <h1>{error || 'Producto no encontrado'}</h1>
        <Link to="/" className="btn btn-primary mt-3">Volver al catálogo</Link>
      </main>
    );
  }

  // FIX: Lógica adaptada al backend
  const tieneOferta = product.precioOferta != null && product.precioOferta > 0 && product.precioOferta < product.precio;
  const precioMostrar = tieneOferta ? product.precioOferta : product.precio;
  const esGratis = precioMostrar === 0;
  const agotado = (product.stock ?? 0) <= 0;
  
  // Formateador de moneda chilena
  const formatPrice = (valor) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor);
  };

  return (
    <main className="container py-5">
      <Link to="/" className="text-decoration-none">← Volver a la tienda</Link>
      <div className="row g-5 mt-2 align-items-center">
        <div className="col-md-6">
          <img 
            className="w-100 rounded-4 shadow-sm" 
            src={product.imagenUrl || 'https://via.placeholder.com/600x400'} 
            alt={product.nombre} 
          />
        </div>
        <div className="col-md-6">
          <p className="eyebrow">{product.categoria?.nombre || 'General'}</p>
          <h1 className="mt-2">{product.nombre}</h1>
          <p className="lead text-muted">{product.descripcion}</p>
          
          {tieneOferta ? (
            <p>
              <del className="text-muted fs-5">{formatPrice(product.precio)}</del>
            </p>
          ) : (
            <br />
          )}
          
          <p className="fs-2 fw-bold text-warning">
            {esGratis ? 'GRATIS' : formatPrice(precioMostrar)}
          </p>
          
          <p>{agotado ? 'Sin stock' : `${product.stock} unidades disponibles`}</p>
          
          <button 
            type="button" 
            className="btn btn-dark btn-lg" 
            disabled={agotado} 
            onClick={() => addToCart(product)}
          >
            {agotado ? 'Agotado' : 'Añadir al carrito'}
          </button>
        </div>
      </div>
    </main>
  );
};

export default ProductPage;