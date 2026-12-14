# Cotton Wicks Store — REST API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints accept `Authorization: Bearer <JWT_TOKEN>` or the `accessToken` HTTP-only cookie.

---

## 1. Authentication (`/auth`)
- `POST /auth/register` — Register a new customer (`name`, `email`, `password`, `phone`)
- `POST /auth/login` — Login with email and password; returns JWT `token` and `user`
- `POST /auth/google` — Verify Firebase `idToken` from Google Sign-In and issue store JWT
- `POST /auth/verify-email` — Verify account email via `token`
- `POST /auth/resend-verification` — *(Auth)* Resend email verification link
- `POST /auth/forgot-password` — Request 1-hour password reset email
- `POST /auth/reset-password` — Reset password using `token` and new `password`
- `POST /auth/logout` — Clear session cookie
- `GET /auth/me` — *(Auth)* Get current profile and `recentlyViewed` products
- `PUT /auth/profile` — *(Auth)* Update name, phone, notification preferences, or upload `avatar`
- `PUT /auth/change-password` — *(Auth)* Update password

## 2. Categories & Products (`/categories`, `/products`)
- `GET /categories` — List active categories with product counts
- `GET /categories/:slug` — Get category details
- `POST /categories` — *(Admin)* Create category
- `PUT /categories/:id` — *(Admin)* Update category
- `DELETE /categories/:id` — *(Admin)* Delete empty category
- `GET /products` — Query products (`search`, `category`, `productType`, `minPrice`, `maxPrice`, `minWeight`, `maxWeight`, `inStock`, `sort`, `page`, `limit`)
- `GET /products/home/sections` — Homepage curated sections (`featured`, `bestSellers`, `newArrivals`, `discounted`, `flashSales`, `categories`)
- `GET /products/search/autocomplete?q=` — Autocomplete suggestions for products & categories
- `GET /products/:id` — Product detail by ID or slug + related & frequently bought products
- `POST /products` — *(Admin)* Create product + auto-create Inventory record
- `PUT /products/:id` — *(Admin)* Update product
- `DELETE /products/:id` — *(Admin)* Delete product

## 3. Cart, Wishlist & Coupons (`/cart`, `/wishlist`, `/coupons`)
- `GET /cart` — *(Auth)* Get saved cart with server-computed subtotal, discounts, GST, shipping & total
- `POST /cart/items` — *(Auth)* Add item (`productId`, `quantity`) with stock validation
- `PUT /cart/items/:productId` — *(Auth)* Update quantity (`0` removes item)
- `DELETE /cart/items/:productId` — *(Auth)* Remove item
- `POST /cart/coupon` — *(Auth)* Validate and apply coupon code (`code`)
- `DELETE /cart/coupon` — *(Auth)* Remove applied coupon
- `GET /wishlist` — *(Auth)* Get saved wishlist products
- `POST /wishlist/toggle` — *(Auth)* Toggle product in wishlist
- `POST /wishlist/move-to-cart/:productId` — *(Auth)* Move wishlist item to cart
- `GET /coupons/active` — Public list of active coupons
- `POST /coupons/validate` — Validate a coupon against `orderAmount`

## 4. Addresses, Checkout, Orders & Invoices (`/addresses`, `/orders`, `/payments`)
- `GET /addresses` — *(Auth)* List saved delivery addresses
- `POST /addresses` — *(Auth)* Create delivery address
- `PUT /addresses/:id` — *(Auth)* Update address
- `PATCH /addresses/:id/default` — *(Auth)* Set default address
- `DELETE /addresses/:id` — *(Auth)* Delete address
- `POST /orders` — *(Auth)* Create order from cart/items with atomic stock reservation & server pricing
- `GET /orders/my-orders` — *(Auth)* List customer's orders
- `GET /orders/:id` — *(Auth)* View order details, tracking history, returns & refunds
- `POST /orders/:id/cancel` — *(Auth)* Cancel eligible order and release/restore stock
- `POST /orders/:id/return` — *(Auth)* Request return for a delivered order
- `POST /orders/:id/reorder` — *(Auth)* Re-add ordered products to cart
- `GET /orders/:id/invoice` — *(Auth)* Stream downloadable GST PDF Tax Invoice
- `GET /orders/:id/receipt` — *(Auth)* Retrieve payment receipt details
- `GET /payments/upi-config` — Get Store UPI ID, Payee Name & custom QR config
- `POST /payments/create-upi` — *(Auth)* Generate `upi://pay?...` deep link and dynamic QR Data URL for an order
- `POST /payments/submit-upi` — *(Auth)* Submit UPI UTR / Reference ID (with duplicate-UTR check) & optional screenshot proof
- `POST /payments/cancelled` — *(Auth)* Cancel pending UPI/QR payment & release reserved stock

## 5. Reviews, Banners, Notifications & Public (`/reviews`, `/banners`, `/notifications`, `/public`)
- `GET /reviews/featured` — Top customer reviews
- `GET /reviews/product/:productId` — Product reviews
- `POST /reviews/product/:productId` — *(Auth, Verified Purchasers Only)* Create/edit review with optional photos
- `POST /reviews/:id/report` — *(Auth)* Report a review
- `GET /banners` — Active promotional banners
- `GET /notifications` — *(Auth)* Customer or Admin notifications & unread count
- `PATCH /notifications/:id/read` — *(Auth)* Mark single notification read
- `PATCH /notifications/read-all` — *(Auth)* Mark all read
- `GET /public/store-info` — Public store settings & policies
- `POST /public/inquiries` — Submit contact message, bulk order enquiry, or newsletter subscription

## 6. Admin Endpoints (`/admin`, Requires `role: 'admin'`)
- `GET /admin/dashboard` — Overview KPIs, daily/weekly/monthly/yearly charts, best sellers, recent orders/customers
- `GET /admin/inventory` — Stock list (`filter=all|low|out`)
- `POST /admin/inventory/update` — Restock or adjust stock (`RESTOCK` | `ADJUSTMENT`)
- `GET /admin/inventory/transactions` — Audit trail of stock movements
- `GET /admin/orders` — Filterable orders, submitted UTR proofs & pending returns
- `PUT /admin/orders/:id/status` — Update order status, tracking & notify customer
- `POST /admin/payments/:orderId/verify` — *(Admin)* Verify or reject customer's submitted UPI UTR, confirm order & deduct stock
- `PUT /admin/returns/:returnId` — Approve/reject return & initiate refund
- `GET /admin/customers` — Customer directory with order counts & total spend
- `GET /admin/customers/:id` — Customer details & order history
- `PATCH /admin/customers/:id/toggle-block` — Block/unblock customer account
- `GET /admin/coupons`, `POST /admin/coupons`, `PUT /admin/coupons/:id`, `DELETE /admin/coupons/:id`
- `GET /admin/banners`, `POST /admin/banners`, `PUT /admin/banners/:id`, `DELETE /admin/banners/:id`
- `GET /admin/reviews`, `PUT /admin/reviews/:id`
- `GET /admin/reports?type=sales|revenue|products|categories|inventory|customers|payments&format=json|csv|xlsx`
- `GET /admin/settings`, `PUT /admin/settings`, `GET /admin/audit-logs`
