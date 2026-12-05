export function startFederatedLogin(provider: 'microsoft' | 'google'): void {
  window.location.assign(`/auth/federated/${provider}/start`)
}
