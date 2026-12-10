import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import GroupChatInterface from '../../components/GroupChatInterface';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import DashboardLayout from '../../components/DashboardLayout';
import MentorSidebar from '../../components/MentorSidebar';
import {
  UserGroupIcon,
  VideoCameraIcon,
  CalendarIcon,
  ClockIcon,
  EnvelopeIcon,
  CurrencyDollarIcon,
  UsersIcon,
  ArrowUpRightIcon,
  TagIcon,
  SparklesIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

const MentorDashboard = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connectedMentees, setConnectedMentees] = useState([]);
  const [pendingRequests, setPendingRequests] = useState(0);
  const [myFreeGroups, setMyFreeGroups] = useState([]);
  const [myGroupSessions, setMyGroupSessions] = useState([]);
  const [selectedGroupChat, setSelectedGroupChat] = useState(null);
  const [showAllFreeGroups, setShowAllFreeGroups] = useState(false);
  const [showAllGroupSessions, setShowAllGroupSessions] = useState(false);

  useEffect(() => {
    if (!currentUser?.uid) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setUserData(currentUser);

        const connectionsQuery = query(
          collection(db, 'connections'),
          where('mentorId', '==', currentUser.uid)
        );
        const groupsQuery = query(
          collection(db, 'mentorGroups'),
          where('mentorId', '==', currentUser.uid)
        );
        const groupSessionsQuery = query(
          collection(db, 'groupSessions'),
          where('mentorId', '==', currentUser.uid)
        );

        const [connectionsSnapshot, groupsSnapshot, groupSessionsSnapshot] = await Promise.all([
          getDocs(connectionsQuery),
          getDocs(groupsQuery),
          getDocs(groupSessionsQuery),
        ]);

        const connectionsData = connectionsSnapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        const pending = connectionsData.filter(
          (conn) =>
            conn.status === 'pending' &&
            conn.paymentStatus === 'pending' &&
            conn.mentorType === 'personal'
        ).length;
        setPendingRequests(pending);

        const menteesData = connectionsData.map((conn) => {
          const createdAt = conn.createdAt;
          let since = '-';
          if (createdAt?.toDate) {
            since = createdAt.toDate().toLocaleDateString();
          } else if (createdAt) {
            const t = new Date(createdAt).getTime();
            since = Number.isNaN(t) ? '-' : new Date(t).toLocaleDateString();
          }

          return {
            id: conn.id,
            name: conn.entrepreneurName || conn.menteeName || 'Mentee',
            email: conn.entrepreneurEmail || conn.menteeEmail || '',
            status: conn.status || 'pending',
            since,
          };
        });
        setConnectedMentees(menteesData);

        setMyFreeGroups(
          groupsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
        );
        setMyGroupSessions(
          groupSessionsSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
        );
      } catch (error) {
        console.error('Error fetching mentor dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentUser]);

  const getDisplayName = () => {
    if (userData?.firstName) return userData.firstName;
    if (currentUser?.displayName) return currentUser.displayName.split(' ')[0];
    return currentUser?.email?.split('@')[0] || 'Mentor';
  };

  const sidebar = useMemo(() => <MentorSidebar />, []);

  const quickActions = [
    {
      title: 'Pending Requests',
      description: 'Review incoming mentorship requests',
      icon: EnvelopeIcon,
      count: pendingRequests,
      action: () => navigate('/mentor/requests'),
      badge: pendingRequests > 0 ? 'New' : null,
    },
    {
      title: 'My Mentees',
      description: 'View and manage active mentees',
      icon: UserGroupIcon,
      count: connectedMentees.length,
      action: () => navigate('/mentor/mentees'),
    },
    {
      title: 'Free Groups',
      description: 'Community circles and peer channels',
      icon: UsersIcon,
      count: myFreeGroups.length,
      action: () => navigate('/mentor/my-groups'),
    },
    {
      title: 'Paid Sessions',
      description: 'Scheduled group advisory cohorts',
      icon: VideoCameraIcon,
      count: myGroupSessions.length,
      action: () => navigate('/mentor/group-sessions'),
    },
  ];

  const totalRevenue = useMemo(
    () =>
      myGroupSessions.reduce(
        (sum, session) => sum + Number(session.totalRevenue || 0),
        0
      ),
    [myGroupSessions]
  );

  if (loading) {
    return (
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-10 pb-16">
          {/* Welcome Header Skeleton */}
          <div className="pt-2 space-y-2">
            <Skeleton className="h-10 w-64 sm:w-96 rounded-xl bg-stone-200/60" />
            <Skeleton className="h-4 w-72 sm:w-80 rounded-lg bg-stone-200/60" />
          </div>

          {/* Quick Actions Skeleton */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="p-6 rounded-2xl bg-white/70 border border-stone-200/70 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="w-12 h-12 rounded-xl bg-stone-200/70" />
                  <Skeleton className="w-8 h-8 rounded-full bg-stone-200/60" />
                </div>
                <Skeleton className="h-5 w-32 rounded-md bg-stone-200/70" />
                <Skeleton className="h-3 w-44 rounded-md bg-stone-200/60" />
              </div>
            ))}
          </div>

          {/* Metrics Strip Skeleton */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="p-5 rounded-2xl bg-white/60 border border-stone-200/60 space-y-2"
              >
                <Skeleton className="h-3 w-28 rounded-md bg-stone-200/60" />
                <Skeleton className="h-8 w-16 rounded-lg bg-stone-200/70" />
              </div>
            ))}
          </div>

          {/* Mentees Section Skeleton */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-6 w-36 rounded-lg bg-stone-200/70" />
                <Skeleton className="h-3 w-56 rounded-md bg-stone-200/60" />
              </div>
              <Skeleton className="h-9 w-24 rounded-xl bg-stone-200/70" />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="p-5 rounded-2xl bg-white/70 border border-stone-200/80 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3.5">
                    <Skeleton className="w-11 h-11 rounded-full bg-stone-200/70" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-32 rounded-md bg-stone-200/70" />
                      <Skeleton className="h-3 w-24 rounded-md bg-stone-200/60" />
                    </div>
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full bg-stone-200/60" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const hasAnyActivity =
    connectedMentees.length > 0 ||
    myFreeGroups.length > 0 ||
    myGroupSessions.length > 0;

  return (
    <DashboardLayout sidebar={sidebar}>
      <div className="space-y-10 pb-16">
        {/* Clean Welcome Header */}
        <div className="pt-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
            Welcome, <span className="text-[#8d4624]">{getDisplayName()}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Empowering the next generation of women entrepreneurs
          </p>
        </div>

        {/* Mentoring Hub Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {quickActions.map((action, index) => (
            <div
              key={index}
              onClick={action.action}
              className="group relative p-6 rounded-2xl bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl border border-stone-200/70 dark:border-stone-800/80 hover:border-[#8d4624]/40 shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center transition-transform duration-300 group-hover:scale-110">
                  <action.icon className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-2">
                  {action.badge && (
                    <Badge className="bg-[#8d4624] text-white border-none text-[10px] font-semibold px-2 py-0.5">
                      {action.badge}
                    </Badge>
                  )}
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-stone-100 text-stone-400 group-hover:bg-[#8d4624] group-hover:text-white transition-colors duration-200">
                    <ArrowUpRightIcon className="w-4 h-4" />
                  </div>
                </div>
              </div>
              <div className="flex items-baseline justify-between gap-2 mb-1">
                <h3 className="text-base font-bold text-stone-900">{action.title}</h3>
                <span className="text-xl font-black text-[#8d4624]">{action.count}</span>
              </div>
              <p className="text-xs text-stone-500 leading-relaxed">{action.description}</p>
            </div>
          ))}
        </div>

        {/* Floating Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
              Connected Mentees
            </span>
            <div className="text-3xl font-black text-stone-900 mt-2">
              {connectedMentees.length}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
              Pending Requests
            </span>
            <div className="text-3xl font-black text-stone-900 mt-2">
              {pendingRequests}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
              Active Cohorts
            </span>
            <div className="text-3xl font-black text-stone-900 mt-2">
              {myFreeGroups.length + myGroupSessions.length}
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs">
            <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
              Session Revenue
            </span>
            <div className="text-3xl font-black text-[#8d4624] mt-2">
              ₹{totalRevenue.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Empty State Onboarding Guide */}
        {!hasAnyActivity && (
          <div className="p-8 rounded-3xl border border-dashed border-[#8d4624]/30 bg-white/40 backdrop-blur-sm space-y-6">
            <div className="text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                <SparklesIcon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-stone-900">
                Start Your Mentoring Journey
              </h3>
              <p className="text-xs sm:text-sm text-stone-500 mt-1 leading-relaxed">
                Set up your advisory channels and start guiding early-stage founders on the platform.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                  <UserGroupIcon className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-stone-900">Accept Mentees</h4>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Review connection requests and initiate 1-on-1 advisory relationships.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                  <ChatBubbleLeftRightIcon className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-stone-900">Create Free Groups</h4>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Build sector-focused peer communities for open discussion and feedback.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-2">
                <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                  <CurrencyDollarIcon className="w-5 h-5" />
                </div>
                <h4 className="text-sm font-bold text-stone-900">Host Paid Sessions</h4>
                <p className="text-xs text-stone-500 leading-relaxed">
                  Organize structured group mentoring cohorts and monetize your domain expertise.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Recent Mentees */}
        {connectedMentees.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                  Recent Mentees
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Entrepreneurs currently connected with your profile
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/mentor/mentees')}
                className="text-xs text-[#8d4624] hover:bg-[#f5e9dd] font-semibold rounded-xl"
              >
                View All
              </Button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              {connectedMentees.slice(0, 4).map((mentee) => (
                <div
                  key={mentee.id}
                  className="p-5 rounded-2xl bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl border border-stone-200/80 hover:border-[#8d4624]/40 shadow-xs transition-all flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 flex items-center justify-center font-bold text-sm shrink-0">
                      {mentee.name?.charAt(0)?.toUpperCase() || 'M'}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-stone-900 truncate">
                        {mentee.name}
                      </h4>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Connected: {mentee.since}
                      </p>
                    </div>
                  </div>
                  <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold capitalize shrink-0">
                    {mentee.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* My Free Groups & Paid Group Sessions */}
        {(myFreeGroups.length > 0 || myGroupSessions.length > 0) && (
          <div className="grid md:grid-cols-2 gap-6">
            {/* My Free Groups */}
            {myFreeGroups.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                      My Free Groups
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Open community discussion circles
                    </p>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate('/mentor/create-group')}
                    className="bg-[#8d4624] hover:bg-[#72371c] text-white shadow-xs rounded-xl px-4 text-xs font-medium"
                  >
                    Create New +
                  </Button>
                </div>

                <div className="space-y-4">
                  {(showAllFreeGroups ? myFreeGroups : myFreeGroups.slice(0, 1)).map(
                    (group) => (
                      <div
                        key={group.id}
                        className="p-6 rounded-2xl bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl border border-stone-200/80 hover:border-[#8d4624]/40 shadow-xs hover:shadow-xl transition-all duration-300 space-y-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="text-lg font-bold text-stone-900 truncate">
                              {group.groupName}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 mt-1.5">
                              <Badge
                                variant="secondary"
                                className="bg-[#f5e9dd] text-[#8d4624] text-[11px] font-semibold px-2 py-0.5 rounded-md"
                              >
                                <TagIcon className="w-3 h-3 mr-1" />
                                {group.sector || 'General'}
                              </Badge>
                              <Badge
                                variant="outline"
                                className={`text-[11px] font-semibold capitalize ${
                                  group.status === 'active'
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                    : 'border-stone-200 bg-stone-100 text-stone-600'
                                }`}
                              >
                                {group.status || 'Active'}
                              </Badge>
                            </div>
                          </div>

                          <Badge className="bg-[#8d4624] text-white border-none text-[10px] font-semibold shrink-0">
                            Admin
                          </Badge>
                        </div>

                        <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 leading-relaxed">
                          {group.description}
                        </p>

                        <div className="flex items-center gap-1.5 text-xs text-stone-500 pt-2 border-t border-stone-100">
                          <UserGroupIcon className="w-4 h-4 text-stone-400" />
                          <span>
                            {group.currentParticipants?.length || 0}/
                            {group.maxParticipants} Members
                          </span>
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <Button
                            size="sm"
                            onClick={() =>
                              setSelectedGroupChat({
                                groupId: group.id,
                                groupName: group.groupName,
                              })
                            }
                            className="flex-1 bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9"
                          >
                            Open Chat
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => navigate('/mentor/my-groups')}
                            className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs font-semibold h-9 px-4"
                          >
                            Manage
                          </Button>
                        </div>
                      </div>
                    )
                  )}

                  {myFreeGroups.length > 1 && (
                    <div className="flex justify-center pt-1">
                      <Button
                        variant="ghost"
                        onClick={() => setShowAllFreeGroups(!showAllFreeGroups)}
                        className="text-[#8d4624] hover:bg-[#f5e9dd] text-xs font-semibold rounded-full px-5"
                      >
                        {showAllFreeGroups
                          ? 'Show Less'
                          : `View All Groups (${myFreeGroups.length})`}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* My Group Mentoring Sessions (Paid) */}
            {myGroupSessions.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                      Group Mentoring Sessions
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Scheduled paid advisory cohorts
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate('/mentor/group-sessions')}
                    className="text-xs text-[#8d4624] hover:bg-[#f5e9dd] font-semibold rounded-xl"
                  >
                    Manage
                  </Button>
                </div>

                <div className="space-y-4">
                  {(showAllGroupSessions
                    ? myGroupSessions
                    : myGroupSessions.slice(0, 1)
                  ).map((session) => (
                    <div
                      key={session.id}
                      className="p-6 rounded-2xl bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl border border-stone-200/80 hover:border-[#8d4624]/40 shadow-xs hover:shadow-xl transition-all duration-300 space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-lg font-bold text-stone-900 truncate">
                            {session.groupName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            <Badge
                              variant="outline"
                              className={`text-[11px] font-semibold capitalize ${
                                session.status === 'active'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                  : 'border-stone-200 bg-stone-100 text-stone-600'
                              }`}
                            >
                              {session.status || 'Active'}
                            </Badge>
                            <Badge
                              variant="secondary"
                              className="bg-[#f5e9dd] text-[#8d4624] text-[11px] font-semibold"
                            >
                              ₹{session.price} / seat
                            </Badge>
                          </div>
                        </div>

                        <Badge className="bg-[#8d4624] text-white border-none text-[10px] font-semibold shrink-0">
                          Admin
                        </Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs text-stone-600 pt-2 border-t border-stone-100">
                        <div className="flex items-center gap-1.5">
                          <CalendarIcon className="w-4 h-4 text-[#8d4624] shrink-0" />
                          <span className="truncate">
                            {session.schedule?.day} at {session.schedule?.time}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ClockIcon className="w-4 h-4 text-stone-400 shrink-0" />
                          <span>{session.schedule?.duration} mins</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <UserGroupIcon className="w-4 h-4 text-stone-400 shrink-0" />
                          <span>
                            {session.currentParticipants?.length || 0}/
                            {session.maxParticipants} Enrolled
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 font-semibold text-[#8d4624]">
                          <CurrencyDollarIcon className="w-4 h-4 shrink-0" />
                          <span>
                            Revenue: ₹{(session.totalRevenue || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>

                      {session.meetingLink && (
                        <div className="pt-1">
                          <Button
                            asChild
                            size="sm"
                            className="w-full bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9 gap-1.5"
                          >
                            <a
                              href={session.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <VideoCameraIcon className="w-4 h-4" />
                              <span>Start Session</span>
                            </a>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}

                  {myGroupSessions.length > 1 && (
                    <div className="flex justify-center pt-1">
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setShowAllGroupSessions(!showAllGroupSessions)
                        }
                        className="text-[#8d4624] hover:bg-[#f5e9dd] text-xs font-semibold rounded-full px-5"
                      >
                        {showAllGroupSessions
                          ? 'Show Less'
                          : `View All Sessions (${myGroupSessions.length})`}
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Group Chat Modal */}
      {selectedGroupChat && (
        <div className="fixed inset-0 backdrop-blur-sm bg-stone-900/30 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl border border-[#8d4624]/20 shadow-2xl w-full max-w-4xl h-[80vh] flex flex-col overflow-hidden">
            <GroupChatInterface
              groupId={selectedGroupChat.groupId}
              groupName={selectedGroupChat.groupName}
              currentUser={{
                userId: currentUser?.uid || currentUser?.userId,
                name:
                  userData?.firstName ||
                  currentUser?.displayName ||
                  currentUser?.email?.split('@')[0] ||
                  'Mentor',
              }}
              onClose={() => setSelectedGroupChat(null)}
            />
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export default MentorDashboard;