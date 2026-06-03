import * as React from 'react';
import { ChevronsUpDownIcon, XIcon } from 'lucide-react';

import type { WorkflowDefinitionSummary } from '@/workflow/services/workitemService';
import { Button } from '@/shared/components/ui/button';
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/shared/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { cn } from '@/shared/lib/utils';

export type WorkflowDefinitionComboboxProps = {
  value: number | '';
  onValueChange: (workflowId: number) => void;
  onClear: () => void;
  summaries: WorkflowDefinitionSummary[];
  search: string;
  onSearchChange: (value: string) => void;
  loading: boolean;
  loadingMore: boolean;
  hasNext: boolean;
  listRef: React.RefObject<HTMLDivElement | null>;
  onListScroll: () => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
};

function triggerLabel(value: number | '', summaries: WorkflowDefinitionSummary[]) {
  if (value === '' || value == null) return null;
  const hit = summaries.find((w) => w.workflowId === value);
  if (hit) return `${hit.name} · v${hit.version} · ${hit.status}`;
  return `Workflow #${value}`;
}

export function WorkflowDefinitionCombobox({
  value,
  onValueChange,
  onClear,
  summaries,
  search,
  onSearchChange,
  loading,
  loadingMore,
  hasNext,
  listRef,
  onListScroll,
  placeholder = 'Select workflow template…',
  searchPlaceholder = 'Search workflows by name…',
  disabled,
}: WorkflowDefinitionComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const label = triggerLabel(value, summaries);

  return (
    <div className="flex w-full min-w-0 items-center gap-1">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              'border-input bg-background text-foreground data-[placeholder]:text-muted-foreground hover:bg-background h-9 min-h-9 w-full min-w-0 flex-1 justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm font-normal shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50',
            )}
          >
            <span className={cn('line-clamp-2 min-w-0 flex-1 break-words', !label && 'text-muted-foreground')}>
              {label ?? placeholder}
            </span>
            <ChevronsUpDownIcon className="text-muted-foreground size-4 shrink-0 opacity-60" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="p-0" sideOffset={4}>
          <Command shouldFilter={false}>
            <CommandInput placeholder={searchPlaceholder} value={search} onValueChange={onSearchChange} />
            <CommandList ref={listRef} onScroll={onListScroll}>
              {summaries.length === 0 ? (
                <div className="text-muted-foreground py-6 text-center text-sm">
                  {loading ? 'Loading workflows…' : 'No workflows match this search.'}
                </div>
              ) : (
                <CommandGroup>
                  {summaries.map((wf) => (
                    <CommandItem
                      key={wf.workflowId}
                      value={`wf-${wf.workflowId}`}
                      keywords={[wf.name, String(wf.workflowId), wf.status]}
                      onSelect={() => {
                        onValueChange(wf.workflowId);
                        setOpen(false);
                      }}
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
                        <span className="text-foreground font-medium">{wf.name}</span>
                        <span className="text-muted-foreground text-xs">
                          v{wf.version} · {wf.steps} step{wf.steps === 1 ? '' : 's'} · {wf.status}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {loadingMore ? (
                <div className="text-muted-foreground py-2 text-center text-xs">Loading more…</div>
              ) : null}
              {!hasNext && summaries.length > 0 && !loading ? (
                <div className="text-muted-foreground py-2 text-center text-xs opacity-80">End of list</div>
              ) : null}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {value !== '' && value != null ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-muted-foreground size-9 shrink-0"
          aria-label="Clear workflow selection"
          onClick={() => {
            onClear();
            onSearchChange('');
          }}
        >
          <XIcon className="size-4" />
        </Button>
      ) : null}
    </div>
  );
}
