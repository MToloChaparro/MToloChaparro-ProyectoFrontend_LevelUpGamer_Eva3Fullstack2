import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';

const ProductPage = () => {
  const { productId } = useParams();
  const { addToCart } = useCart();
  
  const [productResult, setProductResult] = useState({ productId: null, product: null, error: '' });
  const [selectedImage, setSelectedImage] = useState({ productId: null, index: 0 });

  useEffect(() => {
    let isMounted = true;
    api.getProducto(productId)
      .then((data) => {
        if (isMounted) setProductResult({ productId, product: data, error: '' });
      })
      .catch((err) => {
        if (isMounted) setProductResult({
          productId,
          product: null,
          error: err.message || 'Producto no encontrado',
        });
      });
      
    return () => { isMounted = false; };
  }, [productId]);

  const loading = productResult.productId !== productId;
  const product = loading ? null : productResult.product;
  const error = loading ? '' : productResult.error;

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

  const tieneOferta = product.precioOferta != null && product.precioOferta > 0 && product.precioOferta < product.precio;
  const precioMostrar = tieneOferta ? product.precioOferta : product.precio;
  const esGratis = precioMostrar === 0;
  const agotado = (product.stock ?? 0) <= 0;
  const images = Array.isArray(product.imagenes) && product.imagenes.length
    ? product.imagenes
    : product.imagenUrl ? [product.imagenUrl] : ['https://via.placeholder.com/600x400'];
  const selectedImageIndex = selectedImage.productId === productId ? selectedImage.index : 0;
  const activeImageIndex = Math.min(selectedImageIndex, images.length - 1);
  const changeImage = (direction) => {
    setSelectedImage({
      productId,
      index: (activeImageIndex + direction + images.length) % images.length,
    });
  };
  
  // Formateador de moneda chilena
  const formatPrice = (valor) => {
    return new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor);
  };

  return (
    <main className="container py-5">
      <Link to="/" className="text-decoration-none">← Volver a la tienda</Link>
      <div className="row g-5 mt-2 align-items-center">
        <div className="col-md-6">
          <div className="product-gallery-stage" aria-label={`Imágenes de ${product.nombre}`} aria-roledescription="carrusel">
            <img
              className="product-gallery-main w-100 rounded-4 shadow-sm"
              src={images[activeImageIndex]}
              alt={`${product.nombre} - imagen ${activeImageIndex + 1}`}
            />
            {images.length > 1 && (
              <>
                <button
                  className="product-gallery-arrow product-gallery-arrow--previous"
                  type="button"
                  aria-label="Imagen anterior"
                  onClick={() => changeImage(-1)}
                >
                  <span aria-hidden="true">‹</span>
                </button>
                <button
                  className="product-gallery-arrow product-gallery-arrow--next"
                  type="button"
                  aria-label="Imagen siguiente"
                  onClick={() => changeImage(1)}
                >
                  <span aria-hidden="true">›</span>
                </button>
                <span className="product-gallery-counter" aria-live="polite">
                  {activeImageIndex + 1} / {images.length}
                </span>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="d-flex flex-wrap gap-2 mt-3" aria-label="Galería de imágenes del producto">
              {images.map((image, index) => (
                <button
                  key={`${index}-${image.slice(0, 24)}`}
                  className={`product-gallery-thumb ${index === activeImageIndex ? 'active' : ''}`}
                  type="button"
                  aria-label={`Ver imagen ${index + 1} de ${product.nombre}`}
                  aria-pressed={index === activeImageIndex}
                  onClick={() => setSelectedImage({ productId, index })}
                >
                  <img src={image} alt="" />
                </button>
              ))}
            </div>
          )}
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