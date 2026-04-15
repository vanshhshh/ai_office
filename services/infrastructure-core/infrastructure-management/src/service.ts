export interface ServiceTelemetry {
  serviceName: string;
  cpuPct: number;
  memoryPct: number;
  errorRate: number;
  latencyP95Ms: number;
  availabilityPct: number;
}

export interface InfraAction {
  serviceName: string;
  action: 'scale_up' | 'scale_down' | 'investigate' | 'no_change';
  reason: string;
}

export interface BackupStatus {
  system: string;
  lastBackupHoursAgo: number;
  verifiedRestore: boolean;
}

export interface ApiHealthSummary {
  totalServices: number;
  healthyServices: number;
  degradedServices: number;
  unhealthyServices: number;
}

export function generateInfraActions(telemetry: ServiceTelemetry[]): InfraAction[] {
  return telemetry.map((metric) => {
    if (metric.errorRate > 0.035 || metric.availabilityPct < 99.3) {
      return {
        serviceName: metric.serviceName,
        action: 'investigate',
        reason: 'Error rate or availability breach detected'
      };
    }

    if (metric.cpuPct > 75 || metric.memoryPct > 82 || metric.latencyP95Ms > 650) {
      return {
        serviceName: metric.serviceName,
        action: 'scale_up',
        reason: 'Resource pressure indicates scaling requirement'
      };
    }

    if (metric.cpuPct < 30 && metric.memoryPct < 45 && metric.errorRate < 0.01) {
      return {
        serviceName: metric.serviceName,
        action: 'scale_down',
        reason: 'Low utilization allows cost optimization'
      };
    }

    return {
      serviceName: metric.serviceName,
      action: 'no_change',
      reason: 'Current service profile is stable'
    };
  });
}

export function summarizeApiHealth(telemetry: ServiceTelemetry[]): ApiHealthSummary {
  let healthyServices = 0;
  let degradedServices = 0;
  let unhealthyServices = 0;

  for (const metric of telemetry) {
    if (metric.errorRate > 0.04 || metric.availabilityPct < 99) {
      unhealthyServices += 1;
      continue;
    }

    if (metric.errorRate > 0.02 || metric.availabilityPct < 99.7 || metric.latencyP95Ms > 550) {
      degradedServices += 1;
      continue;
    }

    healthyServices += 1;
  }

  return {
    totalServices: telemetry.length,
    healthyServices,
    degradedServices,
    unhealthyServices
  };
}

export function assessBackupRisk(backups: BackupStatus[]): {
  riskScore: number;
  issues: string[];
} {
  let riskScore = 0;
  const issues: string[] = [];

  for (const backup of backups) {
    if (backup.lastBackupHoursAgo > 24) {
      riskScore += 20;
      issues.push(`${backup.system}: backup is older than 24 hours`);
    }

    if (!backup.verifiedRestore) {
      riskScore += 18;
      issues.push(`${backup.system}: restore verification missing`);
    }
  }

  return {
    riskScore,
    issues
  };
}