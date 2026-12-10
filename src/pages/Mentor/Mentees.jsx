import { useState, useEffect, useMemo } from 'react';
import DashboardLayout from '../../components/DashboardLayout';
import MentorSidebar from '../../components/MentorSidebar';
import UnifiedChat from '../../components/UnifiedChat';
import {
  UserGroupIcon,
  ChatBubbleLeftRightIcon,
  EnvelopeIcon,
  MagnifyingGlassIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

const Mentees = () => {
  const { currentUser } = useAuth();
  const [acceptedMentees, setAcceptedMentees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!currentUser?.uid) {
      setLoading(false);
      return;
    }

    const fetchConnections = async () => {
      try {
        const connectionsQuery = query(
          collection(db, 'connections'),
          where('mentorId', '==', currentUser.uid),
          where('status', '==', 'active')
        );
        const connectionsSnapshot = await getDocs(connectionsQuery);
        const accepted = connectionsSnapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));
        setAcceptedMentees(accepted);
      } catch (error) {
        console.error('Error fetching connections:', error);
        setAcceptedMentees([]);
      } finally {
        setLoading(false);
      }
    };

    fetchConnections();
  }, [currentUser]);

  const sidebar = useMemo(() => <MentorSidebar />, []);

  const formatConnectedDate = (timestamp) => {
    if (!timestamp) return 'Recently';
    const date =
      typeof timestamp.toDate === 'function'
        ? timestamp.toDate()
        : new Date(timestamp);
    if (Number.isNaN(date.getTime())) return 'Recently';
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const filteredMentees = useMemo(() => {
    if (!searchTerm.trim()) return acceptedMentees;
    const q = searchTerm.toLowerCase();
    return acceptedMentees.filter((mentee) => {
      const name = (mentee.entrepreneurName || '').toLowerCase();
      const email = (mentee.entrepreneurEmail || '').toLowerCase();
      const company = (
        mentee.entrepreneurId?.company ||
        mentee.entrepreneurId?.startup ||
        ''
      ).toLowerCase();
      return name.includes(q) || email.includes(q) || company.includes(q);
    });
  }, [acceptedMentees, searchTerm]);

  if (selectedConnection) {
    return (
      <DashboardLayout sidebar={sidebar}>
        <UnifiedChat
          chatInfo={{
            type: 'personal',
            id: selectedConnection.id,
            otherPersonName:
              selectedConnection.entrepreneurName ||
              selectedConnection.entrepreneurEmail?.split('@')[0] ||
              'Entrepreneur',
          }}
          currentUser={{
            uid: currentUser.uid,
            name:
              currentUser.displayName ||
              currentUser.email?.split('@')[0] ||
              'Mentor',
          }}
          onBack={() => setSelectedConnection(null)}
        />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebar={sidebar}>
      <div className="space-y-6 pb-20">
        {/* Header */}
        {/* <div className="pt-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
            Connected <span className="text-[#8d4624]">Mentees</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-stone-500">
            Manage active 1-on-1 advisory sessions and direct conversations
          </p>
        </div> */}

        {/* Quick Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                Total Mentees
              </span>
              <p className="text-2xl font-black text-stone-900 mt-1">
                {loading ? '-' : acceptedMentees.length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
              <UserGroupIcon className="w-5 h-5" />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                Active Conversations
              </span>
              <p className="text-2xl font-black text-stone-900 mt-1">
                {loading ? '-' : acceptedMentees.length}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
              <ChatBubbleLeftRightIcon className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search Bar */}
        {!loading && acceptedMentees.length > 0 && (
          <div className="relative max-w-md">
            <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
            <Input
              type="text"
              placeholder="Search mentees by name, email, or venture..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 h-11 rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] focus-visible:border-[#8d4624] text-stone-900 placeholder:text-stone-400"
            />
          </div>
        )}

        {/* Mentees Grid / Loading / Empty State */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-6 rounded-2xl border border-[#8d4624]/20 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-11 h-11 rounded-full bg-stone-200/70" />
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-32 rounded-md bg-stone-200/70" />
                      <Skeleton className="h-3 w-24 rounded-md bg-stone-200/60" />
                    </div>
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full bg-stone-200/60" />
                </div>
                <div className="space-y-2 pt-2 border-t border-[#8d4624]/10">
                  <Skeleton className="h-3 w-44 rounded-md bg-stone-200/60" />
                  <Skeleton className="h-3 w-32 rounded-md bg-stone-200/60" />
                </div>
                <div className="flex gap-2 pt-2 border-t border-[#8d4624]/10">
                  <Skeleton className="h-9 flex-1 rounded-xl bg-stone-200/70" />
                  <Skeleton className="h-9 w-10 rounded-xl bg-stone-200/60" />
                </div>
              </div>
            ))}
          </div>
        ) : acceptedMentees.length === 0 ? (
          <div className="text-center py-16 p-8 rounded-3xl border border-[#8d4624]/20">
            <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
              <UserGroupIcon className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-stone-900">
              No Connected Mentees Yet
            </h3>
            <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
              Accept incoming mentorship requests to start 1-on-1 advisory
              sessions with entrepreneurs.
            </p>
          </div>
        ) : filteredMentees.length === 0 ? (
          <div className="text-center py-14 p-8 rounded-3xl border border-[#8d4624]/20">
            <MagnifyingGlassIcon className="w-10 h-10 text-[#8d4624] mx-auto mb-3 opacity-60" />
            <h3 className="text-base font-bold text-stone-900">
              No mentees match your search
            </h3>
            <p className="text-xs text-stone-500 mt-1">
              Try searching with a different name, email, or venture keyword.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMentees.map((mentee) => {
              const displayName =
                mentee.entrepreneurName ||
                mentee.entrepreneurEmail?.split('@')[0] ||
                'Entrepreneur';
              const ventureLabel =
                mentee.entrepreneurId?.company ||
                mentee.entrepreneurId?.startup ||
                'Founder';

              return (
                <div
                  key={mentee.id}
                  className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/35 transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    {/* Top Profile Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 flex items-center justify-center font-bold text-sm shrink-0">
                          {displayName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-stone-900 truncate">
                            {displayName}
                          </h3>
                          <p className="text-xs text-[#8d4624] font-medium truncate">
                            {ventureLabel}
                          </p>
                        </div>
                      </div>

                      <Badge className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold shrink-0">
                        Connected
                      </Badge>
                    </div>

                    {/* Contact & Connection Metadata */}
                    <div className="space-y-1.5 pt-2 border-t border-[#8d4624]/10 text-xs text-stone-500">
                      <div className="flex items-center gap-1.5 truncate">
                        <EnvelopeIcon className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="truncate">
                          {mentee.entrepreneurEmail || 'No email provided'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CalendarIcon className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>
                          Connected {formatConnectedDate(mentee.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex items-center gap-2 pt-3 border-t border-[#8d4624]/10">
                    <Button
                      size="sm"
                      onClick={() => setSelectedConnection(mentee)}
                      className="flex-1 bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9 gap-1.5 shadow-xs"
                    >
                      <ChatBubbleLeftRightIcon className="w-4 h-4" />
                      <span>Open Chat</span>
                    </Button>

                    {mentee.entrepreneurEmail && (
                      <Button
                        asChild
                        size="icon"
                        variant="outline"
                        className="rounded-xl h-9 w-9 border-[#8d4624]/25 text-[#8d4624] hover:bg-[#8d4624]/10 shrink-0"
                        title="Send email"
                      >
                        <a href={`mailto:${mentee.entrepreneurEmail}`}>
                          <EnvelopeIcon className="w-4 h-4" />
                        </a>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Mentees;