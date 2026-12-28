import React, { useState } from 'react';
import {
  Lock,
  Info,
  ChevronRight,
  PlaySquare,
  Zap,
  Star,
  Users,
  HeartHandshake,
  ShoppingBag,
  MessageCircle,
  Copyright,
  LayoutTemplate,
  Sparkles,
  Tv,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ChannelProfile, LayoutConfig } from '../types/studio';
import { formatCurrency, formatStudioNumber } from '../utils/format';

interface EarnViewProps {
  channel: ChannelProfile;
  layout: LayoutConfig;
  onToggleMonetizedWay: (
    key: keyof ChannelProfile['earnings']['activeWays']
  ) => void;
  onUpdateMonetizationStage: (stage: 'application' | 'review' | 'approved') => void;
}

export const EarnView: React.FC<EarnViewProps> = ({
  channel,
  layout,
  onToggleMonetizedWay,
  onUpdateMonetizationStage,
}) => {
  const [showEarningsInfo, setShowEarningsInfo] = useState(false);
  const [nextMilestoneIdx, setNextMilestoneIdx] = useState(0);
  const [futureMilestoneIdx, setFutureMilestoneIdx] = useState(0);
  const [activeWaySheet, setActiveWaySheet] = useState<{
    key?: keyof ChannelProfile['earnings']['activeWays'];
    title: string;
    desc: string;
    active: boolean;
  } | null>(null);


  // Full-screen YouTube-style Partner Program application progress page.
  if (
    channel.monetizationApplicationStage === 'application' ||
    channel.monetizationApplicationStage === 'review'
  ) {
    const inReview = channel.monetizationApplicationStage === 'review';
    return (
      <div className="-mx-4 -mt-4 min-h-[calc(100dvh-145px)] bg-white px-5 pb-8 pt-5 text-[#0f0f0f]">
        <div className="mx-auto w-full max-w-2xl">
          <h1 className="text-[21px] font-semibold leading-tight">Steps to apply</h1>
          <div className="mt-6 space-y-0">
            <div className="flex items-start gap-4 border-b border-[#e5e5e5] py-5 first:pt-0">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[16px] font-semibold text-[#606060]">✓</div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] font-semibold">Review Base Terms</h2>
                <p className="mt-1.5 text-[12px] leading-[1.55] text-[#606060]">You have accepted the YouTube Partner Programme terms.</p>
                <span className="mt-2 inline-flex rounded-sm bg-[#e8f5e9] px-2 py-1 text-[10px] font-medium text-[#188038]">Completed</span>
              </div>
            </div>
            <div className="flex items-start gap-4 border-b border-[#e5e5e5] py-5">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-[#606060]">2</div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] font-semibold">Sign up for AdSense for YouTube</h2>
                <p className="mt-1.5 text-[12px] leading-[1.55] text-[#606060]">You have successfully linked an AdSense for YouTube account.</p>
                <span className="mt-2 inline-flex rounded-sm bg-[#e8f5e9] px-2 py-1 text-[10px] font-medium text-[#188038]">Completed</span>
              </div>
            </div>
            <div className="flex items-start gap-4 py-5">
              <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-[#606060]">3</div>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] font-semibold">Get reviewed</h2>
                <p className="mt-1.5 text-[12px] leading-[1.55] text-[#606060]">YouTube will review your channel to make sure that it complies with the YouTube monetisation policies. This usually takes about a month.</p>
                {inReview && <span className="mt-2 inline-flex rounded-sm bg-[#e8f5e9] px-2 py-1 text-[10px] font-medium text-[#188038]">In review</span>}
              </div>
            </div>
          </div>
          {!inReview ? (
            <button type="button" onClick={() => onUpdateMonetizationStage('review')} className="mt-4 w-full rounded-full bg-[#0f0f0f] py-3 text-[13px] font-semibold text-white">
              Get reviewed
            </button>
          ) : null}
        </div>
      </div>
    );
  }

  // MONETIZED MODE — Dark theme matching the user's Earn screenshot
  if (channel.mode === 'monetized') {
    const { earnings } = channel;
    const statusLabel = earnings.paymentStatusLabel ?? 'Your payment was sent';
    const paymentSentAmount = earnings.paymentSentAmount ?? 0;
    const monthLabel = earnings.currentMonthLabel ?? 'November earnings';
    const monthAmount = earnings.currentMonthEarnings ?? 738.04;
    const threshold = Math.max(1, earnings.paymentThreshold || 100);
    const barPct = Math.min(100, Math.max(0, (monthAmount / threshold) * 100));

    const ways = [
      {
        key: 'watchPageAds' as const,
        title: 'Watch Page Ads',
        desc: 'Earn from ads and YouTube Premium on the Watch Page.',
        icon: PlaySquare,
        iconColor: 'text-amber-500',
        active: earnings.activeWays.watchPageAds,
      },
      {
        key: 'shortsFeedAds' as const,
        title: 'Shorts Feed Ads',
        desc: 'Earn from ads and YouTube Premium in the Shorts Feed.',
        icon: Zap,
        iconColor: 'text-amber-400 fill-amber-400',
        active: earnings.activeWays.shortsFeedAds,
      },
      {
        key: 'memberships' as const,
        title: 'Memberships',
        desc: 'Create a fan club of members paying monthly for exclusive perks.',
        icon: Star,
        iconColor: 'text-[#cccccc]',
        active: earnings.activeWays.memberships,
      },
      {
        key: 'supers' as const,
        title: 'Partnerships',
        desc: 'Connect with brands and partner opportunities across YouTube.',
        icon: Users,
        iconColor: 'text-[#3ea6ff]',
        active: earnings.activeWays.supers,
      },
      {
        key: 'shopping' as const,
        title: 'Shopping',
        desc: 'Share products from your store and tag products in videos.',
        icon: ShoppingBag,
        iconColor: 'text-[#3ea6ff] fill-[#3ea6ff]/20',
        active: earnings.activeWays.shopping,
      },
    ];

    return (
      <div data-theme-surface="earn" className="space-y-5 pb-6">
        {/* Page Heading */}
        <div className="pt-1">
          <h1 className="text-[24px] font-bold text-[#f1f1f1] leading-tight tracking-tight">
            Earn
          </h1>
        </div>

        {/* Payment & Monthly Earnings Hero Block (Dark Theme) */}
        <div className="bg-[#181818] rounded-2xl p-4 border border-white/[0.06] space-y-4">
          {/* Your payment was sent / $0.00 */}
          <div className="pb-3.5 border-b border-white/[0.08]">
            <div className="text-[13px] font-medium text-[#cccccc]">
              {statusLabel}
            </div>
            <div className="text-[36px] font-bold text-[#ffffff] tabular-nums tracking-tight leading-none mt-1.5">
              {formatCurrency(paymentSentAmount, earnings.currency)}
            </div>
          </div>

          {/* November earnings (i) / $738.04 / Teal Progress Bar / Payment minimum */}
          <div>
            <div className="flex items-center gap-1.5 text-[13px] text-[#aaaaaa]">
              <span>{monthLabel}</span>
              <button
                type="button"
                onClick={() => setShowEarningsInfo((v) => !v)}
                aria-label="Earnings information"
                className="text-[#aaaaaa] hover:text-white transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-[20px] font-bold text-[#ffffff] tabular-nums tracking-tight mt-0.5">
              {formatCurrency(monthAmount, earnings.currency)}
            </div>

            {showEarningsInfo && (
              <div className="mt-2 bg-[#242424] rounded-lg px-3 py-2 text-[11.5px] text-[#cccccc] leading-snug">
                Finalized earnings are transferred to AdSense for YouTube
                between the 7th and 12th of each month. Next payout:{' '}
                {earnings.nextPayoutDate}.
              </div>
            )}

            {/* Full-width Teal Progress Bar */}
            <div className="mt-3.5 h-[5px] w-full bg-[#2f2f2f] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-[#26a69a] transition-all duration-300"
                style={{ width: `${barPct}%` }}
              />
            </div>

            <div className="mt-2 text-[12.5px] text-[#aaaaaa] tabular-nums">
              Payment minimum: {formatCurrency(threshold, earnings.currency)}
            </div>
          </div>
        </div>

        {/* Ways you're earning */}
        <div className="space-y-1">
          <h2 className="text-[16px] font-bold text-[#f1f1f1] mb-2">
            Ways you&apos;re earning
          </h2>
          <div className="divide-y divide-white/[0.06] bg-[#181818] rounded-2xl border border-white/[0.06] overflow-hidden">
            {ways.map((w) => {
              const Icon = w.icon;
              return (
                <button
                  key={w.title}
                  type="button"
                  onClick={() =>
                    setActiveWaySheet({
                      key: w.key,
                      title: w.title,
                      desc: w.desc,
                      active: w.active,
                    })
                  }
                  className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-white/[0.04] active:bg-white/[0.06] transition-colors text-left"
                >
                  <span className="flex items-center gap-3.5">
                    <Icon className={`w-[19px] h-[19px] shrink-0 ${w.iconColor}`} />
                    <span className="text-[14.5px] font-medium text-[#f1f1f1]">
                      {w.title}
                    </span>
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#888888] shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Creator resources and tools */}
        <div className="space-y-1 pt-1">
          <h3 className="text-[15.5px] font-bold text-[#f1f1f1] mb-2">
            Creator resources and tools
          </h3>
          <div className="divide-y divide-white/[0.06] bg-[#181818] rounded-2xl border border-white/[0.06] overflow-hidden">
            {[
              { label: 'YouTube Creator Support', icon: MessageCircle, href: 'https://support.google.com/youtubecreatorstudio/answer/6249136?hl=en' },
              { label: 'Copyright Match Tool', icon: Copyright, href: 'https://support.google.com/youtube/answer/7648743?hl=en' },
              { label: 'Video end screens', icon: LayoutTemplate, href: 'https://support.google.com/youtube/answer/6388789?hl=en' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-white/[0.04] active:bg-white/[0.06] transition-colors"
                >
                  <span className="flex items-center gap-3.5 text-[14px] text-[#f1f1f1]">
                    <Icon className="w-4 h-4 text-[#cccccc]" />
                    {item.label}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#888888]" />
                </a>
              );
            })}
          </div>
        </div>

        {/* Detail sheet when tapping one of Ways you're earning */}
        {activeWaySheet && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/70"
            onClick={() => setActiveWaySheet(null)}
          >
            <div
              className="w-full max-w-lg bg-[#1c1c1c] rounded-t-2xl p-4 pb-6 space-y-3 border-t border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-bold text-white">
                  {activeWaySheet.title}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveWaySheet(null)}
                  aria-label="Close"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#aaaaaa] hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[13px] text-[#cccccc] leading-relaxed">
                {activeWaySheet.desc}
              </p>
              {activeWaySheet.key && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeWaySheet.key) {
                      onToggleMonetizedWay(activeWaySheet.key);
                      setActiveWaySheet({
                        ...activeWaySheet,
                        active: !activeWaySheet.active,
                      });
                    }
                  }}
                  className={`w-full py-2.5 rounded-full text-[13px] font-semibold transition-colors ${
                    activeWaySheet.active
                      ? 'bg-[#26a69a]/20 text-[#26a69a]'
                      : 'bg-[#f1f1f1] text-[#0f0f0f]'
                  }`}
                >
                  {activeWaySheet.active ? 'Active ✓' : 'Turn on'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // NON-MONETIZED MODE — Exact YouTube Studio "Become a YouTube Partner" recording layout.
  const { eligibility } = channel;
  const uploads = eligibility.videosUploadedLast90Days ?? Math.min(channel.videos.length, 3);
  const firstSubsGoal = eligibility.milestone1SubsGoal || 500;
  const firstWatchGoal = 3000;
  const firstShortsGoal = 3000000;
  const fullSubsGoal = eligibility.milestone2SubsGoal || 1000;
  const fullWatchGoal = 4000;
  const fullShortsGoal = 10000000;
  const watchHoursVal = Math.max(0, Math.round(eligibility.watchHoursQualified || 0));
  const shortsViewsVal = Math.max(0, Math.round(eligibility.shortsViewsQualified || 0));
  const meetsMilestone1 =
    !channel.subscribersUnavailable &&
    channel.subscribers >= firstSubsGoal &&
    uploads >= 3 &&
    (watchHoursVal >= firstWatchGoal || shortsViewsVal >= firstShortsGoal);
  const meetsMilestone2 =
    !channel.subscribersUnavailable &&
    channel.subscribers >= fullSubsGoal &&
    (watchHoursVal >= fullWatchGoal || shortsViewsVal >= fullShortsGoal);
  const canApply = meetsMilestone1 || meetsMilestone2;

  const handleCarouselScroll = (
    e: React.UIEvent<HTMLDivElement>,
    count: number,
    setter: (idx: number) => void
  ) => {
    const el = e.currentTarget;
    const maxScroll = Math.max(1, el.scrollWidth - el.clientWidth);
    const ratio = Math.max(0, Math.min(1, el.scrollLeft / maxScroll));
    setter(Math.round(ratio * (count - 1)));
  };

  const renderProgress = (value: number, goal: number) => {
    const pct = goal > 0 ? Math.min(100, Math.max(0, (value / goal) * 100)) : 0;
    const visualPct = value > 0 ? Math.max(1.5, pct) : 0;
    return (
      <div className="earn-partner-track h-[6px] w-full overflow-hidden rounded-full">
        <div
          className="earn-partner-fill h-full rounded-full transition-all duration-300"
          style={{ width: `${visualPct}%` }}
        />
      </div>
    );
  };

  const renderInfoCard = () => (
    <div className="earn-partner-info-box rounded-[12px] px-4 py-4">
      <div className="flex items-start gap-3">
        <Info className="mt-[2px] h-[20px] w-[20px] shrink-0" strokeWidth={1.85} />
        <div className="min-w-0">
          <div className="text-[15.5px] font-semibold leading-snug">
            Showing data as of: {eligibility.dataAsOf}
          </div>
          <a
            href="https://support.google.com/youtube/answer/72851?hl=en"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-[14.5px] font-normal underline underline-offset-2"
          >
            Learn more
          </a>
        </div>
      </div>
    </div>
  );

  const renderMetricRow = (
    leftLabel: string,
    rightGoal: string,
    value: number,
    goal: number,
    period?: string
  ) => (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3 text-[15px] tabular-nums">
        <span className="font-medium leading-snug">{leftLabel}</span>
        <span className="earn-partner-muted shrink-0 font-normal">{rightGoal}</span>
      </div>
      {renderProgress(value, goal)}
      {period && <div className="earn-partner-muted text-[13.5px] leading-tight">{period}</div>}
    </div>
  );

  const MembershipsIllustration = () => (
    <svg viewBox="0 0 112 96" className="mx-auto h-[84px] w-[96px]" aria-hidden="true">
      <path d="M56 6 C68 6 73 20 83 25 C94 31 104 33 102 45 C100 57 88 62 85 73 C82 84 74 91 63 87 C53 84 48 80 39 85 C29 90 19 82 21 71 C23 60 12 52 13 41 C14 30 26 28 35 21 C43 14 46 6 56 6Z" fill="#d9f9d4" opacity="0.7" />
      <path d="M56 14 L67 34 L89 37 L73 53 L77 75 L56 64 L35 75 L39 53 L23 37 L45 34 Z" fill="#1ed74d" stroke="#0f0f0f" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="49" cy="48" r="2.2" fill="#0f0f0f" />
      <circle cx="63" cy="48" r="2.2" fill="#0f0f0f" />
      <path d="M51 54 Q56 59 61 54" fill="none" stroke="#0f0f0f" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M22 18 L24 23 L29 25 L24 27 L22 32 L20 27 L15 25 L20 23 Z" fill="#1ed74d" />
      <circle cx="88" cy="22" r="2.5" fill="#1ed74d" />
      <path d="M89 68 L94 65" stroke="#0f0f0f" strokeWidth="2" strokeLinecap="round" />
      <path d="M18 60 L23 58" stroke="#0f0f0f" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );

  const SupersIllustration = () => (
    <svg viewBox="0 0 112 96" className="mx-auto h-[84px] w-[96px]" aria-hidden="true">
      <ellipse cx="56" cy="40" rx="34" ry="26" fill="#ede4ff" opacity="0.85" />
      <path d="M56 52 L56 80" stroke="#0f0f0f" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M56 80 Q68 62 84 62 Q76 80 56 80Z" fill="#0f0f0f" />
      <path d="M36 22 C44 10 68 10 76 22 C84 34 74 52 56 54 C38 52 28 34 36 22Z" fill="#c084fc" stroke="#0f0f0f" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M26 26 C32 22 38 26 38 34 C32 38 24 34 26 26Z" fill="#c084fc" stroke="#0f0f0f" strokeWidth="2.2" />
      <path d="M86 26 C80 22 74 26 74 34 C80 38 88 34 86 26Z" fill="#c084fc" stroke="#0f0f0f" strokeWidth="2.2" />
      <circle cx="49" cy="33" r="2.2" fill="#0f0f0f" />
      <circle cx="63" cy="33" r="2.2" fill="#0f0f0f" />
      <path d="M51 39 Q56 44 61 39" fill="none" stroke="#0f0f0f" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M77 18 L81 13" stroke="#0f0f0f" strokeWidth="2" strokeLinecap="round" />
      <path d="M40 72 Q56 64 72 72" fill="none" stroke="#c084fc" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </svg>
  );

  const ShoppingIllustration = () => (
    <svg viewBox="0 0 112 96" className="mx-auto h-[84px] w-[96px]" aria-hidden="true">
      <circle cx="56" cy="50" r="34" fill="#d9f2ff" opacity="0.85" />
      <path d="M44 33 C44 20 68 20 68 33" fill="none" stroke="#0f0f0f" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="33" y="32" width="46" height="44" rx="7" fill="#38bdf8" stroke="#0f0f0f" strokeWidth="2.6" />
      <path d="M33 44 H79" stroke="#0f0f0f" strokeWidth="2.2" />
      <circle cx="48" cy="56" r="2.3" fill="#0f0f0f" />
      <circle cx="64" cy="56" r="2.3" fill="#0f0f0f" />
      <path d="M50 62 Q56 68 62 62" fill="none" stroke="#0f0f0f" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M77 24 L82 18 M84 30 L89 28" stroke="#0f0f0f" strokeWidth="2" strokeLinecap="round" />
      <rect x="26" y="42" width="12" height="16" rx="3" transform="rotate(-14 26 42)" fill="#7dd3fc" stroke="#0f0f0f" strokeWidth="2" />
    </svg>
  );

  const WatchAdsIllustration = () => (
    <svg viewBox="0 0 112 96" className="mx-auto h-[84px] w-[96px]" aria-hidden="true">
      <circle cx="56" cy="48" r="35" fill="#ffedd5" opacity="0.85" />
      <path d="M26 52 C26 30 44 18 66 20 C76 22 80 34 78 52 L84 68 L26 68 Z" fill="#ff6a00" stroke="#0f0f0f" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M40 28 C44 26 50 34 52 50 M56 24 C60 22 66 34 68 50" fill="none" stroke="#0f0f0f" strokeWidth="2.2" />
      <circle cx="38" cy="70" r="8" fill="#ffffff" stroke="#0f0f0f" strokeWidth="2.4" />
      <circle cx="72" cy="70" r="8" fill="#ffffff" stroke="#0f0f0f" strokeWidth="2.4" />
      <path d="M46 42 L48 44 M62 40 L64 42" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M22 24 L27 28 M84 18 L87 13" stroke="#ff6a00" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );

  const ShortsAdsIllustration = () => (
    <svg viewBox="0 0 112 96" className="mx-auto h-[84px] w-[96px]" aria-hidden="true">
      <circle cx="56" cy="48" r="34" fill="#fef9c3" />
      <path d="M56 14 C74 14 90 26 92 44 C94 64 78 80 56 80 C34 80 20 66 22 46 C24 26 38 14 56 14Z" fill="#fde047" stroke="#0f0f0f" strokeWidth="2.5" />
      <rect x="40" y="31" width="32" height="34" rx="7" transform="rotate(-10 56 48)" fill="#0f0f0f" />
      <polygon points="52,40 65,48 52,56" fill="#ffffff" transform="rotate(-10 56 48)" />
      <path d="M30 22 L35 28 M82 22 L77 28 M86 62 L80 59" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );

  const nextMilestoneCards = [
    {
      title: 'Memberships',
      desc: 'Create a fan club of members paying monthly for access to exclusive perks',
      art: <MembershipsIllustration />,
    },
    {
      title: 'Supers',
      desc: 'Engage with fans who show support through one-time, interactive purchases',
      art: <SupersIllustration />,
    },
    {
      title: 'Shopping',
      desc: 'Share product you love and help viewers shop',
      art: <ShoppingIllustration />,
    },
  ];

  const futureMilestoneCards = [
    {
      title: 'Watch Page Ads',
      desc: 'Earn from ads and YouTube Premium on the Watch Page',
      art: <WatchAdsIllustration />,
    },
    {
      title: 'Shorts Feed Ads',
      desc: 'Earn from ads and YouTube Premium in the Shorts Feed',
      art: <ShortsAdsIllustration />,
    },
  ];

  return (
    <div
      data-theme-surface="earn"
      className="earn-partner-surface -mx-4 -mt-2 min-h-[calc(100dvh-110px)] px-4 pb-8 pt-3"
    >
      <div className="space-y-6">
        <div className="pt-1">
          <h1 className="text-[28px] font-bold leading-[1.15] tracking-[-0.02em]">
            Become a YouTube Partner
          </h1>
        </div>

        {/* Next milestone carousel */}
        <section className="space-y-3">
          <div>
            <div className="earn-partner-muted flex items-center gap-1.5 text-[13.5px]">
              <span>Next milestone</span>
              <Lock className="h-[14px] w-[14px]" strokeWidth={1.9} />
            </div>
            <h2 className="mt-1 text-[20px] font-bold leading-tight tracking-[-0.015em]">
              Start your earning journey
            </h2>
            <p className="earn-partner-muted mt-1.5 text-[14.5px] leading-[1.4]">
              Earn income while connecting with your fans and gain access to support forums and creator tools
            </p>
          </div>

          <div
            onScroll={(e) => handleCarouselScroll(e, nextMilestoneCards.length, setNextMilestoneIdx)}
            className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto no-scrollbar px-4 pt-1 pb-1"
          >
            {nextMilestoneCards.map((card) => (
              <div
                key={card.title}
                className="earn-partner-card w-[63%] min-w-[218px] max-w-[250px] shrink-0 snap-start rounded-[14px] px-5 py-6 text-center"
              >
                <div className="mb-4">{card.art}</div>
                <div className="text-[18.5px] font-bold leading-snug">{card.title}</div>
                <p className="earn-partner-muted mt-2 text-[14px] leading-[1.38]">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 pt-0.5" aria-hidden="true">
            {nextMilestoneCards.map((card, idx) => (
              <span
                key={card.title}
                className={`earn-partner-dot h-[7px] w-[7px] rounded-full transition-colors ${
                  idx === nextMilestoneIdx ? 'is-active' : ''
                }`}
              />
            ))}
          </div>
        </section>

        {/* Eligibility — Milestone 1 */}
        <section className="space-y-5 pt-1">
          <h3 className="text-[20px] font-bold leading-tight tracking-[-0.015em]">
            Eligibility
          </h3>

          {renderInfoCard()}

          <div className="space-y-5">
            {!channel.subscribersUnavailable ? (
              renderMetricRow(
                `${formatStudioNumber(channel.subscribers, layout.numberSystem)} subscribers`,
                firstSubsGoal.toLocaleString('en-US'),
                channel.subscribers,
                firstSubsGoal
              )
            ) : (
              <div className="earn-partner-muted text-[13.5px]">
                Subscriber count unavailable — refresh channel data to check this requirement.
              </div>
            )}

            {renderMetricRow(
              `${uploads} video uploads`,
              '3',
              uploads,
              3,
              'last 90 days'
            )}

            <div className="earn-partner-muted py-0.5 text-center text-[13.5px]">
              and one of the following
            </div>

            {renderMetricRow(
              `${formatStudioNumber(watchHoursVal, layout.numberSystem)} qualified watch hours`,
              firstWatchGoal.toLocaleString('en-US'),
              watchHoursVal,
              firstWatchGoal,
              'last 365 days'
            )}

            {renderMetricRow(
              `${formatStudioNumber(shortsViewsVal, layout.numberSystem)} qualified Shorts views`,
              '3M',
              shortsViewsVal,
              firstShortsGoal,
              'last 90 days'
            )}
          </div>

          <p className="earn-partner-muted text-[14px] leading-snug pt-0.5">
            Some benefits may have additional eligibility criteria
          </p>
        </section>

        {/* Next steps */}
        <section className="space-y-3.5 pt-1">
          <h3 className="text-[20px] font-bold leading-tight tracking-[-0.015em]">
            Next steps
          </h3>

          <a
            href="https://support.google.com/accounts/answer/185839?hl=en"
            target="_blank"
            rel="noopener noreferrer"
            className="earn-partner-row -mx-2 flex items-center justify-between rounded-xl px-2 py-2.5 transition-colors"
          >
            <span className="flex items-center gap-4 text-[16px] font-medium">
              <ShieldCheck className="h-[22px] w-[22px] shrink-0" strokeWidth={1.75} />
              2-Step Verification
            </span>
            <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
          </a>

          <a
            href="https://support.google.com/youtube/answer/72851?hl=en"
            target="_blank"
            rel="noopener noreferrer"
            className="earn-partner-pill-btn block w-full rounded-full py-3 text-center text-[15px] font-medium transition-opacity active:opacity-80"
          >
            Learn more about applying
          </a>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!canApply}
              onClick={() => {
                if (canApply) onUpdateMonetizationStage('application');
              }}
              className={`block w-full rounded-full py-3 text-center text-[15px] font-medium transition-opacity ${
                canApply
                  ? 'earn-partner-pill-primary cursor-pointer active:opacity-85'
                  : 'earn-partner-pill-disabled cursor-not-allowed'
              }`}
            >
              Apply now
            </button>
            <p className="earn-partner-muted text-center text-[13.5px]">
              {canApply
                ? "You're eligible to apply for the YouTube Partner Program"
                : 'Complete 2-step verification to apply'}
            </p>
          </div>
        </section>

        {/* Future milestone carousel */}
        <section className="earn-partner-divider space-y-3 border-t pt-6">
          <div>
            <div className="earn-partner-muted flex items-center gap-1.5 text-[13.5px]">
              <span>Future milestone</span>
              <Lock className="h-[14px] w-[14px]" strokeWidth={1.9} />
            </div>
            <h2 className="mt-1 text-[20px] font-bold leading-tight tracking-[-0.015em]">
              Continue to grow
            </h2>
            <p className="earn-partner-muted mt-1.5 text-[14.5px] leading-[1.4]">
              Unlock even more ways to earn — including the option to show ads on videos
            </p>
          </div>

          <div
            onScroll={(e) => handleCarouselScroll(e, futureMilestoneCards.length, setFutureMilestoneIdx)}
            className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto no-scrollbar px-4 pt-1 pb-1"
          >
            {futureMilestoneCards.map((card) => (
              <div
                key={card.title}
                className="earn-partner-card w-[63%] min-w-[218px] max-w-[250px] shrink-0 snap-start rounded-[14px] px-5 py-6 text-center"
              >
                <div className="mb-4">{card.art}</div>
                <div className="text-[18.5px] font-bold leading-snug">{card.title}</div>
                <p className="earn-partner-muted mt-2 text-[14px] leading-[1.38]">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 pt-0.5" aria-hidden="true">
            {futureMilestoneCards.map((card, idx) => (
              <span
                key={card.title}
                className={`earn-partner-dot h-[7px] w-[7px] rounded-full transition-colors ${
                  idx === futureMilestoneIdx ? 'is-active' : ''
                }`}
              />
            ))}
          </div>
        </section>

        {/* Eligibility — Milestone 2 */}
        <section className="space-y-5 pt-1">
          <h3 className="text-[20px] font-bold leading-tight tracking-[-0.015em]">
            Eligibility
          </h3>

          {renderInfoCard()}

          <div className="space-y-5">
            {!channel.subscribersUnavailable &&
              renderMetricRow(
                `${formatStudioNumber(channel.subscribers, layout.numberSystem)} subscribers`,
                fullSubsGoal.toLocaleString('en-US'),
                channel.subscribers,
                fullSubsGoal
              )}

            <div className="earn-partner-muted py-0.5 text-center text-[13.5px]">
              and one of the following
            </div>

            {renderMetricRow(
              `${formatStudioNumber(watchHoursVal, layout.numberSystem)} qualified watch hours`,
              fullWatchGoal.toLocaleString('en-US'),
              watchHoursVal,
              fullWatchGoal,
              'last 365 days'
            )}

            {renderMetricRow(
              `${formatStudioNumber(shortsViewsVal, layout.numberSystem)} qualified Shorts views`,
              '10M',
              shortsViewsVal,
              fullShortsGoal,
              'last 90 days'
            )}
          </div>
        </section>

        {/* Creator resources & tools */}
        <section className="earn-partner-divider space-y-2 border-t pt-6">
          <h3 className="mb-3 text-[20px] font-bold leading-tight tracking-[-0.015em]">
            Creator resources &amp; tools
          </h3>
          <div>
            {[
              {
                label: 'YouTube Creator Support',
                icon: MessageCircle,
                href: 'https://support.google.com/youtube/answer/6249136?hl=en',
              },
              {
                label: 'Copyright Match Tool',
                icon: Copyright,
                href: 'https://support.google.com/youtube/answer/7648743?hl=en',
              },
              {
                label: 'Video end screens',
                icon: LayoutTemplate,
                href: 'https://support.google.com/youtube/answer/6388789?hl=en',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="earn-partner-row -mx-2 flex items-center justify-between rounded-xl px-2 py-3.5 text-[15.5px] transition-colors"
                >
                  <span className="flex items-center gap-4">
                    <Icon className="h-[21px] w-[21px] shrink-0" strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight className="h-[20px] w-[20px] shrink-0" strokeWidth={1.9} />
                </a>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
