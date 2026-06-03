/**
 * Email Template Tab
 * Admin interface for managing email templates
 */
import React, { useState, useEffect } from 'react';
import {
  getAllTemplates,
  getTemplateByType,
  updateTemplate,
  deleteTemplate,
  previewTemplate,
} from '../../services/api/emailTemplateService';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/shared/components/ui/tabs';
import { Checkbox } from '@/shared/components/ui/checkbox';
import { Label } from '@/shared/components/ui/label';
import './EmailTemplateTab.css';

const EmailTemplateTab = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [editing, setEditing] = useState(false);
  const [previewDialogOpen, setPreviewDialogOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState(null);
  const [tabValue, setTabValue] = useState('details');
  const [formData, setFormData] = useState({
    templateType: '',
    templateName: '',
    subjectTemplate: '',
    bodyTemplateHtml: '',
    active: true,
  });

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const data = await getAllTemplates();
      setTemplates(data.templates || []);
      setError(null);
    } catch (err) {
      console.error('Error loading templates:', err);
      setError('Failed to load email templates');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (templateType) => {
    try {
      setLoading(true);
      const template = await getTemplateByType(templateType);
      setSelectedTemplate(template);
      setFormData({
        templateType: template.template_type,
        templateName: template.template_name,
        subjectTemplate: template.subject_template,
        bodyTemplateHtml: template.body_template_html,
        active: template.active,
      });
      setEditing(true);
      setTabValue('details');
      setError(null);
    } catch (err) {
      console.error('Error loading template:', err);
      setError('Failed to load template');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      const updates = {
        templateName: formData.templateName,
        subjectTemplate: formData.subjectTemplate,
        bodyTemplateHtml: formData.bodyTemplateHtml,
        active: formData.active,
      };

      await updateTemplate(formData.templateType, updates);
      setSuccess('Template updated successfully');
      setEditing(false);
      setSelectedTemplate(null);
      await loadTemplates();
    } catch (err) {
      console.error('Error saving template:', err);
      setError(err.response?.data?.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setSelectedTemplate(null);
    setFormData({
      templateType: '',
      templateName: '',
      subjectTemplate: '',
      bodyTemplateHtml: '',
      active: true,
    });
  };

  const handlePreview = async (templateType) => {
    try {
      setPreviewLoading(true);
      setError(null);
      const preview = await previewTemplate(templateType);
      setPreviewData(preview);
      setPreviewDialogOpen(true);
    } catch (err) {
      console.error('Error previewing template:', err);
      setError('Failed to preview template');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDeleteClick = (templateType) => {
    setTemplateToDelete(templateType);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!templateToDelete) return;

    try {
      setLoading(true);
      await deleteTemplate(templateToDelete);
      setSuccess('Template deleted successfully');
      setDeleteDialogOpen(false);
      setTemplateToDelete(null);
      await loadTemplates();
    } catch (err) {
      console.error('Error deleting template:', err);
      setError(err.response?.data?.message || 'Failed to delete template');
      setDeleteDialogOpen(false);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !editing) {
    return (
      <div className="email-template-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  if (editing) {
    return (
      <div className="email-template-page">
        {error && <div className="email-template-alert error">{error}</div>}
        {success && <div className="email-template-alert success">{success}</div>}

        <section className="email-template-card">
          <div className="email-template-edit-header">
            <h3>Edit Template: {formData.templateName}</h3>
            <div className="email-template-edit-actions flex flex-wrap gap-2">
              <Button type="button" variant="secondary" onClick={handleCancel} disabled={saving}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2">
                {saving ? <span className="email-template-btn-spinner" aria-hidden /> : null}
                {saving ? 'Saving…' : 'Save'}
              </Button>
            </div>
          </div>

          <Tabs value={tabValue} onValueChange={setTabValue} className="!gap-0">
            <TabsList className="!mb-3.5 !h-auto !min-h-11 !w-fit !max-w-full !flex-wrap !justify-start !gap-0.5 !rounded-[14px] !border !border-[#e2e5eb] !bg-[#e8eaef] !p-1 !text-[#4b5563]">
              <TabsTrigger
                value="details"
                className="!rounded-[10px] !px-3 !py-1.5 !text-sm !font-semibold !text-[#4b5563] data-[state=active]:!bg-white data-[state=active]:!text-[#111827] data-[state=active]:!shadow-sm"
              >
                Details
              </TabsTrigger>
              <TabsTrigger
                value="subject"
                className="!rounded-[10px] !px-3 !py-1.5 !text-sm !font-semibold !text-[#4b5563] data-[state=active]:!bg-white data-[state=active]:!text-[#111827] data-[state=active]:!shadow-sm"
              >
                Subject
              </TabsTrigger>
              <TabsTrigger
                value="body"
                className="!rounded-[10px] !px-3 !py-1.5 !text-sm !font-semibold !text-[#4b5563] data-[state=active]:!bg-white data-[state=active]:!text-[#111827] data-[state=active]:!shadow-sm"
              >
                Body
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {tabValue === 'details' && (
            <div>
              <div className="email-template-field">
                <label htmlFor="tmpl-type">Template Type</label>
                <Input id="tmpl-type" value={formData.templateType} disabled readOnly />
                <p className="email-template-field-hint">Template type cannot be changed</p>
              </div>
              <div className="email-template-field">
                <label htmlFor="tmpl-name">Template Name</label>
                <Input
                  id="tmpl-name"
                  required
                  value={formData.templateName}
                  onChange={(e) => setFormData({ ...formData, templateName: e.target.value })}
                />
              </div>
              <div className="email-template-switch">
                <Checkbox
                  id="email-template-active"
                  checked={formData.active}
                  onCheckedChange={(checked) => setFormData({ ...formData, active: Boolean(checked) })}
                />
                <Label htmlFor="email-template-active">Active</Label>
              </div>
              <div className="email-template-alert info" style={{ marginTop: 12 }}>
                <strong>Available Variables:</strong>
                <br />
                {selectedTemplate?.availableVariables?.map((v, i) => (
                  <span key={`${i}-${v}`}>
                    {`{{${v}}}`}
                    {i < selectedTemplate.availableVariables.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </div>
            </div>
          )}

          {tabValue === 'subject' && (
            <div className="email-template-field">
              <label htmlFor="tmpl-subject">Subject Template</label>
              <textarea
                id="tmpl-subject"
                rows={3}
                required
                value={formData.subjectTemplate}
                onChange={(e) => setFormData({ ...formData, subjectTemplate: e.target.value })}
              />
              <p className="email-template-field-hint">Use {'{{variable_name}}'} for dynamic content</p>
            </div>
          )}

          {tabValue === 'body' && (
            <div className="email-template-field">
              <label htmlFor="tmpl-body">Body Template (HTML)</label>
              <textarea
                id="tmpl-body"
                className="large"
                rows={20}
                required
                value={formData.bodyTemplateHtml}
                onChange={(e) => setFormData({ ...formData, bodyTemplateHtml: e.target.value })}
              />
              <p className="email-template-field-hint">
                Use {'{{variable_name}}'} for dynamic content. Supports HTML and {'{{#if variable}}...{{/if}}'}{' '}
                conditionals.
              </p>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="email-template-page">
      {error && <div className="email-template-alert error">{error}</div>}
      {success && <div className="email-template-alert success">{success}</div>}

      <section className="email-template-card">
        <h3>Email Templates</h3>
        <p className="email-template-intro">
          Manage email templates for various notification types. Templates support variables using {'{{variable_name}}'}{' '}
          syntax.
        </p>

        <div className="email-template-table-wrap">
          <table className="email-template-table">
            <thead>
              <tr>
                <th>Template Type</th>
                <th>Template Name</th>
                <th>Status</th>
                <th className="actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {templates.map((template) => (
                <tr key={template.template_type}>
                  <td className="email-template-type">{template.template_type}</td>
                  <td>{template.template_name}</td>
                  <td>
                    <span className={`email-template-pill ${template.active ? 'active' : 'inactive'}`}>
                      {template.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="actions">
                    <div className="email-template-row-actions flex flex-wrap gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handlePreview(template.template_type)}
                        disabled={previewLoading}
                        title="Preview"
                      >
                        Preview
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => handleEdit(template.template_type)} title="Edit">
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="destructiveSoft"
                        size="sm"
                        onClick={() => handleDeleteClick(template.template_type)}
                        title="Delete"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {previewDialogOpen && (
        <div className="email-template-modal-overlay" role="presentation" onClick={() => setPreviewDialogOpen(false)}>
          <div className="email-template-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="email-template-modal-header">
              <h4>Template Preview</h4>
            </div>
            <div className="email-template-modal-body">
              {previewData && (
                <>
                  <div className="email-template-preview-block">
                    <h5>Subject</h5>
                    <div>{previewData.subject}</div>
                  </div>
                  <div className="email-template-preview-block">
                    <h5>Body</h5>
                    <div dangerouslySetInnerHTML={{ __html: previewData.bodyHtml }} />
                  </div>
                </>
              )}
            </div>
            <div className="email-template-modal-footer">
              <Button type="button" variant="secondary" onClick={() => setPreviewDialogOpen(false)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {deleteDialogOpen && (
        <div className="email-template-modal-overlay" role="presentation" onClick={() => setDeleteDialogOpen(false)}>
          <div className="email-template-modal sm" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="email-template-modal-header">
              <h4>Delete Email Template</h4>
            </div>
            <div className="email-template-modal-body">
              <div className="email-template-alert error" style={{ marginBottom: 0 }}>
                Are you sure you want to delete the template &quot;{templateToDelete}&quot;?
                <br />
                This action cannot be undone.
              </div>
            </div>
            <div className="email-template-modal-footer">
              <Button type="button" variant="secondary" onClick={() => setDeleteDialogOpen(false)}>
                No
              </Button>
              <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading}>
                Yes
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailTemplateTab;
