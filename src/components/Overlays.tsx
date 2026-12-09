import React, { useState } from 'react';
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
  Search,
  Video,
  FolderOpen,
  Mic,
  Plus,
} from 'lucide-react';
import { ChannelProfile, LayoutConfig } from '../types/studio';
import { formatExactSubscribers } from '../utils/format';
import { ChannelAvatar, VideoThumbnail } from './MediaThumb';

interface NotificationsOverlayProps {
  channel: ChannelProfile;
  onClose: () => void;
}

export const NotificationsOverlay: React.FC<NotificationsOverlayProps> = ({
  channel,
  onClose,
}) => {
  const [filter, setFilter] = useState<'All' | 'Achievements' | 'Comments' | 'News'>(
    'All'
  );

  const items =
    filter === 'All'
      ? channel.notifications
      : channel.notifications.filter((n) => n.category === filter);

  return (
    <div className="space-y-3 pb-6">
      <div className="flex items-center gap-3 -mx-3 px-3 py-1.5 border-b border-white/[0.08]">
        <button
          type="button"
          onClick={onClose}
          className="w-9 h-9 -ml-1 flex items-center justify-center rounded-full hover:bg-white/10"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h2 className="text-[17px] font-bold text-white">Notifications</h2>
      </div>

      {/* Category filters matching 0:10 */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {(['All', 'Achievements', 'Comments', 'News'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium whitespace-nowrap transition-colors ${
              filter === cat
                ? 'bg-[#f1f1f1] text-[#0f0f0f]'
                : 'bg-[#272727] text-[#f1f1f1] hover:bg-[#333333]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="text-[13px] font-semibold text-[#aaaaaa] pt-1">
        This week
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="bg-[#1f1f1f] rounded-xl p-5 text-center text-[13px] text-[#aaaaaa]">
            No notifications in this category.
          </div>
        ) : (
          items.map((n) => (
            <div key={n.id} className="flex items-start gap-3">
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-[13px] font-bold text-white shrink-0"
                style={{ backgroundColor: n.avatarColor }}
              >
                {n.avatarText}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] text-[#f1f1f1] leading-snug">
                  {n.title}
                </div>
                <div className="text-[11.5px] text-[#aaaaaa] mt-0.5">
                  {n.timeAgo}
                </div>
              </div>
              {n.videoPalette && (
                <VideoThumbnail
                  src={n.videoThumbnail}
                  title={n.title}
                  palette={n.videoPalette}
                  size="xs"
                />
              )}
            </div>
          ))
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
  onClose: () => void;
}

export const AccountOverlay: React.FC<AccountOverlayProps> = ({
  channels,
  activeChannel,
  layout,
  onSelectChannel,
  onClose,
}) => {
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [showDisclaimer, setShowDisclaimer] = useState(false);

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

      {/* Profile Header matching 0:17 */}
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

      {/* Action chips matching 0:17 */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setShowSwitcher((v) => !v)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#272727] hover:bg-[#333333] text-[12.5px] font-medium text-white whitespace-nowrap"
        >
          <Users className="w-3.5 h-3.5" />
          Switch account
        </button>
        <div className="px-3.5 py-2 rounded-full bg-[#272727] text-[12.5px] font-medium text-white whitespace-nowrap">
          Google Account
        </div>
      </div>

      {showSwitcher && (
        <div className="bg-[#1f1f1f] rounded-xl p-2.5 border border-white/[0.06] space-y-1.5">
          {channels.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => {
                onSelectChannel(ch.id);
                setShowSwitcher(false);
              }}
              className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 text-left"
            >
              <ChannelAvatar
                src={ch.avatar}
                name={ch.name}
                accent={ch.avatarAccent}
                size="sm"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-white truncate">
                  {ch.name}
                </div>
                <div className="text-[11px] text-[#aaaaaa] tabular-nums">
                  {formatExactSubscribers(ch.subscribers, layout.numberSystem)} subs
                </div>
              </div>
              {ch.id === activeChannel.id && (
                <Check className="w-4 h-4 text-[#3ea6ff]" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Authentic YT Studio Account Menu matching 0:17 */}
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
  const [search, setSearch] = useState('');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#1c1f24] rounded-t-3xl p-4 pb-6 space-y-3.5 border-t border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-white/25 rounded-full mx-auto" />
        <div className="flex items-center gap-2 bg-[#282b30] rounded-full px-3.5 py-2">
          <Search className="w-4 h-4 text-[#aaaaaa]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search gallery videos"
            className="flex-1 bg-transparent text-[13.5px] text-white placeholder-[#999999] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-[#aaaaaa] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab('videos')}
            className={`py-2.5 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors ${
              tab === 'videos'
                ? 'bg-[#8ab4f8] text-[#0f172a]'
                : 'bg-[#282b30] text-[#e5e5e5]'
            }`}
          >
            <Video className="w-4 h-4" /> Videos
          </button>
          <button
            type="button"
            onClick={() => setTab('collections')}
            className={`py-2.5 rounded-xl text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors ${
              tab === 'collections'
                ? 'bg-[#8ab4f8] text-[#0f172a]'
                : 'bg-[#282b30] text-[#e5e5e5]'
            }`}
          >
            <FolderOpen className="w-4 h-4" /> Collections
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 max-h-[260px] overflow-y-auto">
          {channel.videos
            .filter((v) =>
              !search.trim()
                ? true
                : v.title.toLowerCase().includes(search.toLowerCase())
            )
            .slice(0, 6)
            .map((v) => (
              <div
                key={v.id}
                onClick={onClose}
                className="aspect-square rounded-lg overflow-hidden relative cursor-pointer"
              >
                <VideoThumbnail
                  src={v.thumbnail}
                  title={v.title}
                  palette={v.thumbnailPalette}
                  duration={v.duration}
                  size="wide"
                  className="!aspect-square !rounded-lg"
                />
              </div>
            ))}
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
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState('');

  const suggestions = [
    'Refine my video title',
    'Suggest new video ideas',
    'Summarise my channel performance',
  ];

  const getReply = (prompt: string) => {
    if (prompt.includes('title')) {
      return `Try tightening your latest title into a curiosity hook under 55 characters while keeping 1–2 relevant hashtags.`;
    }
    if (prompt.includes('ideas')) {
      return `Your top videos average strong Shorts Feed retention. Try a 2-part follow-up building on "${
        channel.videos[0]?.title.slice(0, 36) || 'your latest upload'
      }".`;
    }
    return `Over the last 28 days, ${channel.name} reached ${channel.analytics.views28d.toLocaleString()} views and ${channel.analytics.watchTimeHours28d.toLocaleString()} watch hours with ${channel.analytics.stayedToWatchPct.toFixed(
      1
    )}% of viewers staying to watch.`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#161616] rounded-t-3xl p-4 pb-5 border-t border-white/10 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-[16px] font-bold text-white">Ask Studio</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Ask Studio"
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/10 text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <div className="text-[20px] font-bold text-white">
              Hello, {channel.name}
            </div>
            <div className="text-[20px] font-bold text-[#f1f1f1]">
              How can I help you?
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSelectedPrompt(s)}
                className="px-3.5 py-2 rounded-full bg-[#242424] hover:bg-[#303030] border border-white/10 text-[13px] text-[#f1f1f1] text-left transition-colors"
              >
                {s}
              </button>
            ))}
          </div>

          {selectedPrompt && (
            <div className="bg-[#212121] rounded-2xl p-3.5 border border-white/[0.06] space-y-1.5">
              <div className="text-[12px] font-semibold text-[#3ea6ff]">
                {selectedPrompt}
              </div>
              <p className="text-[13px] text-[#e5e5e5] leading-relaxed">
                {getReply(selectedPrompt)}
              </p>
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
          className="flex items-center gap-2 bg-[#242424] rounded-full px-3.5 py-2 border border-white/10"
        >
          <Plus className="w-4 h-4 text-[#aaaaaa]" />
          <input
            type="text"
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            placeholder="Ask something"
            className="flex-1 bg-transparent text-[13.5px] text-white placeholder-[#888888] focus:outline-none"
          />
          <Mic className="w-4 h-4 text-[#aaaaaa]" />
        </form>
      </div>
    </div>
  );
};
