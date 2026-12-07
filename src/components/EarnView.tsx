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
  const [notified, setNotified] = useState(false);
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
          ) : (
            <div className="mt-3 border-t border-[#e5e5e5] pt-4">
              <p className="text-[12px] leading-relaxed text-[#606060]">This is a demo status in this app. No real YouTube application or channel review is submitted.</p>
              <button type="button" onClick={() => onUpdateMonetizationStage('approved')} className="mt-4 w-full rounded-full bg-[#0f0f0f] py-3 text-[13px] font-semibold text-white">
                Complete demo review
              </button>
            </div>
          )}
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
              { label: 'YouTube Creator Support', icon: MessageCircle },
              { label: 'Copyright Match Tool', icon: Copyright },
              { label: 'Video end screens', icon: LayoutTemplate },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-left"
                >
                  <span className="flex items-center gap-3.5 text-[14px] text-[#f1f1f1]">
                    <Icon className="w-4 h-4 text-[#cccccc]" />
                    {item.label}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#888888]" />
                </div>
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

  // NON-MONETIZED MODE (Exact match to screen recording 1:11–1:15)
  const { eligibility } = channel;
  const subM1Pct = Math.min(
    100,
    (channel.subscribers / Math.max(1, eligibility.milestone1SubsGoal)) * 100
  );
  const subM2Pct = Math.min(
    100,
    (channel.subscribers / Math.max(1, eligibility.milestone2SubsGoal)) * 100
  );
  const watchPct = Math.min(
    100,
    (eligibility.watchHoursQualified /
      Math.max(1, eligibility.watchHoursGoal)) *
      100
  );
  const shortsPct = Math.min(
    100,
    (eligibility.shortsViewsQualified /
      Math.max(1, eligibility.shortsViewsGoal)) *
      100
  );

  return (
    <div data-theme-surface="earn" className="space-y-4 pb-6">
      <div className="pt-1">
        <h1 className="text-[24px] font-bold text-white leading-tight tracking-tight">
          Become a YouTube partner
        </h1>
      </div>

      {/* Milestone 1 */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-[12px] text-[#aaaaaa]">
          <span>Next milestone</span>
          <Lock className="w-3.5 h-3.5" />
        </div>
        <h2 className="text-[16.5px] font-bold text-white -mt-1">
          Start your earning journey
        </h2>
        <p className="text-[12.5px] text-[#aaaaaa] leading-snug">
          Earn income while connecting with your fans and gain access to support
          forums and creator tools
        </p>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="bg-[#1f1f1f] rounded-2xl p-3.5 border border-white/[0.05] text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 mx-auto flex items-center justify-center mb-2.5">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="text-[14px] font-bold text-white">Memberships</div>
            <p className="text-[11.5px] text-[#aaaaaa] mt-1 leading-snug">
              Create a fan club of members paying monthly for access to exclusive
              perks
            </p>
          </div>
          <div className="bg-[#1f1f1f] rounded-2xl p-3.5 border border-white/[0.05] text-center">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-400 mx-auto flex items-center justify-center mb-2.5">
              <HeartHandshake className="w-6 h-6" />
            </div>
            <div className="text-[14px] font-bold text-white">Supers</div>
            <p className="text-[11.5px] text-[#aaaaaa] mt-1 leading-snug">
              Engage with fans who show support through one-time, interactive
              purchases
            </p>
          </div>
        </div>
      </div>

      {/* Eligibility Block 1 */}
      <div className="space-y-2.5">
        <h3 className="text-[15.5px] font-bold text-white">Eligibility</h3>

        <div className="bg-[#1f1f1f] rounded-xl p-3 border border-white/[0.05] flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#f1f1f1] shrink-0 mt-0.5" />
          <div className="text-[12.5px]">
            <div className="text-[#f1f1f1] font-medium">
              Showing data as of: {eligibility.dataAsOf}
            </div>
            <div className="text-[#3ea6ff] text-[12px] mt-0.5">Learn more</div>
          </div>
        </div>

        <div className="pt-1">
          <div className="flex items-center justify-between text-[13px] tabular-nums mb-1.5">
            <span className="font-semibold text-white">
              {channel.subscribers.toLocaleString()} subscribers
            </span>
            <span className="text-[#aaaaaa]">
              {eligibility.milestone1SubsGoal.toLocaleString()}
            </span>
          </div>
          <div className="h-2 w-full bg-[#303030] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#3ea6ff] rounded-full transition-all"
              style={{ width: `${Math.max(3, subM1Pct)}%` }}
            />
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => setNotified((v) => !v)}
            className="w-full py-2.5 rounded-full bg-[#272727] hover:bg-[#333333] text-[13px] font-semibold text-white transition-colors"
          >
            {notified ? 'Notification enabled ✓' : 'Get notified'}
          </button>
          <div className="text-center text-[11.5px] text-[#aaaaaa]">
            Complete 2-Step Verification to apply
          </div>
        </div>
      </div>

      {/* Future Milestone */}
      <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
        <div className="flex items-center gap-1.5 text-[12px] text-[#aaaaaa]">
          <span>Future milestone</span>
          <Lock className="w-3.5 h-3.5" />
        </div>
        <h2 className="text-[16.5px] font-bold text-white -mt-1">
          Continue to grow
        </h2>
        <p className="text-[12.5px] text-[#aaaaaa] leading-snug">
          Unlock even more ways to earn, including the option to show ads on
          videos
        </p>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="bg-[#1f1f1f] rounded-2xl p-3.5 border border-white/[0.05] text-center">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-400 mx-auto flex items-center justify-center mb-2.5">
              <PlaySquare className="w-6 h-6" />
            </div>
            <div className="text-[14px] font-bold text-white">
              Watch page ads
            </div>
            <p className="text-[11.5px] text-[#aaaaaa] mt-1 leading-snug">
              Earn from ads and YouTube Premium on the watch page
            </p>
          </div>
          <div className="bg-[#1f1f1f] rounded-2xl p-3.5 border border-white/[0.05] text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 mx-auto flex items-center justify-center mb-2.5">
              <Tv className="w-6 h-6" />
            </div>
            <div className="text-[14px] font-bold text-white">
              Shorts Feed ads
            </div>
            <p className="text-[11.5px] text-[#aaaaaa] mt-1 leading-snug">
              Earn from ads and YouTube Premium in the Shorts Feed
            </p>
          </div>
        </div>
      </div>

      {/* Eligibility Block 2 */}
      <div className="space-y-3">
        <h3 className="text-[15.5px] font-bold text-white">Eligibility</h3>

        <div>
          <div className="flex items-center justify-between text-[13px] tabular-nums mb-1.5">
            <span className="font-semibold text-white">
              {channel.subscribers.toLocaleString()} subscribers
            </span>
            <span className="text-[#aaaaaa]">
              {eligibility.milestone2SubsGoal.toLocaleString()}
            </span>
          </div>
          <div className="h-2 w-full bg-[#303030] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#3ea6ff] rounded-full"
              style={{ width: `${Math.max(2, subM2Pct)}%` }}
            />
          </div>
        </div>

        <div className="text-center text-[12px] text-[#aaaaaa]">
          and one of the following
        </div>

        <div>
          <div className="flex items-center justify-between text-[13px] tabular-nums mb-1">
            <span className="font-semibold text-white">
              {eligibility.watchHoursQualified.toLocaleString()} qualified watch
              hours
            </span>
            <span className="text-[#aaaaaa]">
              {eligibility.watchHoursGoal.toLocaleString()}
            </span>
          </div>
          <div className="h-2 w-full bg-[#303030] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#3ea6ff] rounded-full"
              style={{ width: `${watchPct}%` }}
            />
          </div>
          <div className="text-[11.5px] text-[#aaaaaa] mt-1">last 365 days</div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[13px] tabular-nums mb-1">
            <span className="font-semibold text-white">
              {formatStudioNumber(
                eligibility.shortsViewsQualified,
                layout.numberSystem
              )}{' '}
              qualified Shorts views
            </span>
            <span className="text-[#aaaaaa]">
              {formatStudioNumber(
                eligibility.shortsViewsGoal,
                layout.numberSystem
              )}
            </span>
          </div>
          <div className="h-2 w-full bg-[#303030] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#3ea6ff] rounded-full"
              style={{ width: `${Math.max(1.5, shortsPct)}%` }}
            />
          </div>
          <div className="text-[11.5px] text-[#aaaaaa] mt-1">last 90 days</div>
        </div>
      </div>

      {/* Creator resources and tools */}
      <div className="pt-2 border-t border-white/[0.08] space-y-2">
        <h3 className="text-[15.5px] font-bold text-white">
          Creator resources and tools
        </h3>
        {[
          { label: 'YouTube Creator Support', icon: MessageCircle },
          { label: 'Copyright Match Tool', icon: Copyright },
          { label: 'Video end screens', icon: LayoutTemplate },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="w-full flex items-center justify-between py-2.5 text-left rounded-lg px-1.5 -mx-1.5"
            >
              <span className="flex items-center gap-3 text-[13.5px] text-[#f1f1f1]">
                <Icon className="w-4 h-4 text-[#cccccc]" />
                {item.label}
              </span>
              <ChevronRight className="w-4 h-4 text-[#aaaaaa]" />
            </div>
          );
        })}
      </div>
    </div>
  );
};
