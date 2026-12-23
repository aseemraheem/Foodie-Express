// Lightweight Server-Sent Events (SSE) broadcaster for live order status updates
const orderSubscribers = new Map(); // orderId -> Set<res>
const adminSubscribers = new Set(); // Set<res>

function addOrderListener(orderId, res) {
  if (!orderSubscribers.has(orderId)) {
    orderSubscribers.set(orderId, new Set());
  }
  orderSubscribers.get(orderId).add(res);
}

function removeOrderListener(orderId, res) {
  const set = orderSubscribers.get(orderId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) orderSubscribers.delete(orderId);
}

function addAdminListener(res) {
  adminSubscribers.add(res);
}

function removeAdminListener(res) {
  adminSubscribers.delete(res);
}

function writeSse(res, event, payload) {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  } catch {
    // Client likely disconnected
  }
}

function emitOrderUpdate(orderPayload) {
  const set = orderSubscribers.get(orderPayload.id);
  if (set) {
    for (const res of set) {
      writeSse(res, 'order_update', orderPayload);
    }
  }
  for (const res of adminSubscribers) {
    writeSse(res, 'order_update', orderPayload);
  }
}

function emitNewOrder(orderPayload) {
  for (const res of adminSubscribers) {
    writeSse(res, 'new_order', orderPayload);
  }
}

module.exports = {
  addOrderListener,
  removeOrderListener,
  addAdminListener,
  removeAdminListener,
  writeSse,
  emitOrderUpdate,
  emitNewOrder,
};
