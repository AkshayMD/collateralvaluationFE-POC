/**
 * Email Configuration Tab
 * Admin interface for configuring email settings
 */
import React, { useState, useEffect } from 'react';
import {
  getEmailConfig,
  updateEmailConfig,
  testEmailConfig,
} from '../../services/api/emailService';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './EmailConfigTab.css';

const EmailConfigTab = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [testDialogOpen, setTestDialogOpen] = useState(false);
  const [testRecipient, setTestRecipient] = useState('');
  const [formData, setFormData] = useState({
    senderEmail: '',
    senderName: '',
  });

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const data = await getEmailConfig();
      setFormData({
        senderEmail: data.sender_email || '',
        senderName: data.sender_name || '',
      });
      setError(null);
    } catch (err) {
      console.error('Error loading email config:', err);
      setError('Failed to load email configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      await updateEmailConfig(formData);
      setSuccess('Email configuration saved successfully');
      await loadConfig();
    } catch (err) {
      console.error('Error saving config:', err);
      setError(err.response?.data?.message || 'Failed to save email configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    if (!testRecipient) {
      setError('Please enter a test recipient email');
      return;
    }

    try {
      setTesting(true);
      setError(null);
      await testEmailConfig(testRecipient);
      setSuccess('Test email sent successfully');
      setTestDialogOpen(false);
      setTestRecipient('');
    } catch (err) {
      console.error('Error sending test email:', err);
      setError(err.response?.data?.message || 'Failed to send test email');
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="email-config-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  return (
    <div className="email-config-page">
      {error && <div className="email-alert error">{error}</div>}
      {success && <div className="email-alert success">{success}</div>}

      <section className="email-config-card">
        <h3>Azure Communication Services Configuration</h3>

        <div className="email-form-grid">
          <div className="email-field">
            <label htmlFor="email-sender-address">Sender Email Address</label>
            <Input
              id="email-sender-address"
              type="email"
              required
              value={formData.senderEmail}
              onChange={(e) => setFormData({ ...formData, senderEmail: e.target.value })}
            />
          </div>
          <div className="email-field">
            <label htmlFor="email-sender-name">Sender Name</label>
            <Input
              id="email-sender-name"
              required
              value={formData.senderName}
              onChange={(e) => setFormData({ ...formData, senderName: e.target.value })}
            />
          </div>
        </div>

        <div className="email-actions flex flex-wrap gap-2">
          <Button type="button" onClick={handleSave} disabled={saving} className="inline-flex items-center gap-2">
            {saving ? <span className="email-btn-spinner" aria-hidden /> : null}
            {saving ? 'Saving…' : 'Save Configuration'}
          </Button>
          <Button type="button" variant="secondary" onClick={() => setTestDialogOpen(true)}>
            Send Test Email
          </Button>
        </div>
      </section>

      {testDialogOpen && (
        <div className="email-modal-overlay" role="presentation" onClick={() => setTestDialogOpen(false)}>
          <div className="email-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="email-modal-header">
              <h4>Send Test Email</h4>
            </div>
            <div className="email-modal-body">
              <div className="email-field">
                <label htmlFor="email-test-recipient">Test Recipient Email</label>
                <Input
                  id="email-test-recipient"
                  type="email"
                  required
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                />
                <p className="email-field-hint">Enter an email address to receive the test email</p>
              </div>
            </div>
            <div className="email-modal-footer">
              <Button type="button" variant="secondary" onClick={() => setTestDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleTest}
                disabled={testing || !testRecipient}
                className="inline-flex items-center gap-2"
              >
                {testing ? <span className="email-btn-spinner" aria-hidden /> : null}
                {testing ? 'Sending…' : 'Send Test Email'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmailConfigTab;
