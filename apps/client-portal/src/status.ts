import { listRequests } from './requests';

export type ServiceHealth = 'healthy' | 'degraded' | 'overloaded' | 'idle';

export interface ServiceStatus {
  state: ServiceHealth;
  totalRequests: number;
  pendingRequests: number;
  fulfilledRequests: number;
}

export function evaluateServiceStatus(): ServiceStatus {
  const requests = listRequests();
  const totalRequests = requests.length;
  const pendingRequests = requests.filter((request) =>
    request.status === 'submitted' || request.status === 'in_review'
  ).length;
  const fulfilledRequests = requests.filter((request) => request.status === 'fulfilled').length;

  let state: ServiceHealth;
  if (totalRequests === 0) {
    state = 'idle';
  } else if (pendingRequests >= 20) {
    state = 'overloaded';
  } else if (pendingRequests >= 8) {
    state = 'degraded';
  } else {
    state = 'healthy';
  }

  return {
    state,
    totalRequests,
    pendingRequests,
    fulfilledRequests
  };
}

export function getServiceStatus(): string {
  return evaluateServiceStatus().state;
}
