import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Settings,
  ShieldCheck,
  HelpCircle,
  MessageSquarePlus,
  ChevronRight,
  Users,
  Check,
  ExternalLink,
  FileText,
  Lock,
  X,
  Video,
  FolderOpen,
  Mic,
  Plus,
  MoreVertical,
  Trophy,
  Menu,
  SquarePen,
  Play,
  Megaphone,
  Bell,
} from 'lucide-react';
import { ChannelProfile, LayoutConfig } from '../types/studio';
import { formatExactSubscribers } from '../utils/format';
import { ChannelAvatar, VideoThumbnail } from './MediaThumb';

interface NotificationsOverlayProps {
  channel: ChannelProfile;
  onClose: () => void;
  onOpenAskStudio?: () => void;
}

export const NotificationsOverlay: React.FC<NotificationsOverlayProps> = ({
  channel,
  onClose,
  onOpenAskStudio,
}) => {
  const [filter, setFilter] = useState<'All' | 'Achievements' | 'News' | 'Updates'>(
    'All'
  );

  const items =
    filter === 'All'
      ? channel.notifications
      : filter === 'Updates'
      ? channel.notifications.filter((n) => n.category === 'Comments')
      : channel.notifications.filter((n) => n.category === filter);

  return (
    <div className="studio-notif-screen space-y-2 pb-6">
      <div className="sticky top-0 z-20 studio-subpage-header flex items-center justify-between -mx-4 px-2 h-[56px]">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full transition-colors shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-[22px] h-[22px]" strokeWidth={2} />
          </button>
          <h2 className="studio-subpage-title text-[20px] font-medium tracking-[-0.01em] truncate">
            Notifications
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onOpenAskStudio?.()}
          aria-label="Ask Studio"
          className="video-edit-icon-btn w-10 h-10 flex items-center justify-center rounded-full transition-colors shrink-0"
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-current" aria-hidden="true">
            <path d="M12 2.2C12.75 7.5 16.5 11.25 21.8 12C16.5 12.75 12.75 16.5 12 21.8C11.25 16.5 7.5 12.75 2.2 12C7.5 11.25 11.25 7.5 12 2.2Z" />
          </svg>
        </button>
      </div>

      {/* Category filter pills matching recording 00:05–00:07 */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1 pb-2">
        {(['All', 'Achievements', 'News', 'Updates'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`studio-filter-chip px-3.5 py-1.5 rounded-[10px] text-[14px] font-medium whitespace-nowrap transition-colors ${
              filter === cat ? 'is-active' : ''
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="divide-y divide-transparent space-y-1">
        {items.length === 0 ? (
          <div className="studio-muted-card rounded-2xl p-6 text-center text-[13.5px]">
            No notifications in this category.
          </div>
        ) : (
          items.map((n, idx) => {
            const isUnread = idx === 0 && filter === 'All';
            return (
              <div
                key={n.id}
                className="video-edit-row flex items-start gap-2.5 py-3 -mx-2 px-2 rounded-xl transition-colors"
              >
                <div className="w-2 flex items-center justify-center pt-4 shrink-0">
                  {isUnread && (
                    <span className="w-[6px] h-[6px] rounded-full bg-[#3ea6ff]" />
                  )}
                </div>
                <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 studio-notif-icon-wrap">
                  {n.category === 'Achievements' ? (
                    <Trophy className="w-[18px] h-[18px]" strokeWidth={1.9} />
                  ) : n.category === 'News' ? (
                    <Megaphone className="w-[18px] h-[18px]" strokeWidth={1.9} />
                  ) : (
                    <Bell className="w-[18px] h-[18px]" strokeWidth={1.9} />
                  )}
                </div>
                <div className="min-w-0 flex-1 pr-1">
                  <div className="studio-subpage-title text-[14.5px] leading-[1.35]">
                    {n.title}
                  </div>
                  <div className="video-edit-row-sub text-[12.5px] mt-1">
                    {n.timeAgo}
                  </div>
                </div>
                {(n.videoThumbnail || n.videoPalette) && (
                  <VideoThumbnail
                    src={n.videoThumbnail || ''}
                    title={n.title}
                    palette={n.videoPalette}
                    size="xs"
                    className="!w-[56px] !h-[38px] !rounded-[6px] shrink-0"
                  />
                )}
                <button
                  type="button"
                  aria-label="More options"
                  className="video-edit-row-sub w-7 h-7 flex items-center justify-center rounded-full shrink-0 -mr-1"
                >
                  <MoreVertical className="w-[17px] h-[17px]" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

interface AccountOverlayProps {
  channels: ChannelProfile[];
  activeChannel: ChannelProfile;
  layout: LayoutConfig;
  onSelectChannel: (id: string) => void;
  onManageAccounts?: () => void;
  onClose: () => void;
}

const RANDOM_EMAIL_WORDS = [
  'creator',
  'studio',
  'ytclips',
  'mediahub',
  'daily',
  'gaming',
  'vlogs',
  'official',
  'channel',
  'shorts',
  'tech',
  'pro',
];

function getDeterministicChannelEmail(ch: ChannelProfile): string {
  const seed = `${ch.id}|${ch.handle || ''}|${ch.name || ''}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const h = hash >>> 0;
  const cleanBase = (ch.handle || ch.name || 'user')
    .replace(/^@/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
  const style = h % 3;
  if (style === 0 && cleanBase.length >= 4) {
    const digits = String((h % 8999) + 100);
    return `${cleanBase}${digits}@gmail.com`;
  }
  if (style === 1 && cleanBase.length >= 3) {
    const word = RANDOM_EMAIL_WORDS[(h >>> 4) % RANDOM_EMAIL_WORDS.length];
    return `${cleanBase.slice(0, 8)}${word}@gmail.com`;
  }
  const alpha = 'abcdefghjkmnpqrstuvwxyz';
  let prefix = '';
  let n = h;
  const len = 7 + (h % 3);
  for (let i = 0; i < len; i++) {
    prefix += alpha[n % alpha.length];
    n = Math.floor(n / 7) + (i * 13);
  }
  return `${prefix}${h % 97 > 45 ? String(h % 99) : ''}@gmail.com`;
}

export const AccountOverlay: React.FC<AccountOverlayProps> = ({
  channels,
  activeChannel,
  layout,
  onSelectChannel,
  onManageAccounts,
  onClose,
}) => {
  const [showSwitcher, setShowSwitcher] = useState(true);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const otherChannels = channels.filter((c) => c.id !== activeChannel.id);

  const formatSubsLine = (ch: ChannelProfile) => {
    if (ch.subscribersUnavailable) return 'Subscribers hidden';
    if (ch.subscribers <= 0) return 'No subscribers';
    if (ch.subscribers === 1) return '1 subscriber';
    return `${formatExactSubscribers(ch.subscribers, layout.numberSystem)} subscribers`;
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center gap-3 -mx-3 px-3 py-1.5">
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 -ml-1 flex items-center justify-center rounded-full hover:bg-white/10"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
      </div>

      {/* Profile Header */}
      <div className="flex items-center gap-3">
        <ChannelAvatar
          src={activeChannel.avatar}
          name={activeChannel.name}
          accent={activeChannel.avatarAccent}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <div className="text-[17px] font-bold text-white truncate">
            {activeChannel.name}
          </div>
          <div className="text-[12.5px] text-[#aaaaaa] truncate">
            {activeChannel.handle}
          </div>
        </div>
      </div>

      {/* Action chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setShowSwitcher(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#272727] hover:bg-[#333333] text-[12.5px] font-medium text-white whitespace-nowrap"
        >
          <Users className="w-3.5 h-3.5" />
          Switch account
        </button>
        <div className="px-3.5 py-2 rounded-full bg-[#272727] text-[12.5px] font-medium text-white whitespace-nowrap">
          Google Account
        </div>
      </div>

      {/* YouTube Studio Accounts switcher modal */}
      {showSwitcher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5 py-8"
          onClick={() => setShowSwitcher(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Accounts"
        >
          <div
            className="accounts-modal-surface flex w-full max-w-[360px] max-h-[82dvh] flex-col overflow-hidden rounded-[6px] shadow-[0_12px_36px_rgba(0,0,0,0.32)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="accounts-modal-divider flex shrink-0 items-center justify-between border-b px-5 py-3.5">
              <h2 className="text-[20px] font-bold leading-tight tracking-[-0.015em]">
                Accounts
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowSwitcher(false);
                  onManageAccounts?.();
                }}
                aria-label="Add account"
                className="accounts-modal-icon-btn -mr-2 flex h-9 w-9 items-center justify-center rounded-full transition-colors"
              >
                <Plus className="h-[22px] w-[22px]" strokeWidth={1.75} />
              </button>
            </div>

            {/* Scrollable accounts body */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              {/* Active account */}
              <div className="accounts-modal-divider border-b px-5 py-3.5">
                <div className="accounts-modal-muted mb-2.5 truncate text-[14.5px] font-medium">
                  {getDeterministicChannelEmail(activeChannel)}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSelectChannel(activeChannel.id);
                    setShowSwitcher(false);
                    onClose();
                  }}
                  className="accounts-modal-row -mx-2 flex w-[calc(100%+16px)] items-center gap-3.5 rounded-lg px-2 py-2 text-left transition-colors"
                >
                  <ChannelAvatar
                    src={activeChannel.avatar}
                    name={activeChannel.name}
                    accent={activeChannel.avatarAccent}
                    size="md"
                    className="!h-[44px] !w-[44px] !border-0 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16.5px] font-normal leading-snug">
                      {activeChannel.name}
                    </div>
                    <div className="accounts-modal-muted truncate text-[13.5px] leading-snug">
                      {activeChannel.handle}
                    </div>
                    <div className="accounts-modal-muted truncate text-[13.5px] tabular-nums leading-snug">
                      {formatSubsLine(activeChannel)}
                    </div>
                  </div>
                  <Check
                    className="accounts-modal-check h-[22px] w-[22px] shrink-0"
                    strokeWidth={2.1}
                  />
                </button>
              </div>

              {/* Other accounts */}
              <div className="px-5 py-4">
                <h3 className="mb-3 text-[19px] font-bold leading-tight tracking-[-0.015em]">
                  Other accounts
                </h3>
                {otherChannels.length === 0 ? (
                  <p className="accounts-modal-muted py-2 text-[14px]">
                    No other accounts added yet. Tap + to add a channel.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {otherChannels.map((ch) => (
                      <div key={ch.id} className="space-y-2">
                        <div className="accounts-modal-muted truncate text-[14.5px] font-medium">
                          {getDeterministicChannelEmail(ch)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectChannel(ch.id);
                            setShowSwitcher(false);
                            onClose();
                          }}
                          className="accounts-modal-row -mx-2 flex w-[calc(100%+16px)] items-center gap-3.5 rounded-lg px-2 py-2 text-left transition-colors"
                        >
                          <ChannelAvatar
                            src={ch.avatar}
                            name={ch.name}
                            accent={ch.avatarAccent}
                            size="md"
                            className="!h-[44px] !w-[44px] !border-0 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[16px] font-normal leading-snug">
                              {ch.name}
                            </div>
                            <div className="accounts-modal-muted truncate text-[13.5px] tabular-nums leading-snug">
                              {formatSubsLine(ch)}
                            </div>
                          </div>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="accounts-modal-divider shrink-0 border-t px-5 py-3.5">
              <button
                type="button"
                onClick={() => {
                  setShowSwitcher(false);
                  onManageAccounts?.();
                }}
                className="accounts-modal-muted text-[15.5px] font-normal transition-opacity active:opacity-70"
              >
                Manage accounts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account Menu */}
      <div className="border-t border-white/[0.08] pt-2 space-y-0.5">
        {[
          { label: 'Settings', icon: Settings },
          { label: 'Account status', icon: ShieldCheck },
          { label: 'Send feedback', icon: MessageSquarePlus },
          { label: 'Help Centre', icon: HelpCircle },
          { label: 'YouTube', icon: ExternalLink },
          { label: 'Privacy policy', icon: Lock },
          { label: 'Terms of Service', icon: FileText },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className="w-full flex items-center justify-between py-3 px-2 -mx-2 rounded-lg"
            >
              <span className="flex items-center gap-3.5 text-[14px] text-[#f1f1f1]">
                <Icon className="w-5 h-5 text-[#cccccc]" />
                {row.label}
              </span>
              <ChevronRight className="w-4 h-4 text-[#aaaaaa]" />
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setShowDisclaimer((value) => !value)}
          aria-expanded={showDisclaimer}
          className="w-full flex items-center justify-between py-3 px-2 -mx-2 rounded-lg hover:bg-white/[0.05] text-left"
        >
          <span className="flex items-center gap-3.5 text-[14px] text-[#f1f1f1]">
            <FileText className="w-5 h-5 text-[#cccccc]" />
            Disclaimer
          </span>
          <ChevronRight className="w-4 h-4 text-[#aaaaaa]" />
        </button>
      </div>

      {showDisclaimer && (
        <section
          aria-label="App disclaimer"
          className="rounded-xl border border-white/10 bg-[#1f1f1f] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold text-white">Disclaimer</h3>
            <button
              type="button"
              onClick={() => setShowDisclaimer(false)}
              aria-label="Close disclaimer"
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/10 text-[#cccccc]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2.5 text-[12.5px] leading-relaxed text-[#d0d0d0]">
            <p>
              This is an independent third-party application. It is not
              affiliated with, endorsed by, sponsored by, or officially
              connected to YouTube or Google.
            </p>
            <p>
              Channel names, profile images, logos, and other identifying
              information belong to their respective owners and are shown only
              to help identify channels. Information may be incomplete, change
              over time, or be unavailable.
            </p>
            <p>
              YouTube and the YouTube logo are trademarks of Google LLC. Their
              appearance in this application does not imply any partnership,
              authorization, or endorsement.
            </p>
            <p>
              Users are responsible for their own channels, content, copyright
              compliance, and compliance with YouTube's Terms of Service and
              Community Guidelines.
            </p>
            <p>
              This application displays channel information and does not
              upload videos to, or control, users' YouTube channels.
            </p>
            <p>
              This notice is for general information and does not remove or
              limit any rights or responsibilities under applicable law.
            </p>
          </div>
        </section>
      )}
    </div>
  );
};

interface CreateMediaSheetProps {
  channel: ChannelProfile;
  onClose: () => void;
}

export const CreateMediaSheet: React.FC<CreateMediaSheetProps> = ({
  channel,
  onClose,
}) => {
  const [tab, setTab] = useState<'videos' | 'collections'>('videos');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#1c1b20] rounded-t-[26px] pt-3 pb-6 border-t border-white/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/30 rounded-full mx-auto mb-3" />

        <div className="flex items-center justify-between px-4 pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('videos')}
              className={`px-4 py-2 rounded-full text-[13.5px] font-medium flex items-center gap-1.5 transition-colors ${
                tab === 'videos'
                  ? 'bg-[#c5b3f7] text-[#1e1538]'
                  : 'bg-[#2c2b33] text-[#e5e5e5]'
              }`}
            >
              <Video className="w-4 h-4" /> Videos
            </button>
            <button
              type="button"
              onClick={() => setTab('collections')}
              className={`px-4 py-2 rounded-full text-[13.5px] font-medium flex items-center gap-1.5 transition-colors ${
                tab === 'collections'
                  ? 'bg-[#c5b3f7] text-[#1e1538]'
                  : 'bg-[#2c2b33] text-[#e5e5e5]'
              }`}
            >
              <FolderOpen className="w-4 h-4" /> Collections
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="content-more-btn w-9 h-9 rounded-full flex items-center justify-center text-[#d4d4d4] active:opacity-60 transition-opacity"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-[3px] max-h-[300px] overflow-y-auto px-[2px]">
          {channel.videos.slice(0, 9).map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={onClose}
              className="aspect-square relative overflow-hidden bg-[#2b2a30] group text-left"
            >
              <VideoThumbnail
                src={v.thumbnail}
                title={v.title}
                palette={v.thumbnailPalette}
                size="wide"
                className="!aspect-square !rounded-none"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute top-1.5 right-1.5 flex items-center gap-1 text-[11px] font-semibold text-white drop-shadow">
                <span className="tabular-nums">{v.duration || '0:00'}</span>
                <span className="w-[18px] h-[18px] rounded-full bg-white text-[#111111] flex items-center justify-center">
                  <Play className="w-2.5 h-2.5 fill-current ml-[1px]" />
                </span>
              </div>
            </button>
          ))}
        </div>

        <div className="px-4 pt-3 text-[15px] font-medium text-[#e5e5e5]">
          December
        </div>
      </div>
    </div>
  );
};

interface AskStudioSheetProps {
  channel: ChannelProfile;
  onClose: () => void;
}

export const AskStudioSheet: React.FC<AskStudioSheetProps> = ({
  channel,
  onClose,
}) => {
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState('');

  useEffect(() => {
    const t = window.setTimeout(() => setIsLoading(false), 460);
    return () => window.clearTimeout(t);
  }, []);

  const suggestions = [
    channel.mode === 'monetized'
      ? 'Check my revenue trend'
      : 'Steps to start earning',
    'Analyze channel performance',
    'Summarize recent comments',
  ];

  const getReply = (prompt: string) => {
    const lower = prompt.toLowerCase();
    if (lower.includes('earn') || lower.includes('revenue')) {
      return `Focus on consistent Shorts uploads and keeping average percentage viewed above 85% to accelerate eligibility and growth.`;
    }
    if (lower.includes('comment')) {
      return `You currently have ${channel.comments.length} recent comment threads. Replying within the first few hours boosts repeat viewers.`;
    }
    return `Over the last 28 days, ${channel.name} reached ${channel.analytics.views28d.toLocaleString()} views and ${channel.analytics.watchTimeHours28d.toLocaleString()} watch hours with ${channel.analytics.stayedToWatchPct.toFixed(
      1
    )}% staying to watch.`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55"
      onClick={onClose}
    >
      <div
        className="studio-ask-sheet w-full max-w-lg min-h-[430px] rounded-t-[26px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {isLoading ? (
          <>
            <div className="flex items-center justify-end px-4 pt-4">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Ask Studio"
                className="video-edit-icon-btn w-9 h-9 rounded-full flex items-center justify-center"
              >
                <X className="w-[22px] h-[22px]" strokeWidth={2} />
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center pb-10">
              <svg
                viewBox="0 0 40 40"
                className="studio-view-spinner w-[36px] h-[36px] animate-spin"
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
          </>
        ) : (
          <div className="flex-1 flex flex-col px-4 pt-3 pb-4">
            {/* Sheet header matching 00:12 */}
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Menu"
                  className="video-edit-icon-btn w-9 h-9 -ml-1.5 rounded-full flex items-center justify-center"
                >
                  <Menu className="w-[21px] h-[21px]" strokeWidth={1.9} />
                </button>
                <span className="studio-subpage-title text-[19px] font-medium tracking-[-0.01em]">
                  Ask Studio
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedPrompt(null)}
                  aria-label="New chat"
                  className="video-edit-icon-btn w-9 h-9 rounded-full flex items-center justify-center"
                >
                  <SquarePen className="w-[20px] h-[20px]" strokeWidth={1.85} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Ask Studio"
                  className="video-edit-icon-btn w-9 h-9 -mr-1.5 rounded-full flex items-center justify-center"
                >
                  <X className="w-[22px] h-[22px]" strokeWidth={2} />
                </button>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-end space-y-5 pt-2 pb-4">
              <div>
                <div className="video-edit-row-sub text-[24px] font-normal leading-tight">
                  Hello, {channel.name}
                </div>
                <div className="studio-subpage-title text-[26px] font-bold leading-tight tracking-[-0.015em] mt-0.5">
                  How can I help you?
                </div>
              </div>

              {selectedPrompt ? (
                <div className="studio-muted-card rounded-2xl p-3.5 space-y-1.5">
                  <div className="studio-subpage-title text-[13px] font-semibold">
                    {selectedPrompt}
                  </div>
                  <p className="video-edit-row-sub text-[13.5px] leading-relaxed">
                    {getReply(selectedPrompt)}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-start gap-2.5">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedPrompt(s)}
                      className="studio-ask-chip px-4 py-2.5 rounded-full text-[14px] font-normal text-left transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!inputVal.trim()) return;
                setSelectedPrompt(inputVal.trim());
                setInputVal('');
              }}
              className="studio-ask-input flex items-center gap-2.5 rounded-full px-4 h-[52px]"
            >
              <Plus className="video-edit-icon-btn w-[21px] h-[21px] shrink-0" strokeWidth={1.9} />
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Ask something"
                className="video-edit-input flex-1 bg-transparent text-[15px] focus:outline-none"
              />
              <Mic className="video-edit-icon-btn w-[20px] h-[20px] shrink-0" strokeWidth={1.9} />
            </form>

            <p className="video-edit-row-sub text-[10.5px] text-center leading-snug mt-2.5 px-2">
              AI can make mistakes. You are responsible for the content you publish.{' '}
              <span className="underline">Learn more</span>
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
