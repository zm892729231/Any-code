/**
 * UserQuestionContext - 用户问答状态管理
 *
 * 管理 AskUserQuestion 工具的交互式问答流程
 * 当检测到 AskUserQuestion 工具调用时触发对话框
 *
 * 功能：
 * - 管理待回答的问题队列
 * - 触发问答对话框
 * - 提交答案并发送给 Claude
 * - 追踪已回答的问题，避免重复弹窗
 *
 * 参考：PlanModeContext 的实现模式
 */

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { sendDesktopNotification } from "@/lib/utils";

/**
 * 问题选项接口
 */
export interface QuestionOption {
  label: string;
  description?: string;
}

/**
 * 问题接口
 */
export interface Question {
  question: string;
  header?: string;
  options?: QuestionOption[];
  multiSelect?: boolean;
}

/**
 * 待回答的问题
 */
export interface PendingQuestion {
  /** 问题列表 */
  questions: Question[];
  /** 问题 ID（用于追踪） */
  questionId: string;
  /** 时间戳 */
  timestamp: number;
}

/**
 * 用户选择的答案
 */
export type UserAnswers = Record<string, string | string[]>;

interface UserQuestionContextValue {
  /** ?????? */
  pendingQuestion: PendingQuestion | null;
  /** ????????? */
  showQuestionDialog: boolean;

  /** ???????????? AskUserQuestion ?????? */
  triggerQuestionDialog: (questions: Question[]) => void;
  /** ???? - ??????? Claude */
  submitAnswers: (answers: UserAnswers) => void;
  /** ??????? */
  closeQuestionDialog: () => void;

  /** ????????? */
  isQuestionAnswered: (questionId: string) => boolean;
  /** ?????? ID ?? */
  answeredQuestionIds: Set<string>;

  /** ??????????? ClaudeCodeSession ??? */
  setSendMessageCallback: (callback: ((message: string) => void) | null) => void;
  enableAttentionNotification: boolean;
  setEnableAttentionNotification: (enabled: boolean) => void;
}

const UserQuestionContext = createContext<UserQuestionContextValue | undefined>(
  undefined
);

interface UserQuestionProviderProps {
  children: ReactNode;
  enableAttentionNotification?: boolean;
}

/**
 * 生成问题的唯一 ID（基于问题内容的简单 hash）
 */
function generateQuestionId(questions: Question[]): string {
  const content = questions.map(q => q.question).join('|');
  let hash = 0;
  for (let i = 0; i < content.length; i++) {
    const char = content.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `question_${Math.abs(hash)}_${questions.length}`;
}

/**
 * 从 sessionStorage 加载已回答问题 ID 集合
 */
function loadAnsweredQuestionIds(key: string): Set<string> {
  try {
    const stored = sessionStorage.getItem(key);
    if (stored) {
      return new Set(JSON.parse(stored));
    }
  } catch (error) {
    console.warn(`[UserQuestion] Failed to load ${key}:`, error);
  }
  return new Set();
}

/**
 * 保存已回答问题 ID 集合到 sessionStorage
 */
function saveAnsweredQuestionIds(key: string, ids: Set<string>): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } catch (error) {
    console.warn(`[UserQuestion] Failed to save ${key}:`, error);
  }
}

/**
 * UserQuestion Context Provider
 */
export function UserQuestionProvider({
  children,
  enableAttentionNotification = false,
}: UserQuestionProviderProps) {
  const [pendingQuestion, setPendingQuestion] = useState<PendingQuestion | null>(null);
  const [showQuestionDialog, setShowQuestionDialog] = useState(false);
  const [answeredQuestionIds, setAnsweredQuestionIds] = useState<Set<string>>(() =>
    loadAnsweredQuestionIds('answered_question_ids')
  );
  const [attentionNotificationEnabled, setAttentionNotificationEnabled] = useState(enableAttentionNotification);

  // ?????????
  const sendMessageCallbackRef = useRef<((message: string) => void) | null>(null);

  useEffect(() => {
    setAttentionNotificationEnabled(enableAttentionNotification);
  }, [enableAttentionNotification]);

  // ?????????
  const isQuestionAnswered = useCallback((questionId: string): boolean => {
    return answeredQuestionIds.has(questionId);
  }, [answeredQuestionIds]);

  // ???????
  const triggerQuestionDialog = useCallback((questions: Question[]) => {
    const questionId = generateQuestionId(questions);

    // ???????????
    if (answeredQuestionIds.has(questionId)) {
      return;
    }

    setPendingQuestion({
      questions,
      questionId,
      timestamp: Date.now(),
    });
    setShowQuestionDialog(true);

    if (attentionNotificationEnabled) {
      void sendDesktopNotification({
        title: '?????',
        body: 'AI ???????????????',
        tag: 'attention-user-question',
        onlyWhenInBackground: true,
      });
    }
  }, [answeredQuestionIds, attentionNotificationEnabled]);

  // ????????
  const setSendMessageCallback = useCallback((callback: ((message: string) => void) | null) => {
    sendMessageCallbackRef.current = callback;
  }, []);

  // ??????????
  const formatAnswersAsMessage = useCallback((answers: UserAnswers, questions: Question[]): string => {
    const lines: string[] = ['?????'];

    questions.forEach((q) => {
      const key = q.header || q.question;
      const answer = answers[key];

      if (answer) {
        const answerText = Array.isArray(answer) ? answer.join('?') : answer;
        lines.push(`- ${q.header || '??'}: ${answerText}`);
      }
    });

    return lines.join('\n');
  }, []);

  // ???? - ??????? Claude
  const submitAnswers = useCallback((answers: UserAnswers) => {
    if (!pendingQuestion) return;

    const { questionId, questions } = pendingQuestion;
    // ??????
    setAnsweredQuestionIds(prev => {
      const newSet = new Set(prev);
      newSet.add(questionId);
      saveAnsweredQuestionIds('answered_question_ids', newSet);
      return newSet;
    });

    // ?????
    setPendingQuestion(null);
    setShowQuestionDialog(false);

    // ??????????? Claude
    if (sendMessageCallbackRef.current) {
      const message = formatAnswersAsMessage(answers, questions);
      // ????????????
      setTimeout(() => {
        sendMessageCallbackRef.current?.(message);
      }, 100);
    }
  }, [pendingQuestion, formatAnswersAsMessage]);

  // ??????????????
  const closeQuestionDialog = useCallback(() => {
    setShowQuestionDialog(false);
    // ?????????????????????
  }, []);

  const value: UserQuestionContextValue = {
    pendingQuestion,
    showQuestionDialog,
    triggerQuestionDialog,
    submitAnswers,
    closeQuestionDialog,
    isQuestionAnswered,
    answeredQuestionIds,
    setSendMessageCallback,
    enableAttentionNotification: attentionNotificationEnabled,
    setEnableAttentionNotification: setAttentionNotificationEnabled,
  };

  return (
    <UserQuestionContext.Provider value={value}>
      {children}
    </UserQuestionContext.Provider>
  );
}

/**
 * Hook to use UserQuestion context
 */
export function useUserQuestion() {
  const context = useContext(UserQuestionContext);
  if (!context) {
    throw new Error("useUserQuestion must be used within UserQuestionProvider");
  }
  return context;
}

/**
 * 生成问题 ID 的公共方法（供 Widget 使用）
 */
export function getQuestionId(questions: Question[]): string {
  return generateQuestionId(questions);
}
