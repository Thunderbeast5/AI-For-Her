import { useState, useEffect, useMemo } from 'react';
import { db } from '../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../hooks/useAuth';
import EntrepreneurSidebar from '../components/EntrepreneurSidebar';
import MentorSidebar from '../components/MentorSidebar';
import InvestorSidebar from '../components/InvestorSidebar';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  UsersIcon,
  ClockIcon,
  SparklesIcon,
  CheckCircleIcon
} from '@heroicons/react/24/outline';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

const Analytics = () => {
  const { userRole, currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalActivities: 0,
    growthRate: 0,
    connections: 0,
    timeInvested: 0,
  });
  const [breakdown, setBreakdown] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);

  const sidebar = useMemo(() => {
    if (userRole === 'mentor') return <MentorSidebar />;
    if (userRole === 'investor') return <InvestorSidebar />;
    return <EntrepreneurSidebar />;
  }, [userRole]);

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!currentUser?.uid) {
        setLoading(false);
        return;
      }

      try {
        let activities = 0;
        let connections = 0;
        let activityList = [];
        let breakdownItems = [];

        if (userRole === 'entrepreneur') {
          const connectionsQuery = query(
            collection(db, 'connections'),
            where('entrepreneurId', '==', currentUser.uid)
          );
          const chatsQuery = query(
            collection(db, 'chats'),
            where('userId', '==', currentUser.uid)
          );
          const startupsQuery = query(
            collection(db, 'startups'),
            where('userId', '==', currentUser.uid)
          );

          const [connectionsSnapshot, chatsSnapshot, startupsSnapshot] =
            await Promise.all([
              getDocs(connectionsQuery),
              getDocs(chatsQuery),
              getDocs(startupsQuery),
            ]);

          connections = connectionsSnapshot.size;
          activities =
            connectionsSnapshot.size +
            chatsSnapshot.size +
            startupsSnapshot.size;

          breakdownItems = [
            {
              label: 'Mentor Connections',
              value: connectionsSnapshot.size,
              target: 5,
            },
            {
              label: 'Saharohi AI Sessions',
              value: chatsSnapshot.size,
              target: 10,
            },
            {
              label: 'Registered Ventures',
              value: startupsSnapshot.size,
              target: 3,
            },
          ];

          activityList = [
            {
              action: `Connected with ${connections} mentor${connections === 1 ? '' : 's'}`,
              time: 'This month',
            },
            {
              action: `${chatsSnapshot.size} Saharohi AI advisory session${chatsSnapshot.size === 1 ? '' : 's'}`,
              time: 'This month',
            },
            {
              action: `${startupsSnapshot.size} venture profile${startupsSnapshot.size === 1 ? '' : 's'} created`,
              time: 'Portfolio',
            },
          ];
        } else if (userRole === 'mentor') {
          const menteesQuery = query(
            collection(db, 'connections'),
            where('mentorId', '==', currentUser.uid)
          );
          const groupsQuery = query(
            collection(db, 'mentorGroups'),
            where('mentorId', '==', currentUser.uid)
          );
          const sessionsQuery = query(
            collection(db, 'groupSessions'),
            where('mentorId', '==', currentUser.uid)
          );

          const [menteesSnapshot, groupsSnapshot, sessionsSnapshot] =
            await Promise.all([
              getDocs(menteesQuery),
              getDocs(groupsQuery),
              getDocs(sessionsQuery),
            ]);

          connections = menteesSnapshot.size;
          activities =
            menteesSnapshot.size +
            groupsSnapshot.size +
            sessionsSnapshot.size;

          breakdownItems = [
            {
              label: 'Active Mentees',
              value: menteesSnapshot.size,
              target: 10,
            },
            {
              label: 'Community Groups',
              value: groupsSnapshot.size,
              target: 5,
            },
            {
              label: 'Group Sessions Hosted',
              value: sessionsSnapshot.size,
              target: 8,
            },
          ];

          activityList = [
            {
              action: `Mentoring ${connections} entrepreneur${connections === 1 ? '' : 's'}`,
              time: 'Active',
            },
            {
              action: `Leading ${groupsSnapshot.size} community circle${groupsSnapshot.size === 1 ? '' : 's'}`,
              time: 'Active',
            },
            {
              action: `${sessionsSnapshot.size} group session${sessionsSnapshot.size === 1 ? '' : 's'} scheduled`,
              time: 'This month',
            },
          ];
        } else if (userRole === 'investor') {
          const investmentsQuery = query(
            collection(db, 'investments'),
            where('investorId', '==', currentUser.uid)
          );
          const startupsQuery = query(collection(db, 'startups'));

          const [investmentsSnapshot, startupsSnapshot] = await Promise.all([
            getDocs(investmentsQuery),
            getDocs(startupsQuery),
          ]);

          connections = investmentsSnapshot.size;
          activities = investmentsSnapshot.size + startupsSnapshot.size;

          breakdownItems = [
            {
              label: 'Active Investments',
              value: investmentsSnapshot.size,
              target: 10,
            },
            {
              label: 'Ventures Evaluated',
              value: startupsSnapshot.size,
              target: 20,
            },
          ];

          activityList = [
            {
              action: `${connections} active portfolio investment${connections === 1 ? '' : 's'}`,
              time: 'Portfolio',
            },
            {
              action: `Reviewed ${startupsSnapshot.size} startup profile${startupsSnapshot.size === 1 ? '' : 's'}`,
              time: 'This month',
            },
          ];
        }

        setStats({
          totalActivities: activities,
          growthRate: activities > 0 ? Math.min(89, activities * 10) : 0,
          connections,
          timeInvested: activities * 2,
        });

        setBreakdown(breakdownItems);
        setRecentActivity(activityList);
      } catch (error) {
        console.error('Error fetching analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [currentUser, userRole]);

  const roleSubtitle =
    userRole === 'mentor'
      ? 'Mentorship reach, cohort engagement, and advisory hours'
      : userRole === 'investor'
      ? 'Portfolio activity, deal flow evaluation, and capital deployment'
      : 'Venture milestones, mentor engagement, and AI planning activity';

  if (loading) {
    return (
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-8 pb-20">
          {/* Header Skeleton */}
          <div className="pt-2 space-y-2">
            <Skeleton className="h-9 w-56 rounded-xl bg-stone-200/70" />
            <Skeleton className="h-4 w-80 rounded-lg bg-stone-200/60" />
          </div>

          {/* Metrics Strip Skeleton */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="p-5 rounded-2xl border border-[#8d4624]/20 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-3 w-24 rounded-md bg-stone-200/60" />
                  <Skeleton className="w-9 h-9 rounded-xl bg-stone-200/70" />
                </div>
                <Skeleton className="h-8 w-16 rounded-lg bg-stone-200/70" />
              </div>
            ))}
          </div>

          {/* Breakdown & Activity Skeleton */}
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="p-6 rounded-2xl border border-[#8d4624]/20 space-y-4"
              >
                <Skeleton className="h-5 w-40 rounded-md bg-stone-200/70" />
                <div className="space-y-3 pt-2">
                  <Skeleton className="h-12 w-full rounded-xl bg-stone-200/50" />
                  <Skeleton className="h-12 w-full rounded-xl bg-stone-200/50" />
                  <Skeleton className="h-12 w-full rounded-xl bg-stone-200/50" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebar={sidebar}>
      <div className="space-y-8 pb-20">
        {/* Header */}
        {/* <div className="pt-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            Performance <span className="text-[#8d4624]">Analytics</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-stone-500">
            {roleSubtitle}
          </p>
        </div> */}

        {/* Key Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Total Activities
              </span>
              <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <ChartBarIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-black text-stone-900">
                {stats.totalActivities}
              </p>
              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                +12%
              </Badge>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Growth Index
              </span>
              <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <ArrowTrendingUpIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-black text-stone-900">
                {stats.growthRate}%
              </p>
              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                +8%
              </Badge>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Connections
              </span>
              <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <UsersIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-black text-stone-900">
                {stats.connections}
              </p>
              <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/25 text-[10px] font-semibold">
                Active
              </Badge>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">
                Time Invested
              </span>
              <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <ClockIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-2xl sm:text-3xl font-black text-stone-900">
                {stats.timeInvested}h
              </p>
              <Badge
                variant="outline"
                className="border-[#8d4624]/25 text-stone-500 text-[10px] font-medium"
              >
                This Month
              </Badge>
            </div>
          </div>
        </div>

        {/* Engagement Breakdown & Recent Activity */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Engagement Breakdown */}
          <div className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-5">
            <div className="flex items-center justify-between border-b border-[#8d4624]/15 pb-3">
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  Engagement Breakdown
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Activity distribution across workspace modules
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                <SparklesIcon className="w-4 h-4" />
              </div>
            </div>

            {breakdown.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-xs text-stone-500">
                  No engagement metrics recorded yet.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {breakdown.map((item, idx) => {
                  const pct = Math.min(
                    100,
                    Math.round((item.value / Math.max(item.target, 1)) * 100)
                  );
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-xl border border-[#8d4624]/15 bg-white/40 space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-stone-800">
                          {item.label}
                        </span>
                        <span className="font-bold text-[#8d4624]">
                          {item.value}
                        </span>
                      </div>
                      <Progress value={pct} className="h-1.5 bg-stone-100" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-5">
            <div className="flex items-center justify-between border-b border-[#8d4624]/15 pb-3">
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  Activity Summary
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Latest milestones across your workspace
                </p>
              </div>
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                <ClockIcon className="w-4 h-4" />
              </div>
            </div>

            {recentActivity.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-xs text-stone-500">
                  No recent activity recorded.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentActivity.map((activity, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-3 p-4 rounded-xl border border-[#8d4624]/15 bg-white/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                        <CheckCircleIcon className="w-4 h-4" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-stone-800 truncate">
                        {activity.action}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-[#8d4624]/25 text-stone-500 text-[10px] font-medium shrink-0"
                    >
                      {activity.time}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Analytics;