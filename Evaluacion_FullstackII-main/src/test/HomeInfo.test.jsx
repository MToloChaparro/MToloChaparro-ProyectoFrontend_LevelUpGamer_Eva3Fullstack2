import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BlogArticlePage from '../pages/BlogArticlePage';
import Home from '../pages/Home';
import InfoPage from '../pages/InfoPage';
import { CartProvider } from '../context/CartContext';
import { api } from '../services/api';

const sampleProducts = [
  {
    id: 1,
    nombre: 'The Legend of Zelda',
    categoria: { id: 1, nombre: 'Aventura' },
    precio: 59990,
    precioOferta: null,
    stock: 5,
    imagenUrl: '/images/zelda.png',
  },
  {
    id: 2,
    nombre: 'Overwatch',
    categoria: { id: 2, nombre: 'Shooter' },
    precio: 39990,
    precioOferta: null,
    stock: 8,
    imagenUrl: '/images/ow.png',
  },
  {
    id: 3,
    nombre: 'Fortnite',
    categoria: { id: 2, nombre: 'Shooter' },
    precio: 29990,
    precioOferta: 14990,
    stock: 12,
    imagenUrl: '/images/fn.png',
  },
];

const sampleCategories = [
  { id: 1, nombre: 'Aventura' },
  { id: 2, nombre: 'Shooter' },
];

describe('Catalogo e informacion de la tienda', () => {
  beforeEach(() => {
    localStorage.clear();
    spyOn(api, 'getProductos').and.resolveTo(sampleProducts);
    spyOn(api, 'getCategorias').and.resolveTo(sampleCategories);
  });

  it('filtra el catalogo por categoria', async () => {
    render(
      <MemoryRouter>
        <CartProvider>
          <Home />
        </CartProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('The Legend of Zelda')).toBeTruthy();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Shooter' }));

    expect(screen.getByText('Overwatch')).toBeTruthy();
    expect(screen.queryByText('The Legend of Zelda')).toBeNull();
  });

  it('muestra los articulos de oferta en la vista correspondiente', async () => {
    render(
      <MemoryRouter>
        <CartProvider>
          <Home view="offers" />
        </CartProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Fortnite')).toBeTruthy();
    });

    expect(screen.getByRole('heading', { name: 'Ofertas destacadas' })).toBeTruthy();
    expect(screen.queryByText('The Legend of Zelda')).toBeNull();
  });

  it('guarda mensajes enviados desde el formulario de contacto', () => {
    render(
      <MemoryRouter>
        <InfoPage page="contacto" />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/Nombre/i), { target: { value: 'Luis Demo' } });
    fireEvent.change(screen.getByLabelText(/Correo/i), { target: { value: 'luis@example.com' } });
    fireEvent.change(screen.getByLabelText(/Mensaje/i), { target: { value: 'Consulta de prueba' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar mensaje/i }));

    const saved = JSON.parse(localStorage.getItem('demo-messages') || '[]');
    expect(saved.length).toBeGreaterThan(0);
    expect(saved[saved.length - 1].message).toBe('Consulta de prueba');
  });

  it('renderiza articulos individuales del blog por su ruta', () => {
    render(
      <MemoryRouter initialEntries={['/blog/aventuras']}>
        <Routes>
          <Route path="/blog/:articleId" element={<BlogArticlePage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /aventura/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Explorar/i }).getAttribute('href')).toBe('/categorias');
  });

  it('muestra el banner y los retratos del equipo en Nosotros', () => {
    render(
      <MemoryRouter>
        <InfoPage page="nosotros" />
      </MemoryRouter>
    );

    expect(screen.getByRole('img', { name: /presentar la tienda/i }).getAttribute('src')).toBe('/images/legacy/banner2.png');
    expect(screen.getByRole('img', { name: /Luna/i }).getAttribute('src')).toBe('/images/legacy/Luna.png');
  });

  it('usa imagenes locales en las tarjetas del blog', () => {
    render(
      <MemoryRouter>
        <InfoPage page="blog" />
      </MemoryRouter>
    );

    expect(screen.getByRole('img', { name: /blog gamer/i }).getAttribute('src')).toBe('/images/legacy/banner.png');
    expect(screen.getByRole('img', { name: /dinosaurio gamer/i }).getAttribute('src')).toBe('/images/legacy/dino2.png');
  });
});