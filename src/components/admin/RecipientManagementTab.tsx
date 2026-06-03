/**
 * Recipient Management Tab
 * Manage email recipients per asset type
 */
import React, { useState, useEffect } from 'react';
import {
  getEmailConfig,
  updateRecipientsForAssetType,
} from '../../services/api/emailService';
import { getAllAssetTypeConfigs } from '../../services/api/configService';
import { Button } from '@/shared/components/ui/button';
import { Input } from '@/shared/components/ui/input';
import './RecipientManagementTab.css';

const RecipientManagementTab = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [assetTypes, setAssetTypes] = useState([]);
  const [recipientLists, setRecipientLists] = useState({});
  const [newRecipient, setNewRecipient] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [recipientToDelete, setRecipientToDelete] = useState({ assetType: '', email: '' });

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setLoading(true);
      const [emailConfig, assetTypeConfigs] = await Promise.all([
        getEmailConfig(),
        getAllAssetTypeConfigs().catch((err) => {
          console.error('Error loading asset type configs:', err);
          return null;
        }),
      ]);

      const lists = emailConfig.recipientLists || {};
      setRecipientLists(lists);

      const typesFromConfigs = Array.isArray(assetTypeConfigs)
        ? assetTypeConfigs
            .map((c) => c?.asset_type)
            .filter(Boolean)
            .sort((a, b) => a.localeCompare(b))
        : [];

      const typesFromLists = Object.keys(lists || {});
      const mergedTypes = Array.from(new Set([...typesFromConfigs, ...typesFromLists]))
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b));

      setAssetTypes(mergedTypes);
      setTabValue((prev) => {
        if (mergedTypes.length === 0) return 0;
        return Math.min(prev, mergedTypes.length - 1);
      });

      setError(null);
    } catch (err) {
      console.error('Error loading config:', err);
      setError('Failed to load recipient configuration');
    } finally {
      setLoading(false);
    }
  };

  const handleAddRecipient = () => {
    if (!newRecipient || !newRecipient.trim()) {
      setError('Please enter at least one email address');
      return;
    }

    const assetType = assetTypes[tabValue];
    if (!assetType) {
      setError('Please select an asset type first');
      return;
    }
    const currentList = recipientLists[assetType] || [];

    const emailsToAdd = newRecipient
      .split(',')
      .map((email) => email.trim())
      .filter((email) => email.length > 0);

    if (emailsToAdd.length === 0) {
      setError('Please enter at least one valid email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = emailsToAdd.filter((email) => !emailRegex.test(email));

    if (invalidEmails.length > 0) {
      setError(`Invalid email address(es): ${invalidEmails.join(', ')}`);
      return;
    }

    const uniqueEmailsToAdd = [...new Set(emailsToAdd)];
    if (uniqueEmailsToAdd.length !== emailsToAdd.length) {
      setError('Duplicate emails found in your input. Each email will be added only once.');
    }

    const alreadyExists = uniqueEmailsToAdd.filter((email) => currentList.includes(email));
    const newEmails = uniqueEmailsToAdd.filter((email) => !currentList.includes(email));

    if (alreadyExists.length > 0 && newEmails.length === 0) {
      setError(`The following email(s) are already in the list: ${alreadyExists.join(', ')}`);
      return;
    }

    if (alreadyExists.length > 0) {
      setError(`Some emails are already in the list (${alreadyExists.join(', ')}). Adding new ones only.`);
    }

    if (newEmails.length === 0) {
      setError('All emails are already in the recipient list');
      return;
    }

    const updatedLists = {
      ...recipientLists,
      [assetType]: [...currentList, ...newEmails],
    };

    console.log('Adding recipients:', newEmails, 'to', assetType);
    console.log('Updated recipientLists:', updatedLists);

    setRecipientLists(updatedLists);

    setNewRecipient('');
    setError(null);

    if (newEmails.length > 1) {
      setSuccess(`Added ${newEmails.length} email addresses successfully`);
    } else {
      setSuccess(`Added ${newEmails[0]} successfully`);
    }
  };

  const handleRemoveRecipient = (assetType, email) => {
    setRecipientToDelete({ assetType, email });
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    const { assetType, email } = recipientToDelete;
    const currentList = recipientLists[assetType] || [];
    setRecipientLists({
      ...recipientLists,
      [assetType]: currentList.filter((e) => e !== email),
    });
    setDeleteDialogOpen(false);
    setRecipientToDelete({ assetType: '', email: '' });
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setRecipientToDelete({ assetType: '', email: '' });
  };

  const handleSave = async (assetType) => {
    try {
      setSaving((prev) => ({ ...prev, [assetType]: true }));
      setError(null);
      const recipients = recipientLists[assetType] || [];
      console.log(`Saving recipients for ${assetType}:`, recipients);
      console.log('Current recipientLists state:', recipientLists);
      await updateRecipientsForAssetType(assetType, recipients);
      setSuccess(`Recipients for ${assetType} saved successfully`);
      await loadConfig();
    } catch (err) {
      console.error('Error saving recipients:', err);
      setError(err.response?.data?.message || 'Failed to save recipients');
    } finally {
      setSaving((prev) => ({ ...prev, [assetType]: false }));
    }
  };

  if (loading) {
    return (
      <div className="recipient-loading">
        <div className="auth-spinner" />
      </div>
    );
  }

  return (
    <div className="recipient-page">
      {error && <div className="recipient-alert error">{error}</div>}
      {success && <div className="recipient-alert success">{success}</div>}

      <section className="recipient-card">
        <div className="recipient-tabs-scroll" role="tablist">
          {assetTypes.map((type, index) => (
            <button
              key={type}
              type="button"
              role="tab"
              aria-selected={tabValue === index}
              className={`recipient-tab ${tabValue === index ? 'active' : ''}`}
              onClick={() => {
                setTabValue(index);
                setNewRecipient('');
                setError(null);
              }}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="recipient-body">
          {assetTypes.length === 0 ? (
            <p className="recipient-empty-hint">
              No asset types found. Create an asset type first, then configure recipients here.
            </p>
          ) : null}

          {assetTypes.map((assetType, index) => (
            <div key={assetType} className="recipient-panel" hidden={tabValue !== index}>
              <h4>{assetType} Recipients</h4>
              <p className="recipient-panel-meta">
                {recipientLists[assetType]?.length || 0} recipient
                {(recipientLists[assetType]?.length || 0) !== 1 ? 's' : ''} configured
              </p>

              <div className="recipient-add-row">
                <Input
                  type="text"
                  aria-label="Add recipient emails"
                  placeholder="email1@example.com, email2@example.com, email3@example.com"
                  value={newRecipient}
                  onChange={(e) => setNewRecipient(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddRecipient();
                    }
                  }}
                />
                <Button type="button" variant="secondary" onClick={handleAddRecipient} disabled={!newRecipient}>
                  Add
                </Button>
              </div>

              <div className="recipient-chip-wrap">
                {recipientLists[assetType] && recipientLists[assetType].length > 0 ? (
                  recipientLists[assetType].map((email) => (
                    <span key={email} className="recipient-chip">
                      {email}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="recipient-chip-remove h-6 min-w-6 shrink-0 rounded-full p-0 text-lg leading-none"
                        aria-label={`Remove ${email}`}
                        onClick={() => handleRemoveRecipient(assetType, email)}
                      >
                        ×
                      </Button>
                    </span>
                  ))
                ) : (
                  <span className="recipient-empty-hint">No recipients configured. Add email addresses above.</span>
                )}
              </div>

              <Button
                type="button"
                onClick={() => handleSave(assetType)}
                disabled={saving[assetType]}
                className="inline-flex items-center gap-2"
              >
                {saving[assetType] ? <span className="recipient-btn-spinner" aria-hidden /> : null}
                {saving[assetType] ? 'Saving…' : 'Save Recipients'}
              </Button>
            </div>
          ))}
        </div>
      </section>

      {deleteDialogOpen && (
        <div className="recipient-modal-overlay" role="presentation" onClick={handleCancelDelete}>
          <div className="recipient-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="recipient-modal-header">
              <h4>Confirm Delete</h4>
            </div>
            <div className="recipient-modal-body">
              <div className="recipient-alert warning" style={{ marginBottom: 0 }}>
                Are you sure you want to remove <strong>{recipientToDelete.email}</strong> from the recipient list?
                <br />
                This action cannot be undone. You will need to save the changes for this to take effect.
              </div>
            </div>
            <div className="recipient-modal-footer">
              <Button type="button" variant="secondary" onClick={handleCancelDelete}>
                Cancel
              </Button>
              <Button type="button" variant="destructive" onClick={handleConfirmDelete}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecipientManagementTab;
