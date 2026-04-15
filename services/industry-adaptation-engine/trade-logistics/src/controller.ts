import {
  assessCustomsRisk,
  executeLogisticsReal,
  selectVendors,
  summarizeShipmentPlan
} from './service';

export const tradeLogisticsController = {
  selectVendors,
  assessCustomsRisk,
  summarizeShipmentPlan,
  executeLogisticsReal
};
