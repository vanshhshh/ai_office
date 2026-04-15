import {
  clearRoutePolicies,
  evaluateGatewayRequest,
  listRoutePolicies,
  registerRoutePolicy
} from './service';

export const apiGatewayController = {
  evaluateGatewayRequest,
  registerRoutePolicy,
  listRoutePolicies,
  clearRoutePolicies
};
