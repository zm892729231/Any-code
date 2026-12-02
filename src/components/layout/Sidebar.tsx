import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  FolderOpen,
  Settings,
  BarChart2,
  Terminal,
  Layers,
  FileText,
  Package,
  FileCode,
  ChevronLeft,
  HelpCircle,
  Sparkles
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { View } from '@/types/navigation';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { UnifiedEngineStatus } from '@/components/UnifiedEngineStatus';
import { UpdateBadge } from '@/components/common/UpdateBadge';
import { ThemeToggle } from '@/components/ui/theme-toggle';

interface SidebarProps {
  currentView: View;
  onNavigate: (view: View) => void;
  className?: string;
  onAboutClick?: () => void;
  onUpdateClick?: () => void;
}

interface NavItem {
  view: View;
  icon: React.ElementType;
  label: string;
  shortcut?: string;
}

const STORAGE_KEY = 'sidebar_expanded';

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
  className,
  onAboutClick,
  onUpdateClick
}) => {
  const { t } = useTranslation();

  // 展开/收起状态，从 localStorage 读取
  const [isExpanded, setIsExpanded] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored !== null ? stored === 'true' : true; // 默认展开
  });

  // 持久化状态到 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, String(isExpanded));
  }, [isExpanded]);

  // 会话页面时自动收起
  useEffect(() => {
    if (currentView === 'claude-tab-manager') {
      setIsExpanded(false);
    }
  }, [currentView]);

  const mainNavItems: NavItem[] = [
    { view: 'projects', icon: FolderOpen, label: t('common.ccProjectsTitle') },
    { view: 'claude-tab-manager', icon: Terminal, label: t('sidebar.sessionManagement') },
    { view: 'editor', icon: FileText, label: t('sidebar.claudePrompts') },
    { view: 'codex-editor', icon: FileCode, label: t('sidebar.codexPrompts') },
    { view: 'gemini-editor', icon: Sparkles, label: t('sidebar.geminiPrompts') },
    { view: 'usage-dashboard', icon: BarChart2, label: t('sidebar.usageStats') },
    { view: 'mcp', icon: Layers, label: t('sidebar.mcpTools') },
    { view: 'claude-extensions', icon: Package, label: t('sidebar.extensions') },
  ];

  const bottomNavItems: NavItem[] = [
    { view: 'settings', icon: Settings, label: t('navigation.settings') },
  ];

  const NavButton = ({ item }: { item: NavItem }) => {
    const isActive = currentView === item.view;

    const buttonContent = (
      <Button
        variant="ghost"
        className={cn(
          "group relative overflow-hidden rounded-xl transition-colors duration-150",
          isExpanded ? "w-full justify-start px-2.5 h-10" : "w-10 h-10 justify-center p-0",
          isActive
            ? "text-primary hover:text-primary hover:bg-transparent"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
        )}
        onClick={() => onNavigate(item.view)}
      >
        {isActive && (
          <motion.span
            layoutId="sidebar-active-pill"
            aria-hidden="true"
            transition={{ type: "spring", stiffness: 460, damping: 34, mass: 0.8 }}
            className="absolute inset-0 rounded-xl bg-primary/14 border border-primary/15 shadow-xs pointer-events-none"
          />
        )}
        {isActive && (
          <motion.span
            layoutId="sidebar-active-bar"
            aria-hidden="true"
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-primary pointer-events-none"
          />
        )}
        <item.icon
          className="relative z-10 w-5 h-5 shrink-0 transition-transform duration-150 group-hover:scale-110 group-active:scale-95"
          strokeWidth={isActive ? 2.4 : 2}
        />
        {isExpanded && (
          <span className="relative z-10 ml-3 text-sm font-medium whitespace-nowrap truncate">{item.label}</span>
        )}
        {!isExpanded && <span className="sr-only">{item.label}</span>}
      </Button>
    );

    // 收起模式显示 Tooltip
    if (!isExpanded) {
      return (
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>{buttonContent}</TooltipTrigger>
            <TooltipContent side="right" className="flex items-center gap-2 px-3 py-1.5">
              <span className="font-medium">{item.label}</span>
              {item.shortcut && (
                <span className="text-xs text-muted-foreground bg-muted px-1 rounded border">
                  {item.shortcut}
                </span>
              )}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    }

    return buttonContent;
  };

  return (
    <div
      className={cn(
        "flex flex-col py-4 h-full transition-[width,padding] duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
        "bg-[var(--glass-bg)] backdrop-blur-[var(--glass-blur)] border-r border-[var(--glass-border)]",
        isExpanded ? "w-[12.5rem]" : "w-16",
        isExpanded ? "px-3" : "items-center",
        className
      )}
    >
      {/* Logo 区域 (Removed) */}
      
      {/* 主导航区域 - overflow-y-auto + min-h-0 确保窗口过小时底部按钮仍可见 */}
      <div className={cn("flex-1 flex flex-col w-full min-h-0 overflow-y-auto space-y-1.5", !isExpanded && "items-center")}>
        {mainNavItems.map((item) => (
          <NavButton key={item.view} item={item} />
        ))}
      </div>

      {/* 底部状态区域 */}
      <div className={cn(
        "flex flex-col w-full mt-auto pt-4 border-t border-[var(--glass-border)]",
        isExpanded ? "space-y-3" : "items-center"
      )}>
        {/* 多引擎状态指示器 */}
        <div className={cn(isExpanded ? "w-full" : "flex justify-center w-full")}>
          <UnifiedEngineStatus
            compact={!isExpanded}
          />
        </div>

        {/* 更新徽章（展开模式） */}
        {isExpanded && (
          <div className="px-2">
            <UpdateBadge onClick={onUpdateClick} />
          </div>
        )}

        {/* 操作按钮行 */}
        <div className={cn(
          "flex items-center gap-1",
          isExpanded ? "justify-around px-2" : "flex-col"
        )}>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div>
                  <ThemeToggle size="sm" className="w-8 h-8" />
                </div>
              </TooltipTrigger>
              {!isExpanded && (
                <TooltipContent side="right">
                  <p>{t('sidebar.themeToggle')}</p>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>

          {onAboutClick && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={onAboutClick}
                    className="w-8 h-8 text-muted-foreground hover:text-foreground"
                    aria-label={t('sidebar.about')}
                  >
                    <HelpCircle className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                {!isExpanded && (
                  <TooltipContent side="right">
                    <p>{t('sidebar.about')}</p>
                  </TooltipContent>
                )}
              </Tooltip>
            </TooltipProvider>
          )}
        </div>

        {/* 设置和展开/收起按钮 */}
        <div className={cn(
          "flex items-center gap-1.5 pt-2 border-t border-[var(--glass-border)]",
          isExpanded ? "justify-between px-1" : "flex-col"
        )}>
          <div className={cn(isExpanded ? "flex-1 min-w-0" : "w-auto")}>
            {bottomNavItems.map((item) => (
              <NavButton key={item.view} item={item} />
            ))}
          </div>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="w-8 h-8 shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label={isExpanded ? t('sidebar.collapseSidebar') : t('sidebar.expandSidebar')}
                >
                  <ChevronLeft
                    className={cn(
                      "w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)]",
                      !isExpanded && "rotate-180"
                    )}
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                <p>{isExpanded ? t('sidebar.collapseSidebar') : t('sidebar.expandSidebar')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    </div>
  );
};
