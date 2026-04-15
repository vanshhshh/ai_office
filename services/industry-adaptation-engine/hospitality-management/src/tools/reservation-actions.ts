export type ReservationToolkit = 'cloudbeds' | 'google_calendar' | 'calendly';

export interface ReservationActionPlan {
  actionType: 'create_reservation_event';
  toolkitSlug: ReservationToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createReservationAction(input: {
  toolkit: ReservationToolkit;
  guestId: string;
  day: string;
  roomRate: number;
}): ReservationActionPlan {
  return {
    actionType: 'create_reservation_event',
    toolkitSlug: input.toolkit,
    toolSlug: (() => {
      switch (input.toolkit) {
        case 'cloudbeds':
          return 'CLOUDBEDS_CREATE_RESERVATION';
        case 'google_calendar':
          return 'GOOGLECALENDAR_CREATE_EVENT';
        case 'calendly':
          return 'CALENDLY_CREATE_INVITEE';
      }
    })(),
    estimatedCost: 14,
    payload: {
      guestId: input.guestId,
      day: input.day,
      roomRate: input.roomRate
    }
  };
}
