/**
 * App Bar Component
 * Top navigation bar with logo, user info, and logout
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { PanelLeft } from 'lucide-react';

const AppBar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleMenuToggle = () => setMenuOpen((prev) => !prev);
  const handleMenuClose = () => setMenuOpen(false);

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate('/login');
  };

  return (
    <header
      className="fixed top-0 z-[1200] h-[82px] bg-[#e9e8e2] transition-[left,width] duration-300 ease-in-out"
      style={{
        left: 'var(--sidenav-width)',
        width: 'calc(100vw - var(--sidenav-width))',
      }}
    >
      <div className="flex h-full w-full items-center px-8">
        <div className="ml-auto">
          {user && (
            <button
              type="button"
              className="flex cursor-pointer items-center gap-2 transition-opacity hover:opacity-80"
              onClick={handleMenuToggle}
              aria-label="Open user menu"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0a3d69] text-xs font-semibold text-white">
                {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
              </div>
              <p className="whitespace-nowrap text-sm font-medium text-[#111827]">
                {user.displayName || user.email}
              </p>
            </button>
          )}

          {user && menuOpen && (
            <div className="absolute right-6 top-[66px] z-[1300] min-w-[220px] overflow-hidden rounded-lg border border-[#e5e7eb] bg-white shadow-[0_10px_24px_rgba(0,0,0,0.16)]" role="menu">
              <div className="border-b border-[#f1f5f9] px-3 py-2 text-sm font-semibold text-[#111827]">My Account</div>
              <button
                className="w-full bg-white px-3 py-2 text-left text-sm text-red-600 hover:bg-[#fef2f2]"
                type="button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default AppBar;

