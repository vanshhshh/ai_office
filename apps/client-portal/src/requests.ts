export type RequestStatus = 'submitted' | 'in_review' | 'approved' | 'rejected' | 'fulfilled';

export interface ClientRequest {
  id: string;
  objective: string;
  owner: string;
  priority: 'low' | 'medium' | 'high';
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
}

const requests: ClientRequest[] = [];
let sequence = 0;

function nowIso(): string {
  return new Date().toISOString();
}

export function createRequest(input: {
  objective: string;
  owner: string;
  priority: ClientRequest['priority'];
}): ClientRequest {
  sequence += 1;
  const timestamp = nowIso();
  const request: ClientRequest = {
    id: `req-${sequence.toString().padStart(4, '0')}`,
    objective: input.objective,
    owner: input.owner,
    priority: input.priority,
    status: 'submitted',
    createdAt: timestamp,
    updatedAt: timestamp
  };

  requests.push(request);
  return { ...request };
}

export function listRequests(): ClientRequest[] {
  return requests.map((request) => ({ ...request }));
}

export function getRequest(requestId: string): ClientRequest | undefined {
  const request = requests.find((item) => item.id === requestId);
  return request ? { ...request } : undefined;
}

export function updateRequestStatus(requestId: string, status: RequestStatus): ClientRequest {
  const request = requests.find((item) => item.id === requestId);
  if (!request) {
    throw new Error(`Request not found: ${requestId}`);
  }

  request.status = status;
  request.updatedAt = nowIso();
  return { ...request };
}

export function clearRequests(): void {
  requests.length = 0;
  sequence = 0;
}
