import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { api } from '../services/api';

const formatPrice = (valor) =>
  new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' }).format(valor);

const getUnitPrice = (item) => {
  const tieneOferta = item.precioOferta != null && item.precioOferta > 0 && item.precioOferta < item.precio;
  return tieneOferta ? item.precioOferta : item.precio;
};

const CheckoutPage = () => {
  const { user } = useAuth();
  const { cart, clearCart } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const total = cart.reduce((sum, item) => sum + getUnitPrice(item) * item.quantity, 0);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const direccion = String(formData.get('address')).trim();
    const items = cart.map((item) => ({
      productoId: item.id,
      cantidad: item.quantity,
    }));

    try {
      const orden = await api.crearOrden(direccion, items);
      clearCart();
      navigate('/compra/ok', { state: { orden } });
    } catch (err) {
      setError(err.message || 'No se pudo procesar el pedido');
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <main className="container py-5">
        <div className="summary-box text-center">
          <h1>Tu carrito está vacío</h1>
          <Link to="/" className="btn btn-primary mt-3">Volver a la tienda</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container py-5">
      <h1 className="mb-4">Finalizar compra</h1>
      <div className="row g-4">
        <section className="col-lg-7">
          <form className="summary-box" onSubmit={handleSubmit}>
            <h2 className="h4 mb-3">Datos de entrega</h2>
            <div className="mb-3">
              <label className="form-label">Cliente</label>
              <input
                className="form-control"
                value={user ? `${user.nombre} ${user.apellidos} (${user.correo})` : ''}
                disabled
              />
            </div>
            <label htmlFor="checkout-address" className="form-label">Dirección de despacho</label>
            <input
              id="checkout-address"
              name="address"
              className="form-control mb-4"
              autoComplete="street-address"
              maxLength={300}
              required
            />
            {error && <div className="alert alert-danger" role="alert">{error}</div>}
            <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
              {submitting ? 'Procesando pedido...' : 'Confirmar compra'}
            </button>
          </form>
        </section>
        <aside className="col-lg-5">
          <div className="summary-box">
            <h2 className="h4">Resumen</h2>
            {cart.map((item) => (
              <p key={item.id} className="d-flex justify-content-between">
                <span>{item.nombre} × {item.quantity}</span>
                <strong>{formatPrice(getUnitPrice(item) * item.quantity)}</strong>
              </p>
            ))}
            <hr />
            <p className="d-flex justify-content-between fs-5">
              <strong>Total</strong>
              <strong>{formatPrice(total)}</strong>
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default CheckoutPage;