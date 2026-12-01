# 🎮 Level-Up Games — Frontend Web

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?style=flat&logo=bootstrap&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT%20Bearer-000000?style=flat&logo=jsonwebtokens&logoColor=white)
![Testing](https://img.shields.io/badge/Testing-Jasmine%20%2B%20Karma-8A4182?style=flat)

Aplicación web frontend desarrollada con **React**, **Vite** y **Bootstrap 5** para **Level-Up Games** (anteriormente *Tienda Gamer*), tienda online chilena de videojuegos, consolas, accesorios y coleccionables. Se conecta mediante API REST (`/api/v1`) con el backend en **Spring Boot + MySQL**, incorporando autenticación con **JWT**, control de vistas y acciones según rol (`Administrador`, `Vendedor`, cliente), catálogo jerárquico con filtro por macro/subcategoría y ofertas, carrito de compras y panel administrativo.

- **Estudiante:** Matías Toloza Chaparro
- **Asignatura:** Desarrollo Fullstack II (`DSY1104`) — Ingeniería en Informática
- **Institución:** Duoc UC — Sede Maipú

---

## Contexto de Negocio

**Level-Up Games** busca ofrecer una experiencia ágil, moderna y coherente tanto para compradores como para la operación diaria del negocio:

- **Catálogo organizado y búsqueda rápida:** Navegación por macro-categorías y subcategorías por plataforma o marca, vista dedicada de ofertas y tarjetas de producto con disponibilidad y estado de stock.
- **Flujo de compra completo:** Carrito persistente, selección de región y comuna de Chile en el checkout, comprobante de compra e historial de órdenes en el perfil del usuario.
- **Operación por roles en el frontend:** Acceso protegido a rutas y vistas administrativas donde el **Administrador** gestiona productos (incluida una galería de hasta ocho imágenes por producto), categorías y estados de órdenes, mientras el **Vendedor** opera en modo consulta/seguimiento según los permisos del backend.

---

## Tecnologías Utilizadas

- **React** + **React Router DOM** (`AuthContext`, `CartContext`, rutas protegidas y páginas modulares)
- **Vite** (servidor de desarrollo y empaquetado de producción)
- **Bootstrap 5** + **Bootstrap Icons** + **CSS Custom Properties** (paleta neón y estilos globales en `src/index.css` / `src/App.css`)
- **Cliente HTTP (`src/services/api.js`)** integrado con endpoints `/api/v1` y manejo de token JWT
- **Jasmine + Karma + Testing Library** (`src/test/*`) para pruebas unitarias y de integración de componentes/páginas

---

## Requisitos Previos

1. **Node.js** (versión LTS recomendada) y **npm** instalados.
2. **Backend en ejecución** (Spring Boot + MySQL, por ejemplo en `http://localhost:8081`) para pruebas de integración reales; las pruebas unitarias del frontend pueden ejecutarse con mocks/helpers sin depender de la base de datos.

---

## Configuración y Ejecución

### 1. Variables de Entorno

La URL predeterminada de la API es `http://localhost:8081/api/v1`. Para cambiarla, copia `.env.example` a `.env` y ajusta `VITE_API_URL` al puerto del backend:

| Variable | Descripción | Ejemplo / Valor habitual |
| :--- | :--- | :--- |
| `VITE_API_URL` | URL base del backend REST | `http://localhost:8081/api/v1` |

### 2. Instalar Dependencias y Levantar el Servidor de Desarrollo

Entra a la carpeta del proyecto frontend (`Evaluacion_FullstackII-main/Evaluacion_FullstackII-main`) y ejecuta:

**En PowerShell (Windows):**
```powershell
cd "C:\Users\Pc\Downloads\Evaluacion_FullstackII-main\Evaluacion_FullstackII-main"
Copy-Item .env.example .env
npm install
npm run dev
```

Abre la URL que muestra Vite (habitualmente `http://localhost:5173`). Usa `localhost`, no `127.0.0.1`, porque el backend debe permitir ese origen en CORS.

### Roles de Usuario:

| Rol | Cuenta | Credenciales | Acceso / Permisos |
| :--- | :--- | :--- | :--- |
| **ADMINISTRADOR** *(precargada)* | Cuenta semilla del backend | No publicar; definida por entorno | Acceso total (gestión de productos, categorías, usuarios y cambio de estados de órdenes). |
| **VENDEDOR** *(precargada)* | Cuenta semilla del backend | No publicar; definida por entorno | Acceso restringido al panel administrativo (visualización de productos y órdenes). |
| **CLIENTE** *(registro libre)* | Correo válido (`@duoc.cl`, `@profesor.duoc.cl`, `@gmail.com`) | Definida al registrarse (4 a 10 caracteres) | Tienda, carrito de compras, checkout e historial de compras propio. |


### 📁 - Estructura del Proyecto
```
Evaluacion_FullstackII-main/
├── public/                        # Archivos estáticos públicos
├── src/
│   ├── assets/                    # Recursos gráficos
│   ├── components/
│   │   ├── Navbar.jsx             # Navegación responsiva, buscador y menú según rol
│   │   ├── ProductCard.jsx        # Tarjeta de producto con oferta y stock
│   │   └── ProtectedRoute.jsx     # Protección de rutas por sesión y rol
│   ├── context/
│   │   ├── AuthContext.jsx        # Estado de sesión JWT y roles
│   │   └── CartContext.jsx        # Estado y persistencia del carrito de compras
│   ├── data/                      # Regiones/comunas de Chile y contenido de blog
│   ├── pages/
│   │   ├── AdminPage.jsx          # Panel administrativo (Administrador / Vendedor)
│   │   ├── BlogArticlePage.jsx    # Detalle de artículo del blog
│   │   ├── CartPage.jsx           # Vista del carrito de compras
│   │   ├── CheckoutPage.jsx       # Dirección de despacho y confirmación de compra
│   │   ├── Home.jsx               # Portada, catálogo, ofertas y filtros
│   │   ├── InfoPage.jsx           # Nosotros, Blog y Contacto
│   │   ├── LoginPage.jsx          # Inicio de sesión
│   │   ├── ProductPage.jsx        # Detalle de producto
│   │   ├── ProfilePage.jsx        # Perfil e historial de órdenes
│   │   ├── PurchaseResultPage.jsx # Resultado de compra
│   │   └── RegisterPage.jsx       # Registro de usuarios
│   ├── services/
│   │   └── api.js                 # Cliente REST hacia el backend
│   ├── test/                      # Pruebas Jasmine + Karma (*.test.jsx / helpers.js)
│   ├── App.jsx                    # Definición de rutas
│   ├── App.css                    # Estilos de componentes/vistas
│   ├── index.css                  # Variables de paleta neón y estilos globales
│   └── main.jsx                   # Punto de entrada de React y Bootstrap
├── .env                           # Configuración VITE_API_URL
├── package.json                   # Dependencias y scripts npm
└── README.md                      # Documentación del proyecto
```
