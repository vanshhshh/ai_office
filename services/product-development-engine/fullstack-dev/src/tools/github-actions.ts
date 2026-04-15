export type GitHubBuildActionType =
  | 'create_repo'
  | 'create_issue'
  | 'create_pull_request'
  | 'create_commit';

export interface GitHubBuildActionPlan {
  actionType: GitHubBuildActionType;
  toolkitSlug: 'github';
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function githubCreateRepoAction(input: {
  repoName: string;
  description: string;
}): GitHubBuildActionPlan {
  return {
    actionType: 'create_repo',
    toolkitSlug: 'github',
    toolSlug: 'GITHUB_CREATE_REPOSITORY',
    estimatedCost: 90,
    payload: {
      name: input.repoName,
      description: input.description,
      private: true,
      autoInit: true
    }
  };
}

export function githubCreateIssueAction(input: {
  repository: string;
  title: string;
  body: string;
}): GitHubBuildActionPlan {
  return {
    actionType: 'create_issue',
    toolkitSlug: 'github',
    toolSlug: 'GITHUB_CREATE_ISSUE',
    estimatedCost: 40,
    payload: {
      repository: input.repository,
      title: input.title,
      body: input.body
    }
  };
}

export function githubCreatePullRequestAction(input: {
  repository: string;
  title: string;
  body: string;
  head: string;
  base: string;
}): GitHubBuildActionPlan {
  return {
    actionType: 'create_pull_request',
    toolkitSlug: 'github',
    toolSlug: 'GITHUB_CREATE_PULL_REQUEST',
    estimatedCost: 55,
    payload: {
      repository: input.repository,
      title: input.title,
      body: input.body,
      head: input.head,
      base: input.base
    }
  };
}
