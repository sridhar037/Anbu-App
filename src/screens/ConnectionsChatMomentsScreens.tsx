import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Coffee,
  CornerUpLeft,
  Flag,
  Heart,
  Image as ImageIcon,
  Languages,
  Lock,
  Mic,
  Music,
  Plus,
  Send,
  ShieldAlert,
  Smile,
  Sparkles,
  Square,
  Trash2,
  UserX,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import {
  FESTIVAL_PROMPTS,
  SAFE_COFFEE_SPOTS,
  TAMIL_QUICK_PHRASES,
  transliterateTanglish,
} from '../lib/constants.ts';
import { formatShortTime } from '../lib/utils.ts';
import type { ChatMessage, MatchSummary, MomentItem } from '../types/anbu.ts';
import {
  Button,
  Card,
  Input,
  SafeImage,
  SheetModal,
  Textarea,
} from '../components/ui/Primitives.tsx';

interface IncomingLike {
  likeId: number;
  fromUserId: number;
  likeType: string;
  appreciationNote: string | null;
  createdAt: string;
  isDemo: boolean;
  revealed: boolean;
  displayName: string;
  age: number;
  city: string;
  relationshipIntention: string;
  photo: string | null;
}

export const ConnectionsScreen: React.FC<{ initialTab?: 'matches' | 'likes' }> = ({ initialTab = 'matches' }) => {
  const { apiFetch, setActiveMatch, setScreen, toast, tr } = useAnbu();
  const [tab, setTab] = useState<'matches' | 'likes'>(initialTab);
  const [matchesList, setMatchesList] = useState<MatchSummary[]>([]);
  const [likesData, setLikesData] = useState<{ tier: string; canSeeSenders: boolean; likes: IncomingLike[] }>({
    tier: 'free',
    canSeeSenders: false,
    likes: [],
  });
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mRes, lRes] = await Promise.all([
        apiFetch<{ matches: MatchSummary[] }>('/api/matches'),
        apiFetch<{ tier: string; canSeeSenders: boolean; likes: IncomingLike[] }>('/api/likes/received'),
      ]);
      setMatchesList(mRes.matches || []);
      setLikesData(lRes);
    } catch {
      toast('Could not load connections.', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLikeBack = async (targetUserId: number) => {
    try {
      const res = await apiFetch<{ isMatch: boolean }>('/api/discover/like', {
        method: 'POST',
        body: JSON.stringify({ targetUserId, likeType: 'like' }),
      });
      if (res.isMatch) {
        toast('Mutual Anbu Match unlocked! You can chat now.', 'success');
      }
      await loadAll();
      setTab('matches');
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Unable to connect.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            {tr('nav_connections')}
          </h1>
          <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">
            Mutual matches, Secret Spark notes, and people who appreciated your profile
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#381B45]/8 p-1 dark:bg-white/10">
          <button
            type="button"
            onClick={() => setTab('matches')}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'matches'
                ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                : 'text-[#6B5478] dark:text-[#C5B2D1]'
            }`}
          >
            Mutual Matches ({matchesList.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('likes')}
            className={`min-h-[40px] rounded-lg px-4 text-xs font-medium transition-colors cursor-pointer ${
              tab === 'likes'
                ? 'bg-white text-[#381B45] shadow-sm dark:bg-[#381B45] dark:text-white'
                : 'text-[#6B5478] dark:text-[#C5B2D1]'
            }`}
          >
            Likes Received ({likesData.likes.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-3xl bg-[#381B45]/10 dark:bg-white/10" />
          ))}
        </div>
      ) : tab === 'matches' ? (
        matchesList.length === 0 ? (
          <Card className="py-14 text-center">
            <Heart className="mx-auto h-9 w-9 text-[#FF647C]" />
            <h2 className="mt-3 font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              No mutual matches yet
            </h2>
            <p className="mt-1 text-sm text-[#5E476B] dark:text-[#C5B2D1]">
              Explore Discover or accept incoming likes to start a thoughtful conversation.
            </p>
            <Button variant="primary" onClick={() => setScreen('discover')} className="mt-5">
              Go to Discover
            </Button>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {matchesList.map((m) => (
              <Card key={m.matchId} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-3.5">
                    <SafeImage
                      src={m.partner.photo}
                      alt={m.partner.displayName}
                      className="h-16 w-16 shrink-0 rounded-2xl"
                      fallbackLabel={m.partner.displayName.slice(0, 2)}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="truncate font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                          {m.partner.displayName}, {m.partner.age}
                        </h2>
                        <span className="text-xs font-bold tabular-nums text-[#FF647C]">
                          {m.compatibilityScore}%
                        </span>
                      </div>
                      <p className="truncate text-xs text-[#6B5478] dark:text-[#B59EC2]">
                        {m.partner.city} · {m.partner.relationshipIntention}
                        {m.partner.isDemo ? ' · Demo' : ''}
                      </p>
                    </div>
                  </div>

                  {m.lastMessage && (
                    <p className="mt-3 line-clamp-2 rounded-xl bg-[#381B45]/5 p-3 text-xs text-[#4A3654] dark:bg-white/6 dark:text-[#D5C3DE]">
                      {m.lastMessage.content}
                    </p>
                  )}

                  {m.partner.playlistUrl && (
                    <a
                      href={m.partner.playlistUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#381B45] hover:underline dark:text-[#E9B96E]"
                    >
                      <Music className="h-3.5 w-3.5" />
                      Shared Playlist
                    </a>
                  )}
                </div>

                <div className="mt-5 flex gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1"
                    onClick={() => {
                      setActiveMatch(m);
                      setScreen('messages');
                    }}
                  >
                    Message
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveMatch(m);
                      setScreen('messages');
                    }}
                  >
                    <Coffee className="h-4 w-4 text-[#E9B96E]" />
                    <span>Coffee</span>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-5">
          {!likesData.canSeeSenders && likesData.likes.length > 0 && (
            <Card className="flex flex-wrap items-center justify-between gap-4 bg-[#381B45] text-[#FFF9F7] dark:bg-[#2A1336]">
              <div>
                <p className="font-display text-lg font-semibold">
                  {likesData.likes.length} people appreciated your profile
                </p>
                <p className="mt-0.5 text-xs text-[#E9B96E]">
                  Upgrade to ANBU Plus (₹199/mo) to reveal everyone who liked you, or like back on Secret Sparks to
                  match!
                </p>
              </div>
              <Button variant="gold" size="sm" onClick={() => setScreen('premium_pricing')}>
                See Plans
              </Button>
            </Card>
          )}

          {likesData.likes.length === 0 ? (
            <Card className="py-12 text-center text-sm text-[#5E476B] dark:text-[#C5B2D1]">
              No pending likes right now. Complete your மனசு Match quiz to appear in more Daily Soul Matches!
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {likesData.likes.map((item) => (
                <Card key={item.likeId} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center gap-3.5">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl">
                        <SafeImage
                          src={item.photo}
                          alt={item.displayName}
                          className={`h-full w-full ${!item.revealed ? 'blur-md scale-110' : ''}`}
                        />
                        {!item.revealed && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25 text-white">
                            <Lock className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#23102B] dark:text-[#FFF9F7]">
                          {item.displayName}
                        </p>
                        <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                          {item.city} · {item.relationshipIntention}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[#FF647C]">
                          {item.likeType === 'secret_spark'
                            ? 'Secret Spark (Reveals on mutual match)'
                            : 'Liked your profile'}
                        </p>
                      </div>
                    </div>

                    {item.appreciationNote && (
                      <p className="mt-3 rounded-xl bg-[#E9B96E]/15 p-3 text-xs italic text-[#381B45] dark:text-[#F8EFFB]">
                        “{item.appreciationNote}”
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleLikeBack(item.fromUserId)}
                    >
                      <Heart className="h-3.5 w-3.5" />
                      <span>Match & Reveal</span>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export const MessagingScreen: React.FC = () => {
  const {
    me,
    apiFetch,
    activeMatch,
    setActiveMatch,
    lastWsEvent,
    sendWsEvent,
    setReportTarget,
    setScreen,
    toast,
    tr,
  } = useAnbu();

  const [matchesList, setMatchesList] = useState<MatchSummary[]>([]);
  const [msgs, setMsgs] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [tanglishOn, setTanglishOn] = useState(true);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [showStickers, setShowStickers] = useState(false);
  const [icebreakers, setIcebreakers] = useState<Array<{ style: string; text: string; translationHint: string }>>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [coffeeOpen, setCoffeeOpen] = useState(false);
  const [coffeeMode, setCoffeeMode] = useState<'Virtual Video Coffee' | 'Public Safe Cafe'>('Virtual Video Coffee');
  const [coffeeVenue, setCoffeeVenue] = useState(SAFE_COFFEE_SPOTS.Chennai[0]);
  const [coffeeTime, setCoffeeTime] = useState('Saturday 5:00 PM');
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadMatches = useCallback(async () => {
    try {
      const res = await apiFetch<{ matches: MatchSummary[] }>('/api/matches');
      setMatchesList(res.matches || []);
      if (!activeMatch && res.matches.length > 0) {
        setActiveMatch(res.matches[0]);
      }
    } catch {
      // handled silently
    }
  }, [apiFetch, activeMatch, setActiveMatch]);

  const loadMessages = useCallback(
    async (matchId: number) => {
      try {
        const res = await apiFetch<{ messages: ChatMessage[] }>(`/api/matches/${matchId}/messages`);
        setMsgs(res.messages || []);
      } catch {
        toast('Unable to load conversation.', 'error');
      }
    },
    [apiFetch, toast]
  );

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  useEffect(() => {
    if (activeMatch) {
      loadMessages(activeMatch.matchId);
      setIcebreakers([]);
      const citySpots = SAFE_COFFEE_SPOTS[activeMatch.partner.city] || SAFE_COFFEE_SPOTS.Default;
      setCoffeeVenue(citySpots[0]);
    }
  }, [activeMatch, loadMessages]);

  // Listen to WebSocket real-time events (idempotent)
  useEffect(() => {
    if (!lastWsEvent || !activeMatch) return;
    if (lastWsEvent.type === 'chat:message' && lastWsEvent.matchId === activeMatch.matchId) {
      const incoming = lastWsEvent.message as ChatMessage;
      setMsgs((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
    } else if (lastWsEvent.type === 'chat:reaction' && lastWsEvent.matchId === activeMatch.matchId) {
      setMsgs((prev) =>
        prev.map((m) =>
          m.id === lastWsEvent.messageId ? { ...m, reaction: String(lastWsEvent.reaction || '') } : m
        )
      );
    } else if (lastWsEvent.type === 'chat:typing' && lastWsEvent.matchId === activeMatch.matchId) {
      setPartnerTyping(true);
      const id = setTimeout(() => setPartnerTyping(false), 2000);
      return () => clearTimeout(id);
    } else if (lastWsEvent.type === 'chat:read' && lastWsEvent.matchId === activeMatch.matchId) {
      setMsgs((prev) => prev.map((m) => (m.senderId === me?.user?.id ? { ...m, isRead: true } : m)));
    } else if (lastWsEvent.type === 'chat:deleted' && lastWsEvent.matchId === activeMatch.matchId) {
      setMsgs((prev) =>
        prev.map((m) =>
          m.id === lastWsEvent.messageId ? { ...m, isDeleted: true, content: 'This message was deleted' } : m
        )
      );
    }
  }, [lastWsEvent, activeMatch, me?.user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

  const tamilPreview = tanglishOn && input.trim() ? transliterateTanglish(input) : '';

  const sendMessage = async (
    text: string,
    messageType: 'text' | 'voice' | 'image' | 'coffee_invite' | 'sticker' = 'text',
    extra: Record<string, unknown> = {}
  ) => {
    if (!activeMatch || !text.trim()) return;
    try {
      const res = await apiFetch<{ message: ChatMessage }>(`/api/matches/${activeMatch.matchId}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          content: text.trim(),
          messageType,
          replyToId: replyTo?.id || null,
          ...extra,
        }),
      });
      setMsgs((prev) => (prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]));
      setInput('');
      setReplyTo(null);
      setShowStickers(false);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Message failed to send.', 'error');
    }
  };

  const handleLoadIcebreakers = async () => {
    if (!activeMatch) return;
    setAiLoading(true);
    try {
      const res = await apiFetch<{ icebreakers: Array<{ style: string; text: string; translationHint: string }> }>(
        '/api/ai/icebreakers',
        {
          method: 'POST',
          body: JSON.stringify({
            matchName: activeMatch.partner.displayName,
            matchCity: activeMatch.partner.city,
            sharedInterests: activeMatch.partner.interests,
            relationshipIntention: activeMatch.partner.relationshipIntention,
            voiceTranscript: activeMatch.partner.voiceTranscript,
          }),
        }
      );
      setIcebreakers(res.icebreakers || []);
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Icebreaker AI unavailable.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const toggleVoiceNote = async () => {
    if (!activeMatch) return;
    if (recordingVoice) {
      mediaRecRef.current?.stop();
      setRecordingVoice(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      voiceChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(voiceChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === 'string') {
            sendMessage('Voice note shared', 'voice', { attachmentDataUrl: reader.result });
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecRef.current = rec;
      rec.start();
      setRecordingVoice(true);
    } catch {
      toast('Microphone permission needed to send voice notes.', 'error');
    }
  };

  const handleChatImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeMatch) return;
    if (file.size > 4 * 1024 * 1024) {
      toast('Please select an image smaller than 4MB.', 'error');
      return;
    }
    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const img = new Image();
        img.src = reader.result as string;
        await new Promise((resolve) => {
          img.onload = resolve;
        });
        const canvas = document.createElement('canvas');
        const maxDim = 960;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        await sendMessage('Shared a photo', 'image', { attachmentDataUrl: compressed });
      } catch {
        toast('Could not share photo.', 'error');
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const reactToMessage = async (msgId: number, reaction: string) => {
    try {
      await apiFetch(`/api/messages/${msgId}/reaction`, {
        method: 'PATCH',
        body: JSON.stringify({ reaction }),
      });
      setMsgs((prev) => prev.map((m) => (m.id === msgId ? { ...m, reaction } : m)));
    } catch {
      toast('Could not add reaction.', 'error');
    }
  };

  const deleteOwnMessage = async (msgId: number) => {
    try {
      await apiFetch(`/api/messages/${msgId}`, { method: 'DELETE' });
      setMsgs((prev) =>
        prev.map((m) => (m.id === msgId ? { ...m, isDeleted: true, content: 'This message was deleted' } : m))
      );
    } catch {
      toast('Could not delete message.', 'error');
    }
  };

  const handleUnmatch = async () => {
    if (!activeMatch) return;
    try {
      await apiFetch(`/api/matches/${activeMatch.matchId}/unmatch`, { method: 'POST' });
      toast(`Unmatched with ${activeMatch.partner.displayName}.`, 'info');
      setActiveMatch(null);
      await loadMatches();
    } catch {
      toast('Could not unmatch.', 'error');
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      {/* Conversations List */}
      <Card className="p-4 lg:col-span-4">
        <h1 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
          {tr('chat_title')}
        </h1>
        <p className="mt-0.5 text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
          Mutual matches only · Spam detection active · Encrypted in transit (TLS)
        </p>

        <div className="mt-4 space-y-2">
          {matchesList.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#6B5478]">No active conversations yet.</p>
          ) : (
            matchesList.map((m) => {
              const selected = activeMatch?.matchId === m.matchId;
              return (
                <button
                  key={m.matchId}
                  type="button"
                  onClick={() => setActiveMatch(m)}
                  className={`flex w-full items-center gap-3 rounded-2xl p-3 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#381B45] text-[#FFF9F7] dark:bg-[#FF647C]'
                      : 'hover:bg-[#381B45]/6 dark:hover:bg-white/8'
                  }`}
                >
                  <SafeImage
                    src={m.partner.photo}
                    alt={m.partner.displayName}
                    className="h-12 w-12 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{m.partner.displayName}</p>
                      <span className="text-[11px] tabular-nums opacity-80">{m.compatibilityScore}%</span>
                    </div>
                    <p className="truncate text-xs opacity-75">
                      {m.lastMessage?.content || 'Start with வணக்கம் or Coffee Connect ☕'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </Card>

      {/* Active Chat Panel */}
      <Card className="flex min-h-[560px] flex-col p-0 overflow-hidden lg:col-span-8">
        {!activeMatch ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <Coffee className="h-10 w-10 text-[#E9B96E]" />
            <p className="mt-3 font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
              Choose a match to begin talking
            </p>
            <p className="mt-1 text-xs text-[#6B5478] dark:text-[#B59EC2]">
              Use Tanglish-to-Tamil transliteration, Icebreaker AI, or propose a safe Coffee Connect date.
            </p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#381B45]/10 px-5 py-3.5 dark:border-white/10">
              <div className="flex items-center gap-3">
                <SafeImage
                  src={activeMatch.partner.photo}
                  alt={activeMatch.partner.displayName}
                  className="h-11 w-11 rounded-xl"
                />
                <div>
                  <p className="font-semibold text-[#23102B] dark:text-[#FFF9F7]">
                    {activeMatch.partner.displayName}
                  </p>
                  <p className="text-[11px] text-[#6B5478] dark:text-[#B59EC2]">
                    {partnerTyping ? 'Typing...' : `${activeMatch.partner.city} · ${activeMatch.compatibilityScore}% match`}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button variant="outline" size="sm" onClick={() => setCoffeeOpen(true)}>
                  <Coffee className="h-3.5 w-3.5 text-[#E9B96E]" />
                  <span>Coffee Connect</span>
                </Button>
                <Button variant="outline" size="sm" disabled={aiLoading} onClick={handleLoadIcebreakers}>
                  <Sparkles className="h-3.5 w-3.5 text-[#FF647C]" />
                  <span>{aiLoading ? 'Thinking...' : 'Icebreaker AI'}</span>
                </Button>
                <button
                  type="button"
                  onClick={handleUnmatch}
                  title="Unmatch"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[#6B5478] hover:bg-black/5 dark:text-[#C5B2D1] cursor-pointer"
                >
                  <UserX className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportTarget({ userId: activeMatch.partner.userId, name: activeMatch.partner.displayName });
                    setScreen('report_block');
                  }}
                  title="Report or block"
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                >
                  <Flag className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Icebreaker AI Suggestions Strip */}
            {icebreakers.length > 0 && (
              <div className="border-b border-[#381B45]/10 bg-[#381B45]/4 px-5 py-3 dark:border-white/10 dark:bg-white/5">
                <p className="text-[11px] font-semibold text-[#381B45] dark:text-[#E9B96E]">
                  Icebreaker AI Suggestions (from shared profile details only):
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {icebreakers.map((ib, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setInput(ib.text);
                        setIcebreakers([]);
                      }}
                      className="rounded-xl border border-[#381B45]/12 bg-white p-2.5 text-left text-xs hover:border-[#FF647C] dark:border-white/10 dark:bg-[#1F1029] cursor-pointer"
                    >
                      <span className="font-semibold text-[#FF647C]">{ib.style}</span>
                      <p className="tamil-text mt-0.5 text-[#23102B] dark:text-[#FFF9F7]">{ib.text}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message Feed */}
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 max-h-[420px]">
              {msgs.map((msg) => {
                const mine = msg.senderId === me?.user?.id;
                const coffeeCard = msg.attachments?.find((a) => a.mediaType === 'coffee_card');
                const audioAtt = msg.attachments?.find((a) => a.mediaType === 'audio');
                const imageAtt = msg.attachments?.find((a) => a.mediaType === 'image');
                const repliedMsg = msg.replyToId ? msgs.find((x) => x.id === msg.replyToId) : null;

                return (
                  <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`group relative max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                        mine
                          ? 'bg-[#381B45] text-[#FFF9F7] dark:bg-[#FF647C]'
                          : 'bg-[#F5ECF7] text-[#23102B] dark:bg-[#2A1636] dark:text-[#F8EFFB]'
                      }`}
                    >
                      {repliedMsg && (
                        <div className="mb-1.5 rounded-lg bg-black/10 px-2.5 py-1 text-[11px] opacity-85">
                          Replying to: {repliedMsg.content.slice(0, 60)}
                        </div>
                      )}

                      {coffeeCard ? (
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E9B96E]">
                            <Coffee className="h-4 w-4" />
                            <span>Coffee Connect Proposal</span>
                          </div>
                          <p className="text-xs font-medium">{String(coffeeCard.metadata?.mode || '')}</p>
                          <p className="text-xs opacity-90">
                            {String(coffeeCard.metadata?.venue || '')} · {String(coffeeCard.metadata?.proposedTime || '')}
                          </p>
                          <p className="text-[11px] opacity-75">{msg.content}</p>
                        </div>
                      ) : imageAtt && !msg.isDeleted ? (
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewImageUrl(imageAtt.storageKey)}
                            className="block overflow-hidden rounded-xl cursor-pointer"
                          >
                            <SafeImage
                              src={imageAtt.storageKey}
                              alt="Shared chat attachment"
                              className="max-h-56 w-56 rounded-xl object-cover"
                            />
                          </button>
                          {msg.content && msg.content !== 'Shared a photo' && (
                            <p className="tamil-text whitespace-pre-wrap break-words">{msg.content}</p>
                          )}
                        </div>
                      ) : (
                        <p className="tamil-text whitespace-pre-wrap break-words">{msg.content}</p>
                      )}

                      {audioAtt && !msg.isDeleted && (
                        <audio controls src={audioAtt.storageKey} className="mt-2 h-8 max-w-[220px]" />
                      )}

                      {msg.flaggedSpam && (
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-300">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>Safety alert: never share OTPs or transfer money to matches.</span>
                        </div>
                      )}

                      <div className="mt-1 flex items-center justify-end gap-1.5 text-[10px] opacity-75">
                        <span>{formatShortTime(msg.createdAt)}</span>
                        {mine &&
                          (msg.isRead ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
                      </div>

                      {msg.reaction && (
                        <span className="absolute -bottom-2.5 right-2 rounded-full bg-white px-1.5 py-0.5 text-xs shadow dark:bg-[#14091B]">
                          {msg.reaction}
                        </span>
                      )}
                    </div>

                    {!msg.isDeleted && (
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-[#7E678A]">
                        <button type="button" onClick={() => setReplyTo(msg)} className="hover:text-[#381B45] cursor-pointer">
                          <CornerUpLeft className="h-3 w-3" />
                        </button>
                        {['❤️', '☕', '😊'].map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => reactToMessage(msg.id, em)}
                            className="hover:scale-125 transition-transform cursor-pointer"
                          >
                            {em}
                          </button>
                        ))}
                        {mine && (
                          <button
                            type="button"
                            onClick={() => deleteOwnMessage(msg.id)}
                            className="hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Tanglish Transliteration Preview & Quick Tamil Phrases */}
            <div className="border-t border-[#381B45]/10 px-4 py-3 dark:border-white/10">
              {replyTo && (
                <div className="mb-2 flex items-center justify-between rounded-xl bg-[#381B45]/6 px-3 py-1.5 text-xs dark:bg-white/8">
                  <span className="truncate">Replying to: {replyTo.content}</span>
                  <button type="button" onClick={() => setReplyTo(null)} className="font-semibold text-[#FF647C] cursor-pointer">
                    Cancel
                  </button>
                </div>
              )}

              {tamilPreview && tamilPreview !== input && (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-[#E9B96E]/15 px-3 py-1.5 text-xs">
                  <span className="tamil-text text-[#381B45] dark:text-[#FFF9F7]">
                    தமிழ் preview: <strong>{tamilPreview}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setInput(tamilPreview)}
                    className="font-semibold text-[#381B45] underline dark:text-[#E9B96E] cursor-pointer whitespace-nowrap"
                  >
                    Use Tamil
                  </button>
                </div>
              )}

              {showStickers && (
                <div className="mb-2 flex flex-wrap gap-2 rounded-2xl bg-[#381B45]/5 p-2.5 dark:bg-white/6">
                  {TAMIL_QUICK_PHRASES.map((phrase) => (
                    <button
                      key={phrase.ta}
                      type="button"
                      onClick={() => sendMessage(phrase.ta, 'sticker')}
                      className="tamil-text rounded-xl bg-white px-3 py-1.5 text-xs text-[#381B45] hover:bg-[#FF647C] hover:text-white dark:bg-[#1F1029] dark:text-[#F8EFFB] cursor-pointer"
                    >
                      {phrase.ta}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage(input);
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => setTanglishOn((v) => !v)}
                  title="Toggle Tanglish to Tamil transliteration"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-semibold cursor-pointer ${
                    tanglishOn
                      ? 'border-[#FF647C] bg-[#FF647C]/10 text-[#FF647C]'
                      : 'border-[#381B45]/15 text-[#6B5478] dark:border-white/15'
                  }`}
                >
                  <Languages className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowStickers((s) => !s)}
                  title="Tamil phrases & stickers"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#381B45]/15 text-[#6B5478] hover:text-[#381B45] dark:border-white/15 dark:text-[#C5B2D1] cursor-pointer"
                >
                  <Smile className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleVoiceNote}
                  title="Send voice note"
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border cursor-pointer ${
                    recordingVoice
                      ? 'border-rose-600 bg-rose-600 text-white'
                      : 'border-[#381B45]/15 text-[#6B5478] dark:border-white/15 dark:text-[#C5B2D1]'
                  }`}
                >
                  {recordingVoice ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleChatImageSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingImage}
                  onClick={() => imageInputRef.current?.click()}
                  title="Share a photo"
                  aria-label="Share a photo"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#381B45]/15 text-[#6B5478] hover:text-[#381B45] dark:border-white/15 dark:text-[#C5B2D1] cursor-pointer"
                >
                  <ImageIcon className="h-4 w-4" />
                </button>
                <Input
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    sendWsEvent({ type: 'typing', matchId: activeMatch.matchId });
                  }}
                  placeholder={tanglishOn ? 'Type Tanglish (e.g. vanakkam, kaapi)...' : 'Write a thoughtful message...'}
                  className="flex-1"
                />
                <Button type="submit" variant="primary" size="md" aria-label="Send message">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          </>
        )}
      </Card>

      {/* Coffee Connect Safe Date Planner Modal */}
      <SheetModal open={coffeeOpen} onClose={() => setCoffeeOpen(false)} title="Coffee Connect ☕ — Safe Date Proposal">
        <p className="text-xs leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">
          Propose a virtual coffee chat or a public daytime café without ever revealing your exact home location.
        </p>
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['Virtual Video Coffee', 'Public Safe Cafe'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setCoffeeMode(m)}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-medium cursor-pointer ${
                  coffeeMode === m
                    ? 'border-[#FF647C] bg-[#FF647C]/10 text-[#381B45] dark:text-white'
                    : 'border-[#381B45]/15 text-[#6B5478] dark:border-white/15'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">
              Suggested Public Spot / Format
            </label>
            <select
              value={coffeeVenue}
              onChange={(e) => setCoffeeVenue(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
            >
              {(SAFE_COFFEE_SPOTS[activeMatch?.partner.city || 'Chennai'] || SAFE_COFFEE_SPOTS.Default).map((spot) => (
                <option key={spot} value={spot}>
                  {spot}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Preferred Time</label>
            <Input value={coffeeTime} onChange={(e) => setCoffeeTime(e.target.value)} className="mt-1" />
          </div>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              sendMessage(`Would you like to join a ${coffeeMode} at ${coffeeVenue} (${coffeeTime})?`, 'coffee_invite', {
                coffeeDetails: { mode: coffeeMode, venue: coffeeVenue, proposedTime: coffeeTime },
              });
              setCoffeeOpen(false);
              toast('Coffee Connect invitation sent!', 'success');
            }}
          >
            Send Coffee Connect Invite ☕
          </Button>
        </div>
      </SheetModal>

      <SheetModal
        open={Boolean(previewImageUrl)}
        onClose={() => setPreviewImageUrl(null)}
        title="Shared Photo"
      >
        {previewImageUrl && (
          <div className="overflow-hidden rounded-2xl">
            <SafeImage src={previewImageUrl} alt="Shared chat photo" className="max-h-[70vh] w-full object-contain" />
          </div>
        )}
      </SheetModal>
    </div>
  );
};

export const MomentsScreen: React.FC = () => {
  const { apiFetch, toast } = useAnbu();
  const [momentsList, setMomentsList] = useState<MomentItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [composeOpen, setComposeOpen] = useState(false);
  const [category, setCategory] = useState('Filter Coffee');
  const [promptIndex, setPromptIndex] = useState(0);
  const [caption, setCaption] = useState('');
  const [posting, setPosting] = useState(false);

  const loadMoments = useCallback(async () => {
    try {
      const res = await apiFetch<{ moments: MomentItem[] }>('/api/moments');
      setMomentsList(res.moments || []);
    } catch {
      toast('Unable to load Tamil Culture Moments.', 'error');
    }
  }, [apiFetch, toast]);

  useEffect(() => {
    loadMoments();
  }, [loadMoments]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosting(true);
    try {
      const prompt = FESTIVAL_PROMPTS[promptIndex];
      await apiFetch('/api/moments', {
        method: 'POST',
        body: JSON.stringify({
          category,
          promptTa: prompt.ta,
          promptEn: prompt.en,
          caption,
        }),
      });
      setCaption('');
      setComposeOpen(false);
      toast('Moment shared with the ANBU community!', 'success');
      await loadMoments();
    } catch (error: unknown) {
      toast(error instanceof Error ? error.message : 'Could not publish moment.', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleLikeMoment = async (id: number) => {
    try {
      const res = await apiFetch<{ moment: { likesCount: number } }>(`/api/moments/${id}/like`, { method: 'POST' });
      setMomentsList((prev) =>
        prev.map((m) => (m.id === id ? { ...m, likesCount: res.moment.likesCount } : m))
      );
    } catch {
      toast('Unable to appreciate moment.', 'error');
    }
  };

  const categories = ['All', 'Filter Coffee', 'Tamil Cinema', 'Music', 'Books & Poetry', 'Travel', 'Festivals'];
  const visible =
    categoryFilter === 'All' ? momentsList : momentsList.filter((m) => m.category === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            Moments · <span className="tamil-text">தமிழ் பண்பாட்டு தருணங்கள்</span>
          </h1>
          <p className="mt-0.5 text-xs text-[#6B5478] dark:text-[#B59EC2]">
            Shared Tamil cinema, music, filter coffee, literature, and festival prompts
          </p>
        </div>
        <Button variant="secondary" onClick={() => setComposeOpen(true)}>
          <Plus className="h-4 w-4" />
          <span>Share a Moment</span>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`min-h-[38px] rounded-xl px-3.5 text-xs font-medium transition-colors cursor-pointer ${
              categoryFilter === cat
                ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                : 'border border-[#381B45]/15 bg-white text-[#4A3654] dark:border-white/15 dark:bg-[#1F1029] dark:text-[#D5C3DE]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((m) => (
          <Card key={m.id} className="flex flex-col justify-between overflow-hidden p-0">
            <div>
              {m.imageUrl && (
                <div className="h-52 w-full overflow-hidden">
                  <SafeImage src={m.imageUrl} alt={m.promptEn} className="h-full w-full" />
                </div>
              )}
              <div className="p-5">
                <p className="text-xs text-[#6B5478] dark:text-[#B59EC2]">
                  {m.displayName} · {m.city} · {m.category}
                  {m.isDemo ? ' · Demo' : ''}
                </p>
                <h2 className="tamil-text mt-2 font-display text-base font-semibold text-[#381B45] dark:text-[#E9B96E]">
                  {m.promptTa}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#23102B] dark:text-[#F8EFFB]">{m.caption}</p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-[#381B45]/8 px-5 py-3 dark:border-white/10">
              <span className="text-xs text-[#7E678A]">{m.promptEn}</span>
              <button
                type="button"
                onClick={() => handleLikeMoment(m.id)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-[#FF647C] hover:bg-[#FF647C]/10 cursor-pointer"
              >
                <Heart className="h-4 w-4" />
                <span className="tabular-nums">{m.likesCount}</span>
              </button>
            </div>
          </Card>
        ))}
      </div>

      <SheetModal open={composeOpen} onClose={() => setComposeOpen(false)} title="Share a Tamil Culture Moment">
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
            >
              {categories.filter((c) => c !== 'All').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Festival / Culture Prompt</label>
            <select
              value={promptIndex}
              onChange={(e) => setPromptIndex(Number(e.target.value))}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#381B45]/15 bg-[#FFF9F7] px-3 text-sm dark:border-white/15 dark:bg-[#14091B]"
            >
              {FESTIVAL_PROMPTS.map((p, idx) => (
                <option key={idx} value={idx}>
                  {p.ta} ({p.en})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-[#4A3654] dark:text-[#D5C3DE]">Your Story</label>
            <Textarea
              rows={3}
              required
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a warm story or conversation prompt..."
              className="mt-1"
            />
          </div>
          <Button type="submit" variant="primary" disabled={posting} className="w-full">
            {posting ? 'Publishing...' : 'Publish Moment'}
          </Button>
        </form>
      </SheetModal>
    </div>
  );
};
