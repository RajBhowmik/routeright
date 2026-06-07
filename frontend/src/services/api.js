const API_BASE = "/api";

function getHeaders() {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("routeright_token");
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...getHeaders(), ...options.headers },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export function login(email, password) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export function register(email, password, companyName) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, companyName }),
  });
}

export function getMe() {
  return request("/auth/me");
}

export function getProducts() {
  return request("/products");
}

export function createProduct(data) {
  return request("/products", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getProduct(id) {
  return request(`/products/${id}`);
}

export function updateProduct(id, data) {
  return request(`/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteProduct(id) {
  return request(`/products/${id}`, { method: "DELETE" });
}

export function getCarriers() {
  return request("/carriers");
}

export function getEligibleCarriers(commodityType) {
  return request(`/carriers/eligible?commodityType=${commodityType}`);
}

export function getCarrier(id) {
  return request(`/carriers/${id}`);
}

export function getOrders() {
  return request("/orders");
}

export function createOrder(data) {
  return request("/orders", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getOrder(id) {
  return request(`/orders/${id}`);
}

export function updateOrder(id, data) {
  return request(`/orders/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export function deleteOrder(id) {
  return request(`/orders/${id}`, { method: "DELETE" });
}

export function getShipments() {
  return request("/shipments");
}

export function createShipment(data) {
  return request("/shipments", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getShipment(id) {
  return request(`/shipments/${id}`);
}

export function generateLabel(shipmentId) {
  return request(`/shipments/${shipmentId}/label`, { method: "POST" });
}

export function shopRates(orderId) {
  return request("/rates/shop", {
    method: "POST",
    body: JSON.stringify({ orderId }),
  });
}

export function getAlerts() {
  return request("/alerts");
}

export function markAlertRead(id) {
  return request(`/alerts/${id}/read`, { method: "PUT" });
}

export function classifyProduct(productName, description) {
  return request("/ai/classify", {
    method: "POST",
    body: JSON.stringify({ productName, description }),
  });
}

export function seedDatabase() {
  return request("/seed", { method: "POST" });
}