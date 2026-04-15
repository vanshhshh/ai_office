import {
  assessBackupRisk,
  generateInfraActions,
  summarizeApiHealth
} from './service';

export const infrastructureManagementController = {
  generateInfraActions,
  summarizeApiHealth,
  assessBackupRisk
};