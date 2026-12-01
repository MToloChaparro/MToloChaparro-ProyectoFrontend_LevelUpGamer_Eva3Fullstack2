import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Home from '../pages/Home';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { api } from '../services/api';

const sampleProducts = [
  {
    id: 1,
    codigo: 'JUE-1',
    nombre: 'Zelda Adventure',
    descripcion: 'Aventura epica',
    categoria: { id: 1, nombre: 'Videojuegos - RPG' },
    precio: 50000,
    precioOferta: 35000,
    stock: 10,
    imagenUrl: null,
  },
  {
    id: 2,
    codigo: 'CON-1',
    nombre: 'Consola Pro',
    descripcion: 'Consola domestica',
    categoria: { id: 2, nombre: 'Consolas' },
    precio: 300000,
    precioOferta: null,
    stock: 5,
    imagenUrl: null,
  },
];

const renderHome = (initialEntry = '/') =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <CartProvider>
          <Home />
        </CartProvider>
      </AuthProvider>
    </MemoryRouter>
  );

describe('Home filtros, ofertas y busqueda', () => {
  it('filtra por ofertas y vuelve al catalogo completo', async () => {
    spyOn(api, 'getProductos').and.resolveTo(sampleProducts);
    spyOn(api, 'getCategorias').and.resolveTo([
      { id: 1, nombre: 'Videojuegos - RPG' },
      { id: 2, nombre: 'Consolas' },
    ]);

    renderHome();
    await waitFor(() => expect(screen.getByText('Zelda Adventure')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: /Ver ofertas/i }));
    await waitFor(() => expect(screen.queryByText('Consola Pro')).toBeNull());
    expect(screen.getByText('Zelda Adventure')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Ver cat/i }));
    await waitFor(() => expect(screen.getByText('Consola Pro')).toBeTruthy());
  });

  it('selecciona macrocategoria, subcategoria y vuelve a Todo', async () => {
    spyOn(api, 'getProductos').and.resolveTo(sampleProducts);
    spyOn(api, 'getCategorias').and.resolveTo([
      { id: 1, nombre: 'Videojuegos - RPG' },
      { id: 2, nombre: 'Consolas' },
    ]);

    renderHome();
    await waitFor(() => expect(screen.getByText('Consola Pro')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Videojuegos' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'RPG' })).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'RPG' }));
    await waitFor(() => expect(screen.getByText('Zelda Adventure')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: /Todo Videojuegos/i }));
    await waitFor(() => expect(screen.getByText('Zelda Adventure')).toBeTruthy());
  });

  it('filtra productos por parametro de busqueda q en la URL', async () => {
    spyOn(api, 'getProductos').and.resolveTo(sampleProducts);
    spyOn(api, 'getCategorias').and.resolveTo([]);

    renderHome('/?q=Consola');
    await waitFor(() => expect(screen.getByText('Consola Pro')).toBeTruthy());
    expect(screen.queryByText('Zelda Adventure')).toBeNull();
  });

  it('ordena por precio de oferta y por nombre en ambos sentidos', async () => {
    spyOn(api, 'getProductos').and.resolveTo(sampleProducts);
    spyOn(api, 'getCategorias').and.resolveTo([]);

    renderHome();
    await waitFor(() => expect(screen.getByText('Consola Pro')).toBeTruthy());
    const getProductNames = () => screen.getAllByRole('link')
      .map((link) => link.textContent)
      .filter((name) => ['Zelda Adventure', 'Consola Pro'].includes(name));
    const sortSelect = screen.getByRole('combobox', { name: 'Ordenar productos' });

    fireEvent.change(sortSelect, { target: { value: 'price-asc' } });
    expect(getProductNames()).toEqual(['Zelda Adventure', 'Consola Pro']);

    fireEvent.change(sortSelect, { target: { value: 'price-desc' } });
    expect(getProductNames()).toEqual(['Consola Pro', 'Zelda Adventure']);

    fireEvent.change(sortSelect, { target: { value: 'name-asc' } });
    expect(getProductNames()).toEqual(['Consola Pro', 'Zelda Adventure']);

    fireEvent.change(sortSelect, { target: { value: 'name-desc' } });
    expect(getProductNames()).toEqual(['Zelda Adventure', 'Consola Pro']);
  });
});