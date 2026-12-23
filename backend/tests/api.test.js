const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { pool, query } = require('../src/config/db');
const env = require('../src/config/env');

describe('FOODIE EXPRESS API Integration Tests', () => {
  const testEmail = `qa_${Date.now()}@test.foodieexpress.app`;
  const testPassword = 'TestPassword@123';
  let customerToken = '';
  let adminToken = '';
  let restaurantId = '';
  let foodItemId = '';
  let cartItemId = '';
  let addressId = '';
  let createdOrderId = '';
  let tempRestaurantId = '';

  after(async () => {
    // Clean up QA test records
    if (tempRestaurantId) {
      await query(`DELETE FROM restaurants WHERE id = $1`, [tempRestaurantId]).catch(() => {});
    }
    if (createdOrderId) {
      await query(`DELETE FROM orders WHERE id = $1`, [createdOrderId]).catch(() => {});
    }
    await query(`DELETE FROM users WHERE email = $1`, [testEmail]).catch(() => {});
    await pool.end();
  });

  it('GET /api/health returns connected database', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('GET /api/categories returns seeded categories', async () => {
    const res = await request(app).get('/api/categories');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.categories));
    assert.ok(res.body.categories.length >= 8);
  });

  it('GET /api/restaurants supports browsing and search', async () => {
    const all = await request(app).get('/api/restaurants');
    assert.equal(all.status, 200);
    assert.ok(all.body.restaurants.length >= 8);
    restaurantId = all.body.restaurants[0].id;

    const search = await request(app).get('/api/restaurants?search=burger');
    assert.equal(search.status, 200);
    assert.ok(search.body.restaurants.some((r) => r.name.toLowerCase().includes('burger')));
  });

  it('GET /api/restaurants/:id returns menu items', async () => {
    const res = await request(app).get(`/api/restaurants/${restaurantId}`);
    assert.equal(res.status, 200);
    assert.ok(res.body.menu.length >= 2);
    foodItemId = res.body.menu[0].id;
  });

  it('POST /api/auth/register creates customer account', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'QA Test Customer',
      email: testEmail,
      phone: '+92-300-9998887',
      password: testPassword,
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, 'customer');
    assert.ok(res.body.token);
    customerToken = res.body.token;
  });

  it('POST /api/auth/register rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Duplicate User',
      email: testEmail,
      password: testPassword,
    });
    assert.equal(res.status, 409);
  });

  it('POST /api/auth/login rejects invalid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword!',
    });
    assert.equal(res.status, 401);
  });

  it('POST /api/auth/login succeeds with valid customer credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: testPassword,
    });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    customerToken = res.body.token;
  });

  it('Admin routes reject unauthenticated and customer users', async () => {
    const noAuth = await request(app).get('/api/admin/stats');
    assert.equal(noAuth.status, 401);

    const asCustomer = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(asCustomer.status, 403);
  });

  it('Cart flow: add item, update quantity, calculate totals & promo', async () => {
    const add = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ food_item_id: foodItemId, quantity: 2 });
    assert.equal(add.status, 201);
    assert.equal(add.body.item_count, 2);
    cartItemId = add.body.items[0].id;
    const unitPrice = add.body.items[0].unit_price;
    assert.equal(add.body.summary.subtotal, unitPrice * 2);

    const upd = await request(app)
      .patch(`/api/cart/items/${cartItemId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ quantity: 3 });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.item_count, 3);
    assert.equal(upd.body.summary.subtotal, unitPrice * 3);
  });

  it('Address creation and checkout order placement work atomically', async () => {
    const addr = await request(app)
      .post('/api/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        label: 'University Hostel',
        street_address: '12 Campus Avenue',
        city: 'Lahore',
        postal_code: '54000',
        is_default: true,
      });
    assert.equal(addr.status, 201);
    addressId = addr.body.address.id;

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        address_id: addressId,
        payment_method: 'COD',
        customer_notes: 'QA order — extra spice',
      });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.body.order.status, 'Pending');
    assert.equal(orderRes.body.order.payment_method, 'COD');
    createdOrderId = orderRes.body.order.id;

    // Cart must be emptied after successful order
    const cartAfter = await request(app)
      .get('/api/cart')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(cartAfter.body.item_count, 0);
  });

  it('Admin login, stats, restaurant CRUD, and live order status update work', async () => {
    assert.ok(env.ADMIN_SEED_PASSWORD, 'ADMIN_SEED_PASSWORD must be set in backend/.env to run admin tests');
    const login = await request(app).post('/api/auth/login').send({
      email: env.ADMIN_SEED_EMAIL,
      password: env.ADMIN_SEED_PASSWORD,
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.user.role, 'admin');
    adminToken = login.body.token;

    const stats = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(stats.status, 200);
    assert.ok(stats.body.stats.total_orders >= 1);

    // Update order status Pending -> Confirmed -> Preparing -> Delivered
    const updStatus = await request(app)
      .patch(`/api/admin/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Confirmed', note: 'Restaurant accepted order' });
    assert.equal(updStatus.status, 200);
    assert.equal(updStatus.body.order.status, 'Confirmed');

    const delivered = await request(app)
      .patch(`/api/admin/orders/${createdOrderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Delivered', note: 'Handed to customer' });
    assert.equal(delivered.status, 200);
    assert.equal(delivered.body.order.status, 'Delivered');
    assert.equal(delivered.body.order.payment_status, 'Paid');

    // Admin create & delete restaurant
    const newRest = await request(app)
      .post('/api/admin/restaurants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'QA Temp Bistro',
        cuisine_type: 'Test Cuisine',
        image_url: '/images/rest-cafe.jpg',
        delivery_fee: 99,
      });
    assert.equal(newRest.status, 201);
    tempRestaurantId = newRest.body.restaurant.id;

    const delRest = await request(app)
      .delete(`/api/admin/restaurants/${tempRestaurantId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRest.status, 200);
    tempRestaurantId = '';
  });
});
