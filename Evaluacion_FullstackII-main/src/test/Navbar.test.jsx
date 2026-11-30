import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { api, tokenStore } from '../services/api';

const LocationProbe = () => {
  const loc = useLocation();
  return <p data-testid="ruta">{loc.pathname}{loc.search}</p>;
};

const renderNavbar = (usuario) => {
  if (usuario) {
    tokenStore.set('tok', 'ref');
    spyOn(api, 'me').and.resolveTo(usuario);
  }
  return render(
    <MemoryRouter>
      <AuthProvider>
        <CartProvider>
          <Navbar />
          <LocationProbe />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('Navbar', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('visitante: ve iniciar sesion y crear cuenta, sin administracion', () => {
    renderNavbar();
    expect(screen.getAllByRole('link', { name: /Iniciar sesi/i }).length).toBeGreaterThan(0);
    expect(screen.getByRole('link', { name: /Crear cuenta/i })).toBeTruthy();
    expect(screen.queryByRole('link', { name: /Administraci/i })).toBeNull();
  });

  it('cliente: ve su nombre y NO ve administracion', async () => {
    renderNavbar({ id: 1, nombre: 'Ana', rol: 'CLIENTE' });
    await screen.findByRole('button', { name: 'Ana' });
    expect(screen.queryByRole('link', { name: /Administraci/i })).toBeNull();
  });

  it('administrador: ve el enlace de administracion', async () => {
    renderNavbar({ id: 1, nombre: 'Admin', rol: 'ADMINISTRADOR' });
    await screen.findByRole('button', { name: 'Admin' });
    expect(screen.getAllByRole('link', { name: /Administraci/i }).length).toBeGreaterThan(0);
  });

  it('vendedor: tambien ve el enlace de administracion', async () => {
    renderNavbar({ id: 2, nombre: 'Vende', rol: 'VENDEDOR' });
    await screen.findByRole('button', { name: 'Vende' });
    expect(screen.getAllByRole('link', { name: /Administraci/i }).length).toBeGreaterThan(0);
  });

  it('muestra la cantidad total de articulos del carrito', () => {
    localStorage.setItem('cart', JSON.stringify([
      { id: 1, nombre: 'A', precio: 100, stock: 9, quantity: 2 },
      { id: 2, nombre: 'B', precio: 100, stock: 9, quantity: 1 },
    ]));
    renderNavbar();
    expect(screen.getByText('3')).toBeTruthy();
  });

  it('el buscador navega a /?q=texto', () => {
    renderNavbar();
    fireEvent.change(screen.getByLabelText('Buscar videojuego'), { target: { value: 'zelda' } });
    fireEvent.submit(screen.getByRole('search'));
    expect(screen.getByTestId('ruta').textContent).toBe('/?q=zelda');
  });

  it('cerrar sesion borra los tokens y vuelve al inicio', async () => {
    renderNavbar({ id: 1, nombre: 'Ana', rol: 'CLIENTE' });
    await screen.findByRole('button', { name: 'Ana' });
    fireEvent.click(screen.getByRole('button', { name: /Cerrar sesi/i }));
    await waitFor(() => expect(screen.getByRole('link', { name: /Crear cuenta/i })).toBeTruthy());
    expect(tokenStore.get()).toBeNull();
    expect(screen.getByTestId('ruta').textContent).toBe('/');
  });
});
