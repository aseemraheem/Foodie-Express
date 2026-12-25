const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { pool, query } = require('../src/config/db');
const env = require('../src/config/env');

describe('FOODIE EXPRESS v2/v3 Location & Admin Order Workflow Tests', () => {
  const email = `e2e_${Date.now()}@test.foodieexpress.app`;
  const password = 'CustomerTest@123';
  let customerToken = '';
  let adminToken = '';
  let addressId = '';
  let orderApproveId = '';
  let orderRejectId = '';
  let karachiFoodId = '';
  let karachiBranchId = '';

  after(async () => {
    if (orderApproveId) await query(`DELETE FROM orders WHERE id = $1`, [orderApproveId]).catch(() => {});
    if (orderRejectId) await query(`DELETE FROM orders WHERE id = $1`, [orderRejectId]).catch(() => {});
    await query(`DELETE FROM admin_audit_logs WHERE details->>'order_number' LIKE 'FE-%' AND entity_id IN ($1,$2)`, [orderApproveId || 'none', orderRejectId || 'none']).catch(() => {});
    await query(`DELETE FROM users WHERE email = $1`, [email]).catch(() => {});
    await pool.end();
  });

  it('Location discovery returns verified Karachi branches with distances', async () => {
    const res = await request(app).get('/api/restaurants?city=Karachi&lat=24.8256&lng=67.0257&radius_km=5&sort=nearest');
    assert.equal(res.status, 200);
    assert.ok(res.body.restaurants.length >= 2);
    const nearest = res.body.restaurants[0];
    assert.ok(typeof nearest.distance_km === 'number');
    assert.ok(nearest.branch && nearest.branch.city === 'Karachi');
    karachiBranchId = nearest.branch.id;

    const detail = await request(app).get(`/api/restaurants/${nearest.slug}?lat=24.8256&lng=67.0257`);
    assert.equal(detail.status, 200);
    assert.ok(detail.body.menu.length >= 1);
    karachiFoodId = detail.body.menu[0].id;
  });

  it('Customer registers, adds address near Clifton, and places two orders', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      full_name: 'E2E Karachi Customer',
      email,
      phone: '+92-300-7776655',
      password,
    });
    assert.equal(reg.status, 201);
    customerToken = reg.body.token;

    const addr = await request(app)
      .post('/api/addresses')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        label: 'Clifton Flat',
        street_address: 'Block 5, Boat Basin',
        neighborhood: 'Clifton',
        city: 'Karachi',
        latitude: 24.8256,
        longitude: 67.0257,
        is_default: true,
      });
    assert.equal(addr.status, 201);
    addressId = addr.body.address.id;

    // Order 1 (will be approved)
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ food_item_id: karachiFoodId, branch_id: karachiBranchId, quantity: 1 });
    const o1 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ address_id: addressId, customer_phone: '+92-300-7776655', payment_method: 'COD' });
    assert.equal(o1.status, 201);
    assert.equal(o1.body.order.status, 'Pending');
    orderApproveId = o1.body.order.id;

    // Order 2 (will be rejected with reason)
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ food_item_id: karachiFoodId, branch_id: karachiBranchId, quantity: 1 });
    const o2 = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ address_id: addressId, customer_phone: '+92-300-7776655', payment_method: 'COD' });
    assert.equal(o2.status, 201);
    orderRejectId = o2.body.order.id;
  });

  it('Customer cannot call admin approve or reject endpoints (403)', async () => {
    const r1 = await request(app)
      .post(`/api/admin/orders/${orderApproveId}/approve`)
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(r1.status, 403);

    const r2 = await request(app)
      .post(`/api/admin/orders/${orderRejectId}/reject`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ reason: 'Unauthorized attempt' });
    assert.equal(r2.status, 403);
  });

  it('Admin approves order, advances to Ready for Pickup, rejects second order, and audit logs + customer notifications are saved', async () => {
    assert.ok(env.ADMIN_SEED_PASSWORD, 'ADMIN_SEED_PASSWORD must be configured');
    const login = await request(app).post('/api/auth/login').send({
      email: env.ADMIN_SEED_EMAIL,
      password: env.ADMIN_SEED_PASSWORD,
    });
    assert.equal(login.status, 200);
    adminToken = login.body.token;

    // Approve Order 1
    const appRes = await request(app)
      .post(`/api/admin/orders/${orderApproveId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ note: 'Accepted by branch manager' });
    assert.equal(appRes.status, 200);
    assert.equal(appRes.body.order.status, 'Confirmed');

    // Move to Ready for Pickup
    const readyRes = await request(app)
      .patch(`/api/admin/orders/${orderApproveId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Ready for Pickup' });
    assert.equal(readyRes.status, 200);
    assert.equal(readyRes.body.order.status, 'Ready for Pickup');

    // Reject Order 2 with reason
    const rejRes = await request(app)
      .post(`/api/admin/orders/${orderRejectId}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Kitchen temporarily closed for maintenance' });
    assert.equal(rejRes.status, 200);
    assert.equal(rejRes.body.order.status, 'Cancelled');
    assert.equal(rejRes.body.order.rejection_reason, 'Kitchen temporarily closed for maintenance');

    // Customer sees unread notifications
    const notif = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(notif.status, 200);
    assert.ok(notif.body.unread_count >= 3);

    // Admin audit logs recorded all transitions
    const logs = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(logs.status, 200);
    assert.ok(logs.body.logs.some((l) => l.entity_id === orderRejectId && l.action === 'ORDER_REJECTED'));
    assert.ok(logs.body.logs.some((l) => l.entity_id === orderApproveId && l.action === 'ORDER_STATUS_CONFIRMED'));
  });
});
