export type AutonomyLevel = 1 | 2 | 3 | 4;

export interface AutonomyBoundary {
  level: AutonomyLevel;
  label: string;
  canExecute: boolean;
  canReallocateBudget: boolean;
  canModifyGoals: boolean;
}

export interface ToolkitEligibility {
  allowed: boolean;
  requiredToolkits: string[];
  connectedToolkits: string[];
  missingToolkits: string[];
  reason: string;
}

export const AUTONOMY_LABELS: Record<AutonomyLevel, string> = {
  1: 'advisory',
  2: 'semi-autonomous',
  3: 'fully-autonomous',
  4: 'strategic-autonomous'
};

const ENGINE_TOOLKIT_REQUIREMENTS: Record<string, string[]> = {
  'paid-ads': ['googleads', 'meta_ads'],
  'outreach-communication': ['gmail', 'linkedin', 'whatsapp_business', 'slack'],
  'lead-intelligence': ['hubspot', 'salesforce', 'apollo'],
  'sales-execution': ['hubspot', 'salesforce', 'gmail'],
  'content-social': ['linkedin', 'instagram', 'x'],
  'finance-billing': ['stripe']
};

const ENGINE_TOOLKIT_REQUIREMENT_GROUPS: Record<string, string[][]> = {
  'fullstack-dev': [['github'], ['linear', 'jira'], ['vercel', 'netlify'], ['supabase']],
  'devops-reliability': [['github'], ['vercel', 'netlify']],
  'performance-security': [['vercel', 'netlify']],
  'ai-engineering': [['github']],
  'design-ux': [['figma'], ['notion']],
  'multimedia-creation': [['google_drive'], ['notion']],
  'brand-identity': [['notion']],
  'business-operations': [['asana', 'clickup']],
  'hr-talent': [['bamboohr', 'ashby']],
  'supply-chain': [['shopify', 'google_sheets', 'airtable', 'supabase'], ['quickbooks', 'xero']],
  'trade-logistics': [['shippo', 'easypost']],
  'hospitality-management': [['cloudbeds', 'google_calendar', 'calendly']]
};

export function boundaryForLevel(level: AutonomyLevel): AutonomyBoundary {
  switch (level) {
    case 1:
      return {
        level,
        label: AUTONOMY_LABELS[level],
        canExecute: false,
        canReallocateBudget: false,
        canModifyGoals: false
      };
    case 2:
      return {
        level,
        label: AUTONOMY_LABELS[level],
        canExecute: true,
        canReallocateBudget: false,
        canModifyGoals: false
      };
    case 3:
      return {
        level,
        label: AUTONOMY_LABELS[level],
        canExecute: true,
        canReallocateBudget: true,
        canModifyGoals: false
      };
    case 4:
      return {
        level,
        label: AUTONOMY_LABELS[level],
        canExecute: true,
        canReallocateBudget: true,
        canModifyGoals: true
      };
  }
}

export function requiredToolkitsForEngine(engineId: string): string[] {
  const strict = ENGINE_TOOLKIT_REQUIREMENTS[engineId] ?? [];
  const grouped = ENGINE_TOOLKIT_REQUIREMENT_GROUPS[engineId] ?? [];
  const merged = [...strict, ...grouped.flatMap((group) => group)];
  return Array.from(new Set(merged));
}

export function requiredToolkitGroupsForEngine(engineId: string): string[][] {
  const strict = ENGINE_TOOLKIT_REQUIREMENTS[engineId] ?? [];
  const grouped = ENGINE_TOOLKIT_REQUIREMENT_GROUPS[engineId] ?? [];
  const strictGroups = strict.map((toolkit) => [toolkit]);
  return [...strictGroups, ...grouped];
}

export function evaluateToolkitEligibility(input: {
  engineId: string;
  connectedToolkits: string[];
}): ToolkitEligibility {
  const groups = requiredToolkitGroupsForEngine(input.engineId);
  if (groups.length === 0) {
    return {
      allowed: true,
      requiredToolkits: [],
      connectedToolkits: [...input.connectedToolkits],
      missingToolkits: [],
      reason: 'No external toolkit requirements for engine'
    };
  }

  const connected = new Set(input.connectedToolkits);
  const missing = groups
    .filter((group) => !group.some((toolkit) => connected.has(toolkit)))
    .map((group) => group.join('|'));
  if (missing.length > 0) {
    return {
      allowed: false,
      requiredToolkits: requiredToolkitsForEngine(input.engineId),
      connectedToolkits: [...input.connectedToolkits],
      missingToolkits: missing,
      reason: `Missing required toolkits: ${missing.join(', ')}`
    };
  }

  return {
    allowed: true,
    requiredToolkits: requiredToolkitsForEngine(input.engineId),
    connectedToolkits: [...input.connectedToolkits],
    missingToolkits: [],
    reason: 'All required toolkits are connected'
  };
}
