/**
 * Workflow Engine Page
 * Embeds the Workflow Engine UI in an iframe so the user stays in V-Track.
 * Passes localStorage token (workflow-token or token) to the iframe URL so the workflow engine can use it.
 */
import React, { useMemo } from 'react';
import { PageHeader } from '@/shared/components/PageHeader';
import './WorkflowEnginePage.css';

const WORKFLOW_ENGINE_APP_URL = import.meta.env.VITE_WORKFLOW_ENGINE_APP_URL?.trim() || '';

const WorkflowEnginePage = () => {
  const iframeSrc = useMemo(() => {
    if (!WORKFLOW_ENGINE_APP_URL) return '';
    const token = localStorage.getItem('workflow-token');
    if (!token) return WORKFLOW_ENGINE_APP_URL;
    const separator = WORKFLOW_ENGINE_APP_URL.includes('?') ? '&' : '?';
    return `${WORKFLOW_ENGINE_APP_URL}${separator}token=${encodeURIComponent(token)}`;
  }, []);

  if (!WORKFLOW_ENGINE_APP_URL) {
    return (
      <div className="workflow-engine-page">
        <PageHeader title="Workflow Engine" />
        <p className="workflow-engine-unconfigured">
          Workflow Engine URL is not configured. Set <code>VITE_WORKFLOW_ENGINE_APP_URL</code> in .env.
        </p>
      </div>
    );
  }

  return (
    <div className="workflow-engine-page">
      <PageHeader title="Workflow Engine" />
      <div className="workflow-engine-frame-wrap">
        <iframe
          src={iframeSrc}
          title="Workflow Engine"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
        />
      </div>
    </div>
  );
};

export default WorkflowEnginePage;
