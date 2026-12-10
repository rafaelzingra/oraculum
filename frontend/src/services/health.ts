export type HealthStatus = 'checking' | 'healthy' | 'unhealthy' | 'unreachable'

export async function getHealthStatus(): Promise<HealthStatus> {
  try {
    const response = await fetch('/actuator/health')

    if (!response.ok) {
      return 'unhealthy'
    }

    const health = (await response.json()) as { status?: string }
    return health.status === 'UP' ? 'healthy' : 'unhealthy'
  } catch {
    return 'unreachable'
  }
}
