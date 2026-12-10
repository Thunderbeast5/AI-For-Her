import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import DashboardLayout from '../../components/DashboardLayout';
import MentorSidebar from '../../components/MentorSidebar';
import UnifiedChat from '../../components/UnifiedChat';
import { db } from '../../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import {
  CalendarIcon,
  ClockIcon,
  UserIcon,
  VideoCameraIcon,
  UserGroupIcon,
  ChatBubbleLeftRightIcon,
  ArrowTopRightOnSquareIcon,
  EnvelopeIcon,
  TagIcon,
  LanguageIcon,
  CurrencyRupeeIcon
} from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogTitle
} from '@/components/ui/dialog';

const Schedule = () => {
  const { currentUser } = useAuth();
  const [connections, setConnections] = useState([]);
  const [groupSessions, setGroupSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSession, setSelectedSession] = useState(null);
  const [activeChat, setActiveChat] = useState(null);
  const [showAllOneOnOne, setShowAllOneOnOne] = useState(false);
  const [showAllGroups, setShowAllGroups] = useState(false);

  const formatDate = (timestamp, options = { day: '2-digit', month: 'short', year: 'numeric' }) => {
    if (!timestamp) return 'Recently';
    const date =
      typeof timestamp.toDate === 'function'
        ? timestamp.toDate()
        : new Date(timestamp);
    if (Number.isNaN(date.getTime())) return 'Recently';
    return date.toLocaleDateString('en-IN', options);
  };

  const fetchScheduleData = useCallback(async () => {
    if (!currentUser?.uid) {
      setLoading(false);
      return;
    }
    try {
      const connectionsQuery = query(
        collection(db, 'connections'),
        where('mentorId', '==', currentUser.uid)
      );
      const groupSessionsQuery = query(
        collection(db, 'groupSessions'),
        where('mentorId', '==', currentUser.uid)
      );

      const [connectionsSnapshot, groupSessionsSnapshot] = await Promise.all([
        getDocs(connectionsQuery),
        getDocs(groupSessionsQuery),
      ]);

      setConnections(
        connectionsSnapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }))
      );
      setGroupSessions(
        groupSessionsSnapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }))
      );
    } catch (error) {
      console.error('Error fetching schedule data:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchScheduleData();
    const interval = setInterval(fetchScheduleData, 30000);
    return () => clearInterval(interval);
  }, [fetchScheduleData]);

  const activeConnections = useMemo(
    () => connections.filter((conn) => conn.status === 'active'),
    [connections]
  );

  const activeGroupSessions = useMemo(
    () =>
      groupSessions.filter(
        (session) =>
          session.status === 'active' || session.status === 'upcoming'
      ),
    [groupSessions]
  );

  const getSessionParticipantCount = useCallback(
    (session) =>
      session.participants?.length || session.currentParticipants?.length || 0,
    []
  );

  const stats = useMemo(
    () => ({
      totalSessions: activeConnections.length + activeGroupSessions.length,
      oneOnOne: activeConnections.length,
      groupSessions: activeGroupSessions.length,
      totalParticipants: activeGroupSessions.reduce(
        (sum, session) => sum + getSessionParticipantCount(session),
        0
      ),
    }),
    [activeConnections, activeGroupSessions, getSessionParticipantCount]
  );

  const sidebar = useMemo(() => <MentorSidebar />, []);

  if (activeChat) {
    return (
      <DashboardLayout sidebar={sidebar}>
        <UnifiedChat
          chatInfo={activeChat}
          currentUser={currentUser}
          onBack={() => setActiveChat(null)}
          userRole="mentor"
        />
      </DashboardLayout>
    );
  }

  return (
    <>
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-8 pb-20">
          {/* Header */}
          {/* <div className="pt-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              Advisory <span className="text-[#8d4624]">Schedule</span>
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-stone-500">
              Track active 1-on-1 mentorship engagements and recurring group cohorts
            </p>
          </div> */}

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Total Sessions
                </span>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {loading ? '-' : stats.totalSessions}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <CalendarIcon className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  One-on-One
                </span>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {loading ? '-' : stats.oneOnOne}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <UserIcon className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Group Cohorts
                </span>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {loading ? '-' : stats.groupSessions}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <VideoCameraIcon className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Cohort Participants
                </span>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {loading ? '-' : stats.totalParticipants}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <UserGroupIcon className="w-5 h-5" />
              </div>
            </div>
          </div>

          {loading ? (
            <div className="space-y-8">
              {[1, 2].map((section) => (
                <div key={section} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-52 rounded-lg bg-stone-200/70" />
                    <Skeleton className="h-6 w-20 rounded-full bg-stone-200/60" />
                  </div>
                  <div className="p-5 rounded-2xl border border-[#8d4624]/20 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <Skeleton className="w-11 h-11 rounded-full bg-stone-200/70" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-40 rounded-md bg-stone-200/70" />
                        <Skeleton className="h-3 w-56 rounded-md bg-stone-200/60" />
                      </div>
                    </div>
                    <Skeleton className="h-9 w-28 rounded-xl bg-stone-200/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* One-on-One Mentoring Sessions */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                      One-on-One Mentoring Sessions
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Active personal advisory engagements
                    </p>
                  </div>
                  <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/25 text-xs font-semibold px-3 py-0.5 rounded-full">
                    {activeConnections.length} Active
                  </Badge>
                </div>

                {activeConnections.length === 0 ? (
                  <div className="text-center py-14 p-8 rounded-3xl border border-[#8d4624]/20">
                    <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                      <UserIcon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-stone-900">
                      No Active One-on-One Sessions
                    </h3>
                    <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                      Connected entrepreneurs will appear here once their mentorship session is confirmed.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(showAllOneOnOne
                      ? activeConnections
                      : activeConnections.slice(0, 2)
                    ).map((connection) => {
                      const founderName =
                        connection.entrepreneurName || 'Entrepreneur';

                      return (
                        <div
                          key={connection.id}
                          onClick={() =>
                            setSelectedSession({
                              ...connection,
                              type: 'one-on-one',
                            })
                          }
                          className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="w-11 h-11 rounded-full bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 flex items-center justify-center font-bold text-sm shrink-0">
                              {founderName.charAt(0).toUpperCase()}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-base font-bold text-stone-900 truncate">
                                  {founderName}
                                </h3>
                                <Badge
                                  variant="outline"
                                  className="border-[#8d4624]/25 text-[#8d4624] text-[10px] font-semibold"
                                >
                                  {connection.mentorType === 'personal'
                                    ? 'Personal'
                                    : 'Group'}
                                </Badge>
                                {connection.paymentStatus === 'completed' && (
                                  <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                    Paid
                                  </Badge>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                                {connection.entrepreneurEmail && (
                                  <span className="truncate">
                                    {connection.entrepreneurEmail}
                                  </span>
                                )}
                                {connection.entrepreneurEmail && <span>•</span>}
                                <span className="inline-flex items-center gap-1">
                                  <CalendarIcon className="w-3.5 h-3.5 text-stone-400" />
                                  Connected{' '}
                                  {formatDate(
                                    connection.acceptedAt || connection.createdAt
                                  )}
                                </span>
                                {connection.sessionCount > 0 && (
                                  <>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1">
                                      <ClockIcon className="w-3.5 h-3.5 text-stone-400" />
                                      {connection.sessionCount} sessions
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveChat({
                                  type: 'personal',
                                  id: connection.id,
                                  otherPersonName: founderName,
                                });
                              }}
                              className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-4 h-9 gap-1.5 shadow-xs"
                            >
                              <ChatBubbleLeftRightIcon className="w-4 h-4" />
                              <span>Open Chat</span>
                            </Button>
                          </div>
                        </div>
                      );
                    })}

                    {activeConnections.length > 2 && (
                      <div className="flex justify-center pt-1">
                        <Button
                          variant="ghost"
                          onClick={() => setShowAllOneOnOne(!showAllOneOnOne)}
                          className="text-[#8d4624] hover:bg-[#f5e9dd] text-xs font-semibold rounded-full px-5"
                        >
                          {showAllOneOnOne
                            ? 'Show Less'
                            : `View All (${activeConnections.length})`}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Group Mentoring Sessions */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                      Group Mentoring Sessions
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Scheduled active and upcoming cohort workshops
                    </p>
                  </div>
                  <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/25 text-xs font-semibold px-3 py-0.5 rounded-full">
                    {activeGroupSessions.length} Active
                  </Badge>
                </div>

                {activeGroupSessions.length === 0 ? (
                  <div className="text-center py-14 p-8 rounded-3xl border border-[#8d4624]/20">
                    <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                      <VideoCameraIcon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-stone-900">
                      No Active Group Sessions
                    </h3>
                    <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                      Create structured cohort sessions from the Group Sessions workspace to view them on your schedule.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {(showAllGroups
                      ? activeGroupSessions
                      : activeGroupSessions.slice(0, 2)
                    ).map((session) => (
                      <div
                        key={session.id}
                        onClick={() =>
                          setSelectedSession({ ...session, type: 'group' })
                        }
                        className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 flex items-center justify-center shrink-0">
                            <VideoCameraIcon className="w-5 h-5" />
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold text-stone-900 truncate">
                                {session.groupName}
                              </h3>
                              {session.sector && (
                                <Badge
                                  variant="secondary"
                                  className="bg-[#f5e9dd] text-[#8d4624] text-[10px] font-semibold"
                                >
                                  {session.sector}
                                </Badge>
                              )}
                              <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold">
                                {getSessionParticipantCount(session)}/
                                {session.maxParticipants} Enrolled
                              </Badge>
                            </div>

                            {session.description && (
                              <p className="text-xs text-stone-600 line-clamp-1">
                                {session.description}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
                              <span className="inline-flex items-center gap-1">
                                <CalendarIcon className="w-3.5 h-3.5 text-[#8d4624]" />
                                {session.schedule?.day} at{' '}
                                {session.schedule?.time}
                              </span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1">
                                <ClockIcon className="w-3.5 h-3.5 text-stone-400" />
                                {session.schedule?.duration} mins
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {session.meetingLink && (
                            <Button
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                window.open(session.meetingLink, '_blank');
                              }}
                              className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-4 h-9 gap-1.5 shadow-xs"
                            >
                              <span>Join Meeting</span>
                              <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}

                    {activeGroupSessions.length > 2 && (
                      <div className="flex justify-center pt-1">
                        <Button
                          variant="ghost"
                          onClick={() => setShowAllGroups(!showAllGroups)}
                          className="text-[#8d4624] hover:bg-[#f5e9dd] text-xs font-semibold rounded-full px-5"
                        >
                          {showAllGroups
                            ? 'Show Less'
                            : `View All (${activeGroupSessions.length})`}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DashboardLayout>

      {/* Session Details Modal */}
      <Dialog
        open={!!selectedSession}
        onOpenChange={(open) => !open && setSelectedSession(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] p-0 flex flex-col rounded-3xl border border-[#8d4624]/20 bg-[#f5e9dd]/95 backdrop-blur-md shadow-2xl overflow-hidden">
          {selectedSession && (
            <>
              {/* Solid Terracotta Header */}
              <div className="bg-[#8d4624] text-white p-6 shrink-0 flex items-center justify-between gap-4">
                <div>
                  <DialogTitle className="text-xl font-bold text-white">
                    {selectedSession.type === 'one-on-one'
                      ? selectedSession.entrepreneurName || 'Entrepreneur'
                      : selectedSession.groupName}
                  </DialogTitle>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    <Badge className="bg-white/20 text-white hover:bg-white/30 border-none text-[11px]">
                      {selectedSession.type === 'one-on-one'
                        ? 'One-on-One Session'
                        : 'Group Cohort Session'}
                    </Badge>
                    {selectedSession.type === 'group' &&
                      selectedSession.sector && (
                        <Badge className="bg-white/20 text-white hover:bg-white/30 border-none text-[11px]">
                          {selectedSession.sector}
                        </Badge>
                      )}
                  </div>
                </div>

                {selectedSession.type === 'group' && (
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-white/70 uppercase block">
                      Fee
                    </span>
                    <span className="text-lg font-bold text-white">
                      ₹{selectedSession.price}/session
                    </span>
                  </div>
                )}
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
                {selectedSession.type === 'one-on-one' ? (
                  <>
                    {/* Mentee Information */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                        <UserIcon className="w-4 h-4" /> Mentee Information
                      </h4>
                      <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                              Name
                            </span>
                            <p className="text-xs sm:text-sm font-semibold text-stone-900 mt-0.5">
                              {selectedSession.entrepreneurName || 'Entrepreneur'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                              Email
                            </span>
                            <p className="text-xs sm:text-sm font-semibold text-stone-900 mt-0.5 truncate">
                              {selectedSession.entrepreneurEmail || 'Not provided'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                              Connection Status
                            </span>
                            <p className="text-xs font-semibold text-stone-800 capitalize mt-0.5">
                              {selectedSession.status}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                              Payment Status
                            </span>
                            <p className="text-xs font-semibold text-stone-800 capitalize mt-0.5">
                              {selectedSession.paymentStatus || 'Completed'}
                            </p>
                          </div>
                        </div>

                        {selectedSession.requestMessage && (
                          <div className="pt-2.5 border-t border-[#8d4624]/10">
                            <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                              Inquiry Message
                            </span>
                            <p className="text-xs text-stone-700 mt-1 leading-relaxed">
                              {selectedSession.requestMessage}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Session History */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                        <ClockIcon className="w-4 h-4" /> Engagement History
                      </h4>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="p-3 rounded-xl bg-white/60 border border-[#8d4624]/15">
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Sessions Held
                          </span>
                          <p className="text-sm font-bold text-stone-900 mt-0.5">
                            {selectedSession.sessionCount || 0}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/60 border border-[#8d4624]/15">
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Last Session
                          </span>
                          <p className="text-xs font-semibold text-stone-800 mt-0.5">
                            {selectedSession.lastSessionDate
                              ? formatDate(selectedSession.lastSessionDate)
                              : 'None yet'}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-white/60 border border-[#8d4624]/15">
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Connected Since
                          </span>
                          <p className="text-xs font-semibold text-stone-800 mt-0.5">
                            {formatDate(
                              selectedSession.acceptedAt ||
                                selectedSession.createdAt
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Group Session Overview */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                        <VideoCameraIcon className="w-4 h-4" /> Session Overview
                      </h4>
                      <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3">
                        <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                          {selectedSession.description ||
                            'No description provided.'}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-[#8d4624]/10">
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase flex items-center gap-1">
                              <CalendarIcon className="w-3 h-3" /> Day
                            </span>
                            <p className="text-xs font-semibold text-stone-900 mt-0.5">
                              {selectedSession.schedule?.day || '-'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase flex items-center gap-1">
                              <ClockIcon className="w-3 h-3" /> Time
                            </span>
                            <p className="text-xs font-semibold text-stone-900 mt-0.5">
                              {selectedSession.schedule?.time || '-'} (
                              {selectedSession.schedule?.duration}m)
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase flex items-center gap-1">
                              <LanguageIcon className="w-3 h-3" /> Language
                            </span>
                            <p className="text-xs font-semibold text-stone-900 mt-0.5">
                              {selectedSession.language || 'English'}
                            </p>
                          </div>
                          <div>
                            <span className="text-[10px] text-stone-400 font-semibold uppercase flex items-center gap-1">
                              <CurrencyRupeeIcon className="w-3 h-3" /> Frequency
                            </span>
                            <p className="text-xs font-semibold text-stone-900 mt-0.5">
                              {selectedSession.schedule?.frequency || 'Weekly'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Topics */}
                    {selectedSession.topics &&
                      selectedSession.topics.length > 0 && (
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                            <TagIcon className="w-4 h-4" /> Topics Covered
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedSession.topics.map((topic, idx) => (
                              <Badge
                                key={idx}
                                variant="outline"
                                className="border-[#8d4624]/30 text-[#8d4624] text-[11px] bg-white/50"
                              >
                                {topic}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                    {/* Enrolled Participants */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                        <UserGroupIcon className="w-4 h-4" /> Participants (
                        {getSessionParticipantCount(selectedSession)}/
                        {selectedSession.maxParticipants})
                      </h4>
                      <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15">
                        {selectedSession.currentParticipants?.length > 0 ? (
                          <div className="space-y-2.5">
                            {selectedSession.currentParticipants.map(
                              (participant, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between py-2 border-b border-[#8d4624]/10 last:border-0"
                                >
                                  <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 flex items-center justify-center text-xs font-bold">
                                      {participant.userName
                                        ?.charAt(0)
                                        ?.toUpperCase() || 'P'}
                                    </div>
                                    <div>
                                      <p className="text-xs font-bold text-stone-900">
                                        {participant.userName}
                                      </p>
                                      {participant.joinedAt && (
                                        <p className="text-[11px] text-stone-500">
                                          Joined {formatDate(participant.joinedAt)}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  {participant.paymentStatus && (
                                    <Badge
                                      variant="outline"
                                      className={`text-[10px] font-semibold capitalize ${
                                        participant.paymentStatus ===
                                        'completed'
                                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                          : 'border-amber-200 bg-amber-50 text-amber-800'
                                      }`}
                                    >
                                      {participant.paymentStatus}
                                    </Badge>
                                  )}
                                </div>
                              )
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-stone-500 text-center py-3">
                            No participants enrolled yet.
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Footer Actions */}
              <div className="p-4 bg-white/70 border-t border-[#8d4624]/15 shrink-0 flex items-center justify-end gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => setSelectedSession(null)}
                  className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs px-4"
                >
                  Close
                </Button>

                {selectedSession.type === 'one-on-one' ? (
                  <Button
                    onClick={() => {
                      const target = selectedSession;
                      setSelectedSession(null);
                      setActiveChat({
                        type: 'personal',
                        id: target.id,
                        otherPersonName:
                          target.entrepreneurName || 'Entrepreneur',
                      });
                    }}
                    className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-5 gap-1.5"
                  >
                    <ChatBubbleLeftRightIcon className="w-4 h-4" />
                    <span>Open Chat</span>
                  </Button>
                ) : (
                  selectedSession.meetingLink && (
                    <Button
                      asChild
                      className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-5 gap-1.5"
                    >
                      <a
                        href={selectedSession.meetingLink}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>Join Meeting</span>
                        <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                      </a>
                    </Button>
                  )
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Schedule;