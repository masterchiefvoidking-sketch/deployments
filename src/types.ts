/**
 * Core types for the deployment engineering machine.
 *
 * Deployment models the movement of verified artifacts into target environments.
 * It does not build, test, package, or define environments.
 */

/** Lifecycle status of a deployment run. */
export type DeploymentStatus =
  | 'planned'
  | 'ready'
  | 'running'
  | 'succeeded'
  | 'failed'
  | 'rolled_back'
  | 'cancelled';

/** Assessed risk level for a deployment or rollback. */
export type DeploymentRisk = 'low' | 'medium' | 'high' | 'critical';

/** Supported provider kinds for future adapter integrations. */
export type DeploymentProviderType =
  | 'vercel'
  | 'netlify'
  | 'github-pages'
  | 'docker'
  | 'local-server'
  | 'static-export'
  | 'cloud-vm'
  | 'custom';

/** Reference to a verified artifact produced by the packages/build pipeline. */
export interface ArtifactReference {
  id: string;
  uri: string;
  digest?: string;
  packageName?: string;
  version?: string;
}

/** Evidence that an artifact passed verification (testing, qualification, etc.). */
export interface VerificationEvidence {
  id: string;
  source: string;
  uri?: string;
  summary: string;
  passedAt: string;
}

/** Reference to a target environment defined in the environments repository. */
export interface TargetEnvironment {
  id: string;
  name: string;
  environmentRef: string;
}

/** Strategy for rolling back a deployment. */
export type RollbackStrategy =
  | { type: 'previous_artifact'; artifactRef: ArtifactReference }
  | { type: 'snapshot'; snapshotId: string }
  | { type: 'provider_rollback'; providerOperationId: string }
  | { type: 'custom'; description: string };

/** Explicit acknowledgment that no rollback strategy is available. */
export interface NoRollbackReason {
  explicit: true;
  reason: string;
  acknowledgedBy?: string;
}

/** Rollback policy: either a strategy or an explicit no-rollback reason. */
export type RollbackPolicy =
  | { strategy: RollbackStrategy }
  | { noRollback: NoRollbackReason };

/** A planned deployment of a verified artifact into a target environment. */
export interface DeploymentPlan {
  id: string;
  createdAt: string;
  artifact: ArtifactReference;
  target: TargetEnvironment;
  rollback: RollbackPolicy;
  verification: VerificationEvidence;
  risk: DeploymentRisk;
  provider?: DeploymentProviderType;
  metadata?: Record<string, unknown>;
}

/** A deployment target binding an environment to a provider configuration. */
export interface DeploymentTarget {
  id: string;
  environment: TargetEnvironment;
  provider: DeploymentProviderType;
  configuration: Record<string, unknown>;
  createdAt: string;
}

/** Details preserved when a deployment fails. */
export interface DeploymentFailureDetails {
  code: string;
  message: string;
  details?: Record<string, unknown>;
  occurredAt: string;
}

/** An execution of a deployment plan against a target. */
export interface DeploymentRun {
  id: string;
  planId: string;
  targetId: string;
  status: DeploymentStatus;
  startedAt?: string;
  completedAt?: string;
  failureDetails?: DeploymentFailureDetails;
  metadata?: Record<string, unknown>;
}

/** Recorded outcome of a deployment run. */
export interface DeploymentResult {
  runId: string;
  status: DeploymentStatus;
  deployedAt?: string;
  artifactUri: string;
  targetEnvironment: string;
  evidence: VerificationEvidence;
  risk: DeploymentRisk;
  failureDetails?: DeploymentFailureDetails;
  summary: string;
  recordedAt: string;
}

/** A plan to roll back a completed or failed deployment. */
export interface RollbackPlan {
  id: string;
  deploymentRunId: string;
  strategy: RollbackStrategy;
  target: TargetEnvironment;
  risk: DeploymentRisk;
  createdAt: string;
  reason: string;
}

/** Summary report of a deployment lifecycle. */
export interface DeploymentReport {
  run: DeploymentRun;
  plan: DeploymentPlan;
  result?: DeploymentResult;
  rollbackPlan?: RollbackPlan;
  summary: string;
  generatedAt: string;
}

/** Validation issue found during plan or result checks. */
export interface ValidationIssue {
  code: string;
  message: string;
  field?: string;
}

/** Result of a validation operation. */
export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

/** Base adapter contract for future provider integrations. */
export interface DeploymentProvider {
  type: DeploymentProviderType;
  name: string;
  validateTarget(target: DeploymentTarget): ValidationResult;
}

/** Result from a provider planning operation (future integration). */
export interface ProviderPlanResult {
  accepted: boolean;
  providerOperationId?: string;
  message: string;
}

/** Result from a provider deploy operation (future integration). */
export interface ProviderDeployResult {
  success: boolean;
  providerOperationId?: string;
  deployedUri?: string;
  message: string;
  failureDetails?: DeploymentFailureDetails;
}

/** Result from a provider rollback operation (future integration). */
export interface ProviderRollbackResult {
  success: boolean;
  providerOperationId?: string;
  message: string;
  failureDetails?: DeploymentFailureDetails;
}

/** Input for creating a deployment plan. */
export interface CreateDeploymentPlanInput {
  artifact: ArtifactReference;
  target: TargetEnvironment;
  rollback: RollbackPolicy;
  verification: VerificationEvidence;
  risk: DeploymentRisk;
  provider?: DeploymentProviderType;
  metadata?: Record<string, unknown>;
}

/** Input for creating a deployment target. */
export interface CreateDeploymentTargetInput {
  environment: TargetEnvironment;
  provider: DeploymentProviderType;
  configuration?: Record<string, unknown>;
}

/** Input for creating a deployment run. */
export interface CreateDeploymentRunInput {
  plan: DeploymentPlan;
  target: DeploymentTarget;
  status?: DeploymentStatus;
}

/** Input for recording a deployment result. */
export interface RecordDeploymentResultInput {
  run: DeploymentRun;
  plan: DeploymentPlan;
  status: DeploymentStatus;
  summary: string;
  deployedAt?: string;
  failureDetails?: DeploymentFailureDetails;
}

/** Input for creating a rollback plan. */
export interface CreateRollbackPlanInput {
  deploymentRunId: string;
  strategy: RollbackStrategy;
  target: TargetEnvironment;
  risk: DeploymentRisk;
  reason: string;
}

/** Input for summarizing a deployment. */
export interface SummarizeDeploymentInput {
  run: DeploymentRun;
  plan: DeploymentPlan;
  result?: DeploymentResult;
  rollbackPlan?: RollbackPlan;
}
