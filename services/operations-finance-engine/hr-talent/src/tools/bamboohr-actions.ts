export type HrisToolkit = 'bamboohr' | 'ashby';

export interface HrisActionPlan {
  actionType: 'post_job' | 'create_onboarding_checklist';
  toolkitSlug: HrisToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createPostJobAction(input: {
  toolkit: HrisToolkit;
  role: string;
  location: string;
}): HrisActionPlan {
  return {
    actionType: 'post_job',
    toolkitSlug: input.toolkit,
    toolSlug: input.toolkit === 'bamboohr' ? 'BAMBOOHR_CREATE_JOB' : 'ASHBY_CREATE_JOB_POSTING',
    estimatedCost: 34,
    payload: {
      role: input.role,
      location: input.location
    }
  };
}

export function createOnboardingChecklistAction(input: {
  toolkit: HrisToolkit;
  candidateId: string;
  checklist: string[];
}): HrisActionPlan {
  return {
    actionType: 'create_onboarding_checklist',
    toolkitSlug: input.toolkit,
    toolSlug:
      input.toolkit === 'bamboohr'
        ? 'BAMBOOHR_CREATE_ONBOARDING_CHECKLIST'
        : 'ASHBY_CREATE_ONBOARDING_PLAN',
    estimatedCost: 20,
    payload: {
      candidateId: input.candidateId,
      checklist: input.checklist
    }
  };
}
