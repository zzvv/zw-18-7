import request from './request.js'

export function listDispatch(params) {
  return request.get('/dispatch', { params })
}

export function getDispatchDetail(id) {
  return request.get(`/dispatch/${id}`)
}

export function createDispatch(data) {
  return request.post('/dispatch', data)
}

export function assignDispatch(id, data) {
  return request.post(`/dispatch/${id}/assign`, data)
}

export function startDispatch(id, data) {
  return request.post(`/dispatch/${id}/start`, data)
}

export function completeDispatch(id, data) {
  return request.post(`/dispatch/${id}/complete`, data)
}

export function cancelDispatch(id, data) {
  return request.post(`/dispatch/${id}/cancel`, data)
}
