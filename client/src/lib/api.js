const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '');

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal ? { signal } : {}),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  getProducts: ({ page, limit, category, q, signal } = {}) => {
    const params = new URLSearchParams();
    if (page) params.set('page', String(page));
    if (limit) params.set('limit', String(limit));
    if (category) params.set('category', category);
    if (q) params.set('q', q);
    const qs = params.toString();
    return request(`/products${qs ? `?${qs}` : ''}`, { signal });
  },
  searchProducts: (query, { page = 1, limit = 5, signal } = {}) =>
    request(
      `/products?q=${encodeURIComponent(query)}&page=${encodeURIComponent(page)}&limit=${encodeURIComponent(limit)}`,
      { signal }
    ),
  getCategories: () => request('/categories'),
  getProduct: (id, { signal } = {}) => request(`/product/${id}`, { signal }),

  signup: (payload) => request('/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: (token) => request('/auth/me', { token }),

  getCart: (token) => request('/cart', { token }),
  addToCart: (token, productId, quantity = 1) =>
    request('/cart/add', { method: 'POST', body: { productId, quantity }, token }),
  updateCartItem: (token, productId, quantity) =>
    request('/cart/item', { method: 'PATCH', body: { productId, quantity }, token }),
  removeCartItem: (token, productId) =>
    request(`/cart/item/${encodeURIComponent(productId)}`, { method: 'DELETE', token }),

  getOrders: (token) => request('/orders', { token }),
  placeOrder: (token, payload) =>
    request('/orders', { method: 'POST', body: payload, token }),
  cancelOrder: (token, orderId) =>
    request(`/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'PATCH', token }),

  getReviews: (productId) => request(`/products/${encodeURIComponent(productId)}/reviews`),
  submitReview: (token, productId, payload) =>
    request(`/products/${encodeURIComponent(productId)}/reviews`, {
      method: 'POST',
      body: payload,
      token,
    }),
  markReviewHelpful: (reviewId) =>
    request(`/reviews/${encodeURIComponent(reviewId)}/helpful`, { method: 'POST' }),
  deleteReview: (token, reviewId) =>
    request(`/reviews/${encodeURIComponent(reviewId)}`, { method: 'DELETE', token }),

  createGroupSession: (token, payload) =>
    request('/group/sessions', { method: 'POST', body: payload, token }),
  getMyGroupSessions: (token) => request('/group/sessions/mine', { token }),
  getGroupSession: (token, code) =>
    request(`/group/sessions/${encodeURIComponent(code)}`, { token }),
  joinGroupSession: (token, code) =>
    request(`/group/sessions/${encodeURIComponent(code)}/join`, { method: 'POST', token }),
  updateGroupPermissions: (token, code, memberUserId, permissions) =>
    request(
      `/group/sessions/${encodeURIComponent(code)}/members/${encodeURIComponent(memberUserId)}/permissions`,
      { method: 'PATCH', body: permissions, token }
    ),
  removeGroupMember: (token, code, memberUserId) =>
    request(
      `/group/sessions/${encodeURIComponent(code)}/members/${encodeURIComponent(memberUserId)}`,
      { method: 'DELETE', token }
    ),
  addGroupItem: (token, code, productId, quantity = 1) =>
    request(`/group/sessions/${encodeURIComponent(code)}/items`, {
      method: 'POST',
      body: { productId, quantity },
      token,
    }),
  updateGroupItemQty: (token, code, productId, quantity) =>
    request(
      `/group/sessions/${encodeURIComponent(code)}/items/${encodeURIComponent(productId)}`,
      { method: 'PATCH', body: { quantity }, token }
    ),
  removeGroupItem: (token, code, productId) =>
    request(
      `/group/sessions/${encodeURIComponent(code)}/items/${encodeURIComponent(productId)}`,
      { method: 'DELETE', token }
    ),
  clearGroupCart: (token, code) =>
    request(`/group/sessions/${encodeURIComponent(code)}/items`, {
      method: 'DELETE',
      token,
    }),
  endGroupSession: (token, code) =>
    request(`/group/sessions/${encodeURIComponent(code)}`, { method: 'DELETE', token }),

  getFitProfile: (token) => request('/profile/fit', { token }),
  saveFitProfile: (token, payload) =>
    request('/profile/fit', { method: 'PUT', body: payload, token }),
  deleteFitProfile: (token) =>
    request('/profile/fit', { method: 'DELETE', token }),

  submitSellerApplication: (payload) =>
    request('/seller/applications', { method: 'POST', body: payload }),
  submitSupportTicket: (payload) =>
    request('/support/tickets', { method: 'POST', body: payload }),
};
