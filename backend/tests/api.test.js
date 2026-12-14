import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

import { connectDB, disconnectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/utils/seed.js';
import { env } from '../src/config/env.js';
import { Order } from '../src/models/Order.js';
import { Product } from '../src/models/Product.js';

let mongod;
let app;
let customerToken;
let adminToken;
let sampleProductId;
let sampleProductInitialStock;
let firstOrderId;
let secondOrderId;

describe('Cotton Wicks Store API — UPI & QR End-to-End Integration Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await connectDB(uri);
    await seedDatabase({ quiet: true });
    app = createApp();
  });

  after(async () => {
    await disconnectDB();
    if (mongod) await mongod.stop();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'healthy');
  });

  it('Seeds all 10 Cotton Wicks categories and products', async () => {
    const catRes = await request(app).get('/api/categories');
    assert.equal(catRes.status, 200);
    assert.equal(catRes.body.categories.length, 10);

    const prodRes = await request(app).get('/api/products?limit=20');
    assert.equal(prodRes.status, 200);
    assert.ok(prodRes.body.products.length >= 10);
    sampleProductId = prodRes.body.products[0]._id;
    sampleProductInitialStock = prodRes.body.products[0].stockQuantity;
  });

  it('Registers and logs in a customer, and blocks duplicate email', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Meera Devi',
      email: 'meera@example.com',
      password: 'Password123',
      phone: '9876543210',
    });
    assert.equal(regRes.status, 201);
    assert.ok(regRes.body.token);
    assert.equal(regRes.body.user.role, 'customer');
    customerToken = regRes.body.token;

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Meera Devi',
      email: 'meera@example.com',
      password: 'Password123',
    });
    assert.equal(dupRes.status, 409);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'meera@example.com',
      password: 'Password123',
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.token);
  });

  it('Logs in Admin, blocks customer on admin portal login, and enforces RBAC', async () => {
    const customerOnAdminPortal = await request(app).post('/api/auth/login').send({
      email: 'meera@example.com',
      password: 'Password123',
      portal: 'admin',
    });
    assert.equal(customerOnAdminPortal.status, 403);

    const deniedRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(deniedRes.status, 403);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: env.adminSeed.email,
      password: env.adminSeed.password,
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.user.role, 'admin');
    adminToken = adminLogin.body.token;

    const allowedRes = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(allowedRes.status, 200);
    assert.ok(allowedRes.body.cards);
  });

  it('Supports product search, filters, sorting, and recently viewed tracking', async () => {
    const searchRes = await request(app).get('/api/products?search=Ghee&sort=price_asc');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.body.products.length >= 1);

    const autoRes = await request(app).get('/api/products/search/autocomplete?q=Cotton');
    assert.equal(autoRes.status, 200);
    assert.ok(autoRes.body.suggestions.products.length >= 1);

    const detailRes = await request(app)
      .get(`/api/products/${sampleProductId}`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(detailRes.status, 200);
    assert.equal(detailRes.body.product._id, sampleProductId);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.recentlyViewed.length, 1);
  });

  it('Manages Wishlist, Cart, Stock boundaries, and Coupon validation', async () => {
    const wishRes = await request(app)
      .post('/api/wishlist/toggle')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: sampleProductId });
    assert.equal(wishRes.status, 200);
    assert.equal(wishRes.body.action, 'added');

    const overStockRes = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: sampleProductId, quantity: sampleProductInitialStock + 50 });
    assert.equal(overStockRes.status, 400);

    const addCart = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: sampleProductId, quantity: 4 });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.body.items.length, 1);

    const couponRes = await request(app)
      .post('/api/cart/coupon')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'SACRED10' });
    assert.equal(couponRes.status, 200);
    assert.equal(couponRes.body.appliedCouponCode, 'SACRED10');
  });

  it('Rejects non-UPI/QR payment methods and processes QR payment + UTR verification + PDF invoice', async () => {
    const addrRes = await request(app)
      .post('/api/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        label: 'Home',
        fullName: 'Meera Devi',
        phone: '9876543210',
        houseNumber: '12B',
        street: 'Tulsi Vihar Lane',
        city: 'Pune',
        district: 'Pune',
        state: 'Maharashtra',
        pinCode: '411030',
      });
    assert.equal(addrRes.status, 201);

    // Reject COD / Card
    const rejectCod = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerDetails: {
          fullName: 'Meera Devi',
          phone: '9876543210',
          email: 'meera@example.com',
        },
        shippingAddress: addrRes.body.address,
        paymentMethod: 'COD',
      });
    assert.equal(rejectCod.status, 400);

    // Create QR Order
    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerDetails: {
          fullName: 'Meera Devi',
          phone: '9876543210',
          email: 'meera@example.com',
        },
        shippingAddress: addrRes.body.address,
        paymentMethod: 'QR',
      });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.order.stockReserved, true);
    firstOrderId = orderRes.body.order._id;

    // Generate UPI URI + QR DataURL
    const qrRes = await request(app)
      .post('/api/payments/create-upi')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId: firstOrderId });
    assert.equal(qrRes.status, 200);
    assert.ok(qrRes.body.upiUri.startsWith('upi://pay?'));
    assert.ok(qrRes.body.qrDataUrl.startsWith('data:image/png;base64,'));

    // Submit UTR reference
    const utrRes = await request(app)
      .post('/api/payments/submit-upi')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        orderId: firstOrderId,
        utrNumber: '434498765432',
        customerUpiId: 'meera@okicici',
      });
    assert.equal(utrRes.status, 200);
    assert.equal(utrRes.body.order.paymentStatus, 'verification_pending');

    // Admin verifies UPI payment -> confirms order & deducts stock
    const verifyRes = await request(app)
      .post(`/api/admin/payments/${firstOrderId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'verify' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.order.paymentStatus, 'paid');
    assert.equal(verifyRes.body.order.orderStatus, 'Order Confirmed');

    const updatedProduct = await Product.findById(sampleProductId);
    assert.equal(updatedProduct.stockQuantity, sampleProductInitialStock - 4);
    assert.equal(updatedProduct.soldCount, 4);

    // Download PDF invoice
    const pdfRes = await request(app)
      .get(`/api/orders/${firstOrderId}/invoice`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers['content-type'], 'application/pdf');
    assert.ok(pdfRes.body.toString('utf8', 0, 5).startsWith('%PDF-'));

    // Verified purchaser review succeeds
    const revRes = await request(app)
      .post(`/api/reviews/product/${sampleProductId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rating: 5,
        title: 'Pure & Long-lasting',
        comment: 'Burns cleanly without black smoke!',
      });
    assert.equal(revRes.status, 201);
  });

  it('Prevents duplicate UTR reuse across orders and releases stock on cancel', async () => {
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: sampleProductId, quantity: 2 });

    const upiOrderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        customerDetails: {
          fullName: 'Meera Devi',
          phone: '9876543210',
          email: 'meera@example.com',
        },
        shippingAddress: {
          fullName: 'Meera Devi',
          phone: '9876543210',
          houseNumber: '12B',
          street: 'Tulsi Vihar Lane',
          city: 'Pune',
          district: 'Pune',
          state: 'Maharashtra',
          pinCode: '411030',
        },
        paymentMethod: 'UPI',
      });
    assert.equal(upiOrderRes.status, 201);
    secondOrderId = upiOrderRes.body.order._id;

    // Duplicate UTR rejected with 409
    const dupUtr = await request(app)
      .post('/api/payments/submit-upi')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ orderId: secondOrderId, utrNumber: '434498765432' });
    assert.equal(dupUtr.status, 409);

    // Cancel second order -> releases reserved stock
    const cancelRes = await request(app)
      .post(`/api/orders/${secondOrderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Changed mind' });
    assert.equal(cancelRes.status, 200);
    const secondOrd = await Order.findById(secondOrderId);
    assert.equal(secondOrd.stockReserved, false);

    // Cancel first order -> restores deducted stock
    await request(app)
      .post(`/api/orders/${firstOrderId}/cancel`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Ordered wrong pack' });
    const prodAfterCancel = await Product.findById(sampleProductId);
    assert.equal(prodAfterCancel.stockQuantity, sampleProductInitialStock);

    const csvRes = await request(app)
      .get('/api/admin/reports?type=sales&format=csv')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.text.includes('Order Number'));

    const xlsxRes = await request(app)
      .get('/api/admin/reports?type=inventory&format=xlsx')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(xlsxRes.status, 200);
  });

  it('Replaces product details cleanly and supports uploading any number of photos (>6) on edit', async () => {
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );

    let reqBuilder = request(app)
      .put(`/api/products/${sampleProductId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .field('name', 'Updated Sacred Cotton Wicks Supreme')
      .field('sellingPrice', '85')
      .field('description', 'Completely replaced description for updated wicks.')
      .field('images', JSON.stringify([]))
      .field('specifications', JSON.stringify({ material: 'Organic Supima Cotton', burnTime: '75 mins' }));

    for (let i = 1; i <= 8; i++) {
      reqBuilder = reqBuilder.attach('images', tinyPng, {
        filename: `wick-photo-${i}.png`,
        contentType: 'image/png',
      });
    }

    const updateRes = await reqBuilder;
    assert.equal(updateRes.status, 200, JSON.stringify(updateRes.body));
    assert.equal(updateRes.body.product.name, 'Updated Sacred Cotton Wicks Supreme');
    assert.equal(updateRes.body.product.sellingPrice, 85);
    assert.equal(updateRes.body.product.images.length, 8);
    assert.equal(updateRes.body.product.specifications.material, 'Organic Supima Cotton');

    const getRes = await request(app).get(`/api/products/${sampleProductId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.product.name, 'Updated Sacred Cotton Wicks Supreme');
    assert.equal(getRes.body.product.images.length, 8);
    assert.ok(!getRes.body.product.images.some((img) => img.url === '/images/wicks/regular.svg'));
  });
});
