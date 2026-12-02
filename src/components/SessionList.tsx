import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Clock, Plus, Trash2, CheckSquare, Square, FilePenLine, Loader2, Zap, Bot, RefreshCw, Sparkles, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn, filterValidSessions } from "@/lib/utils";
import { formatUnixTimestamp, formatISOTimestamp, truncateText, getFirstLine } from "@/lib/date-utils";
import type { Session, ClaudeMdFile } from "@/lib/api";
import { api } from "@/lib/api";
import { useTranslation } from '@/hooks/useTranslation';

interface SessionListProps {
  /**
   * Array of sessions to display
   */
  sessions: Session[];
  /**
   * The current project path being viewed
   */
  projectPath: string;
  /**
   * Callback to go back to project list
   */
  onBack: () => void;
  /**
   * Callback when a session is clicked
   */
  onSessionClick?: (session: Session) => void;
  /**
   * Callback when a session should be deleted
   */
  onSessionDelete?: (sessionId: string, projectId: string) => Promise<void>;
  /**
   * Callback when multiple sessions should be deleted
   */
  onSessionsBatchDelete?: (sessionIds: string[], projectId: string) => Promise<void>;
  /**
   * Callback when a CLAUDE.md file should be edited
   */
  onEditClaudeFile?: (file: ClaudeMdFile) => void;
  /**
   * Callback when new session button is clicked
   */
  onNewSession?: (projectPath: string) => void;
  /**
   * Callback when a session should be converted
   */
  onSessionConvert?: (sessionId: string, targetEngine: 'claude' | 'codex', projectId: string, projectPath: string) => Promise<void>;
  /**
   * Optional className for styling
   */
  className?: string;
}

const ITEMS_PER_PAGE = 20;

/**
 * Session filter type
 */
type SessionFilter = 'all' | 'claude' | 'codex' | 'gemini';

/**
 * SessionList component - Displays paginated sessions for a specific project
 * 
 * @example
 * <SessionList
 *   sessions={sessions}
 *   projectPath="/Users/example/project"
 *   onBack={() => setSelectedProject(null)}
 *   onSessionClick={(session) => console.log('Selected session:', session)}
 * />
 */
export const SessionList: React.FC<SessionListProps> = ({
  sessions,
  projectPath,
  onBack,
  onSessionClick,
  onSessionDelete,
  onSessionsBatchDelete,
  onEditClaudeFile,
  onNewSession,
  onSessionConvert,
  className,
}) => {
  const { t } = useTranslation();
  const [currentPage, setCurrentPage] = useState(1);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<Session | null>(null);
  const [claudeMdFiles, setClaudeMdFiles] = useState<ClaudeMdFile[]>([]);
  const [loadingClaudeMd, setLoadingClaudeMd] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Conversion dialog state
  const [convertDialogOpen, setConvertDialogOpen] = useState(false);
  const [sessionToConvert, setSessionToConvert] = useState<Session | null>(null);
  const [isConverting, setIsConverting] = useState(false);

  // Multi-selection mode
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedSessions, setSelectedSessions] = useState<Set<string>>(new Set());

  // Session filter and search state
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all');
  const [searchQuery, setSearchQuery] = useState("");

  // Load CLAUDE.md files on mount
  useEffect(() => {
    if (onEditClaudeFile && projectPath) {
      loadClaudeMdFiles();
    }
  }, [projectPath, onEditClaudeFile]);

  // Reset selection when filter changes
  useEffect(() => {
    setSelectedSessions(new Set());
    setIsSelectionMode(false);
  }, [sessionFilter]);

  const loadClaudeMdFiles = async () => {
    try {
      setLoadingClaudeMd(true);
      const files = await api.findClaudeMdFiles(projectPath);
      setClaudeMdFiles(files);
    } catch (err) {
      console.error('Failed to load CLAUDE.md files:', err);
      setClaudeMdFiles([]);
    } finally {
      setLoadingClaudeMd(false);
    }
  };

  const handleEditClaudeMd = () => {
    if (!onEditClaudeFile) return;

    // Find the main CLAUDE.md file (at project root)
    const mainFile = claudeMdFiles.find(f => f.relative_path === 'CLAUDE.md');

    if (mainFile) {
      onEditClaudeFile(mainFile);
    } else if (claudeMdFiles.length > 0) {
      // If no main CLAUDE.md, open the first one found
      onEditClaudeFile(claudeMdFiles[0]);
    }
  };

  // 🔧 过滤掉空白无用的会话（没有 first_message 或 id 为空的）
  // 使用共享的会话验证函数，确保与项目计数逻辑一致
  const validSessions = filterValidSessions(sessions);

  // Precompute per-engine session counts cleanly in one pass
  let claudeCount = 0;
  let codexCount = 0;
  let geminiCount = 0;
  for (const session of validSessions) {
    if (session.engine === 'codex') {
      codexCount++;
    } else if (session.engine === 'gemini') {
      geminiCount++;
    } else {
      claudeCount++;
    }
  }

  const filterLabelMap: Record<Exclude<SessionFilter, 'all'>, string> = {
    claude: 'Claude',
    codex: 'Codex',
    gemini: 'Gemini',
  };

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();

  // 🆕 根据筛选器与关键词过滤会话类型
  const filteredSessions = validSessions.filter(session => {
    if (sessionFilter === 'claude' && session.engine && session.engine !== 'claude') {
      return false;
    }
    if (sessionFilter === 'codex' && session.engine !== 'codex') {
      return false;
    }
    if (sessionFilter === 'gemini' && session.engine !== 'gemini') {
      return false;
    }

    if (normalizedSearchQuery) {
      const preview = session.first_message?.toLowerCase() ?? '';
      const id = session.id.toLowerCase();
      return preview.includes(normalizedSearchQuery) || id.includes(normalizedSearchQuery);
    }

    return true;
  });

  const sessionCountLabel = sessionFilter === 'all'
    ? (filteredSessions.length === 1
        ? t('sessionList.sessionCountOne')
        : t('sessionList.sessionCount', { count: filteredSessions.length }))
    : t('sessionList.sessionCountFiltered', {
        count: filteredSessions.length,
        engine: filterLabelMap[sessionFilter],
      });

  // 🔧 按活跃度排序：优先使用最后一条消息时间，其次第一条消息时间，最后使用创建时间
  const sortedSessions = [...filteredSessions].sort((a, b) => {
    // 获取会话 A 的最后活跃时间
    const timeA = a.last_message_timestamp
      ? new Date(a.last_message_timestamp).getTime()
      : a.message_timestamp
      ? new Date(a.message_timestamp).getTime()
      : a.created_at * 1000;

    // 获取会话 B 的最后活跃时间
    const timeB = b.last_message_timestamp
      ? new Date(b.last_message_timestamp).getTime()
      : b.message_timestamp
      ? new Date(b.message_timestamp).getTime()
      : b.created_at * 1000;

    return timeB - timeA; // 降序：最新的在前
  });

  // Calculate pagination
  const totalPages = Math.ceil(sortedSessions.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentSessions = sortedSessions.slice(startIndex, endIndex);

  // Smart pagination adjustment: if current page becomes empty after deletion, go to previous page
  React.useEffect(() => {
    if (sortedSessions.length > 0 && currentSessions.length === 0 && currentPage > 1) {
      // Current page is empty but not the first page, go to previous page
      setCurrentPage(currentPage - 1);
    }
  }, [sortedSessions.length, currentSessions.length, currentPage]);

  // Handle delete button click
  const handleDeleteClick = (e: React.MouseEvent, session: Session) => {
    e.stopPropagation(); // Prevent triggering onSessionClick
    setSessionToDelete(session);
    setDeleteDialogOpen(true);
  };

  // Confirm deletion
  const confirmDelete = async () => {
    if (!sessionToDelete || !onSessionDelete) return;

    try {
      setIsDeleting(true);
      // Call the parent handler which will handle both Claude and Codex sessions
      await onSessionDelete(sessionToDelete.id, sessionToDelete.project_id);
      setDeleteDialogOpen(false);
      setSessionToDelete(null);
    } catch (error) {
      console.error("Failed to delete session:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  // Cancel deletion
  const cancelDelete = () => {
    setDeleteDialogOpen(false);
    setSessionToDelete(null);
  };

  // Toggle selection mode
  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedSessions(new Set());
  };

  // Toggle session selection
  const toggleSessionSelection = (sessionId: string) => {
    const newSelected = new Set(selectedSessions);
    if (newSelected.has(sessionId)) {
      newSelected.delete(sessionId);
    } else {
      newSelected.add(sessionId);
    }
    setSelectedSessions(newSelected);
  };

  // Select all sessions on current page
  const selectAllOnPage = () => {
    if (selectedSessions.size === currentSessions.length) {
      setSelectedSessions(new Set());
    } else {
      const newSelected = new Set(currentSessions.map(s => s.id));
      setSelectedSessions(newSelected);
    }
  };

  // Batch delete selected sessions
  const handleBatchDelete = async () => {
    if (selectedSessions.size === 0 || !onSessionsBatchDelete) return;

    try {
      setIsDeleting(true);
      const sessionIds = Array.from(selectedSessions);
      // Get the project_id from the first session
      const firstSession = sessions.find(s => s.id === sessionIds[0]);
      if (firstSession) {
        // Parent handler will separate Claude/Codex sessions and delete accordingly
        await onSessionsBatchDelete(sessionIds, firstSession.project_id);
        setSelectedSessions(new Set());
        setIsSelectionMode(false);
      }
    } catch (error) {
      console.error("Failed to batch delete sessions:", error);
    } finally {
      setIsDeleting(false);
    }
  };

  // Handle convert button click
  const handleConvertClick = (e: React.MouseEvent, session: Session) => {
    e.stopPropagation();
    setSessionToConvert(session);
    setConvertDialogOpen(true);
  };

  // Confirm conversion
  const confirmConvert = async () => {
    if (!sessionToConvert || !onSessionConvert) return;

    try {
      setIsConverting(true);
      const targetEngine = sessionToConvert.engine === 'codex' ? 'claude' : 'codex';
      await onSessionConvert(sessionToConvert.id, targetEngine, sessionToConvert.project_id, projectPath);
      setConvertDialogOpen(false);
      setSessionToConvert(null);
    } catch (error) {
      console.error("Failed to convert session:", error);
    } finally {
      setIsConverting(false);
    }
  };

  // Cancel conversion
  const cancelConvert = () => {
    setConvertDialogOpen(false);
    setSessionToConvert(null);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="sticky top-0 z-20 -mx-6 -mt-6 px-6 pt-5 pb-3 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 border-b border-border/60">
        {/* 第一行：轻量返回导航 + 项目路径与会话数 + 右侧次/主操作 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="h-8 px-2.5 -ml-2.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/70 rounded-lg shrink-0 [&_svg]:size-3.5"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t('sessionList.backToProjects')}</span>
            </Button>

            <span className="h-4 w-px bg-border/80 shrink-0" aria-hidden="true" />

            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm sm:text-base font-semibold tracking-tight text-foreground truncate" title={projectPath}>
                {projectPath}
              </h2>
              <span className="inline-flex items-center rounded-md bg-muted/80 px-2 py-0.5 text-xs font-medium text-muted-foreground tabular-nums shrink-0">
                {sessionCountLabel}
              </span>
              {sessionFilter === 'all' && sessions.length !== validSessions.length && (
                <span className="text-xs text-muted-foreground/75 shrink-0 hidden md:inline">
                  {t('sessionList.hiddenCount', { count: sessions.length - validSessions.length })}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onEditClaudeFile && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleEditClaudeMd}
                disabled={loadingClaudeMd || claudeMdFiles.length === 0}
                className="h-8 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground border-border/70 bg-background/60 rounded-lg [&_svg]:size-3.5"
                title={claudeMdFiles.length > 0 ? "Edit CLAUDE.md" : "No CLAUDE.md found"}
              >
                {loadingClaudeMd ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FilePenLine className="h-3.5 w-3.5" />
                )}
                <span>Edit CLAUDE.md</span>
              </Button>
            )}

            {onNewSession && (
              <Button
                onClick={() => onNewSession(projectPath)}
                size="sm"
                className="h-8 px-3.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-xs hover:shadow-sm font-medium"
              >
                <Plus className="h-4 w-4" />
                <span>{t('claude.newSession')}</span>
              </Button>
            )}
          </div>
        </div>

        {/* 第二行：紧凑引擎筛选分段器 + 右侧轻量批量管理（或选中上下文工具条） */}
        <div className="mt-3">
          <AnimatePresence mode="wait" initial={false}>
            {isSelectionMode ? (
              <motion.div
                key="selection-bar"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center justify-between gap-2 min-h-8 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-1"
              >
                <div className="flex items-center gap-2.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllOnPage}
                    className="h-7 px-2.5 text-xs bg-background rounded-md [&_svg]:size-3.5"
                  >
                    {selectedSessions.size === currentSessions.length ? (
                      <>
                        <CheckSquare className="h-3.5 w-3.5" />
                        <span>{t('sessionList.deselectAll')}</span>
                      </>
                    ) : (
                      <>
                        <Square className="h-3.5 w-3.5" />
                        <span>{t('sessionList.selectAllOnPage')}</span>
                      </>
                    )}
                  </Button>
                  <span className="text-xs font-medium text-foreground tabular-nums">
                    {t('sessionList.selectedCount', { count: selectedSessions.size })}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {selectedSessions.size > 0 && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleBatchDelete}
                      disabled={isDeleting}
                      className="h-7 px-2.5 text-xs rounded-md [&_svg]:size-3.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{isDeleting ? t('sessionList.deleting') : t('sessionList.deleteSelected', { count: selectedSessions.size })}</span>
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={toggleSelectionMode}
                    disabled={isDeleting}
                    className="h-7 px-2.5 text-xs rounded-md"
                  >
                    {t('sessionList.cancelSelection')}
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="filter-bar"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-wrap items-center justify-between gap-2 min-h-8"
              >
                <Tabs
                  className="w-auto"
                  value={sessionFilter}
                  onValueChange={(value) => {
                    setSessionFilter(value as SessionFilter);
                    setCurrentPage(1);
                  }}
                >
                  <TabsList className="inline-flex h-8 w-auto items-center rounded-lg p-0.5 border border-border/40">
                    <TabsTrigger value="all" className="h-7 px-2.5 py-0.5 text-xs gap-1.5 rounded-md">
                      <span>{t('sessionList.all')}</span>
                      {validSessions.length > 0 && (
                        <span className="text-[11px] tabular-nums opacity-65">{validSessions.length}</span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="claude" className="h-7 px-2.5 py-0.5 text-xs gap-1.5 rounded-md">
                      <Zap className="h-3.5 w-3.5 text-orange-500" />
                      <span>Claude</span>
                      {claudeCount > 0 && (
                        <span className="text-[11px] tabular-nums opacity-65">{claudeCount}</span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="codex" className="h-7 px-2.5 py-0.5 text-xs gap-1.5 rounded-md">
                      <Bot className="h-3.5 w-3.5 text-blue-500" />
                      <span>Codex</span>
                      {codexCount > 0 && (
                        <span className="text-[11px] tabular-nums opacity-65">{codexCount}</span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="gemini" className="h-7 px-2.5 py-0.5 text-xs gap-1.5 rounded-md">
                      <Sparkles className="h-3.5 w-3.5 text-purple-500" />
                      <span>Gemini</span>
                      {geminiCount > 0 && (
                        <span className="text-[11px] tabular-nums opacity-65">{geminiCount}</span>
                      )}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="flex items-center gap-2 ml-auto">
                  {validSessions.length > 0 && (
                    <div className="relative w-44 sm:w-56">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setCurrentPage(1);
                        }}
                        placeholder={t('sessionList.searchPlaceholder')}
                        aria-label={t('sessionList.searchPlaceholder')}
                        className="h-8 w-full rounded-lg border border-border/70 bg-background/80 pl-8 pr-7 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary/50 transition-all"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery("");
                            setCurrentPage(1);
                          }}
                          aria-label={t('sessionList.clearSearch')}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {onSessionsBatchDelete && validSessions.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={toggleSelectionMode}
                      disabled={isDeleting}
                      className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground rounded-lg [&_svg]:size-3.5 shrink-0"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>{t('sessionList.batchSelection')}</span>
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Compact session list */}
      {currentSessions.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-lg border border-dashed border-border/80 bg-muted/15 py-10 px-4 text-center"
        >
          <p className="text-sm text-muted-foreground">
            {normalizedSearchQuery
              ? t('sessionList.emptySearchTitle', { query: searchQuery.trim() })
              : sessionFilter === 'all'
              ? t('sessionList.emptyTitle')
              : t('sessionList.emptyFilteredTitle', { engine: filterLabelMap[sessionFilter] })}
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            {normalizedSearchQuery && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setCurrentPage(1);
                }}
                className="h-8 text-xs rounded-lg"
              >
                {t('sessionList.clearSearch')}
              </Button>
            )}
            {sessionFilter !== 'all' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSessionFilter('all');
                  setCurrentPage(1);
                }}
                className="h-8 text-xs rounded-lg"
              >
                {t('sessionList.showAllSessions')}
              </Button>
            )}
            {onNewSession && (
              <Button
                size="sm"
                onClick={() => onNewSession(projectPath)}
                className="h-8 text-xs rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t('claude.newSession')}</span>
              </Button>
            )}
          </div>
        </motion.div>
      ) : (
      <div
        className="border border-border rounded-lg overflow-hidden divide-y divide-border"
        role="list"
        aria-label={t('sessionList.sessionListLabel')}
        aria-live="polite"
      >
        {currentSessions.map((session, index) => {
          const rawPreview = session.first_message ? getFirstLine(session.first_message) : '';
          const firstMessagePreview = rawPreview ? truncateText(rawPreview, 80) : session.id;
          const timeDisplay = session.last_message_timestamp
            ? formatISOTimestamp(session.last_message_timestamp)
            : session.message_timestamp
            ? formatISOTimestamp(session.message_timestamp)
            : formatUnixTimestamp(session.created_at);
          // Use engine + id as unique key to avoid conflicts between engines
          const uniqueKey = `${session.engine || 'claude'}-${session.id}`;

          return (
            <motion.div
              key={uniqueKey}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.16,
                delay: Math.min(index * 0.015, 0.12),
                ease: [0.22, 1, 0.36, 1],
              }}
              role="listitem"
              className={cn(
                "relative flex items-center group hover:bg-muted/35 transition-colors duration-150",
                session.todo_data && "bg-primary/5 border-l-2 border-l-primary",
                isSelectionMode && selectedSessions.has(session.id) && "bg-primary/10"
              )}
            >
              {/* Animated checkbox column in selection mode */}
              <AnimatePresence initial={false}>
                {isSelectionMode && (
                  <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: "auto", opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden flex items-center shrink-0"
                  >
                    <div className="pl-3.5 pr-1 py-2.5">
                      <Checkbox
                        checked={selectedSessions.has(session.id)}
                        onCheckedChange={() => toggleSessionSelection(session.id)}
                        aria-label={t('sessionList.selectSession', { name: firstMessagePreview })}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={() => {
                  if (isSelectionMode) {
                    toggleSessionSelection(session.id);
                  } else {
                    onSessionClick?.(session);
                  }
                }}
                className="flex-1 text-left px-4 py-2.5 min-w-0 active:scale-[0.998] transition-transform duration-100"
                aria-label={t('sessionList.sessionAriaLabel', { name: firstMessagePreview, time: timeDisplay })}
              >
              <div className="flex items-center justify-between gap-3">
                {/* Session info */}
                <div className="flex-1 min-w-0 space-y-0.5">
                  {/* First message preview with engine badge */}
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate text-foreground group-hover:text-primary transition-colors flex-1 min-w-0">
                      {firstMessagePreview}
                    </p>
                    {/* 🆕 Engine type badge */}
                    {session.engine === 'codex' ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shrink-0">
                        <Bot className="h-3 w-3" />
                        Codex
                      </span>
                    ) : session.engine === 'gemini' ? (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 shrink-0">
                        <Sparkles className="h-3 w-3" />
                        Gemini
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 shrink-0">
                        <Zap className="h-3 w-3" />
                        Claude
                      </span>
                    )}
                  </div>

                  {/* Session ID (small and subtle) */}
                  <p className="text-xs font-mono text-muted-foreground truncate" aria-label={t('sessionList.sessionIdLabel', { id: session.id })}>
                    {session.id}
                  </p>
                </div>

                {/* Timestamp - 优先显示最后一条消息时间 */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground shrink-0 tabular-nums">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  <time dateTime={session.last_message_timestamp || session.message_timestamp || new Date(session.created_at * 1000).toISOString()}>
                    {timeDisplay}
                  </time>
                </div>
              </div>
            </button>

            {/* Hover actions collapse to zero width at rest so timestamps align flush-right */}
            {!isSelectionMode && (onSessionConvert || onSessionDelete) && (
              <div className="flex items-center max-w-0 opacity-0 overflow-hidden group-hover:max-w-[96px] group-hover:opacity-100 group-focus-within:max-w-[96px] group-focus-within:opacity-100 transition-all duration-200 ease-out shrink-0 pr-1.5">
                {onSessionConvert && (
                  <button
                    onClick={(e) => handleConvertClick(e, session)}
                    className="p-2 rounded-md opacity-80 hover:opacity-100 hover:bg-primary/10 text-primary transition-colors"
                    aria-label={t('sessionList.convertTo', { engine: session.engine === 'codex' ? 'Claude' : 'Codex' })}
                    title={t('sessionList.experimentalConvert', { engine: session.engine === 'codex' ? 'Claude' : 'Codex' })}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                {onSessionDelete && (
                  <button
                    onClick={(e) => handleDeleteClick(e, session)}
                    className="p-2 rounded-md opacity-80 hover:opacity-100 hover:bg-destructive/10 text-destructive transition-colors"
                    aria-label={t('sessionList.deleteSession', { name: firstMessagePreview })}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </motion.div>
          );
        })}
      </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Delete confirmation dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('sessionList.confirmDelete')}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">
              {t('sessionList.deleteWarning')}
            </p>
            {sessionToDelete && (
              <div className="mt-3 p-3 bg-muted rounded-md">
                <p className="text-sm font-medium text-foreground">
                  {sessionToDelete.first_message
                    ? truncateText(getFirstLine(sessionToDelete.first_message), 60)
                    : sessionToDelete.id}
                </p>
                <p className="text-xs text-muted-foreground mt-1 font-mono">
                  {sessionToDelete.id}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={cancelDelete}
              disabled={isDeleting}
            >
              {t('sessionList.cancel')}
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? t('sessionList.deleting') : t('sessionList.confirmDelete')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Convert confirmation dialog */}
      <Dialog open={convertDialogOpen} onOpenChange={setConvertDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('sessionList.convertTitle')}</DialogTitle>
            <DialogDescription>
              {t('sessionList.convertDescription')}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {/* 实验性功能警告 */}
            <div className="mb-4 p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-md">
              <div className="flex items-start gap-2">
                <span className="text-yellow-600 dark:text-yellow-400 text-lg shrink-0">⚠️</span>
                <div>
                  <p className="text-sm font-semibold text-yellow-700 dark:text-yellow-300">
                    {t('sessionList.experimentalFeature')}
                  </p>
                  <p className="text-xs text-yellow-600/90 dark:text-yellow-400/90 mt-1">
                    {t('sessionList.experimentalWarning')}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-sm text-muted-foreground mb-4">
              {t('sessionList.confirmConvertTo', { engine: sessionToConvert?.engine === 'codex' ? 'Claude' : 'Codex' })}
            </p>
            <div className="space-y-3">
              {sessionToConvert && (
                <div className="p-3 bg-muted rounded-md">
                  <div className="flex items-center gap-2 mb-2">
                    {sessionToConvert.engine === 'codex' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Bot className="h-3 w-3" />
                        Codex
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                        <Zap className="h-3 w-3" />
                        Claude
                      </span>
                    )}
                    <RefreshCw className="h-4 w-4 text-muted-foreground" />
                    {sessionToConvert.engine === 'codex' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                        <Zap className="h-3 w-3" />
                        Claude
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                        <Bot className="h-3 w-3" />
                        Codex
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {sessionToConvert.first_message
                      ? truncateText(getFirstLine(sessionToConvert.first_message), 60)
                      : sessionToConvert.id}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 font-mono">
                    {sessionToConvert.id}
                  </p>
                </div>
              )}
              <div className="p-3 bg-blue-500/5 border border-blue-500/20 rounded-md">
                <p className="text-sm text-blue-600 dark:text-blue-400">
                  ℹ️ {t('sessionList.convertNotes')}
                </p>
                <ul className="text-xs text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                  <li>{t('sessionList.convertNote1')}</li>
                  <li>{t('sessionList.convertNote2')}</li>
                  <li>{t('sessionList.convertNote3')}</li>
                  <li>{t('sessionList.convertNote4')}</li>
                </ul>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={cancelConvert}
              disabled={isConverting}
            >
              {t('sessionList.cancel')}
            </Button>
            <Button
              onClick={confirmConvert}
              disabled={isConverting}
              className="bg-primary"
            >
              {isConverting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t('sessionList.converting')}
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  {t('sessionList.confirmConvert')}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}; 
