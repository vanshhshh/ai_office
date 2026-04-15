import {
  generateFollowUps,
  preAuthQueue,
  runHealthcareOperationsReal,
  scheduleAppointments
} from './service';

export const healthcareOperationsController = {
  scheduleAppointments,
  generateFollowUps,
  preAuthQueue,
  runHealthcareOperationsReal
};
