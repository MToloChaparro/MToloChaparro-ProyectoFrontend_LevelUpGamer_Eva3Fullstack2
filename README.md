# Tienda Gamer (LevelUp Gamer) — Frontend Web (React + Vite)

Aplicación web frontend desarrollada con **React**, **Vite** y **Bootstrap 5** para la tienda online de videojuegos, consolas y coleccionables **Tienda Gamer**, integrada mediante API REST con el backend en Spring Boot. Proyecto correspondiente a la **Evaluación Final Transversal (DSY1104)** — Duoc UC.

---

## Tecnologías Utilizadas

* **React 18+** (Hooks, Context API, React Router DOM)
* **Vite** (Entorno de desarrollo y empaquetado)
* **Bootstrap 5 & Bootstrap Icons** (Diseño responsivo y componentes interactivos)
* **Fetch API** (`src/services/api.js`) con autenticación JWT (`Bearer Token`) y renovación automática de sesión (`refreshToken`)
* **Jasmine + Karma** (Pruebas unitarias de componentes y flujos)

---

## Requisitos Previos

1. **Node.js 18+** y **npm** instalados.
2. **Backend Spring Boot** ejecutándose en `http://localhost:8080` (conectado a MySQL `tienda_gamer`).

---

## Instalación y Ejecución

### 1. Instalar Dependencias

Abre una terminal en la carpeta raíz del proyecto frontend (donde se encuentra `package.json`) y ejecuta:

```bash
npm install
