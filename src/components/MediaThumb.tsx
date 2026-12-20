import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { isSafeMediaUrl } from '../utils/format';

interface ChannelAvatarProps {
  src?: string;
  name: string;
  accent?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-[62px] h-[62px] text-lg',
  xl: 'w-[86px] h-[86px] text-2xl',
};

export const ChannelAvatar: React.FC<ChannelAvatarProps> = ({
  src,
  name,
  accent = '#6366f1',
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const validSrc = !failed && isSafeMediaUrl(src) ? src : '';
  const initials = (name || 'CH').slice(0, 2).toUpperCase();

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 flex items-center justify-center border border-white/10 ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: validSrc
          ? '#1a1a1a'
          : `radial-gradient(circle at 30% 25%, ${accent}, #181826 78%)`,
      }}
    >
      {validSrc ? (
        <img
          src={validSrc}
          alt={`${name} channel logo`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="relative w-full h-full flex flex-col items-center justify-center select-none">
          <svg
            viewBox="0 0 64 64"
            className="absolute inset-0 w-full h-full opacity-35"
            aria-hidden="true"
          >
            <polygon
              points="32,4 58,19 58,45 32,60 6,45 6,19"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="text-cyan-300"
            />
          </svg>
          <span className="font-studio-wordmark font-bold tracking-wider text-white drop-shadow">
            {initials}
          </span>
        </div>
      )}
    </div>
  );
};

interface VideoThumbnailProps {
  src?: string;
  title: string;
  palette?: string;
  isShort?: boolean;
  duration?: string;
  size?: 'xs' | 'sm' | 'md' | 'wide' | 'dashboard';
  className?: string;
  showDuration?: boolean;
}

export const VideoThumbnail: React.FC<VideoThumbnailProps> = ({
  src,
  title,
  palette = 'from-sky-600 via-cyan-600 to-blue-700',
  isShort = true,
  duration,
  size = 'sm',
  className = '',
  showDuration,
}) => {
  const [failed, setFailed] = useState(false);
  const validSrc = !failed && isSafeMediaUrl(src) ? src : '';

  const dims =
    size === 'dashboard'
      ? 'w-[46px] h-[61px] rounded-[6px]'
      : size === 'xs'
      ? 'w-11 h-11 rounded-md'
      : size === 'sm'
      ? isShort
        ? 'w-11 h-[60px] rounded-md'
        : 'w-20 h-[46px] rounded-md'
      : size === 'md'
      ? 'w-24 h-14 rounded-lg'
      : 'w-full aspect-video rounded-xl';

  return (
    <div
      className={`relative overflow-hidden shrink-0 bg-[#1a1a1a] flex items-center justify-center ${dims} ${className}`}
    >
      {validSrc ? (
        <img
          src={validSrc}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          className={`w-full h-full bg-gradient-to-br ${palette} flex flex-col items-center justify-center p-1 relative`}
        >
          <div className="w-6 h-6 rounded-full bg-black/30 backdrop-blur-[2px] flex items-center justify-center">
            <Play className="w-3 h-3 text-white fill-white ml-0.5" />
          </div>
          {size === 'wide' && (
            <span className="mt-1.5 text-[11px] font-medium text-white/90 line-clamp-1 px-3 text-center">
              {title}
            </span>
          )}
        </div>
      )}
      {duration?.trim() && (showDuration ?? size !== 'xs') && (
        <span className="video-duration-badge absolute bottom-1 right-1 z-10 bg-black/85 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded tabular-nums leading-none">
          {duration}
        </span>
      )}
    </div>
  );
};
