export interface PolicyRuntimeHealth {
  status: 'ready';
  timestamp: string;
}

export function policyRuntimeHealth(): PolicyRuntimeHealth {
  return {
    status: 'ready',
    timestamp: new Date().toISOString()
  };
}
