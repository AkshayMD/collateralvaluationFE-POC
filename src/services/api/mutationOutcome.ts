import type { AxiosResponse } from 'axios';

/** Payload returned in `data` when maker-checker stages the mutation (HTTP 202). */
export type StagedWorkflowPayload = {
  changeRequestId?: number;
  workflowId?: string;
  workflowInstanceId?: string;
  status?: string;
};

export type MutationOutcome<T> =
  | { staged: true; message?: string; data: StagedWorkflowPayload }
  | { staged: false; data: T };

export function interpretMutationResponse<T>(response: AxiosResponse<{ message?: string; data?: T }>): MutationOutcome<T> {
  if (response.status === 202) {
    return {
      staged: true,
      message: response.data?.message,
      data: (response.data?.data ?? {}) as StagedWorkflowPayload,
    };
  }
  return { staged: false, data: response.data?.data as T };
}

export function formatStagedWorkflowNotice(outcome: { message?: string; data: StagedWorkflowPayload }): string {
  const lines: string[] = [];
  if (outcome.message) lines.push(outcome.message);
  if (outcome.data.changeRequestId != null) {
    lines.push(`Change request ID: ${outcome.data.changeRequestId}`);
  }
  if (outcome.data.workflowInstanceId) {
    lines.push(`Workflow instance: ${outcome.data.workflowInstanceId}`);
  }
  if (outcome.data.status) {
    lines.push(`Status: ${outcome.data.status}`);
  }
  return lines.join('\n') || 'Request submitted for approval.';
}
