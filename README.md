# Zestique – Restaurant Website

Zestique is a modern and responsive restaurant website developed using Next.js, TypeScript, Tailwind CSS, and Neon PostgreSQL. It provides visitors with an elegant restaurant experience and allows the administrator to manage the restaurant menu through a secure login system.

## Features

### Public Website
- Modern and responsive restaurant homepage.
- Restaurant introduction and story section.
- Food photography and visual gallery.
- Dynamic menu loaded from the database.
- Dish names, descriptions, categories, details, and prices.

### Admin Panel
- Secure administrator login.
- Add new dishes to the restaurant menu.
- Edit existing dishes.
- Delete dishes.
- Refresh menu data.
- Logout functionality.
- Admin controls are visible only to authenticated administrators.

### Database
- Neon PostgreSQL database integration.
- Dynamic menu management.
- Persistent storage of restaurant dishes.

### Authentication and Security
- Environment variables for administrator credentials.
- JWT-based session authentication.
- HTTP-only session cookie.
- Protected menu management API routes.
- Server-side authentication checks for administrative operations.

## Technologies Used

- Next.js
- React
- TypeScript
- Tailwind CSS
- Neon PostgreSQL
- @neondatabase/serverless
- JWT authentication using jose

## Project Structure

```text
zestique/
├── src/
│   ├── app/
│   │   ├── admin/
│   │   │   └── login/
│   │   ├── api/
│   │   │   ├── auth/
│   │   │   │   ├── login/
│   │   │   │   ├── logout/
│   │   │   │   └── me/
│   │   │   └── menu/
│   │   └── page.tsx
│   ├── lib/
│   │   ├── auth.ts
│   │   └── db.ts
├── public/
├── .env.local
├── package.json
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Open the Project Folder

```bash
cd zestique
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root and add your own credentials:

```env
DATABASE_URL=your_neon_database_connection_string
AUTH_USERNAME=your_admin_username
AUTH_PASSWORD=your_admin_password
AUTH_SECRET=your_long_random_secret
```

Do not share your actual credentials or upload `.env.local` to GitHub.

### 5. Run the Development Server

```bash
npm run dev
```

Open the following address in your browser:

```text
http://localhost:3000
```

## Website Pages

| Page | Description |
|---|---|
| `/` | Public restaurant homepage |
| `/admin/login` | Administrator login |

## API Routes

| API Route | Method | Purpose |
|---|---|---|
| `/api/auth/login` | POST | Administrator login |
| `/api/auth/me` | GET | Check administrator session |
| `/api/auth/logout` | POST | Administrator logout |
| `/api/menu` | GET | Retrieve menu dishes |
| `/api/menu` | POST | Add a new dish |
| `/api/menu/[id]` | PATCH | Update an existing dish |
| `/api/menu/[id]` | DELETE | Delete a dish |

## Database

The project uses Neon PostgreSQL to store restaurant menu information.

The `public.menu_items` table contains:

- `id`
- `name`
- `category`
- `description`
- `detail`
- `price`
- `is_available`

## Developer

Zestique Restaurant Website Project

