export const defaultWorkflow = [
  'validate_bearer_token',
  'verify_claim_scope',
  'check_route_role_requirements',
  'forward_scoped_headers',
  'emit_gateway_audit_event'
] as const;
