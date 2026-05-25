/**
 * useSlashCommandMenu Hook
 *
 * 统一管理三引擎 slash command 自动补全菜单。
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import {
  type SlashCommand,
  type ExecutionEngine,
  getBuiltInSlashCommands,
  filterSlashCommands,
} from '../slashCommands';

interface UseSlashCommandMenuOptions {
  prompt: string;
  onCommandSelect?: (command: string) => void;
  customCommands?: SlashCommand[];
  disabled?: boolean;
  engine?: ExecutionEngine;
}

interface UseSlashCommandMenuReturn {
  isOpen: boolean;
  query: string;
  selectedIndex: number;
  setSelectedIndex: (index: number) => void;
  filteredCommands: SlashCommand[];
  selectCommand: (command: SlashCommand) => void;
  closeMenu: () => void;
  handleKeyDown: (e: React.KeyboardEvent) => boolean;
}

function detectSlashCommand(text: string): { isSlashCommand: boolean; query: string } {
  const trimmed = text.trim();

  if (!trimmed.startsWith('/')) {
    return { isSlashCommand: false, query: '' };
  }

  const firstSpaceIndex = trimmed.indexOf(' ');
  if (firstSpaceIndex > 0) {
    return { isSlashCommand: false, query: '' };
  }

  return { isSlashCommand: true, query: trimmed.slice(1) };
}

export function useSlashCommandMenu({
  prompt,
  onCommandSelect,
  customCommands = [],
  disabled = false,
  engine = 'claude',
}: UseSlashCommandMenuOptions): UseSlashCommandMenuReturn {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isManuallyClose, setIsManuallyClose] = useState(false);

  const { isSlashCommand, query } = useMemo(() => {
    if (disabled) return { isSlashCommand: false, query: '' };
    return detectSlashCommand(prompt);
  }, [prompt, disabled]);

  const builtInCommands = useMemo(() => getBuiltInSlashCommands(engine), [engine]);

  const allCommands = useMemo(() => {
    return [...builtInCommands, ...customCommands];
  }, [builtInCommands, customCommands]);

  const filteredCommands = useMemo(() => {
    return filterSlashCommands(allCommands, query, true, engine);
  }, [allCommands, query, engine]);

  const isOpen = isSlashCommand && !isManuallyClose && filteredCommands.length > 0;

  useEffect(() => {
    setSelectedIndex(0);
    setIsManuallyClose(false);
  }, [query]);

  useEffect(() => {
    if (!prompt.trim()) {
      setIsManuallyClose(false);
    }
  }, [prompt]);

  const selectCommand = useCallback((command: SlashCommand) => {
    onCommandSelect?.(`/${command.name}`);
    setIsManuallyClose(true);
  }, [onCommandSelect]);

  const closeMenu = useCallback(() => {
    setIsManuallyClose(true);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent): boolean => {
    if (!isOpen) return false;

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredCommands.length - 1));
        return true;
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => (prev < filteredCommands.length - 1 ? prev + 1 : 0));
        return true;
      case 'Enter':
      case 'Tab':
        if (filteredCommands[selectedIndex]) {
          e.preventDefault();
          selectCommand(filteredCommands[selectedIndex]);
          return true;
        }
        return false;
      case 'Escape':
        e.preventDefault();
        closeMenu();
        return true;
      default:
        return false;
    }
  }, [isOpen, filteredCommands, selectedIndex, selectCommand, closeMenu]);

  return {
    isOpen,
    query,
    selectedIndex,
    setSelectedIndex,
    filteredCommands,
    selectCommand,
    closeMenu,
    handleKeyDown,
  };
}
