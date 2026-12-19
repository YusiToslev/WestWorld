# WestWorld — Western Wear Online Store

**WestWorld** is a full-stack e-commerce web application specializing in Western apparel, boots, hats, and accessories. Built as a multi-layered client–server system with **ASP.NET Core Web API (.NET 10)**, **MS SQL Server**, and a **React + TypeScript** Single Page Application (SPA), it supports hierarchical product variants (size, color, SKU, stock), role-based access control, and transactional order processing.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | C#, ASP.NET Core Web API (.NET 10), Entity Framework Core (Code First), ASP.NET Core Identity (`HttpOnly` Cookie Auth) |
| **Database** | Microsoft SQL Server 2022 (Docker) |
| **Frontend** | React, TypeScript, Vite, React Router, Tailwind CSS v4 |
| **Architecture** | N-Tier (Data / Core / WebAPI / Client), Generic Repository Pattern, DTOs, Global Exception Middleware |

---

## Project Structure

```text
WestWorld/
├── WestWorld.Data/        # Entities, WestWorldDbContext, EF Core migrations, Seeding, IRepository<T>
├── WestWorld.Core/        # DTOs, Business Services, Interfaces, Custom Exceptions
├── WestWorld.WebAPI/      # REST Controllers, ExceptionHandlingMiddleware, Program.cs
└── westworld-client/      # React + TypeScript + Tailwind CSS v4 SPA
```

---

## Features by Role

### Guest (Unauthenticated)
* Browse the product catalog with server-side pagination.
* Multi-criteria filtering by keyword (name, description, or SKU), category, size, color, price range, and in-stock status.
* Sort by name or price and inspect product details with live variant availability (size, color swatch, SKU, stock).
* Register a new client account or log in.

### Client (`Client`)
* **Favorites (Wishlist):** Save and remove favorite products.
* **Profile & Addresses:** Edit personal details, change password, and manage multiple shipping addresses (addresses linked to existing orders are protected from deletion).
* **Cart & Checkout:** Add available variants, adjust quantities with live stock checks, select a shipping address, and place orders transactionally (automatically deducting stock and clearing the cart).
* **My Orders:** View full order history and cancel `Pending` orders (automatically restoring stock).

### Employee (`Employee`)
* All Client features, plus access to **Store Management (`/admin`)**:
  * **Products & Variants:** Full CRUD for products and their size/color/SKU/stock variants.
  * **Attributes:** Full CRUD for categories, sizes, and colors (with HEX picker and in-use delete protection).
  * **Orders:** Filter all store orders by email/status, inspect details, and update order statuses (`Pending` → `Processing` → `Shipped` → `Delivered` / `Cancelled`).

### Administrator (`Administrator`)
* All Employee features, plus:
  * **Delete Orders:** Permanently remove orders from the Orders tab.
  * **Users Management:** Create new users with any role, change user roles, and lock/unlock accounts (with self-protection guards).

---

## Prerequisites

* [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for MS SQL Server 2022)
* [.NET 10 SDK](https://dotnet.microsoft.com/download)
* [Node.js 20+](https://nodejs.org/)

---

## Getting Started (Local Setup)

### 1. Start MS SQL Server in Docker

```bash
docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=YourStrong@Password123" \
  -p 1433:1433 --name westworld-sql \
  -d mcr.microsoft.com/mssql/server:2022-latest
```

### 2. Configure & Run the Backend (`WestWorld.WebAPI`)

Store your database connection string securely using **.NET User Secrets**:

```bash
cd WestWorld.WebAPI
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost,1433;Database=WestWorldDb;User Id=sa;Password=YourStrong@Password123;TrustServerCertificate=True;"
```

Run the API:

```bash
dotnet run
```

> On first startup, Entity Framework Core automatically applies pending migrations and seeds the database with roles, demo accounts, categories, sizes, colors, 12 Western wear products with variants, addresses, and sample orders.

### 3. Install & Run the Frontend (`westworld-client`)

Open a second terminal:

```bash
cd westworld-client
npm install
npm run dev
```

Open your browser and navigate to **`http://localhost:5173`**.

---

## Demo Accounts

The database seeder creates ready-to-use accounts for testing each role:

| Role | Email | Password | User |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@westworld.bg` | `Admin123!` | Wyatt Earp |
| **Employee** | `employee@westworld.bg` | `Employee123!` | Doc Holliday |
| **Client** | `client@westworld.bg` | `Client123!` | Arthur Morgan |

---

## REST API Overview

All endpoints are served under `/api/`:

| Controller | Base Route | Access |
| :--- | :--- | :--- |
| `AuthController` | `/api/auth` | Public (`register`, `login`) / Authenticated (`me`, `profile`, `change-password`, `logout`) |
| `ProductsController` | `/api/products` | Public (`GET`) / `Employee`, `Administrator` (CRUD + Variants) |
| `CategoriesController` | `/api/categories` | Public (`GET`) / `Employee`, `Administrator` (CRUD) |
| `SizesController` | `/api/sizes` | Public (`GET`) / `Employee`, `Administrator` (CRUD) |
| `ColorsController` | `/api/colors` | Public (`GET`) / `Employee`, `Administrator` (CRUD) |
| `FavoritesController` | `/api/favorites` | Authenticated |
| `AddressesController` | `/api/addresses` | Authenticated (owner only) |
| `CartController` | `/api/cart` | Authenticated |
| `OrdersController` | `/api/orders` | `Client` (own orders) / `Employee` (all & status) / `Administrator` (delete) |
| `UsersController` | `/api/users` | `Administrator` only |

---

## Roadmap

* Promo codes & automatic cart discount calculation
* Sales analytics & low-stock reports in Store Management
* Automated Unit & Integration tests (`WestWorld.Tests`)
* CI/CD pipeline with GitHub Actions
