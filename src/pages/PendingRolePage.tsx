/**
 * Pending Role Assignment Page
 * Shown when user has no assigned role
 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Hourglass } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Footer from '../components/shared/Footer';
import { Button } from '@/shared/components/ui/button';
import './PendingRolePage.css';

const PendingRolePage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="pending-page">
      <main className="pending-layout">
        <section className="pending-card">
          <div className="pending-icon-wrap" aria-hidden="true">
            <Hourglass size={34} />
          </div>

          <h1 className="text-2xl font-bold text-[#043463] sm:text-3xl">Access Setup Pending</h1>

          <div className="pending-alert" role="alert">
            <span className="pending-alert-symbol" aria-hidden="true">⚠</span>
            <span>
              Your account is awaiting permission assignment. An administrator must grant
              the required permissions before you can access the system.
            </span>
          </div>

          {user && (
            <div className="pending-user">
              <p className="pending-user-label">Logged in as:</p>
              <p className="pending-user-name">{user.displayName || user.email}</p>
              <p className="pending-user-email">{user.email}</p>
            </div>
          )}

          <div className="pending-actions">
            <Button type="button" variant="secondary" className="gap-2" onClick={() => navigate('/login')}>
              <ArrowLeft size={15} />
              Back to Login
            </Button>
            <Button type="button" variant="secondary" className="gap-2" onClick={handleLogout}>
              <LogOut size={15} />
              Sign Out
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default PendingRolePage;

