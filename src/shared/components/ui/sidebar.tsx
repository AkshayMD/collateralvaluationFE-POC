import React, { createContext, useContext, useMemo } from 'react';
import { PanelLeft } from 'lucide-react';

type SidebarContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggleSidebar: () => void;
};

const SidebarContext = createContext<SidebarContextValue>({
  open: true,
  setOpen: () => undefined,
  toggleSidebar: () => undefined,
});

type SidebarProviderProps = {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
};

export const SidebarProvider = ({ defaultOpen = true, open: openProp, onOpenChange, children }: SidebarProviderProps) => {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const open = typeof openProp === 'boolean' ? openProp : internalOpen;

  const setOpen = React.useCallback((nextOpen: boolean) => {
    if (typeof openProp !== 'boolean') {
      setInternalOpen(nextOpen);
    }
    onOpenChange?.(nextOpen);
  }, [onOpenChange, openProp]);

  const toggleSidebar = React.useCallback(() => {
    setOpen(!open);
  }, [open, setOpen]);

  const value = useMemo(() => ({ open, setOpen, toggleSidebar }), [open, setOpen, toggleSidebar]);
  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
};

export const useSidebar = () => useContext(SidebarContext);

type SidebarProps = React.HTMLAttributes<HTMLElement> & {
  children: React.ReactNode;
};

export const Sidebar = ({ children, className = '', ...props }: SidebarProps) => {
  const { open } = useSidebar();
  const widthClass = open ? 'w-[248px]' : 'w-[90px]';
  return (
    <aside
      className={`fixed left-0 bottom-0 top-0 z-[1201] flex flex-col overflow-hidden bg-[#e9e8e2] transition-[width] duration-300 ease-in-out ${widthClass} ${className}`.trim()}
      role="navigation"
      aria-label="Sidebar navigation"
      data-open={open ? 'true' : 'false'}
      {...props}
    >
      {children}
    </aside>
  );
};

export const SidebarHeader = ({ children }: { children: React.ReactNode }) => {
  const { open } = useSidebar();
  return (
    <div
      className={`flex items-start justify-between gap-2 ${open ? 'px-3 pb-4 pt-4' : 'justify-center px-2 pb-3 pt-3'}`}
    >
      {children}
    </div>
  );
};

type SlotProps = {
  children?: React.ReactNode;
  className?: string;
};

export const SidebarContent = ({ children, className = '' }: SlotProps) => (
  <div className={`flex-1 overflow-y-auto overflow-x-hidden ${className}`.trim()}>{children}</div>
);

export const SidebarFooter = ({ children, className = '' }: SlotProps) => {
  const { open } = useSidebar();
  return (
    <div
      className={`mt-auto border-t border-[rgba(19,29,49,0.08)] ${open ? 'px-3 pb-3 pt-[10px]' : 'px-2 pb-3 pt-[10px]'} ${className}`.trim()}
    >
      {children}
    </div>
  );
};

export const SidebarGroup = ({ children, className = '' }: SlotProps) => (
  <div className={`px-2 py-1 ${className}`.trim()}>{children}</div>
);

export const SidebarMenu = ({ children }: { children: React.ReactNode }) => (
  <ul className="m-0 list-none p-0">{children}</ul>
);

export const SidebarMenuItem = ({ children }: { children: React.ReactNode }) => (
  <li className="mt-1.5 first:mt-0">{children}</li>
);

type SidebarMenuButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  active?: boolean;
};

export const SidebarMenuButton = React.forwardRef<HTMLButtonElement, SidebarMenuButtonProps>(
  ({ active = false, onClick, title, children, className = '', type = 'button', ...props }, ref) => {
    const { open } = useSidebar();
    return (
      <button
        ref={ref}
        type={type}
        className={`w-full rounded-lg border border-transparent bg-transparent text-left text-sm font-medium text-[#111827] transition-colors duration-150 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgba(15,23,42,0.28)] ${active ? 'bg-[#f1f1f5]' : ''} ${open ? 'px-1 py-1' : 'flex justify-center px-1 py-1'} ${className}`.trim()}
        onClick={onClick}
        title={title}
        {...props}
      >
        <span className={`flex ${open ? 'items-center gap-2' : 'items-center justify-center'}`}>{children}</span>
      </button>
    );
  },
);
SidebarMenuButton.displayName = 'SidebarMenuButton';

export const SidebarRail = ({ children, className = '' }: SlotProps) => {
  const { open } = useSidebar();
  return <div className={`flex items-center gap-2 ${open ? '' : 'justify-center'} ${className}`.trim()}>{children}</div>;
};

type SidebarTriggerProps = {
  className?: string;
  iconClassName?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

export const SidebarTrigger = ({ className = '', iconClassName = '', onClick }: SidebarTriggerProps) => {
  const { toggleSidebar } = useSidebar();
  return (
    <button
      type="button"
      className={`inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[rgba(19,29,49,0.08)] ${className}`.trim()}
      onClick={(event) => {
        onClick?.(event);
        toggleSidebar();
      }}
    >
      <PanelLeft className={`h-4 w-4 ${iconClassName}`.trim()} />
      <span className="sr-only">Toggle Sidebar</span>
    </button>
  );
};

