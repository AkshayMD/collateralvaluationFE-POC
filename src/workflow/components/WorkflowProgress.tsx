/**
 * Workflow Progress Component
 * Displays workflow progress information for a workitem with ReactFlow visualization
 */
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Box,
  Paper,
  Typography,
  Chip,
  Stack,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Grid,
  IconButton,
  Tooltip,
} from '@mui/material';
import { ExpandMore, Refresh } from '@mui/icons-material';
import { getWorkflowProgress, getWorkflowDefinition } from '../services/workitemService';
import { formatTimestampIST } from '../../utils/dateUtils';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  ReactFlowProvider,
} from 'reactflow';
import 'reactflow/dist/style.css';
import './WorkflowProgress.css';
import '../../styles/NodeTypes.css';
import { stagesToNodes, stagesToEdges, stepsToNodes, stepsToEdges, getAllStepsFromStages, mapWorkflowToUI } from '../../utils/workflowMapper';
import { getLayoutedElements, mergePositions, WORKFLOW_LAYOUT_CONFIG } from '../../utils/workflowLayout';
import StartNode from '../NodeTypes/StartNode';
import StepNode from '../NodeTypes/StepNode';
import StageNode from '../NodeTypes/StageNode';
import EndNode from '../NodeTypes/EndNode';

const getStatusChip = (status) => {
  const statusMap = {
    DRAFT: { label: 'Draft', color: 'default' },
    SUBMITTED: { label: 'Submitted', color: 'default' },
    IN_REVIEW: { label: 'In Review', color: 'default' },
    IN_PROGRESS: { label: 'In Progress', color: 'warning' },
    COMPLETED: { label: 'Completed', color: 'success' },
    NOT_STARTED: { label: 'Not Started', color: 'default' },
    REJECTED: { label: 'Rejected', color: 'error' },
    FAILED: { label: 'Failed', color: 'error' },
  };
  const statusInfo = statusMap[status] || { label: status, color: 'default' };
  return (
    <Chip
      label={statusInfo.label}
      color={statusInfo.color}
      size="small"
      variant={statusInfo.color === 'default' ? 'outlined' : 'filled'}
      sx={
        statusInfo.color === 'default'
          ? {
              borderColor: '#cbd5e1',
              color: '#334155',
              bgcolor: '#ffffff',
              fontWeight: 600,
              fontSize: '0.7rem',
            }
          : { fontWeight: 600, fontSize: '0.7rem' }
      }
    />
  );
};

// Inner component that uses ReactFlow hooks (must be inside ReactFlowProvider)
function WorkflowDiagram({ workflow, progress, isLoadingWorkflow }) {
  const nodeTypes = useMemo(
    () => ({
      startNode: StartNode,
      stepNode: StepNode,
      stageNode: StageNode,
      endNode: EndNode,
    }),
    []
  );

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const hasCustomPositionsRef = useRef(false);

  // Build ReactFlow diagram from workflow definition and overlay progress
  useEffect(() => {
    if (!workflow?.stages || workflow.stages.length === 0) {
      // Fallback: if no stages but has steps (legacy), use step-based visualization
      const allSteps = getAllStepsFromStages(workflow);
      if (!allSteps || allSteps.length === 0) {
        setNodes([]);
        setEdges([]);
        return;
      }

      // Build diagram from workflow definition (legacy steps)
      const flowNodes = stepsToNodes(allSteps, workflow.name);
      const flowEdges = stepsToEdges(allSteps);

      // Step 1: Apply layout engine to compute positions (always compute, even if we have saved positions)
      const { nodes: computedNodes, edges: layoutedEdges } = getLayoutedElements(
        flowNodes,
        flowEdges,
        WORKFLOW_LAYOUT_CONFIG
      );

      // Step 2: Merge with saved positions if available (priority: saved > computed)
      const visualStructure = workflow.visualStructure || workflow.visualstructure;
      const hasSavedPositions = visualStructure?.positions && 
        typeof visualStructure.positions === 'object' &&
        Object.keys(visualStructure.positions).filter(k => k !== 'lastUpdated').length > 0;
      
      hasCustomPositionsRef.current = !!hasSavedPositions;
      
      // Merge positions: saved positions take priority over computed positions
      const layoutedNodes = mergePositions(computedNodes, visualStructure);

      // Overlay progress status
      const updatedNodes = layoutedNodes.map((node) => {
        const nodeData = {
          ...node.data,
          isCompleted: false,
          isCurrent: false,
          isFailed: false,
          stepStatus: null,
        };

        // Overlay progress status for step nodes
        if (node.type === 'stepNode' && progress?.steps) {
          const stepId = node.data.step?.id || node.data.step?.stepId;
          if (stepId) {
            const stepInst = progress.steps.find((s) => s.stepId === stepId);
            if (stepInst) {
              nodeData.stepStatus = stepInst.status;
              if (stepInst.status === 'FAILED' || stepInst.status === 'REJECTED') {
                nodeData.isFailed = true;
              } else if (stepInst.status === 'COMPLETED') {
                nodeData.isCompleted = true;
              } else if (stepInst.status === 'IN_PROGRESS') {
                nodeData.isCurrent = true;
              }
            }
          }
        }

        return {
          ...node,
          data: nodeData,
        };
      });

      setNodes(updatedNodes);
      setEdges(layoutedEdges);
      return;
    }

    // Use stages-based visualization
    const flowNodes = stagesToNodes(workflow.stages, workflow.name);
    const flowEdges = stagesToEdges(workflow.stages);

    // Step 1: Apply layout engine to compute positions (always compute, even if we have saved positions)
    const { nodes: computedNodes, edges: layoutedEdges } = getLayoutedElements(
      flowNodes,
      flowEdges,
      WORKFLOW_LAYOUT_CONFIG
    );

    // Step 2: Merge with saved positions if available (priority: saved > computed)
    const visualStructure = workflow.visualStructure || workflow.visualstructure;
    const hasSavedPositions = visualStructure?.positions && 
      typeof visualStructure.positions === 'object' &&
      Object.keys(visualStructure.positions).filter(k => k !== 'lastUpdated').length > 0;
    
    hasCustomPositionsRef.current = !!hasSavedPositions;
    
    // Merge positions: saved positions take priority over computed positions
    const layoutedNodes = mergePositions(computedNodes, visualStructure);

    // Build progress lookup maps
    const progressStepMap = new Map();
    if (progress?.steps && Array.isArray(progress.steps)) {
      progress.steps.forEach((stepInst) => {
        progressStepMap.set(stepInst.stepId, stepInst);
      });
    }

    // Overlay progress status - IMPORTANT: Preserve positions from layoutedNodes
    const updatedNodes = layoutedNodes.map((node) => {
      const nodeData = { ...node.data };

      // Initialize default state
      if (node.type === 'stageNode') {
        nodeData.isCompleted = false;
        nodeData.isCurrent = false;
        nodeData.isFailed = false;

        // Check if all steps in stage are completed
        const stageSteps = node.data.steps || node.data.stage?.steps || [];
        if (stageSteps.length > 0) {
          const stepStatuses = stageSteps.map((step) => {
            const stepInst = progressStepMap.get(step.stepId || step.id);
            return stepInst?.status;
          });

          const allCompleted = stepStatuses.every((status) => status === 'COMPLETED');
          const anyFailed = stepStatuses.some((status) => status === 'FAILED' || status === 'REJECTED');
          const anyInProgress = stepStatuses.some((status) => status === 'IN_PROGRESS');

          if (anyFailed) {
            nodeData.isFailed = true;
          } else if (allCompleted && stepStatuses.length > 0) {
            nodeData.isCompleted = true;
          } else if (anyInProgress) {
            nodeData.isCurrent = true;
          }
        }
      } else if (node.type === 'stepNode') {
        nodeData.isCompleted = false;
        nodeData.isCurrent = false;
        nodeData.isFailed = false;
        nodeData.stepStatus = null;

        const stepId = node.data.step?.stepId || node.data.step?.id;
        if (stepId) {
          const stepInst = progressStepMap.get(stepId);
          if (stepInst) {
            nodeData.stepStatus = stepInst.status;
            if (stepInst.status === 'FAILED' || stepInst.status === 'REJECTED') {
              nodeData.isFailed = true;
            } else if (stepInst.status === 'COMPLETED') {
              nodeData.isCompleted = true;
            } else if (stepInst.status === 'IN_PROGRESS') {
              nodeData.isCurrent = true;
            }
          }
        }
      }

      // CRITICAL: Preserve the position from layoutedNodes (which has visual structure positions applied)
      return {
        ...node,
        position: node.position, // Explicitly preserve position
        data: nodeData,
      };
    });

    setNodes(updatedNodes);
    setEdges(layoutedEdges);
  }, [workflow, progress, setNodes, setEdges]);

  if (isLoadingWorkflow || !workflow) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (nodes.length === 0) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          No workflow data available.
        </Typography>
      </Box>
    );
  }

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      nodeTypes={nodeTypes}
      nodesDraggable={false}
      nodesConnectable={false}
      elementsSelectable={false}
      fitView={!hasCustomPositionsRef.current}
      fitViewOptions={{
        padding: 0.2,
        includeHiddenNodes: false,
        maxZoom: 2.0,
        minZoom: 0.1,
        duration: 400,
      }}
      defaultEdgeOptions={{
        type: 'smoothstep',
        markerEnd: {
          type: 'arrowclosed',
          color: '#64748b',
        },
        style: { strokeWidth: 2, stroke: '#94a3b8' },
      }}
      className="workflow-progress-flow"
    >
      <Background color="#e2e8f0" gap={16} size={1} />
      <Controls />
      <MiniMap
        nodeStrokeWidth={2}
        nodeColor={() => '#cbd5e1'}
        nodeStrokeColor={() => '#94a3b8'}
        maskColor="rgba(248, 250, 252, 0.92)"
        style={{ borderRadius: 8 }}
      />
    </ReactFlow>
  );
}

function WorkflowProgress({ workItemId, embedded = false }) {
  const [progress, setProgress] = useState(null);
  const [workflow, setWorkflow] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingWorkflow, setIsLoadingWorkflow] = useState(false);
  const [error, setError] = useState(null);

  // Manual fetch function for workflow progress
  const fetchProgress = useCallback(async () => {
    if (!workItemId) return;

    setIsLoading(true);
    setError(null);
    try {
      const data = await getWorkflowProgress(workItemId);
      setProgress(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching workflow progress:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load workflow progress');
    } finally {
      setIsLoading(false);
    }
  }, [workItemId]);

  // Fetch workflow progress on mount
  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  // Fetch workflow definition when workflowId is available
  useEffect(() => {
    const workflowId =
      progress?.workflowInstance?.workflowId ||
      progress?.workflowDefinitionId ||
      progress?.workflowId;

    if (!workflowId) return;

    const fetchWorkflow = async () => {
      setIsLoadingWorkflow(true);
      try {
        const data = await getWorkflowDefinition(workflowId);
        // Map backend response to UI format
        const mappedWorkflow = mapWorkflowToUI(data);
        setWorkflow(mappedWorkflow);
      } catch (err) {
        console.error('Error fetching workflow definition:', err);
        // Don't set error here, just log it
      } finally {
        setIsLoadingWorkflow(false);
      }
    };

    fetchWorkflow();
  }, [progress?.workflowInstance?.workflowId, progress?.workflowDefinitionId, progress?.workflowId]);

  if (!workItemId) {
    return (
      <Alert severity="info">Please select a task to view workflow progress.</Alert>
    );
  }

  if (isLoading && !progress) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  if (!progress) {
    return (
      <Alert severity="info">No workflow progress data available.</Alert>
    );
  }

  // Extract progress information
  const wfInstance = progress?.workflowInstance;
  const wfInstanceStatus = wfInstance?.status;
  const wfName = wfInstance?.workflowName || 'N/A';
  const currentStepName = progress?.currentStep?.stepName;
  const progressInfo = progress?.progress;
  const completedCount = progressInfo?.completedSteps || 0;
  const totalSteps = progressInfo?.totalSteps || 0;
  const percentage = progressInfo?.percentage || 0;

  // Build step status summary from progress.steps
  const stepSummary = progress?.steps?.map((s) => ({
    name: s.stepName,
    order: s.stepOrder,
    status: s.status,
    tasks: s.tasks,
  })) || [];

  // Calculate progress percentages for multi-color bar
  const completedSteps = stepSummary.filter(s => s.status === 'COMPLETED').length;
  const failedSteps = stepSummary.filter(s => s.status === 'FAILED' || s.status === 'REJECTED').length;
  const completedPercentage = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0;
  const failedPercentage = totalSteps > 0 ? (failedSteps / totalSteps) * 100 : 0;
  const remainingPercentage = 100 - completedPercentage - failedPercentage;

  const Wrapper = embedded ? Box : Paper;
  const wrapperSx = embedded ? undefined : { p: 3, mt: 3 };

  return (
    <Wrapper sx={wrapperSx}>
      <Grid container spacing={3}>
        {/* Left Panel - Details and Progress */}
        <Grid item xs={12} md={4}>
          <Box
            sx={{
              maxHeight: embedded ? 'min(400px, 48vh)' : 'calc(100vh - 200px)',
              overflowY: 'auto',
              pr: 1,
              '&::-webkit-scrollbar': {
                width: '8px',
              },
              '&::-webkit-scrollbar-track': {
                backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)',
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb': {
                backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)',
                borderRadius: '4px',
                '&:hover': {
                  backgroundColor: (theme) => theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.3)' : 'rgba(0, 0, 0, 0.3)',
                },
              },
            }}
          >
            <Stack spacing={2}>
              {/* Details Card */}
              <Card>
                <CardContent sx={{ pb: 2 }}>
                  <Typography variant="h6" gutterBottom sx={{ fontSize: '1rem', fontWeight: 600 }}>
                    Details
                  </Typography>
                  <Stack spacing={1.5} sx={{ mt: 1.5 }}>
                    {wfInstanceStatus && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Workflow Status:
                        </Typography>
                        <Box sx={{ mt: 0.5 }}>
                          {getStatusChip(wfInstanceStatus)}
                        </Box>
                      </Box>
                    )}
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Workflow Name:
                      </Typography>
                      <Typography variant="body2" fontWeight={500}>
                        {wfName}
                      </Typography>
                    </Box>
                    {wfInstance?.startedAt && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Workflow Started:
                        </Typography>
                        <Typography variant="body2">
                          {formatTimestampIST(wfInstance.startedAt)}
                        </Typography>
                      </Box>
                    )}
                    {currentStepName && (
                      <Box>
                        <Typography variant="caption" color="text.secondary">
                          Current Step:
                        </Typography>
                        <Typography variant="body2" fontWeight={500}>
                          {currentStepName}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </CardContent>
              </Card>

              {/* Progress Accordion */}
              {progress && (
                <Accordion defaultExpanded>
                  <AccordionSummary
                    expandIcon={<ExpandMore />}
                    aria-controls="progress-content"
                    id="progress-header"
                  >
                    <Typography variant="h6" sx={{ fontSize: '1rem', fontWeight: 600 }}>
                      Progress
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Stack spacing={1.5}>
                      {/* Progress bar */}
                      {totalSteps > 0 && (
                        <Box>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                            <Typography variant="body2" fontWeight={600}>
                              {completedSteps} of {totalSteps} steps fully completed
                            </Typography>
                            <Typography variant="body2" fontWeight={600}>
                              {Math.round(completedPercentage)}%
                            </Typography>
                          </Box>
                          {/* Custom multi-color progress bar */}
                          <Box
                            sx={(theme) => ({
                              height: 8,
                              borderRadius: 4,
                              bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : '#e0e0e0',
                              position: 'relative',
                              overflow: 'hidden',
                              display: 'flex',
                            })}
                          >
                            {/* Green portion for completed steps */}
                            {completedPercentage > 0 && (
                              <Box
                                sx={{
                                  width: `${completedPercentage}%`,
                                  height: '100%',
                                  bgcolor: '#10b981',
                                  borderRadius: completedPercentage === 100 ? '4px' : '4px 0 0 4px',
                                }}
                              />
                            )}
                            {/* Red portion for failed/rejected steps */}
                            {failedPercentage > 0 && (
                              <Box
                                sx={{
                                  width: `${failedPercentage}%`,
                                  height: '100%',
                                  bgcolor: '#ef4444',
                                  borderRadius: completedPercentage === 0 && failedPercentage === 100 ? '4px' : '0',
                                }}
                              />
                            )}
                            {/* Grey portion for remaining/not started steps */}
                            {remainingPercentage > 0 && (
                              <Box
                                sx={(theme) => ({
                                  width: `${remainingPercentage}%`,
                                  height: '100%',
                                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : '#e0e0e0',
                                  borderRadius: '0 4px 4px 0',
                                })}
                              />
                            )}
                          </Box>
                        </Box>
                      )}

                      {currentStepName && (
                        <Box>
                          <Typography variant="body2">
                            <strong>Current Step:</strong> {currentStepName}
                          </Typography>
                        </Box>
                      )}

                      {/* Step status list */}
                      {stepSummary.length > 0 && (
                        <Box>
                          <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                            Steps:
                          </Typography>
                          <Stack spacing={1}>
                            {stepSummary
                              .sort((a, b) => a.order - b.order)
                              .map((step, idx) => (
                                <Box
                                  key={idx}
                                  sx={(theme) => ({
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    p: 1,
                                    borderRadius: 1,
                                    bgcolor:
                                      step.status === 'FAILED' || step.status === 'REJECTED'
                                        ? (theme.palette.mode === 'dark' ? 'rgba(239,68,68,0.15)' : '#fee2e2')
                                        : step.status === 'COMPLETED'
                                        ? (theme.palette.mode === 'dark' ? 'rgba(16,185,129,0.15)' : '#d1fae5')
                                        : step.status === 'IN_PROGRESS'
                                        ? (theme.palette.mode === 'dark' ? 'rgba(100,116,139,0.25)' : '#f1f5f9')
                                        : (theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : '#f5f5f5'),
                                  })}
                                >
                                  <Stack direction="row" spacing={1} alignItems="center">
                                    <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                                      {step.status === 'FAILED' || step.status === 'REJECTED'
                                        ? 'Failed'
                                        : step.status === 'COMPLETED'
                                        ? 'Done'
                                        : step.status === 'IN_PROGRESS'
                                        ? 'In progress'
                                        : 'Pending'}
                                    </Typography>
                                    <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                                      {step.name}
                                    </Typography>
                                  </Stack>
                                  {getStatusChip(step.status)}
                                </Box>
                              ))}
                          </Stack>
                        </Box>
                      )}
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              )}
            </Stack>
          </Box>
        </Grid>

        {/* Right Panel - Workflow Diagram */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent={embedded ? 'flex-end' : 'space-between'}
                sx={{ mb: 2 }}
              >
                {!embedded && (
                  <Typography variant="h6">
                    Workflow Progress
                  </Typography>
                )}
                <Tooltip title="Refresh workflow progress">
                  <IconButton
                    size="small"
                    onClick={fetchProgress}
                    disabled={isLoading || !workItemId}
                    sx={{ color: '#131d31' }}
                    aria-label="Refresh workflow progress"
                  >
                    {isLoading ? <CircularProgress size={20} /> : <Refresh />}
                  </IconButton>
                </Tooltip>
              </Stack>
              <Box
                sx={{
                  height: embedded ? 'min(460px, 52vh)' : 500,
                  mt: 2,
                  width: '100%',
                  position: 'relative',
                }}
              >
                <ReactFlowProvider>
                  <WorkflowDiagram workflow={workflow} progress={progress} isLoadingWorkflow={isLoadingWorkflow} />
                </ReactFlowProvider>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Wrapper>
  );
}

export default WorkflowProgress;
