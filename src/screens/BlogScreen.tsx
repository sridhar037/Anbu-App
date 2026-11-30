import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Languages,
  Loader2,
  MessageSquareHeart,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAnbu } from '../context/AnbuContext.tsx';
import {
  ANBU_BLOG_ARTICLES,
  BLOG_CATEGORIES,
  DEFAULT_EN_UI_LABELS,
  type BlogArticle,
  type BlogArticleContent,
  type BlogCategory,
} from '../lib/blogArticles.ts';
import { INDIAN_LANGUAGE_CATALOG, getLanguageMeta } from '../lib/indianLanguages.ts';
import { Button, Card, SafeImage } from '../components/ui/Primitives.tsx';

// All 22 Scheduled Indian Languages + English (verified ISO codes)
const BLOG_TRANSLATION_LANGUAGES = [
  INDIAN_LANGUAGE_CATALOG.find((l) => l.code === 'en')!,
  ...INDIAN_LANGUAGE_CATALOG.filter((l) => l.scheduled),
].filter(Boolean);

interface TranslateApiResponse {
  articleId?: string;
  languageCode?: string;
  language?: string;
  nativeName?: string;
  translated?: boolean;
  cached?: boolean;
  content?: BlogArticleContent;
  error?: string;
}

export const BlogScreen: React.FC = () => {
  const { lang, me, setScreen, toast, tr } = useAnbu();

  const defaultLangCode = useMemo(() => {
    if (lang === 'bilingual') {
      const mt = getLanguageMeta(me?.profile?.motherTongue || 'ta');
      return mt?.code || 'ta';
    }
    const meta = getLanguageMeta(lang);
    if (meta && (meta.code === 'en' || meta.scheduled)) {
      return meta.code;
    }
    return 'en';
  }, [lang, me?.profile?.motherTongue]);

  const [selectedLangCode, setSelectedLangCode] = useState<string>(defaultLangCode);
  const [activeCategory, setActiveCategory] = useState<'all' | BlogCategory>('all');
  const [openArticleId, setOpenArticleId] = useState<string | null>(null);
  const [translatedCache, setTranslatedCache] = useState<Record<string, BlogArticleContent>>({});
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedLangCode(defaultLangCode);
  }, [defaultLangCode]);

  const activeArticle: BlogArticle | null = useMemo(
    () => ANBU_BLOG_ARTICLES.find((a) => a.id === openArticleId) || null,
    [openArticleId]
  );

  const filteredArticles = useMemo(() => {
    if (activeCategory === 'all') return ANBU_BLOG_ARTICLES;
    return ANBU_BLOG_ARTICLES.filter((a) => a.category === activeCategory);
  }, [activeCategory]);

  const selectedMeta = useMemo(
    () => BLOG_TRANSLATION_LANGUAGES.find((l) => l.code === selectedLangCode) || getLanguageMeta(selectedLangCode),
    [selectedLangCode]
  );

  const getCachedOrBuiltInContent = useCallback(
    (article: BlogArticle, code: string): { content: BlogArticleContent; isTranslated: boolean } => {
      const norm = code.toLowerCase();
      if (norm === 'en') {
        return { content: article.en, isTranslated: true };
      }
      if (norm === 'ta' && article.ta) {
        return { content: article.ta, isTranslated: true };
      }
      const cacheKey = `${article.id}:${norm}`;
      if (translatedCache[cacheKey]) {
        return { content: translatedCache[cacheKey], isTranslated: true };
      }
      return { content: article.en, isTranslated: false };
    },
    [translatedCache]
  );

  const requestTranslation = useCallback(
    async (article: BlogArticle, targetCode: string, signal?: AbortSignal) => {
      const norm = targetCode.toLowerCase();
      setTranslationError(null);

      if (norm === 'en') {
        setTranslating(false);
        return;
      }
      if (norm === 'ta' && article.ta) {
        setTranslating(false);
        return;
      }

      const cacheKey = `${article.id}:${norm}`;
      if (translatedCache[cacheKey]) {
        setTranslating(false);
        return;
      }

      setTranslating(true);
      try {
        const response = await fetch('/api/blog/translate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            articleId: article.id,
            language: norm,
          }),
          signal,
        });

        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (!contentType.includes('application/json')) {
          const textPreview = (await response.text().catch(() => '')).trim().slice(0, 120);
          const isHtml =
            textPreview.toLowerCase().startsWith('<!doctype') || textPreview.toLowerCase().startsWith('<html');
          throw new Error(
            isHtml
              ? `Translation service returned an HTML response (HTTP ${response.status}) instead of JSON. Please tap Retry Translation.`
              : `Invalid response format from translation service (HTTP ${response.status}).`
          );
        }

        const data = (await response.json()) as TranslateApiResponse;
        if (!response.ok || !data.translated || !data.content || !data.content.title) {
          throw new Error(data.error || `Translation failed with status ${response.status}.`);
        }

        const mergedContent: BlogArticleContent = {
          ...data.content,
          categoryLabel: data.content.categoryLabel || article.categoryLabelEn,
          authorLabel: data.content.authorLabel || article.author,
          safetyTips: Array.isArray(data.content.safetyTips) ? data.content.safetyTips : [],
          closingSummary: data.content.closingSummary || '',
          uiLabels: {
            ...DEFAULT_EN_UI_LABELS,
            ...(data.content.uiLabels || {}),
          },
        };

        setTranslatedCache((prev) => ({
          ...prev,
          [cacheKey]: mergedContent,
        }));
        setTranslationError(null);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to translate this article right now. Please tap Retry Translation.';
        setTranslationError(msg);
        toast(msg, 'error');
      } finally {
        if (!signal?.aborted) {
          setTranslating(false);
        }
      }
    },
    [translatedCache, toast]
  );

  // Trigger translation whenever an article is opened or its reading language changes
  useEffect(() => {
    if (!activeArticle) {
      setTranslationError(null);
      return;
    }
    const controller = new AbortController();
    void requestTranslation(activeArticle, selectedLangCode, controller.signal);
    return () => controller.abort();
  }, [activeArticle, selectedLangCode, requestTranslation]);

  if (activeArticle) {
    const { content, isTranslated } = getCachedOrBuiltInContent(activeArticle, selectedLangCode);
    const ui = content.uiLabels || DEFAULT_EN_UI_LABELS;
    const displayedLangLabel = isTranslated
      ? selectedMeta
        ? `${selectedMeta.nativeName} (${selectedMeta.englishName})`
        : selectedLangCode
      : 'English (Original)';

    return (
      <div className="mx-auto max-w-3xl space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setOpenArticleId(null);
              setTranslationError(null);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#381B45] hover:text-[#FF647C] dark:text-[#E9B96E] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{ui.backToStories}</span>
          </button>

          {/* Article Reader Translation Picker (All 22 Scheduled Indian Languages + English) */}
          <div className="flex items-center gap-2 rounded-xl border border-[#381B45]/15 bg-white px-3 py-1.5 dark:border-white/15 dark:bg-[#1F1029]">
            <Languages className="h-4 w-4 text-[#FF647C]" />
            <label htmlFor="article-translate-select" className="text-[11px] font-medium text-[#6B5478] dark:text-[#B59EC2]">
              {tr('blog_read_in')}:
            </label>
            <select
              id="article-translate-select"
              aria-label="Translate article into language"
              value={selectedLangCode}
              disabled={translating}
              onChange={(e) => setSelectedLangCode(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#381B45] focus:outline-none dark:text-[#FFF9F7]"
            >
              {BLOG_TRANSLATION_LANGUAGES.map((item) => (
                <option
                  key={item.code}
                  value={item.code}
                  className="bg-white text-[#23102B] dark:bg-[#1F1029] dark:text-white"
                >
                  {item.nativeName} · {item.englishName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Card className="overflow-hidden p-0">
          <div className="relative h-56 w-full sm:h-72">
            <SafeImage src={activeArticle.coverImage} alt={content.title} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14091B]/85 via-[#14091B]/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#E9B96E]">
                <span>{content.categoryLabel}</span>
                <span>·</span>
                <span>{content.readTimeLabel}</span>
                <span>·</span>
                <span>{displayedLangLabel}</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-semibold leading-tight sm:text-3xl">
                {content.title}
              </h1>
            </div>
          </div>

          <div className="space-y-6 p-5 sm:p-8">
            {translating && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#FF647C]/30 bg-[#FF647C]/8 px-4 py-3 text-xs font-medium text-[#381B45] dark:text-[#FFF9F7]">
                <Loader2 className="h-4 w-4 animate-spin text-[#FF647C]" />
                <span>
                  Translating the complete article into{' '}
                  <strong>
                    {selectedMeta ? `${selectedMeta.nativeName} (${selectedMeta.englishName})` : selectedLangCode}
                  </strong>
                  ...
                </span>
              </div>
            )}

            {translationError && !translating && (
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose-500/35 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-400/35 dark:bg-rose-950/40 dark:text-rose-100">
                <div className="flex items-start gap-2.5 max-w-xl">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Could not translate into {selectedMeta ? `${selectedMeta.nativeName} (${selectedMeta.englishName})` : selectedLangCode}
                    </p>
                    <p className="leading-relaxed opacity-90">{translationError}</p>
                    <p className="text-[11px] opacity-80">
                      Showing the original English article below until translation succeeds.
                    </p>
                  </div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void requestTranslation(activeArticle, selectedLangCode)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retry Translation</span>
                </Button>
              </div>
            )}

            <div className="border-b border-[#381B45]/10 pb-4 dark:border-white/10">
              <p className="text-base font-medium leading-relaxed text-[#381B45] dark:text-[#E9B96E]">
                {content.subtitle}
              </p>
              <p className="mt-2 text-xs text-[#6B5478] dark:text-[#B59EC2]">
                {content.authorLabel} · {activeArticle.publishedDate}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-[#4A3654] dark:text-[#D5C3DE]">{content.summary}</p>

            <div className="space-y-5">
              {content.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2">
                  <h2 className="font-display text-lg font-semibold text-[#381B45] dark:text-[#FFF9F7]">
                    {sec.heading}
                  </h2>
                  <p className="text-sm leading-relaxed text-[#4A3654] dark:text-[#D5C3DE]">{sec.body}</p>
                </section>
              ))}
            </div>

            {content.keyTakeaways.length > 0 && (
              <div className="rounded-2xl bg-[#381B45]/6 p-5 dark:bg-white/6">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#FF647C]">
                  <Sparkles className="h-4 w-4" />
                  <span>{ui.keyTakeawaysHeading}</span>
                </h3>
                <ul className="mt-3 space-y-2">
                  {content.keyTakeaways.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-sm text-[#381B45] dark:text-[#F8EFFB]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {content.safetyTips && content.safetyTips.length > 0 && (
              <div className="rounded-2xl border border-[#E9B96E]/35 bg-[#E9B96E]/10 p-5 dark:border-[#E9B96E]/25 dark:bg-[#E9B96E]/8">
                <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#381B45] dark:text-[#E9B96E]">
                  <ShieldCheck className="h-4 w-4 text-[#FF647C]" />
                  <span>{ui.safetyTipsHeading}</span>
                </h3>
                <ul className="mt-3 space-y-2">
                  {content.safetyTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs leading-relaxed text-[#381B45] dark:text-[#F8EFFB]">
                      <span className="mt-0.5 font-bold text-[#FF647C]">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {content.closingSummary && (
              <div className="rounded-2xl border border-[#381B45]/10 bg-[#FFF9F7] p-4 dark:border-white/10 dark:bg-[#14091B]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B5478] dark:text-[#E9B96E]">
                  {ui.closingHeading}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#381B45] dark:text-[#F8EFFB]">
                  {content.closingSummary}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#381B45]/10 pt-5 dark:border-white/10">
              <Button variant="outline" onClick={() => setOpenArticleId(null)}>
                ← {ui.backToStories}
              </Button>
              <Button variant="primary" onClick={() => setScreen('ai_chat')}>
                <MessageSquareHeart className="h-4 w-4" />
                <span>{ui.discussInAi}</span>
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      {/* Header (Clean — follows Settings language; article translation picker appears inside opened story) */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#FF647C]">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Love Life · Friendship · Long-Term Relationships</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold text-[#381B45] dark:text-[#FFF9F7] sm:text-3xl">
            {tr('blog_title')}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#5E476B] dark:text-[#C5B2D1]">
            {tr('blog_subtitle')}
          </p>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {BLOG_CATEGORIES.map((cat) => {
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[38px] rounded-xl px-4 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#381B45] text-white dark:bg-[#FF647C]'
                  : 'border border-[#381B45]/14 bg-white text-[#4A3654] hover:border-[#381B45]/35 dark:border-white/12 dark:bg-[#1F1029] dark:text-[#D5C3DE]'
              }`}
            >
              {cat.labelEn}
            </button>
          );
        })}
      </div>

      {/* Articles Grid */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {filteredArticles.map((article) => {
          const { content: preview } = getCachedOrBuiltInContent(article, selectedLangCode);
          return (
            <Card
              key={article.id}
              className="flex flex-col overflow-hidden p-0 transition-transform hover:-translate-y-0.5"
            >
              <div className="relative h-44 w-full">
                <SafeImage src={article.coverImage} alt={preview.title} className="h-full w-full" />
                <span className="absolute left-3 top-3 rounded-lg bg-[#14091B]/75 px-2.5 py-1 text-[11px] font-semibold text-[#FFF9F7] backdrop-blur-sm">
                  {preview.categoryLabel}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <p className="text-[11px] font-medium text-[#6B5478] dark:text-[#B59EC2]">
                    {preview.readTimeLabel} · {article.publishedDate}
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[#381B45] dark:text-[#FFF9F7]">
                    {preview.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#5E476B] dark:text-[#C5B2D1]">
                    {preview.summary}
                  </p>
                </div>

                <div className="mt-4 border-t border-[#381B45]/8 pt-3 dark:border-white/10">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setOpenArticleId(article.id)}
                  >
                    {preview.uiLabels?.readFullStory || 'Read Full Story'} →
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
