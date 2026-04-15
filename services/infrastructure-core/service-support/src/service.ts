export interface SupportTicket {
  ticketId: string;
  source: 'email' | 'chat' | 'portal' | 'phone';
  category: 'billing' | 'technical' | 'security' | 'feature_request';
  severity: 'low' | 'medium' | 'high' | 'critical';
  customerTier: 'standard' | 'premium' | 'enterprise';
}

export interface RoutedTicket {
  ticketId: string;
  queue: 'billing_ops' | 'tech_support' | 'security_response' | 'product_feedback';
  assigneeGroup: string;
  slaHours: number;
  escalated: boolean;
}

export interface SupportSummary {
  totalTickets: number;
  escalatedTickets: number;
  averageSlaHours: number;
  queueLoad: Record<RoutedTicket['queue'], number>;
}

function queueForCategory(category: SupportTicket['category']): RoutedTicket['queue'] {
  switch (category) {
    case 'billing':
      return 'billing_ops';
    case 'technical':
      return 'tech_support';
    case 'security':
      return 'security_response';
    case 'feature_request':
      return 'product_feedback';
  }
}

function baseSla(severity: SupportTicket['severity']): number {
  switch (severity) {
    case 'critical':
      return 1;
    case 'high':
      return 4;
    case 'medium':
      return 12;
    case 'low':
      return 24;
  }
}

export function routeTickets(tickets: SupportTicket[]): RoutedTicket[] {
  return tickets.map((ticket) => {
    const queue = queueForCategory(ticket.category);
    const tierMultiplier =
      ticket.customerTier === 'enterprise' ? 0.45 : ticket.customerTier === 'premium' ? 0.7 : 1;
    const slaHours = Math.max(1, Math.round(baseSla(ticket.severity) * tierMultiplier));
    const escalated =
      ticket.severity === 'critical' ||
      (ticket.category === 'security' && ticket.severity !== 'low') ||
      (ticket.customerTier === 'enterprise' && ticket.severity === 'high');

    const assigneeGroup =
      queue === 'security_response'
        ? 'secops-oncall'
        : queue === 'tech_support'
        ? 'platform-support'
        : queue === 'billing_ops'
        ? 'finance-support'
        : 'product-ops';

    return {
      ticketId: ticket.ticketId,
      queue,
      assigneeGroup,
      slaHours,
      escalated
    };
  });
}

export function summarizeSupport(routed: RoutedTicket[]): SupportSummary {
  const queueLoad: SupportSummary['queueLoad'] = {
    billing_ops: 0,
    tech_support: 0,
    security_response: 0,
    product_feedback: 0
  };

  for (const item of routed) {
    queueLoad[item.queue] += 1;
  }

  const totalTickets = routed.length;
  const escalatedTickets = routed.filter((item) => item.escalated).length;
  const averageSlaHours =
    totalTickets === 0
      ? 0
      : Number((routed.reduce((sum, item) => sum + item.slaHours, 0) / totalTickets).toFixed(2));

  return {
    totalTickets,
    escalatedTickets,
    averageSlaHours,
    queueLoad
  };
}

export function detectSupportPressure(summary: SupportSummary): {
  pressureLevel: 'low' | 'medium' | 'high';
  reason: string;
} {
  if (summary.totalTickets >= 120 || summary.escalatedTickets >= 25) {
    return {
      pressureLevel: 'high',
      reason: 'Ticket volume or escalations exceed stable support capacity'
    };
  }

  if (summary.totalTickets >= 70 || summary.escalatedTickets >= 12) {
    return {
      pressureLevel: 'medium',
      reason: 'Support load is rising and should be monitored closely'
    };
  }

  return {
    pressureLevel: 'low',
    reason: 'Support operations are within normal throughput'
  };
}