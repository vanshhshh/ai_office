export type ShipmentToolkit = 'shippo' | 'easypost';
export type NotifyToolkit = 'slack' | 'microsoft_teams';

export interface ShipmentActionPlan {
  actionType: 'track_or_create_shipment';
  toolkitSlug: ShipmentToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export interface ShipmentNotifyActionPlan {
  actionType: 'notify_shipment_update';
  toolkitSlug: NotifyToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createShipmentAction(input: {
  toolkit: ShipmentToolkit;
  shipmentId: string;
  route: string;
  weightKg: number;
}): ShipmentActionPlan {
  return {
    actionType: 'track_or_create_shipment',
    toolkitSlug: input.toolkit,
    toolSlug:
      input.toolkit === 'shippo'
        ? 'SHIPPO_CREATE_SHIPMENT'
        : 'EASYPOST_CREATE_SHIPMENT',
    estimatedCost: 32,
    payload: {
      shipmentId: input.shipmentId,
      route: input.route,
      weightKg: input.weightKg
    }
  };
}

export function createShipmentNotifyAction(input: {
  toolkit: NotifyToolkit;
  message: string;
}): ShipmentNotifyActionPlan {
  return {
    actionType: 'notify_shipment_update',
    toolkitSlug: input.toolkit,
    toolSlug:
      input.toolkit === 'slack'
        ? 'SLACK_SEND_MESSAGE'
        : 'MICROSOFTTEAMS_SEND_MESSAGE',
    estimatedCost: 10,
    payload: {
      message: input.message
    }
  };
}
