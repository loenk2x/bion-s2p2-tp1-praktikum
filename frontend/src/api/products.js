import client from './client';

export function fetchProducts(params = {}) {
  return client.get('/products', { params }).then((res) => res.data);
}

export function fetchProduct(slug) {
  return client.get(`/products/${slug}`).then((res) => res.data);
}

export function createProduct(data) {
  return client.post('/products', data).then((res) => res.data);
}

export function updateProduct(slug, data) {
  return client.put(`/products/${slug}`, data).then((res) => res.data);
}

export function deleteProduct(slug) {
  return client.delete(`/products/${slug}`);
}

export function fetchMeta() {
  return client.get('/meta').then((res) => res.data);
}
