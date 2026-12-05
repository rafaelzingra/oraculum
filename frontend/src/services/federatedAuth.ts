export function startFederatedLogin(provider: 'google'): void {
  window.location.assign(`/auth/federated/${provider}/start`)
}
