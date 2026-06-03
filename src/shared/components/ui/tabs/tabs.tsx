import * as React from 'react';

import * as TabsPrimitive from '@radix-ui/react-tabs';
import { motion } from 'motion/react';

import { cn } from '@/shared/lib/utils';

import './tabs.css';

const TABS_INDICATOR_LAYOUT_ID = 'tabs-active-indicator';

const TabsContext = React.createContext<{
  value: string;
  layoutId: string | undefined;
}>({ value: '', layoutId: undefined });

function useTabsContext() {
  const context = React.useContext(TabsContext);
  return context;
}

interface TabsProps extends React.ComponentProps<typeof TabsPrimitive.Root> {
  /** Optional layoutId for shared layout animation of the active tab indicator */
  layoutId?: string;
}

function Tabs({
  className,
  layoutId,
  value: controlledValue,
  onValueChange,
  defaultValue,
  ...rootProps
}: TabsProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue ?? '');
  const value = controlledValue ?? uncontrolledValue;

  const handleValueChange = React.useCallback(
    (newValue: string) => {
      if (controlledValue === undefined) {
        setUncontrolledValue(newValue);
      }
      onValueChange?.(newValue);
    },
    [controlledValue, onValueChange]
  );

  return (
    <TabsContext.Provider value={{ value: value ?? '', layoutId }}>
      <TabsPrimitive.Root
        data-slot="tabs"
        className={cn('isolate flex flex-col gap-2', className)}
        value={value}
        onValueChange={handleValueChange}
        defaultValue={defaultValue}
        {...rootProps}
      />
    </TabsContext.Provider>
  );
}

const springTransition = { type: 'spring' as const, stiffness: 500, damping: 30 };
const contentTransition = { duration: 0.2, ease: 'easeInOut' as const };

function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <motion.div
      className="isolate mt-3 w-fit max-w-full"
      initial={{ scale: 0.98, opacity: 0.95 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={contentTransition}
    >
      <TabsPrimitive.List
        data-slot="tabs-list"
        className={cn(
          'box-border !bg-muted text-muted-foreground inline-flex h-9 w-fit items-center justify-center rounded-lg p-[3px] shadow-none',
          className
        )}
        {...props}
      />
    </motion.div>
  );
}

function TabsTrigger({
  className,
  value,
  showBgSpan = true,
  /** When true, tab width follows label only (no flex grow). Use with TabsList `w-fit` for a compact bar. */
  compact = false,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger> & {
  showBgSpan?: boolean;
  compact?: boolean;
}) {
  const { value: activeValue, layoutId } = useTabsContext();
  const isActive = activeValue === value;
  const indicatorLayoutId = layoutId ?? TABS_INDICATOR_LAYOUT_ID;

  return (
    <motion.span
      className={cn('inline-flex', compact ? 'flex-none' : 'flex-1')}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      transition={springTransition}
    >
      <TabsPrimitive.Trigger
        data-slot="tabs-trigger"
        value={value}
        className={cn(
          'relative !min-h-0 !min-w-0 !appearance-none !bg-transparent !normal-case !tracking-normal',
          "dark:data-[state=active]:text-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:outline-ring dark:data-[state=active]:border-input text-foreground dark:text-muted-foreground inline-flex h-[calc(100%-1px)] cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent px-2 text-sm font-medium whitespace-nowrap transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:outline-1 disabled:pointer-events-none disabled:opacity-50 data-[state=active]:!bg-transparent [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
          compact ? 'flex-none' : 'flex-1',
          className
        )}
        {...props}
      >
        {isActive && indicatorLayoutId && showBgSpan ? (
          <motion.span
            layoutId={indicatorLayoutId}
            className="bg-[#fefefe] dark:border-input absolute inset-0 rounded-md border border-transparent shadow-sm"
            transition={springTransition}
            style={{ zIndex: 0 }}
            aria-hidden
          />
        ) : null}
        <span className="relative z-1">{children}</span>
      </TabsPrimitive.Trigger>
    </motion.span>
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn('flex-1 outline-none', className)}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
