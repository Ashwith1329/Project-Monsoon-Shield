import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import { useFirebase } from '../context/FirebaseContext';
import { handleFirestoreError, OperationType } from '../utils/firestoreErrors';
import type { AssistantLog } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface EcoAssistantViewProps {
  contextSummary: {
    avgHealthScore: number;
    criticalHotspots: number;
    openGapCount: number;
    totalUntreatedMld: number;
    activeReports: number;
    selectedStretch: string;
  };
}

const SUGGESTED_QUESTIONS = [
  'Why did the NGT joint committee flag drain diversion and sewer connection gaps along the Narmada?',
  'What do Dissolved Oxygen (DO) and BOD tell us about river health at Gwarighat?',
  'How can citizens and local wards reduce untreated domestic discharge safely?',
  'Explain CPCB Class-B bathing standards for fecal coliform and turbidity.',
];

export function EcoAssistantView({ contextSummary }: EcoAssistantViewProps) {
  const { user, authReady, signInWithGoogle } = useFirebase();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask me about Narmada River water quality indicators (DO, BOD, Fecal Coliform), the NGT committee findings on sewer and drain diversion gaps, or practical citizen conservation actions.',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedLogs, setSavedLogs] = useState<AssistantLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) {
      setSavedLogs([]);
      return;
    }

    let cancelled = false;
    setLoadingLogs(true);
    const logsPath = `users/${uid}/assistantLogs`;
    const q = query(
      collection(db, logsPath),
      where('uid', '==', uid),
      limit(25)
    );

    getDocs(q)
      .then((snap) => {
        if (cancelled) return;
        const rows = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AssistantLog, 'id'>),
          }))
          .sort((a, b) => {
            const ta = (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            const tb = (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ?? 0;
            return tb - ta;
          })
          .slice(0, 10);
        setSavedLogs(rows);
      })
      .catch((err) => {
        handleFirestoreError(err, OperationType.LIST, logsPath);
      })
      .finally(() => {
        if (!cancelled) setLoadingLogs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid]);

  async function askAssistant(questionText: string) {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          history: nextHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          context: contextSummary,
        }),
      });

      const data = (await response.json()) as { answer?: string; error?: string };
      if (!response.ok || !data.answer) {
        setErrorMsg(data.error || 'Unable to generate a response right now.');
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (uid) {
        const logsPath = `users/${uid}/assistantLogs`;
        try {
          const payload = {
            uid,
            question: trimmed.slice(0, 600),
            answer: data.answer.slice(0, 4000),
            topic: contextSummary.selectedStretch.slice(0, 80),
            createdAt: serverTimestamp(),
          };
          const created = await addDoc(collection(db, logsPath), payload);
          setSavedLogs((prev) => [{ id: created.id, ...payload }, ...prev].slice(0, 10));
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, logsPath);
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error calling assistant.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleDeleteLog(logId: string) {
    if (!uid) return;
    const logPath = `users/${uid}/assistantLogs/${logId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'assistantLogs', logId));
      setSavedLogs((prev) => prev.filter((item) => item.id !== logId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, logPath);
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 dark:border-slate-800 pb-5">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Environmental Awareness Assistant
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-3xl">
          Ask science-grounded questions on Narmada water quality, CPCB bathing benchmarks, NGT sewer diversion directives, and community conservation steps.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] flex flex-col">
          {/* Quick Prompts */}
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => askAssistant(q)}
                className="text-left px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-teal-600 dark:hover:border-teal-500 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Message Transcript */}
          <div className="p-5 space-y-4 max-h-[440px] overflow-y-auto">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Analyzing Narmada conservation context...
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="mx-5 mb-3 px-3.5 py-2.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void askAssistant(input);
            }}
            className="p-4 border-t border-slate-200 dark:border-slate-800 flex gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={600}
              placeholder="Ask about Narmada pollution sources, STP diversions, or water quality..."
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              Ask Assistant
            </button>
          </form>
        </div>

        {/* Private Saved Conservation Notes */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111923] p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Saved Conservation Notes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Private Q&amp;A history stored securely under your Firestore account.
            </p>
          </div>

          {!user ? (
            <div className="space-y-3 py-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Sign in with Google to save your environmental awareness Q&amp;A sessions to Firestore.
              </p>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer"
              >
                Sign In with Google
              </button>
            </div>
          ) : loadingLogs ? (
            <div className="text-xs text-slate-500 dark:text-slate-400">Loading saved notes...</div>
          ) : savedLogs.length === 0 ? (
            <div className="text-xs text-slate-500 dark:text-slate-400 py-4 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg text-center px-3">
              Ask a question while signed in to automatically save conservation notes here.
            </div>
          ) : (
            <div className="space-y-3 max-h-[420px] overflow-y-auto">
              {savedLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {log.question}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="text-xs text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer shrink-0"
                      aria-label="Delete saved note"
                    >
                      Remove
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-4 leading-relaxed">
                    {log.answer}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
