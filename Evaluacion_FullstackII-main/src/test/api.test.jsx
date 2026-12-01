import { api, ApiError, tokenStore } from '../services/api';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

// Responde con cada Response en orden, una por llamada a fetch.
const mockFetch = (...responses) => {
  const queue = [...responses];
  return spyOn(window, 'fetch').and.callFake(() => Promise.resolve(queue.shift()));
};

describe('services/api', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('tokenStore', () => {
    it('guarda, lee y limpia los tokens', () => {
      tokenStore.set('a', 'r');
      expect(tokenStore.get()).toBe('a');
      expect(tokenStore.getRefresh()).toBe('r');
      tokenStore.clear();
      expect(tokenStore.get()).toBeNull();
      expect(tokenStore.getRefresh()).toBeNull();
    });

    it('set sin refresh conserva el refresh anterior', () => {
      tokenStore.set('a', 'r');
      tokenStore.set('b');
      expect(tokenStore.get()).toBe('b');
      expect(tokenStore.getRefresh()).toBe('r');
    });
  });

  describe('request', () => {
    it('envia el header Authorization cuando hay token', async () => {
      tokenStore.set('mi-token', 'ref');
      const fetchSpy = mockFetch(json([]));
      await api.getProductos();
      expect(fetchSpy.calls.mostRecent().args[1].headers.Authorization).toBe('Bearer mi-token');
    });

    it('no envia Authorization sin token', async () => {
      const fetchSpy = mockFetch(json([]));
      await api.getProductos();
      expect(fetchSpy.calls.mostRecent().args[1].headers.Authorization).toBeUndefined();
    });

    it('arma el query string de getProductos', async () => {
      const fetchSpy = mockFetch(json([]));
      await api.getProductos({ categoriaId: 2, ofertas: true });
      expect(fetchSpy.calls.mostRecent().args[0]).toContain('/productos?categoriaId=2&ofertas=true');
    });

    it('login envia el body JSON con correo y password', async () => {
      const fetchSpy = mockFetch(json({ accessToken: 'x' }));
      await api.login('ana@duoc.cl', 'clave12');
      const [url, opts] = fetchSpy.calls.mostRecent().args;
      expect(url).toContain('/auth/login');
      expect(opts.method).toBe('POST');
      expect(JSON.parse(opts.body)).toEqual({ correo: 'ana@duoc.cl', password: 'clave12' });
    });

    it('devuelve null en respuestas 204', async () => {
      mockFetch(new Response(null, { status: 204 }));
      expect(await api.eliminarProducto(1)).toBeNull();
    });

    it('lanza ApiError con status, message y errors del backend', async () => {
      mockFetch(json({ status: 400, message: 'Error de validacion', errors: { correo: 'Correo invalido' } }, 400));
      try {
        await api.register({});
        fail('Debio lanzar ApiError');
      } catch (e) {
        expect(e instanceof ApiError).toBe(true);
        expect(e.status).toBe(400);
        expect(e.message).toBe('Error de validacion');
        expect(e.errors.correo).toBe('Correo invalido');
      }
    });

    it('usa un mensaje por defecto si el error no trae JSON', async () => {
      mockFetch(new Response('boom', { status: 500 }));
      await expectAsync(api.getProductos()).toBeRejectedWithError(ApiError, 'Error desconocido');
    });
  });

  describe('renovacion de token', () => {
    it('ante un 401 renueva el token y reintenta la peticion', async () => {
      tokenStore.set('viejo', 'refresh-ok');
      const fetchSpy = mockFetch(
        json({ message: 'No autenticado' }, 401),
        json({ accessToken: 'nuevo', refreshToken: 'refresh-nuevo' }),
        json([{ id: 1 }]),
      );

      const data = await api.getProductos();

      expect(data).toEqual([{ id: 1 }]);
      expect(fetchSpy.calls.count()).toBe(3);
      expect(fetchSpy.calls.argsFor(1)[0]).toContain('/auth/refresh');
      expect(fetchSpy.calls.argsFor(2)[1].headers.Authorization).toBe('Bearer nuevo');
      expect(tokenStore.get()).toBe('nuevo');
      expect(tokenStore.getRefresh()).toBe('refresh-nuevo');
    });

    it('si el refresh falla limpia la sesion y lanza ApiError 401', async () => {
      tokenStore.set('viejo', 'refresh-malo');
      mockFetch(
        json({ message: 'No autenticado' }, 401),
        json({ message: 'Credenciales o token invalidos' }, 401),
      );

      await expectAsync(api.getProductos()).toBeRejectedWithError(ApiError);
      expect(tokenStore.get()).toBeNull();
      expect(tokenStore.getRefresh()).toBeNull();
    });

    it('conserva los tokens si el refresh falla por un error de red', async () => {
      tokenStore.set('viejo', 'refresh-ok');
      const networkError = new TypeError('Backend no disponible');
      spyOn(window, 'fetch').and.returnValues(
        Promise.resolve(json({ message: 'No autenticado' }, 401)),
        Promise.reject(networkError),
      );

      try {
        await api.getProductos();
        fail('Debio propagar el error de red');
      } catch (error) {
        expect(error).toBe(networkError);
      }

      expect(tokenStore.get()).toBe('viejo');
      expect(tokenStore.getRefresh()).toBe('refresh-ok');
    });

    it('conserva los tokens si el endpoint de refresh devuelve un error 5xx', async () => {
      tokenStore.set('viejo', 'refresh-ok');
      mockFetch(
        json({ message: 'Servicio temporalmente no disponible' }, 401),
        json({ message: 'Servicio temporalmente no disponible' }, 503),
      );

      await expectAsync(api.getProductos()).toBeRejectedWithError(
        ApiError,
        'Servicio temporalmente no disponible',
      );
      expect(tokenStore.get()).toBe('viejo');
      expect(tokenStore.getRefresh()).toBe('refresh-ok');
    });

    it('no intenta renovar cuando el 401 viene de /auth/', async () => {
      tokenStore.set('viejo', 'refresh');
      const fetchSpy = mockFetch(json({ message: 'Credenciales invalidas' }, 401));

      await expectAsync(api.login('a@duoc.cl', 'mala')).toBeRejectedWithError(ApiError, 'Credenciales invalidas');
      expect(fetchSpy.calls.count()).toBe(1);
    });
  });
});
