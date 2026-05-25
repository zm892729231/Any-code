/**
 * SlashCommandMenu - 斜杠命令自动补全菜单
 */

import React, { useEffect, useRef, useMemo, useCallback } from 'react';
import { Command, Terminal, Settings, GitBranch, Clock, Sparkles, Puzzle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  type SlashCommand,
  type ExecutionEngine,
  CATEGORY_LABELS,
  AVAILABILITY_LABELS,
  filterSlashCommands,
  getBuiltInSlashCommands,
  groupCommandsByCategory,
} from './slashCommands';

interface SlashCommandMenuProps {
  isOpen: boolean;
  query: string;
  onSelect: (command: SlashCommand) => void;
  onClose: () => void;
  selectedIndex: number;
  onSelectedIndexChange: (index: number) => void;
  nonInteractiveOnly?: boolean;
  customCommands?: SlashCommand[];
  position?: { top: number; left: number };
  engine?: ExecutionEngine;
}

const getCategoryIcon = (category: string) => {
  switch (category) {
    case 'session':
      return <Clock className="h-3.5 w-3.5" />;
    case 'context':
      return <Sparkles className="h-3.5 w-3.5" />;
    case 'system':
      return <Terminal className="h-3.5 w-3.5" />;
    case 'git':
      return <GitBranch className="h-3.5 w-3.5" />;
    case 'config':
      return <Settings className="h-3.5 w-3.5" />;
    case 'custom':
      return <Command className="h-3.5 w-3.5" />;
    case 'plugin':
      return <Puzzle className="h-3.5 w-3.5" />;
    default:
      return <Command className="h-3.5 w-3.5" />;
  }
};

const getAvailabilityClassName = (availability: SlashCommand['availability']) => {
  switch (availability) {
    case 'supported':
      return 'bg-green-500/10 text-green-600 dark:text-green-400';
    case 'interactive-only':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
    case 'app-only':
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400';
    case 'unsupported':
    default:
      return 'bg-muted text-muted-foreground';
  }
};

export const SlashCommandMenu: React.FC<SlashCommandMenuProps> = ({
  isOpen,
  query,
  onSelect,
  onClose,
  selectedIndex,
  onSelectedIndexChange,
  nonInteractiveOnly = true,
  customCommands = [],
  position,
  engine = 'claude',
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const selectedItemRef = useRef<HTMLDivElement>(null);

  const builtInCommands = useMemo(() => getBuiltInSlashCommands(engine), [engine]);

  const allCommands = useMemo(() => {
    return [...builtInCommands, ...customCommands];
  }, [builtInCommands, customCommands]);

  const filteredCommands = useMemo(() => {
    return filterSlashCommands(allCommands, query, nonInteractiveOnly, engine);
  }, [allCommands, query, nonInteractiveOnly, engine]);

  const groupedCommands = useMemo(() => groupCommandsByCategory(filteredCommands), [filteredCommands]);

  const flatCommands = useMemo(() => {
    const flat: SlashCommand[] = [];
    groupedCommands.forEach((commands) => flat.push(...commands));
    return flat;
  }, [groupedCommands]);

  useEffect(() => {
    if (selectedItemRef.current && menuRef.current) {
      selectedItemRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedIndex]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  const handleCommandClick = useCallback((cmd: SlashCommand) => {
    onSelect(cmd);
  }, [onSelect]);

  if (!isOpen || flatCommands.length === 0) {
    return null;
  }

  let currentFlatIndex = 0;

  return (
    <div
      ref={menuRef}
      className={cn(
        'absolute z-50 w-[28rem] max-h-80 overflow-y-auto',
        'bg-popover border border-border rounded-lg shadow-lg',
        'animate-in fade-in-0 zoom-in-95 duration-100'
      )}
      style={position ? {
        bottom: position.top,
        left: position.left,
      } : {
        bottom: '100%',
        left: 0,
        marginBottom: '8px',
      }}
    >
      <div className="sticky top-0 bg-popover border-b border-border px-3 py-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Command className="h-3.5 w-3.5" />
          <span>斜杠命令</span>
          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-foreground/70">
            {engine}
          </span>
          {query && (
            <span className="text-foreground/60">
              搜索: <code className="bg-muted px-1 rounded">{query}</code>
            </span>
          )}
          {nonInteractiveOnly && (
            <span className="ml-auto text-[10px] bg-blue-500/10 text-blue-600 dark:text-blue-400 px-1.5 py-0.5 rounded">
              当前可执行
            </span>
          )}
        </div>
      </div>

      <div className="py-1">
        {Array.from(groupedCommands.entries()).map(([category, commands]) => (
          <div key={category}>
            <div className="px-3 py-1.5 text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wide flex items-center gap-1.5">
              {getCategoryIcon(category)}
              {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] || category}
            </div>

            {commands.map((cmd) => {
              const flatIndex = currentFlatIndex++;
              const isSelected = flatIndex === selectedIndex;

              return (
                <div
                  key={`${cmd.engine}-${cmd.source}-${cmd.name}`}
                  ref={isSelected ? selectedItemRef : null}
                  className={cn(
                    'px-3 py-2 cursor-pointer transition-colors',
                    'hover:bg-accent',
                    isSelected && 'bg-accent'
                  )}
                  onClick={() => handleCommandClick(cmd)}
                  onMouseEnter={() => onSelectedIndexChange(flatIndex)}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <code className="text-sm font-mono text-foreground shrink-0">
                        /{cmd.name}
                      </code>
                      {cmd.argHint && (
                        <span className="text-xs text-muted-foreground/70 truncate">
                          {cmd.argHint}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {cmd.requiresSessionResume && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                          绑定会话
                        </span>
                      )}
                      <span className={cn(
                        'text-[10px] px-1.5 py-0.5 rounded',
                        getAvailabilityClassName(cmd.availability)
                      )}>
                        {AVAILABILITY_LABELS[cmd.availability]}
                      </span>
                    </div>
                  </div>

                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {cmd.description}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="sticky bottom-0 bg-popover border-t border-border px-3 py-1.5">
        <div className="flex items-center justify-between text-[10px] text-muted-foreground/60">
          <span>
            <kbd className="px-1 py-0.5 bg-muted rounded text-[9px]">↑↓</kbd> 导航
            <kbd className="px-1 py-0.5 bg-muted rounded text-[9px] ml-2">Enter</kbd> 选择
            <kbd className="px-1 py-0.5 bg-muted rounded text-[9px] ml-2">Esc</kbd> 关闭
          </span>
          <span>{flatCommands.length} 个命令</span>
        </div>
      </div>
    </div>
  );
};

export default SlashCommandMenu;
