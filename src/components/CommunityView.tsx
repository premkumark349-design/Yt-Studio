import React, { useState } from 'react';
import {
  ThumbsUp,
  ThumbsDown,
  Heart,
  X,
  Send,
} from 'lucide-react';
import { StudioCommentIcon } from './StudioIcons';
import { ChannelProfile, LayoutConfig } from '../types/studio';
import { formatStudioNumber } from '../utils/format';
import { VideoThumbnail } from './MediaThumb';

interface CommunityViewProps {
  channel: ChannelProfile;
  layout: LayoutConfig;
  onToggleHeart: (commentId: string) => void;
  onToggleLike: (commentId: string) => void;
  onAddReply: (commentId: string, text: string) => void;
}

export const CommunityView: React.FC<CommunityViewProps> = ({
  channel,
  layout,
  onToggleHeart,
  onToggleLike,
  onAddReply,
}) => {
  const [showHeartsBanner, setShowHeartsBanner] = useState(true);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [filterUnhearted, setFilterUnhearted] = useState(false);

  const visibleComments = filterUnhearted
    ? channel.comments.filter((c) => !c.hearted)
    : channel.comments;

  const totalComments28d = Math.max(
    channel.comments.length,
    channel.videos.reduce((s, v) => s + v.comments, 0)
  );

  const submitReply = (commentId: string) => {
    if (!replyText.trim()) return;
    onAddReply(commentId, replyText.trim());
    setReplyText('');
    setReplyingId(null);
  };

  return (
    <div className="space-y-3.5 pb-4">
      {/* Top 2 metric boxes matching 1:07 */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.04]">
          <div className="text-[12px] text-[#aaaaaa]">Comments 28D</div>
          <div className="text-[20px] font-bold text-white tabular-nums mt-0.5">
            {formatStudioNumber(totalComments28d, layout.numberSystem)}
          </div>
        </div>
        <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.04]">
          <div className="text-[12px] text-[#aaaaaa]">Monthly audience 28D</div>
          <div className="text-[20px] font-bold text-white tabular-nums mt-0.5">
            {formatStudioNumber(
              channel.analytics.monthlyAudience,
              layout.numberSystem
            )}
          </div>
        </div>
      </div>

      {/* Comments header */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-[16px] font-bold text-[#f1f1f1]">Comments</h2>
        {filterUnhearted && (
          <button
            type="button"
            onClick={() => setFilterUnhearted(false)}
            className="text-[12px] text-[#3ea6ff]"
          >
            View all
          </button>
        )}
      </div>

      {/* Give hearts banner matching 1:07 */}
      {showHeartsBanner && (
        <div className="bg-[#1f1f1f] rounded-xl p-3.5 border border-white/[0.06] relative">
          <button
            type="button"
            onClick={() => setShowHeartsBanner(false)}
            aria-label="Dismiss"
            className="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-full text-[#aaaaaa] hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1.5 text-[14.5px] font-bold text-white">
            <span>Give hearts</span>
            <Heart className="w-4 h-4 text-[#ff0033] fill-[#ff0033]" />
          </div>
          <p className="text-[12.5px] text-[#aaaaaa] mt-1 pr-6 leading-snug">
            {channel.comments[0]?.author || '@viewer'} and{' '}
            {Math.max(1, channel.comments.length)} more sent their love and
            support to you.
          </p>
          <button
            type="button"
            onClick={() => setFilterUnhearted((v) => !v)}
            className="mt-3 w-full py-2 rounded-full bg-[#2a2a2a] hover:bg-[#353535] text-[13px] font-semibold text-white transition-colors"
          >
            {filterUnhearted ? 'Showing unhearted' : 'Review'}
          </button>
        </div>
      )}

      {/* Comment cards */}
      <div className="space-y-2.5">
        {visibleComments.map((c) => (
          <div
            key={c.id}
            className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.04] space-y-2.5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.06] pb-2.5">
              <div className="text-[12.5px] text-[#e5e5e5] line-clamp-2 leading-snug">
                {c.videoTitle}
              </div>
              <VideoThumbnail
                src={c.videoThumbnail}
                title={c.videoTitle}
                palette={c.videoPalette}
                size="xs"
              />
            </div>

            <div className="flex items-start gap-2.5">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold text-white shrink-0 mt-0.5"
                style={{ backgroundColor: c.avatarColor }}
              >
                {c.avatarInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11.5px] text-[#aaaaaa]">
                  {c.author} · {c.timeAgo}
                </div>
                <div className="text-[13.5px] text-[#f1f1f1] mt-0.5 break-words">
                  {c.text}
                </div>

                {/* Action row */}
                <div className="flex items-center gap-4 mt-2.5 text-[#aaaaaa]">
                  <button
                    type="button"
                    onClick={() => onToggleLike(c.id)}
                    className={`flex items-center gap-1 text-[12px] transition-colors ${
                      c.liked ? 'text-[#3ea6ff]' : 'hover:text-white'
                    }`}
                  >
                    <ThumbsUp
                      className={`w-3.5 h-3.5 ${
                        c.liked ? 'fill-[#3ea6ff]' : ''
                      }`}
                    />
                    {c.likes > 0 && (
                      <span className="tabular-nums">{c.likes}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Dislike"
                    className="hover:text-white transition-colors"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReplyingId((prev) => (prev === c.id ? null : c.id))
                    }
                    className="hover:text-white transition-colors flex items-center gap-1 text-[12px]"
                  >
                    <StudioCommentIcon className="w-[15px] h-[15px]" strokeWidth={1.85} />
                    {c.replies.length > 0 && (
                      <span className="tabular-nums">{c.replies.length}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleHeart(c.id)}
                    aria-label={c.hearted ? 'Remove heart' : 'Heart comment'}
                    className="hover:text-white transition-colors"
                  >
                    <Heart
                      className={`w-3.5 h-3.5 ${
                        c.hearted
                          ? 'text-[#ff0033] fill-[#ff0033]'
                          : 'text-[#aaaaaa]'
                      }`}
                    />
                  </button>
                </div>

                {/* Replies */}
                {c.replies.length > 0 && (
                  <div className="mt-2.5 pl-3 border-l border-white/10 space-y-2">
                    {c.replies.map((r) => (
                      <div key={r.id} className="text-[12px]">
                        <span className="font-semibold text-[#f1f1f1]">
                          {r.author}
                        </span>{' '}
                        <span className="text-[#888888]">{r.timeAgo}</span>
                        <div className="text-[#d4d4d4] mt-0.5">{r.text}</div>
                      </div>
                    ))}
                  </div>
                )}

                {replyingId === c.id && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') submitReply(c.id);
                      }}
                      placeholder="Add a reply..."
                      className="flex-1 bg-[#141414] border border-white/10 rounded-full px-3 py-1.5 text-[12px] text-white placeholder-[#777777] focus:outline-none focus:border-[#3ea6ff]"
                    />
                    <button
                      type="button"
                      onClick={() => submitReply(c.id)}
                      className="w-8 h-8 rounded-full bg-[#3ea6ff] text-[#0f0f0f] flex items-center justify-center shrink-0"
                      aria-label="Send reply"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
