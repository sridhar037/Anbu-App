import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Copy,
  HelpCircle,
  Mic,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Trash2,
  User,
  Volume2,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import { Button, Card, Textarea } from '../components/ui/Primitives.tsx';

interface AiMajorLang {
  code: 'en' | 'ta' | 'hi' | 'ml' | 'te' | 'kn';
  englishName: string;
  nativeName: string;
  greeting: string;
}

const AI_MAJOR_LANGUAGES: AiMajorLang[] = [
  { code: 'en', englishName: 'English', nativeName: 'English', greeting: 'Hello' },
  { code: 'ta', englishName: 'Tamil', nativeName: 'தமிழ்', greeting: 'வணக்கம்' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी', greeting: 'नमस्ते' },
  { code: 'ml', englishName: 'Malayalam', nativeName: 'മലയാളം', greeting: 'നമസ്കാരം' },
  { code: 'te', englishName: 'Telugu', nativeName: 'తెలుగు', greeting: 'నమస్కారం' },
  { code: 'kn', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ', greeting: 'ನಮಸ್ಕಾರ' },
];

interface ChatTurnItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  language?: string;
  isError?: boolean;
  retryPayload?: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
    audioUrl?: string;
    durationSec?: number;
  };
  audioUrl?: string;
  durationSec?: number;
}

const STARTER_PROMPTS = [
  {
    label: 'ANBU Features',
    prompt: 'How do ANBU Native Connect, Manasu Match, and Direct UPI / Razorpay plans work?',
  },
  {
    label: 'Love & Dating',
    prompt: 'How do I start a warm, meaningful first conversation without sounding awkward?',
  },
  {
    label: 'Friendship',
    prompt: 'I moved to a new Indian city. How can I make genuine, trustworthy adult friends?',
  },
  {
    label: 'Long-Term Love',
    prompt: 'What are the most important values and questions to discuss before committing long-term?',
  },
  {
    label: 'Lifestyle & Daily Life',
    prompt: 'Suggest a balanced weekday routine for health, work focus, and staying socially connected.',
  },
  {
    label: 'Ask Anything',
    prompt: 'Write a warm message I can send to someone who loves filter coffee, music, and travel.',
  },
];

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read recorded voice audio.'));
    reader.readAsDataURL(blob);
  });
}

export const AiCompanionScreen: React.FC = () => {
  const { me, lang, apiFetch, setScreen, toast, tr } = useAnbu();

  // Default AI bot language from user's Registration/Settings if in Major 5, otherwise English
  const initialAiLang = useMemo<AiMajorLang['code']>(() => {
    const candidate = (lang === 'bilingual' ? me?.profile?.motherTongue || 'ta' : lang).toLowerCase();
    const match = AI_MAJOR_LANGUAGES.find(
      (item) => item.code === candidate || item.englishName.toLowerCase() === candidate
    );
    return match ? match.code : 'en';
  }, [lang, me?.profile?.motherTongue]);

  const [aiLangCode, setAiLangCode] = useState<AiMajorLang['code']>(initialAiLang);
  const [messages, setMessages] = useState<ChatTurnItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingSecRef = useRef(0);
  const cancelRecordingRef = useRef(false);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAiLangCode(initialAiLang);
  }, [initialAiLang]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const activeLang = useMemo(
    () => AI_MAJOR_LANGUAGES.find((item) => item.code === aiLangCode) || AI_MAJOR_LANGUAGES[0],
    [aiLangCode]
  );

  const buildValidHistory = (items: ChatTurnItem[]) =>
    items
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 2000) }));

  const dispatchChatRequest = async (payload: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: string;
    audioUrl?: string;
    durationSec?: number;
    isRetry?: boolean;
    retryErrorBubbleId?: string;
  }) => {
    if (sending) return;
    const cleanText = (payload.text || '').trim();
    const hasAudio = Boolean(payload.audioBase64);
    if (!cleanText && !hasAudio) return;

    const historySnapshot = buildValidHistory(messages);
    const userTurnId = `u-${Date.now()}`;

    if (payload.isRetry && payload.retryErrorBubbleId) {
      setMessages((prev) => prev.filter((m) => m.id !== payload.retryErrorBubbleId));
    } else {
      const userTurn: ChatTurnItem = {
        id: userTurnId,
        role: 'user',
        text: cleanText || `Voice message (${payload.durationSec || 1}s)`,
        audioUrl: payload.audioUrl,
        durationSec: payload.durationSec,
      };
      setMessages((prev) => [...prev, userTurn]);
      setInput('');
    }

    setSending(true);
    try {
      const res = await apiFetch<{
        reply: string;
        transcript?: string;
        language: string;
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: cleanText || undefined,
          audioBase64: payload.audioBase64,
          audioMimeType: payload.audioMimeType,
          language: activeLang.englishName,
          history: historySnapshot,
        }),
      });

      setMessages((prev) => {
        const updated = prev.map((item) => {
          if (item.id === userTurnId && res.transcript && hasAudio) {
            return { ...item, text: res.transcript };
          }
          return item;
        });
        return [
          ...updated,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: res.reply,
            language: res.language,
          },
        ];
      });
    } catch (error: unknown) {
      const errMsg =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to reach ANBU AI Dost right now. Please tap Retry.';
      toast(errMsg, 'error');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'model',
          text: errMsg,
          isError: true,
          retryPayload: {
            text: cleanText || undefined,
            audioBase64: payload.audioBase64,
            audioMimeType: payload.audioMimeType,
            audioUrl: payload.audioUrl,
            durationSec: payload.durationSec,
          },
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const sendMessage = async (textToSend?: string) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;
    await dispatchChatRequest({ text: clean });
  };

  const startVoiceRecording = async () => {
    setVoiceError(null);
    if (recording || sending) return;

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      const msg = 'Voice recording is not supported in this browser. Please type your question below.';
      setVoiceError(msg);
      toast(msg, 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      cancelRecordingRef.current = false;
      recordingSecRef.current = 0;
      setRecordingSec(0);

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        if (recordTimerRef.current) {
          clearInterval(recordTimerRef.current);
          recordTimerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        setRecording(false);

        if (cancelRecordingRef.current) {
          audioChunksRef.current = [];
          return;
        }

        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];

        if (blob.size < 250) {
          toast('Voice message was too short. Hold and speak for at least 1 second.', 'info');
          return;
        }

        try {
          const base64 = await blobToBase64(blob);
          const audioUrl = URL.createObjectURL(blob);
          const cleanMime = mimeType.split(';')[0] || 'audio/webm';
          await dispatchChatRequest({
            audioBase64: base64,
            audioMimeType: cleanMime,
            audioUrl,
            durationSec: Math.max(1, recordingSecRef.current),
          });
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Could not send voice message.', 'error');
        }
      };

      recorder.start();
      setRecording(true);
      recordTimerRef.current = setInterval(() => {
        recordingSecRef.current += 1;
        setRecordingSec(recordingSecRef.current);
        if (recordingSecRef.current >= 45 && mediaRecorderRef.current?.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 1000);
    } catch {
      const msg = 'Microphone permission was denied. Please allow microphone access to send voice messages.';
      setVoiceError(msg);
      toast(msg, 'error');
    }
  };

  const stopAndSendVoice = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      cancelRecordingRef.current = false;
      mediaRecorderRef.current.stop();
    }
  };

  const cancelVoiceRecording = () => {
    cancelRecordingRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      setRecording(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Reply copied to clipboard.', 'success');
    } catch {
      toast('Could not copy text.', 'error');
    }
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 pb-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#FF647C]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Major 5 Languages · Tamil · Hindi · Malayalam · Telugu · Kannada + English</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            {tr('ai_chat_title')}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            Ask any question by text or voice message — ANBU AI Dost replies naturally in English, Tamil, Hindi,
            Malayalam, Telugu, or Kannada.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setScreen('help_support')}>
            <HelpCircle className="h-3.5 w-3.5 text-[#FF647C]" />
            <span>Customer Support</span>
          </Button>
          {messages.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => setMessages([])}>
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New Chat</span>
            </Button>
          )}
        </div>
      </div>

      {/* Major 5 AI Reply Languages + English Quick Switch */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs font-medium text-[#6B5478] dark:text-[#B59EC2]">AI Reply Language:</span>
        {AI_MAJOR_LANGUAGES.map((item) => {
          const selected = aiLangCode === item.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => setAiLangCode(item.code)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                selected
                  ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                  : 'border border-[#381B45]/15 bg-white text-[#4A3654] hover:border-[#FF647C] dark:border-white/15 dark:bg-[#1F1029] dark:text-[#D5C3DE]'
              }`}
            >
              {item.code === 'en' ? 'English' : `${item.nativeName} · ${item.englishName}`}
            </button>
          );
        })}
      </div>

      {/* Chat Transcript Card */}
      <Card className="flex min-h-[420px] flex-col justify-between p-4 sm:p-6">
        <div className="space-y-4 overflow-y-auto pr-1" style={{ maxHeight: '54vh' }}>
          {messages.length === 0 ? (
            <div className="space-y-5 py-4">
              <div className="flex items-start gap-3 rounded-2xl bg-[#381B45]/5 p-4 dark:bg-white/6">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#FF647C]/15 text-[#FF647C]">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                    {activeLang.greeting}! I’m ANBU AI Dost.
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">
                    Currently replying in{' '}
                    <strong>
                      {activeLang.code === 'en' ? 'English' : `${activeLang.nativeName} (${activeLang.englishName})`}
                    </strong>
                    . Supports <strong>Tamil, Hindi, Malayalam, Telugu, Kannada & English</strong> — ask anything by
                    typing or tapping the <strong>microphone</strong> to send a voice message.
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#4A3654] dark:text-[#D5C3DE]">Quick Topics to Explore</p>
                <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      disabled={sending}
                      onClick={() => void sendMessage(item.prompt)}
                      className="rounded-2xl border border-[#381B45]/12 bg-[#FFF9F7] p-3.5 text-left transition-colors hover:border-[#FF647C] dark:border-white/12 dark:bg-[#14091B] cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#FF647C]">{item.label}</p>
                      <p className="mt-1 text-xs text-[#4A3654] dark:text-[#D5C3DE]">{item.prompt}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
                  {!isUser && (
                    <div
                      className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                        msg.isError
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-[#FF647C]/15 text-[#FF647C]'
                      }`}
                    >
                      {msg.isError ? <AlertCircle className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-[#381B45] text-[#FFF9F7] dark:bg-[#FF647C]'
                        : msg.isError
                        ? 'border border-rose-500/35 bg-rose-50 text-rose-900 dark:border-rose-400/35 dark:bg-rose-950/40 dark:text-rose-100'
                        : 'border border-[#381B45]/12 bg-[#FFF9F7] text-[#23102B] dark:border-white/12 dark:bg-[#14091B] dark:text-[#F8EFFB]'
                    }`}
                  >
                    {msg.audioUrl && (
                      <div className="mb-2 flex items-center gap-2 rounded-xl bg-black/15 px-2.5 py-1.5 text-xs">
                        <Volume2 className="h-3.5 w-3.5 shrink-0" />
                        <audio controls src={msg.audioUrl} className="h-7 max-w-[200px]" />
                      </div>
                    )}
                    <p>{msg.text}</p>
                    {!isUser && msg.isError && msg.retryPayload && (
                      <div className="mt-2.5 flex items-center gap-2 border-t border-rose-500/20 pt-2">
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={sending}
                          onClick={() =>
                            void dispatchChatRequest({
                              ...msg.retryPayload,
                              isRetry: true,
                              retryErrorBubbleId: msg.id,
                            })
                          }
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Retry</span>
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setScreen('help_support')}>
                          Contact Support
                        </Button>
                      </div>
                    )}
                    {!isUser && !msg.isError && (
                      <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#381B45]/8 pt-1.5 text-[10px] text-[#6B5478] dark:border-white/10 dark:text-[#B59EC2]">
                        <span>{msg.language || activeLang.englishName}</span>
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.text)}
                          className="inline-flex items-center gap-1 hover:text-[#381B45] dark:hover:text-white cursor-pointer"
                        >
                          <Copy className="h-3 w-3" />
                          <span>Copy</span>
                        </button>
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#381B45]/10 text-[#381B45] dark:bg-white/10 dark:text-[#E9B96E]">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF647C]/15 text-[#FF647C]">
                <Bot className="h-4 w-4 animate-pulse" />
              </div>
              <div className="rounded-2xl border border-[#381B45]/10 bg-[#FFF9F7] px-4 py-2.5 text-xs text-[#6B5478] dark:border-white/10 dark:bg-[#14091B] dark:text-[#B59EC2]">
                Writing your answer in {activeLang.englishName}...
              </div>
            </div>
          )}
          <div ref={scrollEndRef} />
        </div>

        {voiceError && (
          <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{voiceError}</p>
        )}

        {/* Sticky Composer with Voice Message Send */}
        {recording ? (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#FF647C]/40 bg-[#FF647C]/10 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
              <span className="text-xs font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                Recording voice message... 0:{String(recordingSec).padStart(2, '0')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={cancelVoiceRecording}>
                <Trash2 className="h-4 w-4" />
                <span>Cancel</span>
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={stopAndSendVoice}>
                <Square className="h-3.5 w-3.5" />
                <span>Send Voice</span>
              </Button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="mt-4 flex items-end gap-2 border-t border-[#381B45]/10 pt-4 dark:border-white/10"
          >
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={sending}
              onClick={() => void startVoiceRecording()}
              aria-label="Record voice message"
              title="Record and send voice message"
              className="shrink-0 px-3"
            >
              <Mic className="h-4 w-4 text-[#FF647C]" />
            </Button>
            <Textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder={`Ask anything in ${activeLang.englishName} (Tamil, Hindi, Malayalam, Telugu, Kannada, or English), or tap the mic...`}
              disabled={sending}
              className="min-h-[48px] flex-1 resize-none"
            />
            <Button type="submit" variant="primary" size="lg" disabled={sending || !input.trim()}>
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
};
