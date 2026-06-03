/**
 * Side Navigation Component
 * Persistent fixed rail — MUI icons; compact (icons only) until chevron expands labels
 */
import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  Search,
  ClipboardCheck,
  Package,
  CloudUpload,
  History,
  Users,
  FileEdit,
  Settings,
  SlidersHorizontal,
  Network,
  Shield,
  Activity,
  BellRing,
  ScrollText,
} from 'lucide-react';
import {
  hasAnyPermission,
  canAccessAdminDashboard,
  canAccessCreditDashboard,
  canAccessViewerDashboard,
  getPrimaryRoleLabel,
} from '../../utils/authorization';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
} from '../../shared/components/ui/sidebar';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../../shared/components/ui/tooltip';

const ICON_SIZE = 20;

const viewerMenuItems = [
  { text: 'Dashboard', Icon: LayoutDashboard, path: '/viewer/dashboard', permissions: ['dashboard:view'] },
  { text: 'Search Assets', Icon: Search, path: '/search', permissions: ['assets:view'] },
];

const creditMenuItems = [
  { text: 'Dashboard', Icon: LayoutDashboard, path: '/credit/dashboard', permissions: ['dashboard:view'] },
  { text: 'Search Assets', Icon: Search, path: '/search', permissions: ['assets:view'] },
  { text: 'Active Assets', Icon: Package, path: '/credit/assets/active', permissions: ['assets:view'] },
  { text: 'Approvals', Icon: ClipboardCheck, path: '/approval', permissions: ['workflow:view'] },
  { text: 'Upload LOS Data', Icon: CloudUpload, path: '/credit/los/upload', permissions: ['los:upload'] },
  { text: 'Upload History', Icon: History, path: '/credit/los/uploads', permissions: ['los:view'] },
  { text: 'Customer Assets', Icon: Users, path: '/credit/reports/customer-assets', permissions: ['reports:view'] },
];

const adminMenuItems = [
  { text: 'Dashboard', Icon: LayoutDashboard, path: '/admin/dashboard', permissions: ['dashboard:view'] },
  { text: 'Approvals', Icon: ClipboardCheck, path: '/approval', permissions: ['workflow:view'] },
  { text: 'Change Requests', Icon: FileEdit, path: '/admin/change-requests', permissions: ['workflow:view'] },
  { text: 'All Configurations', Icon: Settings, path: '/admin/config', permissions: ['config:view'] },
  { text: 'Workflow Mappings', Icon: SlidersHorizontal, path: '/admin/workflow-config', permissions: ['workflow:view'] },
  { text: 'Workflow Engine', Icon: Network, path: '/admin/workflow-engine', permissions: ['workflow:view'] },
  { text: 'User Security', Icon: Shield, path: '/admin/rls-rbac', permissions: ['roles:read'] },
  { text: 'System Health', Icon: Activity, path: '/admin/system-health', permissions: ['status:view'] },
  { text: 'Valuation Alert History', Icon: BellRing, path: '/admin/alerts/history', permissions: ['alerts:view'] },
  { text: 'Audit Logs', Icon: ScrollText, path: '/admin/audit/logs', permissions: ['audit:view'] },
];

const SideNav = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [open, setOpen] = React.useState(true);

  useEffect(() => {
    const width = open ? '260px' : '90px';
    document.documentElement.style.setProperty('--sidenav-width', width);
    window.dispatchEvent(new CustomEvent('shell:sidebar-state', { detail: { open } }));
    return () => {
      document.documentElement.style.removeProperty('--sidenav-width');
    };
  }, [open]);

  useEffect(() => {
    const onToggleSidebar = () => setOpen((prev) => !prev);
    window.addEventListener('shell:toggle-sidebar', onToggleSidebar);
    return () => {
      window.removeEventListener('shell:toggle-sidebar', onToggleSidebar);
    };
  }, []);

  const handleNavigation = (path, navState) => {
    navigate(path, navState ? { state: navState } : undefined);
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const filterMenuItems = (items = []) => (
    items.filter((item) => !item.permissions || hasAnyPermission(user, item.permissions))
  );

  const getMenuItems = () => {
    if (!user) return [];
    if (canAccessAdminDashboard(user)) return filterMenuItems(adminMenuItems);
    if (canAccessCreditDashboard(user)) return filterMenuItems(creditMenuItems);
    if (canAccessViewerDashboard(user)) return filterMenuItems(viewerMenuItems);
    return [];
  };

  const items = getMenuItems();

  return (
    <TooltipProvider delayDuration={200}>
      <SidebarProvider open={open} onOpenChange={setOpen}>
        <Sidebar className={open ? 'w-[260px]' : 'w-[90px]'}>
        <SidebarHeader>
          {open ? (
            <div className="flex h-16 w-full items-center pr-2 transition-all duration-300 ease-in-out">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center">
                <img
                  src="/FractalHive_Logo_Website.png"
                  alt="logo"
                  className="block h-8 w-8 shrink-0 object-contain transition-all duration-300 ease-in-out"
                />
              </div>
              <p className="ml-2 truncate text-lg font-semibold tracking-tight text-[#111827] transition-opacity duration-300">V-Track</p>
              <div className="ml-auto">
                <SidebarTrigger iconClassName="h-6 w-6" className="h-11 w-11 cursor-pointer" />
              </div>
            </div>
          ) : (
            <div className="group/logo relative flex h-16 w-16 items-center justify-center">
              <img
                src="/FractalHive_Logo_Website.png"
                alt="logo"
                className="block h-8 w-8 object-contain transition-all duration-300 ease-in-out group-hover/logo:hidden"
              />
              <div className="absolute hidden h-full w-full items-center justify-center transition-all duration-300 group-hover/logo:flex">
                <SidebarTrigger iconClassName="h-6 w-6" className="h-10 w-10 cursor-pointer" />
              </div>
            </div>
          )}
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup className={open ? 'px-2 py-3' : 'px-2 py-3'}>
            <SidebarMenu>
              {items.map((item) => {
                const IconComponent = item.Icon;
                const label = (
                  <>
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px]" aria-hidden="true">
                      <IconComponent size={20} />
                    </span>
                    <span
                      className={
                        open
                          ? 'min-w-0 whitespace-nowrap overflow-hidden text-ellipsis leading-6 tracking-[0.005em] opacity-100 transition-all duration-200 ease-in-out'
                          : 'sr-only opacity-0 transition-all duration-150 ease-in-out'
                      }
                    >
                      {item.text}
                    </span>
                  </>
                );
                const button = (
                  <SidebarMenuButton active={isActive(item.path)} onClick={() => handleNavigation(item.path, item.state)}>
                    {label}
                  </SidebarMenuButton>
                );
                return (
                  <SidebarMenuItem key={item.path}>
                    {open ? (
                      button
                    ) : (
                      <Tooltip>
                        <TooltipTrigger asChild>{button}</TooltipTrigger>
                        <TooltipContent side="right" align="center">
                          {item.text}
                        </TooltipContent>
                      </Tooltip>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        {open && (
          <SidebarFooter className="border-none px-4 pb-4 pt-1">
            <div className="flex items-center gap-1.5 text-[0.75rem] leading-tight text-[#6b7280]">
              <div className="flex items-center gap-1.5">
                <span>Powered by</span>
                <img className="h-3.5 w-3.5 object-contain opacity-70" src="/FractalHive_Logo_Website.png" alt="FractalHive" />
              </div>
              <span className="ml-auto">V 1.0</span>
            </div>
          </SidebarFooter>
        )}
        </Sidebar>
      </SidebarProvider>
    </TooltipProvider>
  );
};

export default SideNav;
