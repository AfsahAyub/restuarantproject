# Zestique Restaurant Website

A restaurant website built with Next.js, TypeScript, Neon (PostgreSQL) and Better Auth.
Customers can browse the menu, register, log in, order and track their orders.
Waiters handle incoming orders, and the admin manages the menu, staff, customers and suggestions.

## Features

**Customer**
- Public home page and menu
- Register and login with show/hide password
- Cart, with delivery details filled in automatically from the previous order
- My Orders: order history, live status, "Order Again", favourite dish
- Loyalty levels (Bronze, Silver, Gold) with an automatic discount
- Suggestion box

**Waiter**
- Sees all orders and marks them as completed
- Sees the customer's level badge
- Completed orders are recorded per waiter

**Admin**
- Dashboard with order counts
- Order, menu (add, edit, delete, image upload), staff and suggestion management
- Staff: add, edit, activate/deactivate, reset password, delete
- Change password

## Tech Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Better Auth, Neon PostgreSQL (`pg`), Cloudinary (dish images)

## Setup

1. Clone the repository and install the packages:

   ```bash
   git clone https://github.com/AfsahAyub/restuarantproject.git
   cd restuarantproject
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in your own values:

   | Variable | Meaning |
   |---|---|
   | `DATABASE_URL` | Your Neon PostgreSQL connection string |
   | `BETTER_AUTH_SECRET` | A long random string (32+ characters) |
   | `BETTER_AUTH_URL` | `http://localhost:3000` for local use |

   Generate a secret with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Create the database tables in the Neon SQL Editor using `schema.sql`.

4. Create the first admin account. Register normally on `/register`, then run this in the Neon SQL Editor:

   ```sql
   UPDATE public."user" SET role = 'admin' WHERE email = 'your-email@example.com';
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000

## User Roles

| Role | How it is created | Access |
|---|---|---|
| Customer | Register on `/register` | Menu, cart, orders, suggestions |
| Waiter | Created by the admin in Staff Management | Order handling only |
| Admin | Set in the database (step 4) | Everything |

Staff log in with the **Staff Login** link in the navigation bar.

## Security Notes

- `.env.local` is listed in `.gitignore` and is never committed.
- Discounts and order totals are calculated on the server, never trusted from the browser.
- Admin and waiter routes are verified on the server on every request.