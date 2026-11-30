import { fireEvent, render, screen } from '@testing-library/react';
import { CartProvider, useCart } from '../context/CartContext';

const producto = { id: 1, nombre: 'Juego', precio: 1000, precioOferta: null, stock: 3, imagenUrl: 'x.jpg' };

const Harness = ({ product = producto }) => {
  const { cart, addToCart, removeFromCart, updateQuantity, clearCart } = useCart();
  return (
    <div>
      <span data-testid="qty">{cart.reduce((acc, i) => acc + i.quantity, 0)}</span>
      <span data-testid="lines">{cart.length}</span>
      <button type="button" onClick={() => addToCart(product)}>add</button>
      <button type="button" onClick={() => updateQuantity(product.id, 99)}>max</button>
      <button type="button" onClick={() => updateQuantity(product.id, 0)}>zero</button>
      <button type="button" onClick={() => removeFromCart(product.id)}>remove</button>
      <button type="button" onClick={clearCart}>clear</button>
    </div>
  );
};

const renderCart = (product) => render(<CartProvider><Harness product={product} /></CartProvider>);
const click = (name) => fireEvent.click(screen.getByRole('button', { name }));
const qty = () => screen.getByTestId('qty').textContent;
const lines = () => screen.getByTestId('lines').textContent;

describe('CartContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('agrega un producto nuevo con cantidad 1', () => {
    renderCart();
    click('add');
    expect(qty()).toBe('1');
    expect(lines()).toBe('1');
  });

  it('incrementa la cantidad si el producto ya esta en el carrito', () => {
    renderCart();
    click('add');
    click('add');
    expect(qty()).toBe('2');
    expect(lines()).toBe('1');
  });

  it('no permite superar el stock al agregar', () => {
    renderCart();
    ['add', 'add', 'add', 'add', 'add'].forEach(click);
    expect(qty()).toBe('3');
  });

  it('no agrega productos sin stock', () => {
    renderCart({ ...producto, stock: 0 });
    click('add');
    expect(lines()).toBe('0');
  });

  it('updateQuantity limita la cantidad al stock', () => {
    renderCart();
    click('add');
    click('max');
    expect(qty()).toBe('3');
  });

  it('updateQuantity a 0 elimina la linea', () => {
    renderCart();
    click('add');
    click('zero');
    expect(lines()).toBe('0');
  });

  it('removeFromCart y clearCart vacian el carrito', () => {
    renderCart();
    click('add');
    click('remove');
    expect(lines()).toBe('0');
    click('add');
    click('clear');
    expect(lines()).toBe('0');
  });

  it('persiste el carrito en localStorage', () => {
    renderCart();
    click('add');
    const saved = JSON.parse(localStorage.getItem('cart'));
    expect(saved.length).toBe(1);
    expect(saved[0].quantity).toBe(1);
  });

  it('carga el carrito guardado al iniciar', () => {
    localStorage.setItem('cart', JSON.stringify([{ ...producto, quantity: 2 }]));
    renderCart();
    expect(qty()).toBe('2');
  });

  it('ignora un carrito corrupto en localStorage', () => {
    localStorage.setItem('cart', '{no-es-json');
    renderCart();
    expect(lines()).toBe('0');
  });

  it('useCart lanza error fuera de CartProvider', () => {
    spyOn(console, 'error');
    expect(() => render(<Harness />)).toThrowError(/CartProvider/);
  });
});
