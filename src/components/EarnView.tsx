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
  const [activeWaySheet, setActiveWaySheet] = useState<{
    key?: keyof ChannelProfile['earnings']['activeWays'];
    title: string;
    desc: string;
    active: boolean;
  } | null>(null);


  // Full-screen YouTube-style Partner Program application progress page.
  if (
    channel.mode === 'monetized' &&
    (channel.monetizationApplicationStage === 'application' ||
      channel.monetizationApplicationStage === 'review')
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

        {/* Payment status and next-payment progress */}
        <div className="space-y-6">
          <div className="rounded-[26px] bg-[#242424] px-5 py-5 space-y-3.5">
            <div className="text-[18px] font-bold leading-snug text-[#ffffff]">
              A payment is headed your way!
            </div>
            <div className="text-[15px] text-[#aaaaaa]">
              Expect a payment {earnings.nextPayoutDate}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 pt-1">
              <span className="text-[36px] font-bold leading-none tracking-tight tabular-nums text-[#ffffff]">
                {formatCurrency(earnings.balanceAmount, earnings.currency)}
              </span>
              <span className="text-[15px] text-[#aaaaaa]">minus taxes</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="text-[16px] leading-snug text-[#aaaaaa]">
              Progress towards your next payment
            </div>
            <div className="text-[36px] font-bold leading-none tracking-tight tabular-nums text-[#ffffff]">
              {formatCurrency(monthAmount, earnings.currency)}
            </div>
            <div className="mt-3 h-[9px] w-full overflow-hidden rounded-full bg-[#2f2f2f]">
              <div
                className="h-full rounded-full bg-[#2ec4b6] transition-all duration-300"
                style={{ width: `${barPct}%` }}
              />
            </div>
            <div className="text-[15px] text-[#aaaaaa] tabular-nums">
              Payment minimum: {formatCurrency(threshold, earnings.currency)}
            </div>
            {showEarningsInfo && (
              <div className="rounded-xl bg-[#242424] px-3 py-2 text-[12px] leading-snug text-[#cccccc]">
                Finalized earnings are transferred to AdSense for YouTube
                between the 7th and 12th of each month. Next payout:{' '}
                {earnings.nextPayoutDate}.
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowEarningsInfo((v) => !v)}
              aria-label="Earnings information"
              className="inline-flex items-center gap-1.5 text-[12px] text-[#aaaaaa] hover:text-white transition-colors"
            >
              <Info className="h-3.5 w-3.5" />
              Earnings information
            </button>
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

  // NON-MONETIZED MODE — YouTube Partner onboarding layout.
  const { eligibility } = channel;
  const uploads = eligibility.videosUploadedLast90Days ?? Math.min(channel.videos.length, 3);
  const firstSubsGoal = eligibility.milestone1SubsGoal || 500;
  const firstWatchGoal = 3000;
  const firstShortsGoal = 3000000;
  const fullSubsGoal = eligibility.milestone2SubsGoal || 1000;
  const fullWatchGoal = 4000;
  const fullShortsGoal = 10000000;
  const watchPct = Math.min(100, (eligibility.watchHoursQualified / firstWatchGoal) * 100);
  const shortsPct = Math.min(100, (eligibility.shortsViewsQualified / firstShortsGoal) * 100);
  const fullWatchPct = Math.min(100, (eligibility.watchHoursQualified / fullWatchGoal) * 100);
  const fullShortsPct = Math.min(100, (eligibility.shortsViewsQualified / fullShortsGoal) * 100);

  const progress = (value: number, goal: number) => (
    <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#2f2f2f]">
      <div className="h-full rounded-full bg-[#065fd4]" style={{ width: `${Math.max(value > 0 ? 1.5 : 0, Math.min(100, value / goal * 100))}%` }} />
    </div>
  );

  const eligibilityNotice = (
    <div className="flex items-start gap-2 rounded-xl bg-[#181818] px-3 py-3">
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#aaaaaa]" />
      <div className="text-[12px]">
        <div className="font-medium text-[#f1f1f1]">Showing data as of: {eligibility.dataAsOf}</div>
        <a href="https://support.google.com/youtube/answer/72851?hl=en" target="_blank" rel="noreferrer" className="mt-0.5 inline-block text-[#3ea6ff] underline">Learn more about YPP eligibility</a>
      </div>
    </div>
  );

  const metric = (label: string, value: number, goal: number, suffix: string, period: string, pct: number) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-[12.5px] tabular-nums">
        <span className="font-medium text-[#f1f1f1]">{label}</span>
        <span className="shrink-0 text-[#aaaaaa]">{formatStudioNumber(value, layout.numberSystem)} / {goal.toLocaleString()}{suffix}</span>
      </div>
      {progress(value, goal)}
      <div className="text-[11px] text-[#aaaaaa]">{period}</div>
    </div>
  );

  return (
    <div data-theme-surface="earn" className="-mx-3 -mt-2.5 min-h-screen bg-[#0f0f0f] px-3 pb-8 pt-3 text-[#f1f1f1]">
      <div className="space-y-5">
        <div className="pt-1">
          <h1 className="text-[21px] font-bold leading-tight tracking-tight">Become a YouTube Partner</h1>
        </div>

        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] text-[#aaaaaa]"><span>Next milestone</span><Lock className="h-3 w-3" /></div>
          <h2 className="text-[14px] font-bold">Start your earning journey</h2>
          <p className="text-[11.5px] leading-snug text-[#aaaaaa]">Earn income while connecting with your fans and gain access to support forums and creator tools</p>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            <div className="min-w-[145px] flex-1 rounded-xl border border-white/[0.08] p-3 text-center shadow-sm">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#173522] text-[#4ade80]"><Sparkles className="h-7 w-7" /></div>
              <div className="text-[13px] font-bold">Memberships</div>
              <p className="mt-1 text-[10.5px] leading-snug text-[#aaaaaa]">Create a fan club of members paying monthly for access to exclusive perks</p>
            </div>
            <div className="min-w-[145px] flex-1 rounded-xl border border-white/[0.08] p-3 text-center shadow-sm">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#2b2040] text-[#c4a5ff]"><HeartHandshake className="h-7 w-7" /></div>
              <div className="text-[13px] font-bold">Supers</div>
              <p className="mt-1 text-[10.5px] leading-snug text-[#aaaaaa]">Engage with fans who show support through one-time, interactive purchases</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-[14px] font-bold">Eligibility</h3>
          {eligibilityNotice}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12.5px]"><span className="font-medium">{uploads} video uploads</span><span className="text-[#aaaaaa]">3</span></div>
            {progress(uploads, 3)}
            <div className="text-[11px] text-[#aaaaaa]">last 90 days</div>
          </div>
          {channel.subscribersUnavailable ? (
            <div className="text-[11px] text-[#aaaaaa]">Subscriber count unavailable — refresh channel data to check this requirement.</div>
          ) : metric("Subscribers", channel.subscribers, firstSubsGoal, "", "channel total", 0)}
          <div className="py-0.5 text-center text-[11px] text-[#aaaaaa]">and one of the following</div>
          {metric("Qualified watch hours", eligibility.watchHoursQualified, firstWatchGoal, "", "last 365 days", watchPct)}
          {metric("Qualified Shorts views", eligibility.shortsViewsQualified, firstShortsGoal, "", "last 90 days", shortsPct)}
          <div className="space-y-2 border-t border-white/[0.08] pt-3">
            <div className="flex items-center gap-2 text-[12.5px] font-semibold"><Lock className="h-4 w-4 text-[#aaaaaa]" />2-Step Verification</div>
            <a href="https://support.google.com/accounts/answer/185839?hl=en" target="_blank" rel="noreferrer" className="block w-full rounded-full bg-[#2a2a2a] py-2.5 text-center text-[12px] font-semibold text-[#f1f1f1]">Set up 2-Step Verification</a>
            <div className="text-center text-[10.5px] text-[#aaaaaa]">Complete 2-step verification in your Google Account to apply</div>
          </div>
        </section>

        <section className="space-y-2.5 border-t border-white/[0.08] pt-4">
          <div className="flex items-center gap-1.5 text-[11px] text-[#aaaaaa]"><span>Future milestone</span><Lock className="h-3 w-3" /></div>
          <h2 className="text-[14px] font-bold">Continue to grow</h2>
          <p className="text-[11.5px] leading-snug text-[#aaaaaa]">Unlock even more ways to earn — including the option to show ads on videos</p>
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            <div className="min-w-[145px] flex-1 rounded-xl border border-white/[0.08] p-3 text-center shadow-sm">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#3a261b] text-[#fb923c]"><PlaySquare className="h-7 w-7" /></div>
              <div className="text-[13px] font-bold">Watch Page Ads</div>
              <p className="mt-1 text-[10.5px] leading-snug text-[#aaaaaa]">Earn from ads and YouTube Premium on the Watch Page</p>
            </div>
            <div className="min-w-[145px] flex-1 rounded-xl border border-white/[0.08] p-3 text-center shadow-sm">
              <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#3b3217] text-[#facc15]"><Tv className="h-7 w-7" /></div>
              <div className="text-[13px] font-bold">Shorts Feed Ads</div>
              <p className="mt-1 text-[10.5px] leading-snug text-[#aaaaaa]">Earn from ads and YouTube Premium in the Shorts Feed</p>
            </div>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-[14px] font-bold">Eligibility</h3>
          {eligibilityNotice}
          {!channel.subscribersUnavailable && metric("Subscribers", channel.subscribers, fullSubsGoal, "", "channel total", 0)}
          {metric("Qualified watch hours", eligibility.watchHoursQualified, fullWatchGoal, "", "last 365 days", fullWatchPct)}
          {metric("Qualified Shorts views", eligibility.shortsViewsQualified, fullShortsGoal, "", "last 90 days", fullShortsPct)}
        </section>

        <section className="space-y-1 border-t border-white/[0.08] pt-3">
          <h3 className="mb-2 text-[14px] font-bold">Creator resources &amp; tools</h3>
          {[
            { label: "YouTube Creator Support", icon: MessageCircle, href: "https://support.google.com/youtube/answer/6249136?hl=en" },
            { label: "Copyright Match Tool", icon: Copyright, href: "https://support.google.com/youtube/answer/7648743?hl=en" },
            { label: "Video end screens", icon: LayoutTemplate, href: "https://support.google.com/youtube/answer/6388789?hl=en" },
          ].map(item => {
            const Icon = item.icon;
            return <a key={item.label} href={item.href} target="_blank" rel="noreferrer" className="flex items-center justify-between border-b border-white/[0.08] py-3 text-[12.5px] hover:bg-white/[0.04]"><span className="flex items-center gap-3"><Icon className="h-4 w-4 text-[#aaaaaa]" />{item.label}</span><ChevronRight className="h-4 w-4 text-[#aaaaaa]" /></a>;
          })}
        </section>
      </div>
    </div>
  );
};
