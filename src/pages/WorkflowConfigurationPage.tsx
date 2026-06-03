import React, { useEffect, useRef, useState } from 'react';
import {
  checkWorkflowMappingExists,
  deleteWorkflowMapping,
  getWorkflowEntityTypes,
  getWorkflowMappings,
  upsertWorkflowMapping,
  updateWorkflowMappingStatus,
} from '../services/api/workflowConfigService';
import {
  listWorkflowDefinitionSummaries,
  type WorkflowDefinitionSummary,
} from '../workflow/services/workitemService';
import '../components/shared/SharedDialogs.css';
import { Button } from '@/shared/components/ui/button';
import { PageHeader } from '@/shared/components/PageHeader';
import { WorkflowDefinitionCombobox } from '@/shared/components/ui/workflow-definition-combobox';
import { Checkbox } from '../shared/components/ui/checkbox';
import { Label } from '../shared/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select/select';
import { fromSelectValue, toSelectValue, SELECT_EMPTY } from '@/shared/lib/selectEmpty';
import { formatTimestampIST } from '../utils/dateUtils';
import './WorkflowConfigurationPage.css';

type EntityType = {
  id: number;
  name: string;
  tableName: string;
};

type Mapping = {
  id: number;
  entityTypeId: number;
  entityType: string;
  actionType: 'CREATE' | 'UPDATE' | 'DELETE';
  workflowId: number;
  workflowName: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string | null;
};

type ExistsResult = {
  exists: boolean;
  mappingId?: number;
  workflowId?: number;
  isActive?: boolean;
};

const ACTION_TYPES = ['CREATE', 'UPDATE', 'DELETE'] as const;

const WF_SUMMARY_PAGE_SIZE = 10;
const WF_SUMMARY_SORT = 'name,asc';

const WorkflowConfigurationPage = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [entityTypes, setEntityTypes] = useState<EntityType[]>([]);
  const [mappings, setMappings] = useState<Mapping[]>([]);

  const [wfSummaries, setWfSummaries] = useState<WorkflowDefinitionSummary[]>([]);
  const [wfSearchInput, setWfSearchInput] = useState('');
  const [wfSearchDebounced, setWfSearchDebounced] = useState('');
  const [wfListLoading, setWfListLoading] = useState(false);
  const [wfListLoadingMore, setWfListLoadingMore] = useState(false);
  const [wfHasNext, setWfHasNext] = useState(false);
  const wfListRef = useRef<HTMLDivElement>(null);
  const wfPageRef = useRef(0);
  const wfHasNextRef = useRef(false);
  const wfSearchDebouncedRef = useRef('');
  const wfReqIdRef = useRef(0);
  const wfListLoadingRef = useRef(false);
  const wfListLoadingMoreRef = useRef(false);
  const wfMoreInFlightRef = useRef(false);

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    mapping: Mapping | null;
    loading: boolean;
  }>({ open: false, mapping: null, loading: false });

  const [filters, setFilters] = useState({
    entityType: '',
    actionType: '',
    isActive: '',
  });

  const [form, setForm] = useState<{
    entityType: string;
    actionType: string;
    workflowId: number | '';
    isActive: boolean;
  }>({
    entityType: '',
    actionType: '',
    workflowId: '',
    isActive: true,
  });

  const [existingMapping, setExistingMapping] = useState<ExistsResult | null>(null);
  const [checkingExists, setCheckingExists] = useState(false);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [types, allMappings] = await Promise.all([getWorkflowEntityTypes(), getWorkflowMappings()]);
      setEntityTypes(types || []);
      setMappings(allMappings || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load Workflow Mappings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => setWfSearchDebounced(wfSearchInput.trim()), 320);
    return () => window.clearTimeout(t);
  }, [wfSearchInput]);

  useEffect(() => {
    wfSearchDebouncedRef.current = wfSearchDebounced;
  }, [wfSearchDebounced]);

  useEffect(() => {
    wfListLoadingRef.current = wfListLoading;
  }, [wfListLoading]);

  useEffect(() => {
    wfListLoadingMoreRef.current = wfListLoadingMore;
  }, [wfListLoadingMore]);

  useEffect(() => {
    wfReqIdRef.current += 1;
    const token = wfReqIdRef.current;
    setWfListLoading(true);
    setWfListLoadingMore(false);
    setWfHasNext(false);
    wfHasNextRef.current = false;
    setWfSummaries([]);
    wfPageRef.current = 0;

    const run = async () => {
      try {
        const res = await listWorkflowDefinitionSummaries({
          search: wfSearchDebounced,
          page: 0,
          size: WF_SUMMARY_PAGE_SIZE,
          sort: WF_SUMMARY_SORT,
        });
        if (token !== wfReqIdRef.current) return;
        setWfSummaries(res.content);
        setWfHasNext(res.hasNext);
        wfHasNextRef.current = res.hasNext;
        wfPageRef.current = 0;
      } catch (err: any) {
        if (token === wfReqIdRef.current) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              'Failed to load workflow definitions (check workflow API URL and workflow-token).',
          );
          setWfSummaries([]);
        }
      } finally {
        if (token === wfReqIdRef.current) setWfListLoading(false);
      }
    };
    void run();
  }, [wfSearchDebounced]);

  const loadMoreWorkflowSummaries = async () => {
    if (
      !wfHasNextRef.current ||
      wfListLoadingRef.current ||
      wfListLoadingMoreRef.current ||
      wfMoreInFlightRef.current
    ) {
      return;
    }
    wfMoreInFlightRef.current = true;
    setWfListLoadingMore(true);
    const nextPage = wfPageRef.current + 1;
    const search = wfSearchDebouncedRef.current;
    try {
      const res = await listWorkflowDefinitionSummaries({
        search,
        page: nextPage,
        size: WF_SUMMARY_PAGE_SIZE,
        sort: WF_SUMMARY_SORT,
      });
      setWfSummaries((prev) => [...prev, ...res.content]);
      setWfHasNext(res.hasNext);
      wfHasNextRef.current = res.hasNext;
      wfPageRef.current = nextPage;
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load more workflows');
    } finally {
      wfMoreInFlightRef.current = false;
      setWfListLoadingMore(false);
    }
  };

  const handleWfListScroll = () => {
    const el = wfListRef.current;
    if (!el || wfListLoadingRef.current || wfListLoadingMoreRef.current || !wfHasNextRef.current) return;
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 48) return;
    void loadMoreWorkflowSummaries();
  };

  const loadMappings = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getWorkflowMappings(filters);
      setMappings(data || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load mappings');
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = async () => {
    const next = { entityType: '', actionType: '', isActive: '' };
    setFilters(next);
    try {
      setLoading(true);
      const data = await getWorkflowMappings();
      setMappings(data || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to reset filters');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    const run = async () => {
      if (!form.entityType || !form.actionType) {
        setExistingMapping(null);
        return;
      }
      try {
        setCheckingExists(true);
        const exists = await checkWorkflowMappingExists(form.entityType, form.actionType);
        setExistingMapping(exists || { exists: false });
      } catch {
        setExistingMapping(null);
      } finally {
        setCheckingExists(false);
      }
    };
    run();
  }, [form.entityType, form.actionType]);

  const handleSave = async () => {
    if (!form.entityType || !form.actionType || !form.workflowId) {
      setError('Please select Entity Type, Action Type and Workflow Template');
      return;
    }
    const selectedWorkflow = wfSummaries.find(
      (wf) => String(wf.workflowId) === String(form.workflowId),
    );
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);
      await upsertWorkflowMapping({
        entityType: form.entityType,
        actionType: form.actionType,
        workflowId: form.workflowId,
        workflowName: selectedWorkflow?.name,
        isActive: form.isActive,
      });
      setSuccess('Workflow mapping saved');
      await loadMappings();
      setForm((prev) => ({ ...prev, workflowId: '' }));
      setWfSearchInput('');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to save mapping');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (mapping: Mapping) => {
    try {
      setError(null);
      setSuccess(null);
      await updateWorkflowMappingStatus(mapping.id, !mapping.isActive);
      setSuccess(`Mapping ${mapping.isActive ? 'deactivated' : 'activated'}`);
      await loadMappings();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to update mapping status');
    }
  };

  const handleDelete = async (mapping: Mapping) => {
    setDeleteDialog({ open: true, mapping, loading: false });
  };

  const closeDeleteDialog = () => {
    setDeleteDialog({ open: false, mapping: null, loading: false });
  };

  const confirmDelete = async () => {
    if (!deleteDialog.mapping) return;
    try {
      setError(null);
      setSuccess(null);
      setDeleteDialog((prev) => ({ ...prev, loading: true }));
      await deleteWorkflowMapping(deleteDialog.mapping.id);
      setSuccess('Workflow mapping removed');
      await loadMappings();
      closeDeleteDialog();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to remove mapping');
      setDeleteDialog((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="workflow-config-page">
      <PageHeader
        title="Workflow Mappings"
        description="Configure approval workflows for entity change requests (create, update, delete)."
      />

      {error && (
        <div className="workflow-config-alert error" role="alert">
          <span>{error}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setError(null)} aria-label="Close">
            ×
          </Button>
        </div>
      )}
      {success && (
        <div className="workflow-config-alert success" role="status">
          <span>{success}</span>
          <Button type="button" variant="ghost" size="icon" onClick={() => setSuccess(null)} aria-label="Close">
            ×
          </Button>
        </div>
      )}

      <section className="workflow-config-card">
        <h3>Manage Mapping</h3>
        <div className="workflow-config-row">
          <label className="workflow-config-field">
            <span>Entity Type</span>
            <Select
              value={toSelectValue(form.entityType)}
              onValueChange={(v) => setForm((prev) => ({ ...prev, entityType: fromSelectValue(v) }))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="Select Entity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>Select Entity</SelectItem>
                {entityTypes.map((entity) => (
                  <SelectItem key={entity.id} value={entity.name}>
                    {entity.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="workflow-config-field">
            <span>Action Type</span>
            <Select
              value={toSelectValue(form.actionType)}
              onValueChange={(v) => setForm((prev) => ({ ...prev, actionType: fromSelectValue(v) }))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="Select Action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>Select Action</SelectItem>
                {ACTION_TYPES.map((action) => (
                  <SelectItem key={action} value={action}>
                    {action}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="workflow-config-field">
            <span>Workflow Template</span>
            <WorkflowDefinitionCombobox
              value={form.workflowId}
              onValueChange={(workflowId) => setForm((prev) => ({ ...prev, workflowId }))}
              onClear={() => setForm((prev) => ({ ...prev, workflowId: '' }))}
              summaries={wfSummaries}
              search={wfSearchInput}
              onSearchChange={setWfSearchInput}
              loading={wfListLoading}
              loadingMore={wfListLoadingMore}
              hasNext={wfHasNext}
              listRef={wfListRef}
              onListScroll={handleWfListScroll}
            />
          </label>

          <div className="workflow-config-check">
            <Checkbox
              id="workflow-mapping-active"
              checked={form.isActive}
              onCheckedChange={(checked) => setForm((prev) => ({ ...prev, isActive: Boolean(checked) }))}
            />
            <Label htmlFor="workflow-mapping-active">Active</Label>
          </div>
        </div>

        <div className="workflow-config-actions">
          <Button type="button" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save Mapping'}
          </Button>
        </div>

        {(checkingExists || existingMapping?.exists) && (
          <div className="workflow-config-helper">
            {checkingExists && <span>Checking existing mapping…</span>}
            {!checkingExists && existingMapping?.exists && (
              <span>
                Existing mapping found for this entity/action
                {existingMapping.mappingId ? ` (ID: ${existingMapping.mappingId})` : ''}.
                Saving will replace active mapping.
              </span>
            )}
          </div>
        )}
      </section>

      <section className="workflow-config-card">
        <div className="workflow-config-list-head">
          <h3>Existing Mappings</h3>
          <div className="workflow-config-filter-actions">
            <Button type="button" onClick={loadMappings} disabled={loading}>
              Apply Filters
            </Button>
            <Button type="button" variant="secondary" onClick={clearFilters} disabled={loading}>
              Clear Filters
            </Button>
          </div>
        </div>

        <div className="workflow-config-row mb-5">
          <label className="workflow-config-field">
            <span>Entity Type</span>
            <Select
              value={toSelectValue(filters.entityType)}
              onValueChange={(v) => setFilters((prev) => ({ ...prev, entityType: fromSelectValue(v) }))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {entityTypes.map((entity) => (
                  <SelectItem key={entity.id} value={entity.name}>
                    {entity.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="workflow-config-field">
            <span>Action Type</span>
            <Select
              value={toSelectValue(filters.actionType)}
              onValueChange={(v) => setFilters((prev) => ({ ...prev, actionType: fromSelectValue(v) }))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                {ACTION_TYPES.map((action) => (
                  <SelectItem key={action} value={action}>
                    {action}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>

          <label className="workflow-config-field">
            <span>Status</span>
            <Select
              value={toSelectValue(filters.isActive)}
              onValueChange={(v) => setFilters((prev) => ({ ...prev, isActive: fromSelectValue(v) }))}
            >
              <SelectTrigger className="w-full min-w-0">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SELECT_EMPTY}>All</SelectItem>
                <SelectItem value="true">Active</SelectItem>
                <SelectItem value="false">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </label>
        </div>

        {loading ? (
          <div className="workflow-config-loading">
            <div className="auth-spinner" />
          </div>
        ) : (
          <div className="workflow-config-table-wrap">
            <table className="workflow-config-table">
              <thead>
                <tr>
                  <th>Entity</th>
                  <th>Action</th>
                  <th>Workflow</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {mappings.map((mapping) => (
                  <tr key={mapping.id}>
                    <td>{mapping.entityType}</td>
                    <td>{mapping.actionType}</td>
                    <td>{mapping.workflowName || mapping.workflowId}</td>
                    <td>
                      <span className={`workflow-config-pill ${mapping.isActive ? 'active' : 'inactive'}`}>
                        {mapping.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>{formatTimestampIST(mapping.createdAt)}</td>
                    <td>
                      <div className="workflow-config-table-actions">
                        <Button type="button" variant="outline" size="sm" onClick={() => handleToggleStatus(mapping)}>
                          {mapping.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button type="button" variant="destructiveSoft" size="sm" onClick={() => handleDelete(mapping)}>
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {mappings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="workflow-config-empty">
                      No mappings found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {deleteDialog.open && (
        <div className="shad-modal-overlay" onClick={closeDeleteDialog} aria-hidden="true">
          <div className="shad-modal" onClick={(e) => e.stopPropagation()}>
            <div className="shad-modal-header">
              <h3>Remove Mapping</h3>
              <Button type="button" variant="ghost" size="icon" className="shad-modal-close" onClick={closeDeleteDialog} aria-label="Close">
                ×
              </Button>
            </div>
            <div className="shad-modal-body">
              <div className="shad-alert warn" style={{ marginBottom: 10 }}>
                <strong>This action cannot be undone.</strong>
              </div>
              <div className="shad-muted">
                {deleteDialog.mapping
                  ? `Remove mapping for ${deleteDialog.mapping.entityType} / ${deleteDialog.mapping.actionType}?`
                  : null}
              </div>
            </div>
            <div className="shad-modal-footer">
              <Button type="button" variant="secondary" onClick={closeDeleteDialog} disabled={deleteDialog.loading}>
                Cancel
              </Button>
              <Button type="button" variant="destructive" onClick={confirmDelete} disabled={deleteDialog.loading}>
                {deleteDialog.loading ? 'Removing…' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkflowConfigurationPage;
