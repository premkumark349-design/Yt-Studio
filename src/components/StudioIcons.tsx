import React from 'react';

interface StudioIconProps {
  className?: string;
  strokeWidth?: number;
}

/**
 * Screenshot-matched YouTube Studio comment icon:
 * wide rounded rectangular speech bubble with 2 crisp horizontal lines
 * and a subtle bottom-left drop tail.
 */
export const StudioCommentIcon: React.FC<StudioIconProps> = ({
  className = 'w-[19px] h-[19px]',
  strokeWidth = 1.75,
}) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M5 4.2h14a1.8 1.8 0 0 1 1.8 1.8v8.4a1.8 1.8 0 0 1-1.8 1.8H8.4L3.2 20.4V6A1.8 1.8 0 0 1 5 4.2Z" />
    <line x1="7.4" y1="8.6" x2="16.6" y2="8.6" />
    <line x1="7.4" y1="12" x2="13.8" y2="12" />
  </svg>
);
