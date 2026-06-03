/**
 * Layout Component
 * AppBar + persistent fixed icon sidebar (no hamburger drawer)
 */
import React from 'react';
import AppBar from './AppBar';
import SideNav from './SideNav';
import { pageShellClassName } from '@/shared/lib/pageShellClassName';

const Layout = ({ children }) => {
  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <div className="flex min-w-0 grow bg-[#e9e8e2]">
        <AppBar />
        <SideNav />
        <main
          className="mt-[82px] h-[calc(100vh-82px)] min-w-0 overflow-y-auto rounded-tl-2xl bg-white transition-[margin-left,width,border-radius] duration-300 ease-in-out"
          style={{
            marginLeft: 'var(--sidenav-width)',
            width: 'calc(100vw - var(--sidenav-width))',
          }}
        >
          <div className={pageShellClassName}>{children}</div>
        </main>
      </div>
    </div>
  );
};

export default Layout;

