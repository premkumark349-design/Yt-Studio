import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  Heart,
  Globe,
  Lock,
  Link2,
  SlidersHorizontal,
  ChevronDown,
  MoreVertical,
  CircleDollarSign,
  X,
  Share2,
  Play,
} from 'lucide-react';
import { StudioCommentIcon, StudioViewsIcon } from './StudioIcons';
import { ChannelProfile, LayoutConfig, VideoItem } from '../types/studio';
import { formatStudioNumber, isSafeMediaUrl } from '../utils/format';

interface ContentViewProps {
  channel: ChannelProfile;
  layout: LayoutConfig;
  searchOpen: boolean;
  onCloseSearch: () => void;
  onSelectVideo: (video: VideoItem) => void;
  onBackfillDurations?: (durations: Record<string, string>) => void;
}

type SortMode = 'recent' | 'views' | 'likes';
type VisibilityFilter = 'all' | 'Public' | 'Unlisted' | 'Private';
type ViewsFilter = 'all' | '1k' | '10k' | '100k';
type FormatFilter = 'all' | 'shorts' | 'videos';

export const ContentView: React.FC<ContentViewProps> = ({
  channel,
  layout,
  searchOpen,
  onCloseSearch,
  onSelectVideo,
  onBackfillDurations,
}) => {
  const [sortBy, setSortBy] = useState<SortMode>('recent');
  const [visibilityFilter, setVisibilityFilter] =
    useState<VisibilityFilter>('all');
  const [viewsFilter, setViewsFilter] = useState<ViewsFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [query, setQuery] = useState('');
  const [openMenu, setOpenMenu] = useState<
    null | 'filters' | 'sort' | 'visibility' | 'views'
  >(null);
  const [actionVideo, setActionVideo] = useState<VideoItem | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});
  const attemptedDurationIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!onBackfillDurations) return;
    const missingIds = channel.videos
      .filter(
        (v) =>
          !v.duration?.trim() &&
          /^[A-Za-z0-9_-]{11}$/.test(v.id) &&
          !attemptedDurationIdsRef.current.has(v.id)
      )
      .map((v) => v.id)
      .slice(0, 20);

    if (missingIds.length === 0) return;
    missingIds.forEach((id) => attemptedDurationIdsRef.current.add(id));

    let cancelled = false;
    const token = (() => {
      try {
        return localStorage.getItem('studio_license_session_v1') || '';
      } catch {
        return '';
      }
    })();

    fetch('/api/youtube/durations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ videoIds: missingIds }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.durations) return;
        const found = data.durations as Record<string, string>;
        if (Object.keys(found).length > 0) {
          onBackfillDurations(found);
        }
      })
      .catch(() => {
        // Silent fallback if offline or rate-limited
      });

    return () => {
      cancelled = true;
    };
  }, [channel.id, channel.videos, onBackfillDurations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = channel.videos.filter((v) => {
      if (formatFilter === 'shorts' && !v.isShort) return false;
      if (formatFilter === 'videos' && v.isShort) return false;
      if (visibilityFilter !== 'all' && v.visibility !== visibilityFilter) {
        return false;
      }
      if (viewsFilter === '1k' && v.views < 1_000) return false;
      if (viewsFilter === '10k' && v.views < 10_000) return false;
      if (viewsFilter === '100k' && v.views < 100_000) return false;
      if (q && !v.title.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === 'views') return [...list].sort((a, b) => b.views - a.views);
    if (sortBy === 'likes') return [...list].sort((a, b) => b.likes - a.likes);
    return list;
  }, [channel.videos, formatFilter, visibilityFilter, viewsFilter, sortBy, query]);

  const isMonetized = channel.mode === 'monetized';
  const isCompact = layout.density === 'compact';

  const hasActiveFilter =
    formatFilter !== 'all' ||
    visibilityFilter !== 'all' ||
    viewsFilter !== 'all' ||
    sortBy !== 'recent';

  return (
    <div data-theme-surface="content" className="space-y-3 pb-4 relative">
      {/* Sticky Content toolbar: stays pinned while only the top Studio header scrolls away */}
      <div className="content-toolbar sticky top-0 z-20 studio-subpage-header -mx-4 px-4 lg:-mx-6 lg:px-6 -mt-2 pt-[calc(8px+env(safe-area-inset-top))] pb-2.5 border-b border-white/[0.06] space-y-2.5">
      {/* Inline search bar when top-bar search icon is tapped */}
      {searchOpen && (
        <div className="content-search-bar flex items-center gap-2 bg-[#1f1f1f] border border-white/10 rounded-xl px-3 py-2">
          <Search className="w-4 h-4 text-[#aaaaaa] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search videos..."
            className="flex-1 bg-transparent text-[13.5px] text-white placeholder-[#888888] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setQuery('');
              onCloseSearch();
            }}
            aria-label="Close search"
            className="text-[#aaaaaa] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Chips Row matching screenshot: [Sliders] [Sort by v] [Visibility v] [Views v] */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        <button
          type="button"
          onClick={() =>
            setOpenMenu((prev) => (prev === 'filters' ? null : 'filters'))
          }
          aria-label="Content filters"
          className={`content-chip h-[36px] px-3 rounded-[10px] flex items-center justify-center shrink-0 transition-colors ${
            openMenu === 'filters' || formatFilter !== 'all'
              ? 'is-active bg-[#f1f1f1] text-[#0f0f0f]'
              : 'bg-[#212121] text-[#f1f1f1] hover:bg-[#2b2b2b]'
          }`}
        >
          <SlidersHorizontal className="w-[18px] h-[18px]" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          onClick={() =>
            setOpenMenu((prev) => (prev === 'sort' ? null : 'sort'))
          }
          className={`content-chip h-[36px] px-3.5 rounded-[10px] flex items-center gap-1.5 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
            sortBy !== 'recent' || openMenu === 'sort'
              ? 'is-active bg-[#f1f1f1] text-[#0f0f0f]'
              : 'bg-[#212121] text-[#f1f1f1] hover:bg-[#2b2b2b]'
          }`}
        >
          <span>
            {sortBy === 'recent'
              ? 'Sort by'
              : sortBy === 'views'
              ? 'Most viewed'
              : 'Most liked'}
          </span>
          <ChevronDown className="w-4 h-4 opacity-90" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() =>
            setOpenMenu((prev) => (prev === 'visibility' ? null : 'visibility'))
          }
          className={`content-chip h-[36px] px-3.5 rounded-[10px] flex items-center gap-1.5 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
            visibilityFilter !== 'all' || openMenu === 'visibility'
              ? 'is-active bg-[#f1f1f1] text-[#0f0f0f]'
              : 'bg-[#212121] text-[#f1f1f1] hover:bg-[#2b2b2b]'
          }`}
        >
          <span>
            {visibilityFilter === 'all' ? 'Visibility' : visibilityFilter}
          </span>
          <ChevronDown className="w-4 h-4 opacity-90" strokeWidth={2} />
        </button>

        <button
          type="button"
          onClick={() =>
            setOpenMenu((prev) => (prev === 'views' ? null : 'views'))
          }
          className={`content-chip h-[36px] px-3.5 rounded-[10px] flex items-center gap-1.5 text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors ${
            viewsFilter !== 'all' || openMenu === 'views'
              ? 'is-active bg-[#f1f1f1] text-[#0f0f0f]'
              : 'bg-[#212121] text-[#f1f1f1] hover:bg-[#2b2b2b]'
          }`}
        >
          <span>
            {viewsFilter === 'all'
              ? 'Views'
              : viewsFilter === '1k'
              ? '1K+ views'
              : viewsFilter === '10k'
              ? '10K+ views'
              : '100K+ views'}
          </span>
          <ChevronDown className="w-4 h-4 opacity-90" strokeWidth={2} />
        </button>
      </div>

      {/* Contextual Filter Popover Panel */}
      {openMenu && (
        <div className="content-filter-popover bg-[#1f1f1f] border border-white/10 rounded-xl p-2 flex flex-wrap gap-1.5">
          {openMenu === 'filters' &&
            (
              [
                { id: 'all', label: 'All content' },
                { id: 'shorts', label: 'Shorts' },
                { id: 'videos', label: 'Videos' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setFormatFilter(opt.id);
                  setOpenMenu(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium ${
                  formatFilter === opt.id
                    ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                    : 'bg-[#2a2a2a] text-[#e5e5e5]'
                }`}
              >
                {opt.label}
              </button>
            ))}

          {openMenu === 'sort' &&
            (
              [
                { id: 'recent', label: 'Most recent' },
                { id: 'views', label: 'Most viewed' },
                { id: 'likes', label: 'Most liked' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSortBy(opt.id);
                  setOpenMenu(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium ${
                  sortBy === opt.id
                    ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                    : 'bg-[#2a2a2a] text-[#e5e5e5]'
                }`}
              >
                {opt.label}
              </button>
            ))}

          {openMenu === 'visibility' &&
            (['all', 'Public', 'Unlisted', 'Private'] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setVisibilityFilter(opt);
                  setOpenMenu(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium ${
                  visibilityFilter === opt
                    ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                    : 'bg-[#2a2a2a] text-[#e5e5e5]'
                }`}
              >
                {opt === 'all' ? 'All' : opt}
              </button>
            ))}

          {openMenu === 'views' &&
            (
              [
                { id: 'all', label: 'Any views' },
                { id: '1k', label: '1K+' },
                { id: '10k', label: '10K+' },
                { id: '100k', label: '100K+' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setViewsFilter(opt.id);
                  setOpenMenu(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium ${
                  viewsFilter === opt.id
                    ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                    : 'bg-[#2a2a2a] text-[#e5e5e5]'
                }`}
              >
                {opt.label}
              </button>
            ))}

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setFormatFilter('all');
                setSortBy('recent');
                setVisibilityFilter('all');
                setViewsFilter('all');
                setOpenMenu(null);
              }}
              className="px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#3ea6ff] ml-auto"
            >
              Reset
            </button>
          )}
        </div>
      )}
      </div>

      {/* Flat Dark Video Rows matching screenshot */}
      {filtered.length === 0 ? (
        <div className="bg-[#181818] rounded-xl p-6 text-center border border-white/[0.05]">
          <p className="text-[13px] text-[#aaaaaa]">
            No videos match your current filter.
          </p>
        </div>
      ) : (
        <div className={isCompact ? 'space-y-4 pt-1' : 'space-y-5 pt-1'}>
          {filtered.map((video) => {
            const validThumb =
              !failedThumbs[video.id] && isSafeMediaUrl(video.thumbnail)
                ? video.thumbnail
                : '';

            return (
              <div
                key={video.id}
                className="flex items-start gap-3 group"
              >
                {/* Clickable main area */}
                <button
                  type="button"
                  onClick={() => onSelectVideo(video)}
                  className="flex items-start gap-3 flex-1 min-w-0 text-left active:opacity-80 transition-opacity"
                >
                  {/* 16:9 Rounded Thumbnail Frame matching screenshot */}
                  <div className="content-thumb relative w-[144px] h-[81px] rounded-[12px] overflow-hidden shrink-0 bg-[#121212] border border-white/[0.08] flex items-center justify-center">
                    {validThumb ? (
                      <img
                        src={validThumb}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedThumbs((prev) => ({
                            ...prev,
                            [video.id]: true,
                          }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#121212] flex items-center justify-center" />
                    )}
                    {video.duration?.trim() ? (
                      <span className="video-duration-badge absolute bottom-1.5 right-1.5 z-10 bg-black/85 text-white text-[11px] font-semibold px-1.5 py-0.5 rounded tabular-nums leading-none shadow-sm">
                        {video.duration}
                      </span>
                    ) : (
                      <span className="video-duration-badge absolute bottom-1.5 right-1.5 z-10 bg-black/80 text-white text-[10.5px] font-semibold px-1.5 py-0.5 rounded tabular-nums leading-none shadow-sm">
                        --:--
                      </span>
                    )}
                  </div>

                  {/* Right Info Stack */}
                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="content-title text-[15px] font-medium text-[#f1f1f1] truncate leading-snug">
                      {video.title}
                    </div>

                    {/* Views + Published age */}
                    <div className="content-meta-text mt-1 flex items-center gap-1.5 text-[13.5px] text-[#aaaaaa] tabular-nums">
                      <StudioViewsIcon className="content-icon w-[16px] h-[16px] text-[#aaaaaa] shrink-0" strokeWidth={1.9} />
                      <span>
                        {formatStudioNumber(video.views, layout.numberSystem)}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span className="truncate">{video.publishedLabel}</span>
                    </div>

                    {/* Icons Row: Visibility + Green $ (if monetized) + Likes + Comments */}
                    <div className="content-meta-text mt-1.5 flex items-center gap-3 text-[13.5px] text-[#aaaaaa] tabular-nums">
                      {video.visibility === 'Public' ? (
                        <Globe className="content-icon w-[17px] h-[17px] text-[#aaaaaa] shrink-0" strokeWidth={1.75} />
                      ) : video.visibility === 'Unlisted' ? (
                        <Link2 className="content-icon w-[17px] h-[17px] text-[#aaaaaa] shrink-0" strokeWidth={1.75} />
                      ) : (
                        <Lock className="content-icon w-[17px] h-[17px] text-[#aaaaaa] shrink-0" strokeWidth={1.75} />
                      )}

                      {isMonetized && (
                        <CircleDollarSign
                          aria-label="Monetized"
                          className="w-[17px] h-[17px] text-[#2ba640] shrink-0"
                        />
                      )}

                      <span className="flex items-center gap-1">
                        <Heart className="content-icon w-[18px] h-[18px] text-[#aaaaaa] shrink-0" strokeWidth={1.8} />
                        <span>
                          {video.likesUnavailable
                            ? '–'
                            : formatStudioNumber(video.likes, layout.numberSystem)}
                        </span>
                      </span>

                      <span className="flex items-center gap-1">
                        <StudioCommentIcon className="content-icon w-[18px] h-[18px] shrink-0" strokeWidth={1.75} />
                        <span>
                          {formatStudioNumber(
                            video.comments,
                            layout.numberSystem
                          )}
                        </span>
                      </span>
                    </div>
                  </div>
                </button>

                {/* 3-dot Menu Button */}
                <button
                  type="button"
                  onClick={() => setActionVideo(video)}
                  aria-label={`More actions for ${video.title}`}
                  className="content-icon content-more-btn w-8 h-8 -mr-1.5 flex items-center justify-center rounded-full text-[#aaaaaa] hover:text-white active:opacity-60 shrink-0 transition-opacity"
                >
                  <MoreVertical className="w-[18px] h-[18px]" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Clean Bottom Action Sheet for 3-dot video menu */}
      {actionVideo && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
          onClick={() => setActionVideo(null)}
        >
          <div
            className="w-full max-w-lg bg-[#1c1c1c] rounded-t-2xl p-3 pb-5 space-y-1 border-t border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-9 h-1 bg-white/25 rounded-full mx-auto mb-2" />
            <div className="px-3 py-1.5 text-[13px] font-semibold text-[#aaaaaa] truncate border-b border-white/[0.06] mb-1">
              {actionVideo.title}
            </div>
            <button
              type="button"
              onClick={() => {
                const v = actionVideo;
                setActionVideo(null);
                onSelectVideo(v);
              }}
              className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl hover:bg-white/[0.06] text-[14px] text-[#f1f1f1]"
            >
              <StudioViewsIcon className="w-4 h-4 text-[#cccccc]" strokeWidth={1.9} />
              View video analytics
            </button>
            <button
              type="button"
              onClick={() => setActionVideo(null)}
              className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl hover:bg-white/[0.06] text-[14px] text-[#f1f1f1]"
            >
              <Share2 className="w-4 h-4 text-[#cccccc]" />
              Share video
            </button>
            <button
              type="button"
              onClick={() => {
                const v = actionVideo;
                setActionVideo(null);
                onSelectVideo(v);
              }}
              className="w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl hover:bg-white/[0.06] text-[14px] text-[#f1f1f1]"
            >
              <Play className="w-4 h-4 text-[#cccccc]" />
              Watch video details
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
