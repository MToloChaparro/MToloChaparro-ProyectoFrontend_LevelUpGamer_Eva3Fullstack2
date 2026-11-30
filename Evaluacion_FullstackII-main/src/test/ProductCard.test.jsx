import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { CartProvider, useCart } from '../context/CartContext';

const mockProduct = {
  id: 1,
  nombre: 'Juego de Prueba',
  categoria: { id: 2, nombre: 'Aventura' },
  precio: 10000,
  precioOferta: 5999,
  stock: 10,
  imagenUrl: 'test.jpg',
};

const CartCountProbe = () => {
  const { cart } = useCart();
  const totalQty = cart.reduce((acc, item) => acc + item.quantity, 0);
  return <span data-testid="cart-qty">{totalQty}</span>;
};

describe('Pruebas en ProductCard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  const renderProduct = (product = mockProduct) => render(
    <MemoryRouter>
      <CartProvider>
        <CartCountProbe />
        <ProductCard product={product} />
      </CartProvider>
    </MemoryRouter>
  );

  it('Debe renderizar el nombre, categoria y precios del producto', () => {
    renderProduct();
    expect(screen.getByText('Juego de Prueba')).toBeTruthy();
    expect(screen.getByText('Aventura')).toBeTruthy();
    expect(screen.getByText(/10\.000/)).toBeTruthy();
    expect(screen.getByText(/5\.999/)).toBeTruthy();
  });

  it('Debe mostrar "GRATIS" si el precio es 0', () => {
    renderProduct({ ...mockProduct, precio: 0, precioOferta: null });
    expect(screen.getByText('GRATIS')).toBeTruthy();
  });

  it('Debe mostrar el boton "Agotado" y deshabilitarlo si el stock es 0', () => {
    renderProduct({ ...mockProduct, stock: 0 });
    const button = screen.getByRole('button', { name: /Agotado/i });
    expect(button.disabled).toBe(true);
  });

  it('Debe mostrar el boton "Añadir al carrito" habilitado si hay stock', () => {
    renderProduct();
    const button = screen.getByRole('button', { name: /Añadir/i });
    expect(button.disabled).toBe(false);
  });

  it('Debe anadir el producto al carrito al hacer clic', () => {
    renderProduct();
    fireEvent.click(screen.getByRole('button', { name: /Añadir/i }));
    expect(screen.getByTestId('cart-qty').textContent).toBe('1');
  });
});
