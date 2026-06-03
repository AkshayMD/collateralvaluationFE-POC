/**
 * Approval Page
 * Dashboard for viewing and managing approval tasks
 */
import { useState, useMemo, useCallback, useEffect } from 'react';
import { searchTasks, taskAction, getTaskComments, getTaskDecisions } from '../services/taskService';
import { PageHeader } from '@/shared/components/PageHeader';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select/select';
import { Input } from '@/shared/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import { Button } from '@/shared/components/ui/button';
import { ModalDialog } from '@/shared/components/ui/modal';
import { cn } from '@/shared/lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { formatTimestampIST } from '../../utils/dateUtils';
import WorkflowProgress from '../components/WorkflowProgress';
import MetricCard from '../../components/shared/MetricCard';
import './ApprovalPage.css';
import '../../pages/CreateAssetPage.css';

type TaskDetailStepDef = { key: string; label: string };

function buildTaskDetailSteps(task: Record<string, unknown> | null): TaskDetailStepDef[] {
  if (!task) return [];
  const steps: TaskDetailStepDef[] = [{ key: 'general', label: 'General' }];
  if (task.stepInstance) steps.push({ key: 'step', label: 'Step' });
  if (task.workflowInstance) steps.push({ key: 'workflow', label: 'Workflow' });
  if (task.workItem) steps.push({ key: 'workItem', label: 'Work item' });
  const decisions = task.decisions as unknown[] | undefined;
  const comments = task.comments as unknown[] | undefined;
  if ((decisions?.length ?? 0) > 0 || (comments?.length ?? 0) > 0) {
    const hasD = (decisions?.length ?? 0) > 0;
    const hasC = (comments?.length ?? 0) > 0;
    steps.push({
      key: 'activity',
      label: hasD && hasC ? 'Decisions & notes' : hasD ? 'Decisions' : 'Notes',
    });
  }
  return steps;
}

function TaskDetailStepper({
  steps,
  activeIndex,
  onStepClick,
}: {
  steps: TaskDetailStepDef[];
  activeIndex: number;
  onStepClick: (idx: number) => void;
}) {
  const denom = Math.max(1, steps.length - 1);
  const fraction = steps.length <= 1 ? 1 : activeIndex / denom;
  return (
    <div
      className="create-asset-stepper"
      role="tablist"
      aria-label="Task detail sections"
      style={{ ['--create-asset-step-fraction' as string]: String(fraction) }}
    >
      <div className="create-asset-stepper-track" aria-hidden="true">
        <div className="create-asset-stepper-track-bg" />
        <div className="create-asset-stepper-track-fill" />
      </div>
      <div className="create-asset-stepper-inner">
        {steps.map((s, idx) => (
          <button
            key={s.key}
            type="button"
            className="create-asset-stepper-item"
            onClick={() => onStepClick(idx)}
            aria-current={activeIndex === idx ? 'step' : undefined}
            aria-label={`${s.label}${activeIndex > idx ? ', completed' : activeIndex === idx ? ', current' : ''}`}
          >
            <span
              className={`create-asset-stepper-circle ${activeIndex === idx ? 'current' : ''} ${activeIndex > idx ? 'done' : ''}`}
            >
              {idx + 1}
            </span>
            <span className="create-asset-stepper-label">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Status color mapping (CSS class suffix)
const getStatusColor = (status: string | undefined) => {
  switch (status?.toUpperCase()) {
    case 'PENDING':
      return 'warning';
    case 'APPROVED':
      return 'success';
    case 'REJECTED':
      return 'error';
    case 'COMPLETED':
      return 'success';
    case 'IN_PROGRESS':
      return 'info';
    case 'IN_REVIEW':
      return 'info';
    case 'NOT_STARTED':
      return 'default';
    default:
      return 'default';
  }
};

const formatStatusLabel = (status: string | undefined) => {
  if (!status) return '—';
  const s = String(status).trim();
  if (!s) return '—';

  // Convert e.g. IN_REVIEW -> In Review, not_started -> Not Started
  return s
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

// Check if a task is overdue
const isOverdue = (dueAt: string | undefined | null, status: string | undefined) => {
  if (!dueAt || status?.toUpperCase() !== 'PENDING') return false;
  return new Date(dueAt) < new Date();
};

// Tab index → status value mapping
const TAB_LABELS = ['All', 'Pending', 'Approved', 'Rejected'] as const;

const TAB_STATUS_MAP = {
  0: null,       // All
  1: 'PENDING',
  2: 'APPROVED',
  3: 'REJECTED',
};

function ApprovalPage() {
  const { user } = useAuth();
  const tableColumns = 7;
  
  // ─── Search / Filter state ───
  const [searchText, setSearchText] = useState('');
  const [activeSearch, setActiveSearch] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [timeCheckIn, setTimeCheckIn] = useState('createdAt');
  // "Applied" filter values — only used in API call after user clicks Apply
  const [activeStartDate, setActiveStartDate] = useState('');
  const [activeEndDate, setActiveEndDate] = useState('');
  const [activeTimeCheckIn, setActiveTimeCheckIn] = useState('createdAt');

  // ─── Pagination state ───
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  // ─── Action state ───
  const [selectedTask, setSelectedTask] = useState(null);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState(null); // 'approve' or 'reject'
  const [comment, setComment] = useState('');
  const [showWorkflowProgress, setShowWorkflowProgress] = useState(false);
  const [selectedWorkItemId, setSelectedWorkItemId] = useState(null);
  const [taskDetailStep, setTaskDetailStep] = useState(0);

  // ─── Data state ───
  const [tasks, setTasks] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isActionPending, setIsActionPending] = useState(false);
  const [isTaskActivityLoading, setIsTaskActivityLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState(null);

  // Get approver ID from user email
  const approverId = user?.email || '';

  // Build search params (uses "active" filter values only)
  const searchParams = useMemo(() => {
    const params = {
      approverId: approverId,
      page,
      size: rowsPerPage,
    };
    const status = TAB_STATUS_MAP[tabValue];
    if (status) params.status = status;
    if (activeSearch) params.search = activeSearch;
    if (activeStartDate) {
      params.startTime = new Date(activeStartDate).getTime();
    }
    if (activeEndDate) {
      params.endTime = new Date(activeEndDate).getTime();
    }
    if ((activeStartDate || activeEndDate) && activeTimeCheckIn) {
      params.timeCheckIn = activeTimeCheckIn;
    }
    return params;
  }, [approverId, page, rowsPerPage, tabValue, activeSearch, activeStartDate, activeEndDate, activeTimeCheckIn]);

  // Fetch tasks
  const fetchTasks = useCallback(async () => {
    if (!approverId) {
      setTasks([]);
      setTotalElements(0);
      setTotalPages(0);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const response = await searchTasks(searchParams);
      setTasks(response.content || []);
      setTotalElements(response.totalElements || 0);
      setTotalPages(response.totalPages || 0);
    } catch (err) {
      console.error('Error fetching tasks:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load tasks');
      setTasks([]);
      setTotalElements(0);
      setTotalPages(0);
    } finally {
      setIsLoading(false);
    }
  }, [searchParams, approverId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const taskDetailSteps = useMemo(() => buildTaskDetailSteps(selectedTask), [selectedTask]);

  useEffect(() => {
    setTaskDetailStep(0);
  }, [selectedTask?.taskId]);

  useEffect(() => {
    if (taskDetailStep >= taskDetailSteps.length && taskDetailSteps.length > 0) {
      setTaskDetailStep(0);
    }
  }, [taskDetailStep, taskDetailSteps.length]);

  // ─── Handlers ───

  const handleApplyFilters = useCallback(() => {
    setActiveSearch(searchText.trim());
    setActiveStartDate(startDate);
    setActiveEndDate(endDate);
    setActiveTimeCheckIn(timeCheckIn);
    setPage(0);
  }, [searchText, startDate, endDate, timeCheckIn]);

  const handleSearchKeyPress = (e) => {
    if (e.key === 'Enter') handleApplyFilters();
  };

  const handleTabChange = (newValue) => {
    setTabValue(newValue);
    setPage(0); // Reset to first page when switching tabs
  };

  const handleChangePage = (newPage) => setPage(newPage);

  const handleClearFilters = () => {
    setSearchText('');
    setActiveSearch('');
    setStartDate('');
    setEndDate('');
    setTimeCheckIn('createdAt');
    setActiveStartDate('');
    setActiveEndDate('');
    setActiveTimeCheckIn('createdAt');
    setPage(0);
  };

  const handleOpenAction = (task, type) => {
    setSelectedTask(task);
    setActionType(type);
    setComment('');
    setActionDialogOpen(true);
  };

  const handleCloseAction = () => {
    setActionDialogOpen(false);
    setSelectedTask(null);
    setActionType(null);
    setComment('');
  };

  const handleConfirmAction = async () => {
    if (!selectedTask || !actionType) return;

    setIsActionPending(true);
    try {
      await taskAction(selectedTask.taskId, {
        comments: comment.trim() || null,
        decisionType: actionType === 'approve' ? 'APPROVED' : 'REJECTED',
      });
      
      handleCloseAction();
      setSuccessMessage(`Task ${actionType === 'approve' ? 'approved' : 'rejected'} successfully!`);
      setTimeout(() => setSuccessMessage(null), 5000);
      
      // Refresh tasks
      fetchTasks();
    } catch (err) {
      console.error('Error performing task action:', err);
      setError(`Failed to ${actionType} task: ${err.response?.data?.message || err.message}`);
    } finally {
      setIsActionPending(false);
    }
  };

  const handleViewTask = async (task) => {
    setSelectedTask({
      ...task,
      comments: task.comments || [],
      decisions: task.decisions || [],
    });
    setIsTaskActivityLoading(true);
    try {
      const [commentsResponse, decisionsResponse] = await Promise.all([
        getTaskComments(task.taskId, { page: 0, size: 10 }),
        getTaskDecisions(task.taskId, { page: 0, size: 10 }),
      ]);

      setSelectedTask((prev) => {
        if (!prev || prev.taskId !== task.taskId) return prev;
        return {
          ...prev,
          comments: commentsResponse?.content || [],
          decisions: decisionsResponse?.content || [],
        };
      });
    } catch (err) {
      console.error('Error fetching task comments/decisions:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load task activity');
    } finally {
      setIsTaskActivityLoading(false);
    }
  };

  const currentTaskDetailKey = taskDetailSteps[taskDetailStep]?.key ?? 'general';

  const renderTaskDetailBody = () => {
    if (!selectedTask) return null;
    switch (currentTaskDetailKey) {
      case 'general':
        return (
          <div className="approval-detail-grid">
            <div><span>Status</span><span className="approval-detail-value">{formatStatusLabel(selectedTask.status) || 'Unknown'}</span></div>
            <div><span>Approver</span><span className="approval-detail-value">{selectedTask.approverId || approverId || '—'}</span></div>
            {selectedTask.approverType && <div><span>Approver Type</span><span className="approval-detail-value">{selectedTask.approverType}</span></div>}
            {selectedTask.createdBy && <div><span>Created By</span><span className="approval-detail-value">{selectedTask.createdBy}</span></div>}
            <div><span>Created</span><span className="approval-detail-value">{formatTimestampIST(selectedTask.createdAt)}</span></div>
            <div><span>Due Date</span><span className="approval-detail-value">{formatTimestampIST(selectedTask.dueAt)}{isOverdue(selectedTask.dueAt, selectedTask.status) ? ' (OVERDUE)' : ''}</span></div>
            {selectedTask.actedAt && <div><span>Acted At</span><span className="approval-detail-value">{formatTimestampIST(selectedTask.actedAt)}</span></div>}
          </div>
        );
      case 'step':
        return selectedTask.stepInstance ? (
          <div className="approval-detail-grid">
            <div><span>Step Name</span><span className="approval-detail-value">{selectedTask.stepInstance.stepName}</span></div>
            {selectedTask.stepInstance.stepOrder != null && (
              <div><span>Step Order</span><span className="approval-detail-value">{selectedTask.stepInstance.stepOrder}</span></div>
            )}
          </div>
        ) : null;
      case 'workflow':
        return selectedTask.workflowInstance ? (
          <div className="approval-detail-grid">
            <div><span>Workflow Name</span><span className="approval-detail-value">{selectedTask.workflowInstance.workflowName}</span></div>
            {selectedTask.workflowInstance.workflowStatus && (
              <div><span>Status</span><span className="approval-detail-value">{formatStatusLabel(selectedTask.workflowInstance.workflowStatus)}</span></div>
            )}
          </div>
        ) : null;
      case 'workItem':
        return selectedTask.workItem ? (
          <div className="approval-detail-grid">
            {selectedTask.workItem.type && <div><span>Type</span><span className="approval-detail-value">{selectedTask.workItem.type}</span></div>}
            {selectedTask.workItem.workItemStatus && (
              <div><span>Status</span><span className="approval-detail-value">{formatStatusLabel(selectedTask.workItem.workItemStatus)}</span></div>
            )}
            {selectedTask.workItem.currentVersion != null && (
              <div><span>Version</span><span className="approval-detail-value">v{selectedTask.workItem.currentVersion}</span></div>
            )}
          </div>
        ) : null;
      case 'activity':
        return (
          <>
            {isTaskActivityLoading && (
              <div className="approval-block approval-block--first">
                <div className="approval-skeleton-row" />
              </div>
            )}
            {selectedTask.decisions && selectedTask.decisions.length > 0 && (
              <div className="approval-block approval-block--first">
                <h4>Decisions ({selectedTask.decisions.length})</h4>
                <div className="approval-list">
                  {selectedTask.decisions.map((d, idx) => (
                    <div key={d.decisionId || idx} className="approval-list-item">
                      <span className="approval-detail-value">{formatStatusLabel(d.decision)}</span> by {d.decidedBy} on {formatTimestampIST(d.decidedAt)}
                      {d.comments && <p>“{d.comments}”</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
            {selectedTask.comments && selectedTask.comments.length > 0 && (
              <div className={selectedTask.decisions?.length ? 'approval-block' : 'approval-block approval-block--first'}>
                <h4>Comments ({selectedTask.comments.length})</h4>
                <div className="approval-list">
                  {selectedTask.comments.map((c, idx) => {
                    const commentText = typeof c === 'string' ? c : c.comment || c.text || '';
                    const commentedBy = c.commentedBy || c.commented_by || c.user || 'Unknown';
                    const commentedAt = c.commentedAt || c.commented_at || c.timestamp || c.createdAt;
                    return (
                      <div key={c.commentId || idx} className="approval-list-item">
                        {commentText && <p>{commentText}</p>}
                        <span>
                          {commentedBy ? `by ${commentedBy}` : ''}
                          {commentedBy && commentedAt ? ' ' : ''}
                          {commentedAt ? `on ${formatTimestampIST(commentedAt)}` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {!isTaskActivityLoading &&
              (!selectedTask.decisions || selectedTask.decisions.length === 0) &&
              (!selectedTask.comments || selectedTask.comments.length === 0) && (
                <div className="approval-empty">No decisions or comments found for this task.</div>
              )}
          </>
        );
      default:
        return null;
    }
  };

  const totalCount = Math.max(0, totalElements || 0);
  const from = totalCount === 0 ? 0 : page * rowsPerPage + 1;
  const to = Math.min(totalCount, (page + 1) * rowsPerPage);
  const canPrev = page > 0;
  const canNext = page + 1 < Math.max(totalPages, 1);

  const hasActiveFilters = activeSearch || activeStartDate || activeEndDate;
  const hasPendingFilterChanges =
    searchText.trim() !== activeSearch ||
    startDate !== activeStartDate ||
    endDate !== activeEndDate ||
    timeCheckIn !== activeTimeCheckIn;

  const skeletonRows = Array.from({ length: rowsPerPage });

  // Show loading skeleton if user is not yet loaded
  if (!user) {
    return (
      <div className="approval-loading">
        <div className="approval-page-skeleton">
          <div className="approval-skeleton approval-skeleton-title" />
          <div className="approval-skeleton approval-skeleton-subtitle" />
          <div className="approval-skeleton-grid">
            <div className="approval-skeleton approval-skeleton-card" />
            <div className="approval-skeleton approval-skeleton-card" />
            <div className="approval-skeleton approval-skeleton-card" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {successMessage && (
        <div className="approval-alert success" role="status">
          <span>{successMessage}</span>
          <Button type="button" variant="ghost" size="sm" className="h-8 min-w-8 px-2" onClick={() => setSuccessMessage(null)} aria-label="Dismiss">
            ×
          </Button>
        </div>
      )}

      <PageHeader
        title="Approvals"
        description="Review pending workflow tasks, approve or reject actions, and open the flow for any work item."
      />

      {error && (
        <div className="approval-alert error" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="sm" className="h-8 min-w-8 px-2" onClick={() => setError(null)} aria-label="Dismiss">
            ×
          </Button>
        </div>
      )}

      {approverId && (
        <>
          <div className="approval-metrics">
            <MetricCard title="Total Tasks" value={isLoading ? <span className="approval-skeleton approval-skeleton-inline" /> : totalElements} />
            <MetricCard title="Page" value={isLoading ? <span className="approval-skeleton approval-skeleton-inline" /> : (totalPages > 0 ? `${page + 1} / ${totalPages}` : '0')} />
            <MetricCard title="Showing" value={isLoading ? <span className="approval-skeleton approval-skeleton-inline" /> : tasks.length} />
          </div>

          <section className="approval-card">
            <div className="approval-card-top">
              <div className="approval-user-chip-wrap">
                <span className="approval-user-label">Tasks for:</span>
                <span className="approval-user-chip">{approverId}</span>
              </div>
              <div className="approval-tools">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={cn(hasActiveFilters && 'border-[#003563] bg-slate-100 text-[#003563]')}
                  onClick={() => setShowFilters(!showFilters)}
                  title={showFilters ? 'Hide Filters' : 'Show Filters'}
                >
                  Filter
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={fetchTasks} disabled={isLoading} title="Refresh tasks">
                  Refresh
                </Button>
              </div>
            </div>

            {showFilters && (
              <div className="approval-filter-panel">
                <div className="approval-search-row">
                  <Input
                    placeholder="Search by step name, workflow name..."
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyDown={handleSearchKeyPress}
                  />
                </div>
                <div className="approval-filter-row">
                  <label className="shad-filter-field">
                    <span>Start Date & Time</span>
                    <Input type="datetime-local" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                  </label>
                  <label className="shad-filter-field">
                    <span>End Date & Time</span>
                    <Input type="datetime-local" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                  </label>
                  <label className="shad-filter-field">
                    <span>Date Field</span>
                    <Select value={timeCheckIn} onValueChange={setTimeCheckIn}>
                      <SelectTrigger className="w-full min-w-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="createdAt">Created At</SelectItem>
                        <SelectItem value="dueAt">Due At</SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                </div>
                <div className="approval-filter-actions">
                  {hasPendingFilterChanges && <span className="approval-filter-hint">Filters changed - click Apply</span>}
                  <Button type="button" onClick={handleApplyFilters}>
                    Apply Filters
                  </Button>
                  {hasActiveFilters && (
                    <Button type="button" variant="secondary" onClick={handleClearFilters}>
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}

          </section>

          <Tabs
            value={TAB_LABELS[tabValue]}
            onValueChange={(v) => {
              const idx = TAB_LABELS.indexOf(v as (typeof TAB_LABELS)[number]);
              if (idx !== -1) handleTabChange(idx);
            }}
            className="gap-0"
          >
            <TabsList
              aria-label="Filter tasks by status"
              className="mb-5 h-auto min-h-9 w-fit max-w-full flex-wrap justify-start gap-0.5 rounded-[14px] !border !border-[#e2e5eb] !bg-[#e8eaef] text-[#4b5563]"
            >
              {TAB_LABELS.map((label) => (
                <TabsTrigger
                  key={label}
                  compact
                  value={label}
                  className="rounded-[10px] px-2.5 py-1 text-sm font-semibold !text-[#4b5563] data-[state=active]:!text-[#111827]"
                >
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <section className="approval-card approval-table-card">
            {isLoading ? (
              <div className="approval-table-wrap">
                <table className="approval-table">
                  <thead>
                    <tr>
                      <th>Work Item</th>
                      <th>Task Status</th>
                      <th>Created</th>
                      <th>Due Date</th>
                      <th>Acted At</th>
                      <th>Details</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {skeletonRows.map((_, idx) => (
                      <tr key={`skeleton-${idx}`}>
                        <td colSpan={tableColumns}>
                          <div className="approval-skeleton-row" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : tasks.length === 0 ? (
              <div className="approval-empty">
                {tabValue === 0
                  ? 'No tasks found for this approver.'
                  : `No ${['', 'pending', 'approved', 'rejected'][tabValue]} tasks.`}
              </div>
            ) : (
              <>
                <div className="approval-table-wrap">
                  <table className="approval-table">
                    <thead>
                      <tr>
                        <th>Work Item</th>
                        <th>Task Status</th>
                        <th>Created</th>
                        <th>Due Date</th>
                        <th>Acted At</th>
                        <th>Details</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tasks.map((task) => {
                        const overdue = isOverdue(task.dueAt, task.status);
                        const wiType = task.workItem?.type;
                        return (
                          <tr key={task.taskId} className={overdue ? 'overdue' : ''}>
                            <td>{wiType ? <span className="approval-pill">{wiType}</span> : '-'}</td>
                            <td>
                              <span className={`approval-status ${getStatusColor(task.status)}`}>{formatStatusLabel(task.status) || 'Unknown'}</span>
                              {overdue && <span className="approval-overdue">OVERDUE</span>}
                            </td>
                            <td>{formatTimestampIST(task.createdAt)}</td>
                            <td className={overdue ? 'danger' : ''}>{formatTimestampIST(task.dueAt)}</td>
                            <td>{formatTimestampIST(task.actedAt)}</td>
                            <td>
                              <Button type="button" variant="outline" size="sm" onClick={() => handleViewTask(task)}>
                                View
                              </Button>
                            </td>
                            <td>
                              <div className="approval-row-actions">
                                {task.status?.toUpperCase() === 'PENDING' && (
                                  <>
                                    <Button
                                      type="button"
                                      variant="successSoft"
                                      size="sm"
                                      onClick={() => handleOpenAction(task, 'approve')}
                                      disabled={isActionPending}
                                    >
                                      Approve
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="destructiveSoft"
                                      size="sm"
                                      onClick={() => handleOpenAction(task, 'reject')}
                                      disabled={isActionPending}
                                    >
                                      Reject
                                    </Button>
                                  </>
                                )}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const workItemId = task.workItem?.workItemId || task.workItemId;
                                    if (workItemId) {
                                      if (showWorkflowProgress && selectedWorkItemId === workItemId) {
                                        setShowWorkflowProgress(false);
                                        setSelectedWorkItemId(null);
                                      } else {
                                        setSelectedWorkItemId(workItemId);
                                        setShowWorkflowProgress(true);
                                      }
                                    } else {
                                      setError('No work item found for this task.');
                                      setTimeout(() => setError(null), 5000);
                                    }
                                  }}
                                >
                                  Flow
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="approval-pagination">
                  <div className="approval-pagination-summary">Showing {from}-{to} of {totalCount}</div>
                  <div className="approval-page-btns">
                    <Button type="button" variant="outline" size="sm" onClick={() => handleChangePage(page - 1)} disabled={!canPrev}>
                      Previous
                    </Button>
                    <span className="approval-page-indicator">Page {totalPages > 0 ? page + 1 : 0} of {totalPages}</span>
                    <Button type="button" variant="outline" size="sm" onClick={() => handleChangePage(page + 1)} disabled={!canNext}>
                      Next
                    </Button>
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {actionDialogOpen && (
        <ModalDialog open onClose={handleCloseAction} className={cn('create-asset-modal', 'approval-modal-shell', 'approval-modal-shell--sm')}>
          <div
            className={cn(
              'approval-tone-header',
              actionType === 'approve' ? 'approval-tone-header--success' : 'approval-tone-header--danger',
            )}
          >
            <h2 id="approval-action-title">{actionType === 'approve' ? 'Approve Task' : 'Reject Task'}</h2>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="approval-tone-header-close"
              onClick={handleCloseAction}
              aria-label="Close dialog"
            >
              ×
            </Button>
          </div>
          <div className="create-asset-modal-body">
            {selectedTask && (
              <div className="approval-modal-section">
                <div><span>Step Name</span><span className="approval-detail-value">{selectedTask.stepInstance?.stepName || selectedTask.stepName || '—'}</span></div>
                <div><span>Workflow</span><span className="approval-detail-value">{selectedTask.workflowInstance?.workflowName || '—'}</span></div>
                {selectedTask.dueAt && (
                  <div><span>Due Date</span><span className="approval-detail-value">{formatTimestampIST(selectedTask.dueAt)}{isOverdue(selectedTask.dueAt, selectedTask.status) ? ' (OVERDUE)' : ''}</span></div>
                )}
              </div>
            )}
            <label className="shad-filter-field">
              <span>Comment (optional)</span>
              <textarea
                className="create-asset-textarea"
                placeholder={actionType === 'approve' ? 'Add approval notes...' : 'Add reason for rejection...'}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
          </div>
          <div className="create-asset-modal-footer">
            <Button type="button" variant="secondary" onClick={handleCloseAction} disabled={isActionPending}>
              Cancel
            </Button>
            <Button
              type="button"
              variant={actionType === 'approve' ? 'success' : 'destructive'}
              onClick={handleConfirmAction}
              disabled={isActionPending}
            >
              {isActionPending ? 'Processing...' : actionType === 'approve' ? 'Approve' : 'Reject'}
            </Button>
          </div>
        </ModalDialog>
      )}

      {!!selectedTask && !actionDialogOpen && (
        <ModalDialog open onClose={() => setSelectedTask(null)} className={cn('create-asset-modal', 'approval-modal-shell', 'approval-modal-shell--md')}>
          <div className="create-asset-modal-header">
            <h1 id="approval-detail-title">Task Details</h1>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="create-asset-modal-close"
              onClick={() => setSelectedTask(null)}
              aria-label="Close dialog"
            >
              ×
            </Button>
          </div>
          {taskDetailSteps.length > 0 && (
            <TaskDetailStepper steps={taskDetailSteps} activeIndex={taskDetailStep} onStepClick={setTaskDetailStep} />
          )}
          <div className="create-asset-modal-body">{renderTaskDetailBody()}</div>
          <div className="create-asset-modal-footer">
            {selectedTask?.status?.toUpperCase() === 'PENDING' && (
              <>
                <Button type="button" variant="success" onClick={() => handleOpenAction(selectedTask, 'approve')}>
                  Approve
                </Button>
                <Button type="button" variant="destructive" onClick={() => handleOpenAction(selectedTask, 'reject')}>
                  Reject
                </Button>
              </>
            )}
            <Button type="button" variant="secondary" onClick={() => setSelectedTask(null)}>
              Close
            </Button>
          </div>
        </ModalDialog>
      )}

      {showWorkflowProgress && !!selectedWorkItemId && (
        <ModalDialog
          open
          onClose={() => {
            setShowWorkflowProgress(false);
            setSelectedWorkItemId(null);
          }}
          className={cn('create-asset-modal', 'approval-modal-shell', 'approval-modal-shell--xl')}
        >
          <div className="create-asset-modal-header">
            <h1 id="approval-flow-title">Workflow Progress</h1>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="create-asset-modal-close"
              onClick={() => {
                setShowWorkflowProgress(false);
                setSelectedWorkItemId(null);
              }}
              aria-label="Close dialog"
            >
              ×
            </Button>
          </div>
          <div className="create-asset-modal-body approval-flow-body">
            {selectedWorkItemId && <WorkflowProgress workItemId={selectedWorkItemId} embedded />}
          </div>
        </ModalDialog>
      )}
    </>
  );
}

export default ApprovalPage;
