import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();

  // 1. Lógica para determinar si hay oferta
  const tieneOferta = product.precioOferta != null && product.precioOferta > 0 && product.precioOferta < product.precio;
  const precioMostrar = tieneOferta ? product.precioOferta : product.precio;
  const esGratis = precioMostrar === 0;
  const agotado = (product.stock ?? 0) <= 0;

  // 2. Formatear precio (opcional, para que se vea como $5.999)
  const formatPrice = (valor) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor);
  };

  return (
    <div className="col">
      <div className="card h-100 shadow-sm">
        <img 
          src={product.imagenUrl || product.imagen || 'https://via.placeholder.com/400x300'} 
          className="card-img-top" 
          alt={product.nombre} 
          loading="lazy"
        />
        <div className="card-body d-flex flex-column">
          <h5 className="card-title">
            <Link className="text-dark text-decoration-none" to={`/productos/${product.id}`}>
              {product.nombre}
            </Link>
          </h5>
          <p className="text-muted small mb-2">
            {product.categoria?.nombre || product.categoria || 'General'}
          </p>
          
          <div className="mt-auto">
            {/* Mostrar precio tachado solo si HAY oferta real */}
            {tieneOferta && (
              <span className="text-decoration-line-through text-muted d-block" style={{ fontSize: '0.9rem' }}>
                {formatPrice(product.precio)}
              </span>
            )}
            
            <span className="fw-bolder fs-4 d-block mb-3" style={{ color: '#ff9900' }}>
              {esGratis ? 'GRATIS' : formatPrice(precioMostrar)}
            </span>
            
            <button
              className="btn btn-dark w-100"
              onClick={() => addToCart(product)}
              disabled={agotado}
            >
              {agotado ? 'Agotado' : 'Añadir al carrito'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;