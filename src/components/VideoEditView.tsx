import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignLeft,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircleDollarSign,
  Globe,
  ListPlus,
  Lock,
  MapPin,
  Pencil,
  Play,
  Plus,
  Repeat2,
  SlidersHorizontal,
  ThumbsUp,
  Unlink,
  UserPlus,
  Users,
} from 'lucide-react';
import { StudioCommentIcon } from './StudioIcons';
import { VideoItem } from '../types/studio';
import { VideoThumbnail } from './MediaThumb';

interface VideoEditViewProps {
  video: VideoItem;
  allVideos: VideoItem[];
  onBack: () => void;
  onSave: (updated: VideoItem) => void;
  onOpenAskStudio?: () => void;
  onRegisterBack?: (fn: (() => boolean) | null) => void;
}

type EditSubPage =
  | 'main'
  | 'visibility'
  | 'audience'
  | 'description'
  | 'location'
  | 'related'
  | 'playlists'
  | 'paid'
  | 'community'
  | 'collaborator'
  | 'comments'
  | 'remixing'
  | 'attributes';

type EditDraft = {
  title: string;
  thumbnail: string;
  visibility: 'Public' | 'Unlisted' | 'Private';
  audience: 'not-made-for-kids' | 'made-for-kids';
  description: string;
  location: string;
  relatedVideoId: string;
  playlists: string[];
  paidPromotion: boolean;
  collaborator: string;
  commentsMode: 'On' | 'Hold' | 'Off';
  showLikes: boolean;
  shortsRemixing:
    | 'Allow video and audio remixing'
    | 'Allow only audio remixing'
    | "Don't allow remixing";
  aiUse: boolean;
  category: string;
  tags: string;
  licensing: 'Standard YouTube License' | 'Creative Commons - Attribution';
  embedding: boolean;
};

const DEFAULT_PLAYLISTS = ['Favorites', 'Shorts Highlights', 'Trending Clips'];
const CATEGORIES = [
  'Entertainment',
  'People & Blogs',
  'Comedy',
  'Gaming',
  'Music',
  'Education',
  'Howto & Style',
  'Film & Animation',
];

function createDraftFromVideo(video: VideoItem): EditDraft {
  return {
    title: video.title || '',
    thumbnail: video.thumbnail || '',
    visibility: video.visibility || 'Public',
    audience: video.audience || 'not-made-for-kids',
    description: video.description || '',
    location: video.location || '',
    relatedVideoId: video.relatedVideoId || '',
    playlists: video.playlists ? [...video.playlists] : [],
    paidPromotion: Boolean(video.paidPromotion),
    collaborator: video.collaborator || '',
    commentsMode: video.commentsMode || 'On',
    showLikes: video.showLikes !== undefined ? video.showLikes : !video.likesUnavailable,
    shortsRemixing: video.shortsRemixing || 'Allow video and audio remixing',
    aiUse: Boolean(video.aiUse),
    category: video.category || 'Entertainment',
    tags: video.tags || '',
    licensing: video.licensing || 'Standard YouTube License',
    embedding: video.embedding !== undefined ? video.embedding : true,
  };
}

export const VideoEditView: React.FC<VideoEditViewProps> = ({
  video,
  allVideos,
  onBack,
  onSave,
  onOpenAskStudio,
  onRegisterBack,
}) => {
  const initialDraft = useMemo(() => createDraftFromVideo(video), [video]);
  const [draft, setDraft] = useState<EditDraft>(initialDraft);
  const [isLoading, setIsLoading] = useState(true);
  const [showMore, setShowMore] = useState(false);
  const [subPage, setSubPage] = useState<EditSubPage>('main');
  const [customPlaylists, setCustomPlaylists] = useState<string[]>(() => {
    const merged = new Set([...DEFAULT_PLAYLISTS, ...(video.playlists || [])]);
    return Array.from(merged);
  });
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const descRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setIsLoading(true);
    const timer = window.setTimeout(() => setIsLoading(false), 460);
    return () => window.clearTimeout(timer);
  }, [video.id]);

  useEffect(() => {
    setDraft(createDraftFromVideo(video));
    setSubPage('main');
    setShowMore(false);
  }, [video]);

  useEffect(() => {
    if (subPage === 'description') {
      const id = window.setTimeout(() => descRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
  }, [subPage]);

  const isDirty = useMemo(() => {
    return JSON.stringify(draft) !== JSON.stringify(initialDraft);
  }, [draft, initialDraft]);

  const handlePickThumbnail = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, thumbnail: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSave = () => {
    if (!isDirty) return;
    const trimmedTitle = draft.title.trim() || video.title;
    onSave({
      ...video,
      title: trimmedTitle,
      thumbnail: draft.thumbnail,
      visibility: draft.visibility,
      audience: draft.audience,
      description: draft.description,
      location: draft.location.trim(),
      relatedVideoId: draft.relatedVideoId,
      playlists: draft.playlists,
      paidPromotion: draft.paidPromotion,
      collaborator: draft.collaborator.trim(),
      commentsMode: draft.commentsMode,
      showLikes: draft.showLikes,
      likesUnavailable: !draft.showLikes,
      shortsRemixing: draft.shortsRemixing,
      aiUse: draft.aiUse,
      category: draft.category,
      tags: draft.tags.trim(),
      licensing: draft.licensing,
      embedding: draft.embedding,
    });
  };

  const relatedVideo = allVideos.find((v) => v.id === draft.relatedVideoId);

  const handleSubBack = () => {
    if (subPage === 'collaborator' || subPage === 'comments' || subPage === 'remixing') {
      setSubPage('community');
      return;
    }
    setSubPage('main');
  };

  useEffect(() => {
    if (!onRegisterBack) return;
    onRegisterBack(() => {
      if (subPage === 'collaborator' || subPage === 'comments' || subPage === 'remixing') {
        setSubPage('community');
        return true;
      }
      if (subPage !== 'main') {
        setSubPage('main');
        return true;
      }
      return false;
    });
    return () => onRegisterBack(null);
  }, [onRegisterBack, subPage]);

  const SparkleIcon = () => (
    <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
      <path d="M12 2.2C12.75 7.5 16.5 11.25 21.8 12C16.5 12.75 12.75 16.5 12 21.8C11.25 16.5 7.5 12.75 2.2 12C7.5 11.25 11.25 7.5 12 2.2Z" />
    </svg>
  );

  const ToggleSwitch = ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`video-edit-toggle relative w-[44px] h-[26px] rounded-full transition-colors shrink-0 ${
        checked ? 'is-on' : 'is-off'
      }`}
    >
      <span
        className={`video-edit-toggle-thumb block w-[18px] h-[18px] rounded-full transition-transform ${
          checked ? 'translate-x-[20px]' : 'translate-x-[4px]'
        }`}
      />
    </button>
  );

  // Opening spinner matching video 00:03
  if (isLoading) {
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        <div className="flex items-center justify-between px-3 h-[56px] shrink-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full transition-colors"
          >
            <ArrowLeft className="w-[23px] h-[23px]" strokeWidth={2} />
          </button>
          <button
            type="button"
            onClick={() => onOpenAskStudio?.()}
            aria-label="Ask Studio"
            className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full transition-colors"
          >
            <SparkleIcon />
          </button>
        </div>
        <div role="status" aria-label="Loading editor" className="flex-1 flex items-center justify-center pb-14">
          <svg
            viewBox="0 0 40 40"
            className="studio-view-spinner w-[38px] h-[38px] animate-spin"
            aria-hidden="true"
          >
            <circle
              cx="20"
              cy="20"
              r="15"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="68 28"
            />
          </svg>
        </div>
      </div>
    );
  }

  // Sub-page top header helper
  const renderSubHeader = (title: string) => (
    <header className="sticky top-0 z-20 video-edit-header flex items-center gap-3 px-3 h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] shrink-0">
      <button
        type="button"
        onClick={handleSubBack}
        aria-label="Back"
        className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full transition-colors shrink-0"
      >
        <ArrowLeft className="w-[23px] h-[23px]" strokeWidth={2} />
      </button>
      <h1 className="video-edit-title text-[20px] font-medium tracking-[-0.01em] truncate">
        {title}
      </h1>
    </header>
  );

  // SUB-PAGE: Add description (matches 00:09–00:10)
  if (subPage === 'description') {
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Add description')}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8">
          <textarea
            ref={descRef}
            value={draft.description}
            onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
            placeholder="Tell viewers about your video"
            className="video-edit-input w-full min-h-[60vh] bg-transparent border-0 outline-none resize-none text-[16px] leading-relaxed"
          />
        </div>
      </div>
    );
  }

  // SUB-PAGE: Community (matches 00:12–00:13 exact layout)
  if (subPage === 'community') {
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Community')}
        <div className="flex-1 overflow-y-auto pt-1 pb-8">
          <button
            type="button"
            onClick={() => setSubPage('collaborator')}
            className="video-edit-row w-full flex items-center gap-5 px-4 py-4 text-left transition-colors"
          >
            <UserPlus className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.9} />
            <div className="flex-1 min-w-0">
              <div className="video-edit-row-label text-[16px] font-normal">
                Invite a collaborator
              </div>
              {draft.collaborator && (
                <div className="video-edit-row-sub text-[13px] truncate mt-0.5">
                  {draft.collaborator}
                </div>
              )}
            </div>
            <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => setSubPage('comments')}
            className="video-edit-row w-full flex items-center gap-5 px-4 py-4 text-left transition-colors"
          >
            <StudioCommentIcon className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.8} />
            <div className="flex-1 min-w-0">
              <div className="video-edit-row-sub text-[12.5px] leading-tight">Comments</div>
              <div className="video-edit-row-label text-[16px] font-normal mt-0.5">
                {draft.commentsMode}
              </div>
            </div>
            <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
          </button>

          <div className="video-edit-row w-full flex items-center gap-5 px-4 py-4">
            <ThumbsUp className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.9} />
            <div className="flex-1 min-w-0">
              <div className="video-edit-row-label text-[16px] font-normal">Show likes</div>
            </div>
            <ToggleSwitch
              checked={draft.showLikes}
              onChange={(next) => setDraft((prev) => ({ ...prev, showLikes: next }))}
              label="Show likes"
            />
          </div>

          <button
            type="button"
            onClick={() => setSubPage('remixing')}
            className="video-edit-row w-full flex items-center gap-5 px-4 py-4 text-left transition-colors"
          >
            <Repeat2 className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.9} />
            <div className="flex-1 min-w-0">
              <div className="video-edit-row-sub text-[12.5px] leading-tight">Shorts remixing</div>
              <div className="video-edit-row-label text-[16px] font-normal mt-0.5">
                {draft.shortsRemixing}
              </div>
            </div>
            <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
          </button>
        </div>
      </div>
    );
  }

  // SUB-PAGE: Visibility
  if (subPage === 'visibility') {
    const options: {
      value: 'Public' | 'Unlisted' | 'Private';
      desc: string;
      icon: React.FC<{ className?: string; strokeWidth?: number }>;
    }[] = [
      { value: 'Public', desc: 'Anyone can search for and view', icon: Globe },
      { value: 'Unlisted', desc: 'Anyone with the link can view', icon: Unlink },
      { value: 'Private', desc: 'Only people you choose can view', icon: Lock },
    ];
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Visibility')}
        <div className="flex-1 overflow-y-auto pt-1 pb-8">
          {options.map((opt) => {
            const Icon = opt.icon;
            const selected = draft.visibility === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, visibility: opt.value }));
                  setSubPage('main');
                }}
                className="video-edit-row w-full flex items-center gap-4 px-4 py-4 text-left transition-colors"
              >
                <Icon className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.9} />
                <div className="flex-1 min-w-0">
                  <div className="video-edit-row-label text-[16px] font-normal">{opt.value}</div>
                  <div className="video-edit-row-sub text-[13px] mt-0.5">{opt.desc}</div>
                </div>
                {selected && <Check className="video-edit-row-label w-5 h-5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SUB-PAGE: Audience
  if (subPage === 'audience') {
    const options: {
      value: 'made-for-kids' | 'not-made-for-kids';
      label: string;
    }[] = [
      { value: 'made-for-kids', label: "Yes, it's made for kids" },
      { value: 'not-made-for-kids', label: "No, it's not made for kids" },
    ];
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Audience')}
        <div className="flex-1 overflow-y-auto pt-2 px-4 space-y-2 pb-8">
          <p className="video-edit-row-sub text-[13.5px] leading-relaxed pb-2">
            Is this video made for kids? Selecting the right audience helps comply with COPPA.
          </p>
          {options.map((opt) => {
            const selected = draft.audience === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, audience: opt.value }));
                  setSubPage('main');
                }}
                className="video-edit-row w-full flex items-center justify-between py-3.5 px-2 rounded-xl text-left transition-colors"
              >
                <span className="video-edit-row-label text-[16px]">{opt.label}</span>
                <span
                  className={`w-[20px] h-[20px] rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selected ? 'video-edit-radio-active' : 'video-edit-radio'
                  }`}
                >
                  {selected && <span className="video-edit-radio-dot w-[10px] h-[10px] rounded-full" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SUB-PAGE: Location
  if (subPage === 'location') {
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Location')}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8 space-y-4">
          <input
            type="text"
            value={draft.location}
            onChange={(e) => setDraft((prev) => ({ ...prev, location: e.target.value }))}
            placeholder="Search or enter a location"
            autoFocus
            className="video-edit-field w-full rounded-xl px-3.5 py-3 text-[15.5px] outline-none"
          />
          {draft.location && (
            <button
              type="button"
              onClick={() => setDraft((prev) => ({ ...prev, location: '' }))}
              className="video-edit-row-sub text-[13.5px] underline"
            >
              Clear location
            </button>
          )}
        </div>
      </div>
    );
  }

  // SUB-PAGE: Related video
  if (subPage === 'related') {
    const candidates = allVideos.filter((v) => v.id !== video.id);
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Related video')}
        <div className="flex-1 overflow-y-auto pt-1 pb-8">
          <button
            type="button"
            onClick={() => {
              setDraft((prev) => ({ ...prev, relatedVideoId: '' }));
              setSubPage('main');
            }}
            className="video-edit-row w-full flex items-center justify-between px-4 py-3.5 text-left"
          >
            <span className="video-edit-row-label text-[15.5px]">None</span>
            {!draft.relatedVideoId && <Check className="video-edit-row-label w-5 h-5" />}
          </button>
          {candidates.map((item) => {
            const selected = draft.relatedVideoId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, relatedVideoId: item.id }));
                  setSubPage('main');
                }}
                className="video-edit-row w-full flex items-center gap-3 px-4 py-3 text-left"
              >
                <VideoThumbnail
                  src={item.thumbnail}
                  title={item.title}
                  palette={item.thumbnailPalette}
                  isShort={item.isShort}
                  size="xs"
                  className="!w-[42px] !h-[56px] !rounded-[6px] shrink-0"
                />
                <span className="video-edit-row-label text-[14.5px] flex-1 line-clamp-2">
                  {item.title}
                </span>
                {selected && <Check className="video-edit-row-label w-5 h-5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SUB-PAGE: Playlists
  if (subPage === 'playlists') {
    const togglePlaylist = (name: string) => {
      setDraft((prev) => ({
        ...prev,
        playlists: prev.playlists.includes(name)
          ? prev.playlists.filter((p) => p !== name)
          : [...prev.playlists, name],
      }));
    };
    const addPlaylist = () => {
      const clean = newPlaylistName.trim();
      if (!clean) return;
      if (!customPlaylists.includes(clean)) {
        setCustomPlaylists((prev) => [...prev, clean]);
      }
      if (!draft.playlists.includes(clean)) {
        setDraft((prev) => ({ ...prev, playlists: [...prev.playlists, clean] }));
      }
      setNewPlaylistName('');
    };
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Add to playlists')}
        <div className="flex-1 overflow-y-auto px-4 pt-2 pb-8 space-y-2">
          <div className="flex items-center gap-2 pb-3">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addPlaylist();
              }}
              placeholder="New playlist name"
              className="video-edit-field flex-1 rounded-xl px-3.5 py-2.5 text-[15px] outline-none"
            />
            <button
              type="button"
              onClick={addPlaylist}
              className="video-edit-save-btn is-active px-4 h-[42px] rounded-full text-[14px] font-medium shrink-0"
            >
              Add
            </button>
          </div>
          {customPlaylists.map((name) => {
            const checked = draft.playlists.includes(name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => togglePlaylist(name)}
                className="video-edit-row w-full flex items-center justify-between py-3 px-1 text-left"
              >
                <span className="video-edit-row-label text-[15.5px]">{name}</span>
                <span
                  className={`w-[20px] h-[20px] rounded-[4px] border-2 flex items-center justify-center shrink-0 ${
                    checked ? 'video-edit-check-active' : 'video-edit-radio'
                  }`}
                >
                  {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // SUB-PAGE: Paid promotion & brands
  if (subPage === 'paid') {
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Paid promotion & brands')}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="video-edit-row-label text-[16px] font-normal">
                My video contains paid promotion
              </div>
              <p className="video-edit-row-sub text-[13px] leading-relaxed mt-1">
                Includes product placement, sponsorships, or endorsements.
              </p>
            </div>
            <ToggleSwitch
              checked={draft.paidPromotion}
              onChange={(next) => setDraft((prev) => ({ ...prev, paidPromotion: next }))}
              label="Contains paid promotion"
            />
          </div>
        </div>
      </div>
    );
  }

  // SUB-PAGE: Invite a collaborator
  if (subPage === 'collaborator') {
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Invite a collaborator')}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-8 space-y-3">
          <p className="video-edit-row-sub text-[13.5px] leading-relaxed">
            Enter a channel handle to add as a collaborator on this video.
          </p>
          <input
            type="text"
            value={draft.collaborator}
            onChange={(e) => setDraft((prev) => ({ ...prev, collaborator: e.target.value }))}
            placeholder="@channelhandle"
            autoFocus
            className="video-edit-field w-full rounded-xl px-3.5 py-3 text-[15.5px] outline-none"
          />
        </div>
      </div>
    );
  }

  // SUB-PAGE: Comments mode
  if (subPage === 'comments') {
    const options: ('On' | 'Hold' | 'Off')[] = ['On', 'Hold', 'Off'];
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Comments')}
        <div className="flex-1 overflow-y-auto pt-1 pb-8">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                setDraft((prev) => ({ ...prev, commentsMode: opt }));
                setSubPage('community');
              }}
              className="video-edit-row w-full flex items-center justify-between px-4 py-4 text-left"
            >
              <span className="video-edit-row-label text-[16px]">{opt}</span>
              {draft.commentsMode === opt && (
                <Check className="video-edit-row-label w-5 h-5" />
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // SUB-PAGE: Shorts remixing
  if (subPage === 'remixing') {
    const options: EditDraft['shortsRemixing'][] = [
      'Allow video and audio remixing',
      'Allow only audio remixing',
      "Don't allow remixing",
    ];
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Shorts remixing')}
        <div className="flex-1 overflow-y-auto pt-1 pb-8">
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                setDraft((prev) => ({ ...prev, shortsRemixing: opt }));
                setSubPage('community');
              }}
              className="video-edit-row w-full flex items-center justify-between px-4 py-4 text-left"
            >
              <span className="video-edit-row-label text-[15.5px]">{opt}</span>
              {draft.shortsRemixing === opt && (
                <Check className="video-edit-row-label w-5 h-5 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // SUB-PAGE: Attributes
  if (subPage === 'attributes') {
    return (
      <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
        {renderSubHeader('Attributes')}
        <div className="flex-1 overflow-y-auto px-4 pt-3 pb-10 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="video-edit-row-label text-[15.5px]">Altered content (AI use)</div>
              <div className="video-edit-row-sub text-[12.5px] mt-0.5">
                Disclose realistic AI-generated or altered content
              </div>
            </div>
            <ToggleSwitch
              checked={draft.aiUse}
              onChange={(next) => setDraft((prev) => ({ ...prev, aiUse: next }))}
              label="Altered content"
            />
          </div>

          <div className="space-y-1.5">
            <label className="video-edit-row-sub text-[12.5px] block">Category</label>
            <select
              value={draft.category}
              onChange={(e) => setDraft((prev) => ({ ...prev, category: e.target.value }))}
              className="video-edit-field w-full rounded-xl px-3.5 py-3 text-[15px] outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="video-edit-row-sub text-[12.5px] block">Tags</label>
            <input
              type="text"
              value={draft.tags}
              onChange={(e) => setDraft((prev) => ({ ...prev, tags: e.target.value }))}
              placeholder="Separate tags with commas"
              className="video-edit-field w-full rounded-xl px-3.5 py-3 text-[15px] outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="video-edit-row-sub text-[12.5px] block">Licensing</label>
            <select
              value={draft.licensing}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  licensing: e.target.value as EditDraft['licensing'],
                }))
              }
              className="video-edit-field w-full rounded-xl px-3.5 py-3 text-[15px] outline-none"
            >
              <option value="Standard YouTube License">Standard YouTube License</option>
              <option value="Creative Commons - Attribution">
                Creative Commons - Attribution
              </option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="video-edit-row-label text-[15.5px]">Allow embedding</div>
            <ToggleSwitch
              checked={draft.embedding}
              onChange={(next) => setDraft((prev) => ({ ...prev, embedding: next }))}
              label="Allow embedding"
            />
          </div>
        </div>
      </div>
    );
  }

  // MAIN EDIT VIDEO SCREEN (matches 00:04–00:08, 00:11, 00:14–00:16)
  return (
    <div className="video-edit-surface flex-1 w-full min-h-full flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 video-edit-header flex items-center justify-between px-3 h-[calc(56px+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full transition-colors shrink-0"
          >
            <ArrowLeft className="w-[23px] h-[23px]" strokeWidth={2} />
          </button>
          <h1 className="video-edit-title text-[20px] font-medium tracking-[-0.01em] truncate">
            Edit video
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenAskStudio?.()}
            aria-label="Ask Studio"
            className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full transition-colors"
          >
            <SparkleIcon />
          </button>
          <button
            type="button"
            disabled={!isDirty}
            onClick={handleSave}
            className={`video-edit-save-btn h-[36px] px-4 rounded-full text-[14.5px] font-medium transition-colors ${
              isDirty ? 'is-active' : 'is-disabled'
            }`}
          >
            Save
          </button>
        </div>
      </header>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto pb-8">
        {/* Thumbnail + Inline Title Row */}
        <div className="flex items-start gap-4 px-4 pt-3 pb-4">
          <div className="relative w-[92px] h-[116px] shrink-0">
            <VideoThumbnail
              src={draft.thumbnail}
              title={draft.title || video.title}
              palette={video.thumbnailPalette}
              isShort={video.isShort}
              duration={video.duration}
              size="xs"
              showDuration
              className="!w-[92px] !h-[116px] !rounded-[10px]"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Edit thumbnail"
              className="video-edit-thumb-badge absolute top-1.5 left-1.5 w-[32px] h-[32px] rounded-full flex items-center justify-center shadow-sm active:scale-95 transition-transform"
            >
              <Pencil className="w-[15px] h-[15px]" strokeWidth={2.1} />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePickThumbnail}
              className="hidden"
            />
          </div>

          <div className="flex-1 min-w-0 pt-0.5">
            <label
              htmlFor="video-edit-title-input"
              className="video-edit-row-sub block text-[12.5px] mb-0.5"
            >
              Title
            </label>
            <textarea
              id="video-edit-title-input"
              rows={3}
              value={draft.title}
              onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Add a title"
              className="video-edit-input w-full bg-transparent border-0 outline-none resize-none text-[16px] font-normal leading-[1.35] p-0"
            />
          </div>
        </div>

        {/* Hairline divider */}
        <div className="video-edit-divider h-px w-full" />

        {/* Always-visible Settings */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setSubPage('visibility')}
            className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
          >
            {draft.visibility === 'Public' ? (
              <Globe className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
            ) : draft.visibility === 'Unlisted' ? (
              <Unlink className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
            ) : (
              <Lock className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
            )}
            <div className="flex-1 min-w-0">
              <div className="video-edit-row-sub text-[12.5px] leading-tight">Visibility</div>
              <div className="video-edit-row-label text-[16px] font-normal mt-0.5">
                {draft.visibility}
              </div>
            </div>
            <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={() => setSubPage('audience')}
            className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
          >
            <Users className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
            <div className="flex-1 min-w-0">
              <div className="video-edit-row-sub text-[12.5px] leading-tight">Audience</div>
              <div className="video-edit-row-label text-[16px] font-normal mt-0.5">
                {draft.audience === 'made-for-kids'
                  ? "Yes, it's made for kids"
                  : "No, it's not made for kids"}
              </div>
            </div>
            <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
          </button>
        </div>

        {/* Expanded Options */}
        {showMore && (
          <div className="mt-0.5">
            <button
              type="button"
              onClick={() => setSubPage('description')}
              className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
            >
              <AlignLeft className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
              <div className="flex-1 min-w-0">
                <div className="video-edit-row-label text-[16px] font-normal truncate">
                  {draft.description.trim() ? draft.description.trim() : 'Add description'}
                </div>
              </div>
              <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => setSubPage('location')}
              className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
            >
              <MapPin className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
              <div className="flex-1 min-w-0">
                <div className="video-edit-row-label text-[16px] font-normal truncate">
                  {draft.location.trim() ? draft.location.trim() : 'Location'}
                </div>
              </div>
              <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => setSubPage('related')}
              className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
            >
              <Play className="video-edit-row-icon w-[21px] h-[21px] shrink-0" strokeWidth={1.85} />
              <div className="flex-1 min-w-0">
                {relatedVideo ? (
                  <>
                    <div className="video-edit-row-sub text-[12.5px] leading-tight">
                      Related video
                    </div>
                    <div className="video-edit-row-label text-[16px] font-normal truncate mt-0.5">
                      {relatedVideo.title}
                    </div>
                  </>
                ) : (
                  <div className="video-edit-row-label text-[16px] font-normal">
                    Related video
                  </div>
                )}
              </div>
              <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => setSubPage('playlists')}
              className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
            >
              <ListPlus className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
              <div className="flex-1 min-w-0">
                <div className="video-edit-row-label text-[16px] font-normal truncate">
                  {draft.playlists.length > 0
                    ? draft.playlists.join(', ')
                    : 'Add to playlists'}
                </div>
              </div>
              <Plus className="video-edit-row-icon w-[21px] h-[21px] shrink-0" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => setSubPage('paid')}
              className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
            >
              <CircleDollarSign className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.85} />
              <div className="flex-1 min-w-0">
                <div className="video-edit-row-label text-[16px] font-normal">
                  Paid promotion &amp; brands
                </div>
                {draft.paidPromotion && (
                  <div className="video-edit-row-sub text-[12.5px] mt-0.5">On</div>
                )}
              </div>
              <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => setSubPage('community')}
              className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
            >
              <StudioCommentIcon className="video-edit-row-icon w-[22px] h-[22px] shrink-0" strokeWidth={1.75} />
              <div className="flex-1 min-w-0">
                <div className="video-edit-row-sub text-[12.5px] leading-tight">Community</div>
                <div className="video-edit-row-label text-[16px] font-normal leading-snug mt-0.5">
                  Collaborations, Comments, Likes, Remixing
                </div>
              </div>
              <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
            </button>

            <button
              type="button"
              onClick={() => setSubPage('attributes')}
              className="video-edit-row w-full flex items-center gap-5 px-4 py-3.5 text-left transition-colors"
            >
              <SlidersHorizontal className="video-edit-row-icon w-[21px] h-[21px] shrink-0" strokeWidth={1.85} />
              <div className="flex-1 min-w-0">
                <div className="video-edit-row-sub text-[12.5px] leading-tight">Attributes</div>
                <div className="video-edit-row-label text-[16px] font-normal leading-snug mt-0.5">
                  AI use, Category, Tags, Licensing, Embedding
                </div>
              </div>
              <ChevronRight className="video-edit-row-icon w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
            </button>
          </div>
        )}

        {/* Show more / Show less Pill Button */}
        <div className="px-4 pt-3 pb-4">
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="video-edit-show-more w-full h-[42px] rounded-full flex items-center justify-center gap-1.5 text-[15px] font-medium transition-colors"
          >
            <span>{showMore ? 'Show less' : 'Show more'}</span>
            {showMore ? (
              <ChevronUp className="w-[18px] h-[18px]" strokeWidth={2} />
            ) : (
              <ChevronDown className="w-[18px] h-[18px]" strokeWidth={2} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
