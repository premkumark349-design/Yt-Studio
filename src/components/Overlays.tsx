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
  ArrowUpRight,
  Mail,
  Pencil,
  CircleUser,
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
  onOpenAskStudio?: () => void;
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
  onOpenAskStudio,
  onClose,
}) => {
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  const otherChannels = channels.filter((c) => c.id !== activeChannel.id);

  const formatSubsLine = (ch: ChannelProfile) => {
    if (ch.subscribersUnavailable) return 'Subscribers hidden';
    if (ch.subscribers <= 0) return 'No subscribers';
    if (ch.subscribers === 1) return '1 subscriber';
    return `${formatExactSubscribers(ch.subscribers, layout.numberSystem)} subscribers`;
  };

  return (
    <div className="account-page-surface -mx-4 -mt-2 min-h-[calc(100dvh-105px)] pb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-2.5 pt-[calc(6px+env(safe-area-inset-top))] pb-2">
        <button
          type="button"
          onClick={onClose}
          className="account-page-row flex h-10 w-10 items-center justify-center rounded-full transition-colors"
          aria-label="Back"
        >
          <ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2} />
        </button>
        <button
          type="button"
          onClick={() => onOpenAskStudio?.()}
          className="account-page-row flex h-10 w-10 items-center justify-center rounded-full transition-colors"
          aria-label="Ask Studio"
        >
          <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-current" aria-hidden="true">
            <path d="M12 2.5C12.75 7.7 16.3 11.25 21.5 12C16.3 12.75 12.75 16.3 12 21.5C11.25 16.3 7.7 12.75 2.5 12C7.7 11.25 11.25 7.7 12 2.5Z" />
          </svg>
        </button>
      </div>

      {/* Profile Header */}
      <div className="flex items-center gap-4 px-4 pt-3 pb-5">
        <ChannelAvatar
          src={activeChannel.avatar}
          name={activeChannel.name}
          accent={activeChannel.avatarAccent}
          size="xl"
          className="!h-[78px] !w-[78px] !border-0 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[23px] font-bold leading-tight tracking-[-0.015em]">
            {activeChannel.name}
          </div>
          <div className="account-page-muted mt-0.5 truncate text-[15px] leading-snug">
            {activeChannel.handle}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onManageAccounts?.()}
          aria-label="Edit channel"
          className="account-page-row flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors"
        >
          <Pencil className="h-[21px] w-[21px]" strokeWidth={1.85} />
        </button>
      </div>

      {/* Action chips */}
      <div className="flex items-center gap-3 overflow-x-auto no-scrollbar px-4 pb-5">
        <button
          type="button"
          onClick={() => setShowSwitcher(true)}
          className="account-page-chip flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-medium whitespace-nowrap transition-colors"
        >
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="7" y="4" width="13" height="13" rx="2" />
            <path d="M4 8v10a2 2 0 0 0 2 2h10" />
            <circle cx="13.5" cy="9.2" r="2" />
            <path d="M10.2 14.5c.6-1.5 1.8-2.2 3.3-2.2s2.7.7 3.3 2.2" />
          </svg>
          Switch account
        </button>
        <button
          type="button"
          onClick={() => onManageAccounts?.()}
          className="account-page-chip flex items-center gap-2 rounded-full px-4 py-2 text-[14px] font-medium whitespace-nowrap transition-colors"
        >
          <svg viewBox="0 0 24 24" className="h-[17px] w-[17px] shrink-0 fill-current" aria-hidden="true">
            <path d="M21.35 11.1H12v3.2h5.35c-.23 1.48-1.6 4.35-5.35 4.35-3.22 0-5.85-2.67-5.85-5.95s2.63-5.95 5.85-5.95c1.83 0 3.06.78 3.76 1.45l2.56-2.46C16.67 4.2 14.54 3.2 12 3.2 6.92 3.2 2.8 7.32 2.8 12.4S6.92 21.6 12 21.6c6.93 0 9.6-4.86 9.6-7.38 0-.5-.05-.88-.12-1.26-.04-.25-.1-.58-.13-1.86Z" />
          </svg>
          Google Account
        </button>
      </div>

      {/* YouTube Studio Accounts switcher modal */}
      {showSwitcher && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 pt-[max(28px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]"
          onClick={() => setShowSwitcher(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Accounts"
        >
          <div
            className="accounts-modal-surface flex w-[80%] min-w-[270px] max-w-[300px] max-h-[89.5dvh] flex-col overflow-hidden rounded-[3px] shadow-[0_12px_36px_rgba(0,0,0,0.34)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between px-6 pt-5 pb-3">
              <h2 className="text-[19px] font-bold leading-tight tracking-[-0.015em]">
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
                <Plus className="h-[22px] w-[22px]" strokeWidth={1.65} />
              </button>
            </div>

            {/* Scrollable accounts body */}
            <div className="flex-1 overflow-y-auto overscroll-contain">
              {/* Active account owner + email */}
              <div className="accounts-modal-divider mx-6 border-b pt-1 pb-3">
                <div className="truncate text-[14.5px] font-normal leading-snug">
                  {activeChannel.name}
                </div>
                <div className="accounts-modal-muted truncate text-[13.5px] font-normal leading-snug">
                  {getDeterministicChannelEmail(activeChannel)}
                </div>
              </div>

              {/* Active channel row */}
              <div className="accounts-modal-divider border-b px-6 py-3">
                <button
                  type="button"
                  onClick={() => {
                    onSelectChannel(activeChannel.id);
                    setShowSwitcher(false);
                    onClose();
                  }}
                  className="accounts-modal-row -mx-2 flex w-[calc(100%+16px)] items-center gap-3.5 rounded-lg px-2 py-1 text-left transition-colors"
                >
                  <ChannelAvatar
                    src={activeChannel.avatar}
                    name={activeChannel.name}
                    accent={activeChannel.avatarAccent}
                    size="md"
                    className="!h-[42px] !w-[42px] !border-0 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] font-normal leading-tight">
                      {activeChannel.name}
                    </div>
                    <div className="accounts-modal-muted mt-0.5 truncate text-[12.5px] leading-tight">
                      {activeChannel.handle}
                    </div>
                    <div className="accounts-modal-muted truncate text-[12.5px] tabular-nums leading-tight">
                      {formatSubsLine(activeChannel)}
                    </div>
                  </div>
                  <Check
                    className="accounts-modal-check h-[20px] w-[20px] shrink-0"
                    strokeWidth={2}
                  />
                </button>
              </div>

              {/* Other accounts */}
              <div className="px-6 py-3.5">
                <h3 className="mb-3 text-[18px] font-bold leading-tight tracking-[-0.015em]">
                  Other accounts
                </h3>
                {otherChannels.length === 0 ? (
                  <p className="accounts-modal-muted py-2 text-[13.5px]">
                    No other accounts added yet. Tap + to add a channel.
                  </p>
                ) : (
                  <div className="space-y-3.5">
                    {otherChannels.map((ch) => (
                      <div key={ch.id} className="space-y-1.5">
                        <div className="accounts-modal-muted truncate text-[13.5px] font-medium">
                          {getDeterministicChannelEmail(ch)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectChannel(ch.id);
                            setShowSwitcher(false);
                            onClose();
                          }}
                          className="accounts-modal-row -mx-2 flex w-[calc(100%+16px)] items-center gap-3.5 rounded-lg px-2 py-1 text-left transition-colors"
                        >
                          <ChannelAvatar
                            src={ch.avatar}
                            name={ch.name}
                            accent={ch.avatarAccent}
                            size="sm"
                            className="!h-[36px] !w-[36px] !border-0 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[15px] font-normal leading-tight">
                              {ch.name}
                            </div>
                            <div className="accounts-modal-muted mt-0.5 truncate text-[12.5px] tabular-nums leading-tight">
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
            <div className="accounts-modal-divider shrink-0 border-t px-6 py-3.5">
              <button
                type="button"
                onClick={() => {
                  setShowSwitcher(false);
                  onManageAccounts?.();
                }}
                className="accounts-modal-muted text-[14.5px] font-normal transition-opacity active:opacity-70"
              >
                Manage accounts
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Account Menu — Section 1 */}
      <div className="account-page-divider border-t py-1.5">
        {[
          { label: 'Settings', icon: Settings },
          { label: 'Account status', icon: CircleUser },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.label}
              type="button"
              className="account-page-row flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors"
            >
              <span className="flex items-center gap-4 text-[17px] font-normal">
                <Icon className="h-[22px] w-[22px] shrink-0" strokeWidth={1.8} />
                {row.label}
              </span>
              <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
            </button>
          );
        })}
      </div>

      {/* Account Menu — Section 2 */}
      <div className="account-page-divider border-t py-1.5">
        <button
          type="button"
          className="account-page-row flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors"
        >
          <span className="flex items-center gap-4 text-[17px] font-normal">
            <Mail className="h-[22px] w-[22px] shrink-0" strokeWidth={1.8} />
            Send feedback
          </span>
          <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          className="account-page-row flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors"
        >
          <span className="flex items-center gap-4 text-[17px] font-normal">
            <HelpCircle className="h-[22px] w-[22px] shrink-0" strokeWidth={1.8} />
            Help Center
          </span>
          <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
        </button>

        <a
          href="https://www.youtube.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="account-page-row flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors"
        >
          <span className="flex items-center gap-4 text-[17px] font-normal">
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
              <rect x="2.5" y="5" width="19" height="14" rx="4" />
              <polygon points="10,9.2 15.6,12 10,14.8" fill="currentColor" stroke="none" />
            </svg>
            YouTube
          </span>
          <ArrowUpRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
        </a>

        <button
          type="button"
          className="account-page-row flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors"
        >
          <span className="text-[17px] font-normal">Privacy Policy</span>
          <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          className="account-page-row flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors"
        >
          <span className="text-[17px] font-normal">Terms of Service</span>
          <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
        </button>

        <button
          type="button"
          onClick={() => setShowDisclaimer((value) => !value)}
          aria-expanded={showDisclaimer}
          className="account-page-row flex w-full items-center justify-between px-4 py-3.5 text-left transition-colors"
        >
          <span className="text-[17px] font-normal">Disclaimer</span>
          <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
        </button>
      </div>

      {showDisclaimer && (
        <section
          aria-label="App disclaimer"
          className="account-page-disclaimer mx-4 mt-2 rounded-xl border p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[15px] font-bold">Disclaimer</h3>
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
