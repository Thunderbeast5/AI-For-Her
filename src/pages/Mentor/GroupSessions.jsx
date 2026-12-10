import { useState, useEffect, useMemo, useCallback } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import DashboardLayout from '../../components/DashboardLayout';
import MentorSidebar from '../../components/MentorSidebar';
import { useAuth } from '../../context/authContext';
import groupSessionsApi from '../../api/groupSessions';
import {
  VideoCameraIcon,
  CalendarIcon,
  UserGroupIcon,
  PlusIcon,
  PencilIcon,
  TrashIcon,
  XMarkIcon,
  CheckIcon,
  ClockIcon,
  CurrencyRupeeIcon,
  LanguageIcon,
  TagIcon,
  ArrowTopRightOnSquareIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';

const toastVariants = {
  initial: { opacity: 0, y: -20, scale: 0.95 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -20, scale: 0.95 },
};

const GroupSessions = () => {
  const { currentUser } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formData, setFormData] = useState({
    groupName: '',
    description: '',
    sector: '',
    maxParticipants: 10,
    schedule: {
      day: '',
      time: '',
      duration: 60,
      frequency: 'Weekly',
    },
    price: 500,
    language: 'English',
    meetingLink: '',
    topics: '',
    startDate: '',
    endDate: '',
    status: 'upcoming',
    isPublic: true,
  });
  const [message, setMessage] = useState('');

  const sectors = [
    'Food Processing',
    'Handicrafts',
    'Beauty & Personal Care',
    'Tailoring & Garments',
    'Health & Wellness',
    'Home Decor',
    'Agriculture & Farming',
    'Catering & Food Services',
    'Retail & E-commerce',
    'Education & Training',
    'Technology',
    'Finance',
    'Other',
  ];

  const languages = [
    'Hindi',
    'English',
    'Marathi',
    'Tamil',
    'Telugu',
    'Kannada',
    'Malayalam',
    'Bengali',
    'Gujarati',
    'Punjabi',
    'Urdu',
    'Other',
  ];

  const days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  const frequencies = ['Weekly', 'Bi-weekly', 'Monthly'];

  const sidebar = useMemo(() => <MentorSidebar />, []);

  const showToast = (text, duration = 3500) => {
    setMessage(text);
    setTimeout(() => setMessage(''), duration);
  };

  const fetchGroups = useCallback(async () => {
    const mentorId = currentUser?.uid || currentUser?.userId;
    if (!mentorId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const data = await groupSessionsApi.getByMentor(mentorId);
      setGroups(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching groups:', error);
      setGroups([]);
      showToast('Failed to load group sessions. Please try again.', 4000);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const handleCreateGroup = () => {
    setEditingGroup(null);
    setFormData({
      groupName: '',
      description: '',
      sector: '',
      maxParticipants: 10,
      schedule: {
        day: '',
        time: '',
        duration: 60,
        frequency: 'Weekly',
      },
      price: 500,
      language: 'English',
      meetingLink: '',
      topics: '',
      startDate: '',
      endDate: '',
      status: 'upcoming',
      isPublic: true,
    });
    setShowCreateModal(true);
  };

  const handleEditGroup = (group) => {
    setEditingGroup(group);
    setFormData({
      groupName: group.groupName || '',
      description: group.description || '',
      sector: group.sector || '',
      maxParticipants: group.maxParticipants || 10,
      schedule: {
        day: group.schedule?.day || '',
        time: group.schedule?.time || '',
        duration: group.schedule?.duration || 60,
        frequency: group.schedule?.frequency || 'Weekly',
      },
      price: group.price || 500,
      language: group.language || 'English',
      meetingLink: group.meetingLink || '',
      topics: Array.isArray(group.topics) ? group.topics.join(', ') : '',
      startDate: group.startDate ? String(group.startDate).split('T')[0] : '',
      endDate: group.endDate ? String(group.endDate).split('T')[0] : '',
      status: group.status || 'upcoming',
      isPublic: group.isPublic ?? true,
    });
    setShowCreateModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.price || formData.price <= 0) {
      showToast(
        'Session fee must be greater than ₹0. For free circles, use Create Group instead.',
        5000
      );
      return;
    }

    setSaving(true);
    try {
      const mentorId = currentUser.uid || currentUser.userId;
      const groupData = {
        ...formData,
        mentorId,
        mentorName:
          `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() ||
          currentUser.displayName ||
          currentUser.email,
        topics: formData.topics
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      };

      if (editingGroup) {
        await groupSessionsApi.update(editingGroup.id, groupData);
        showToast('Group session updated successfully.');
      } else {
        await groupSessionsApi.create(groupData);
        showToast('Group session created successfully.');
      }

      setShowCreateModal(false);
      await fetchGroups();
    } catch (error) {
      console.error('Error saving group:', error);
      showToast('Error saving group session. Please try again.', 5000);
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteGroup = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const mentorId = currentUser.uid || currentUser.userId;
      await groupSessionsApi.delete(deleteTarget.id, mentorId);
      setDeleteTarget(null);
      showToast('Group session deleted successfully.');
      await fetchGroups();
    } catch (error) {
      console.error('Error deleting group:', error);
      showToast('Error deleting group session. Please try again.', 5000);
    } finally {
      setDeleting(false);
    }
  };

  const filteredGroups = useMemo(() => {
    if (!searchTerm.trim()) return groups;
    const q = searchTerm.toLowerCase();
    return groups.filter((group) => {
      const name = (group.groupName || '').toLowerCase();
      const sector = (group.sector || '').toLowerCase();
      const desc = (group.description || '').toLowerCase();
      const topicMatch = group.topics?.some((t) =>
        t.toLowerCase().includes(q)
      );
      return name.includes(q) || sector.includes(q) || desc.includes(q) || topicMatch;
    });
  }, [groups, searchTerm]);

  const totalParticipants = groups.reduce(
    (sum, g) => sum + (g.currentParticipants?.length || 0),
    0
  );
  const activeGroups = groups.filter(
    (g) => g.status === 'active' || g.status === 'upcoming'
  ).length;

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'active':
        return 'border-emerald-200 bg-emerald-50 text-emerald-700';
      case 'upcoming':
        return 'border-[#8d4624]/30 bg-[#f5e9dd] text-[#8d4624]';
      case 'completed':
        return 'border-stone-200 bg-stone-100 text-stone-600';
      default:
        return 'border-red-200 bg-red-50 text-red-700';
    }
  };

  const inputClass =
    'h-11 rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] focus-visible:border-[#8d4624] transition-all text-stone-900 placeholder:text-stone-400';
  const selectClass =
    'w-full h-11 rounded-xl border border-[#8d4624]/25 bg-transparent px-3 text-sm text-stone-900 shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8d4624] transition-all';

  return (
    <>
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-6 pb-20">
          {/* Header & Primary Action */}
          {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Group <span className="text-[#8d4624]">Mentoring Sessions</span>
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-stone-500">
                Schedule structured paid advisory cohorts, manage seat capacity, and track enrollment
              </p>
            </div>

            <Button
              onClick={handleCreateGroup}
              className="bg-[#8d4624] hover:bg-[#72371c] text-white shadow-xs rounded-xl px-5 h-11 font-medium gap-2 shrink-0 w-fit"
            >
              <PlusIcon className="w-4 h-4" />
              <span>Create Session</span>
            </Button>
          </div> */}

          {/* Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Total Cohorts
                </span>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {loading ? '-' : groups.length}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                <VideoCameraIcon className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Enrolled Founders
                </span>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {loading ? '-' : totalParticipants}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                <UserGroupIcon className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Active &amp; Upcoming
                </span>
                <p className="text-2xl font-black text-stone-900 mt-1">
                  {loading ? '-' : activeGroups}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                <CalendarIcon className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Search Bar */}
          {!loading && groups.length > 0 && (
            <div className="relative max-w-md">
              <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <Input
                type="text"
                placeholder="Search sessions by title, sector, or topic..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`${inputClass} pl-10`}
              />
            </div>
          )}

          {/* Sessions List / Loading / Empty State */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="p-6 rounded-2xl border border-[#8d4624]/20 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-2.5">
                        <Skeleton className="h-6 w-52 rounded-md bg-stone-200/70" />
                        <Skeleton className="h-5 w-20 rounded-full bg-stone-200/60" />
                      </div>
                      <Skeleton className="h-4 w-3/4 rounded-md bg-stone-200/60" />
                    </div>
                    <div className="flex gap-2">
                      <Skeleton className="h-9 w-9 rounded-xl bg-stone-200/60" />
                      <Skeleton className="h-9 w-9 rounded-xl bg-stone-200/60" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-[#8d4624]/10">
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                  </div>
                </div>
              ))}
            </div>
          ) : groups.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-3xl border border-[#8d4624]/20">
              <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                <VideoCameraIcon className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-stone-900">
                No Group Sessions Scheduled
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Create your first structured group mentoring cohort to host live workshops and guide multiple founders at once.
              </p>
              <Button
                onClick={handleCreateGroup}
                className="mt-5 bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs px-5 h-10 font-semibold gap-1.5"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Create First Session</span>
              </Button>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="text-center py-14 p-8 rounded-3xl border border-[#8d4624]/20">
              <MagnifyingGlassIcon className="w-10 h-10 text-[#8d4624] mx-auto mb-3 opacity-60" />
              <h3 className="text-base font-bold text-stone-900">
                No sessions match your search
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                Try searching with a different session title, sector, or topic.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredGroups.map((group) => {
                const statusLabel = group.status
                  ? group.status.charAt(0).toUpperCase() + group.status.slice(1)
                  : 'Upcoming';

                return (
                  <div
                    key={group.id}
                    className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/35 transition-all space-y-5"
                  >
                    {/* Top Row */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="text-lg font-bold text-stone-900">
                            {group.groupName}
                          </h3>
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold ${getStatusBadgeClass(
                              group.status
                            )}`}
                          >
                            {statusLabel}
                          </Badge>
                          <Badge className="bg-[#f5e9dd] text-[#8d4624] border-none text-[10px] font-semibold">
                            ₹{group.price}/session
                          </Badge>
                        </div>
                        <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                          {group.description}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {group.meetingLink && (
                          <Button
                            asChild
                            size="sm"
                            className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9 px-3.5 gap-1.5 shadow-xs"
                          >
                            <a
                              href={group.meetingLink}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <span>Join Link</span>
                              <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                            </a>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditGroup(group)}
                          className="rounded-xl h-9 w-9 text-stone-600 hover:text-[#8d4624] hover:bg-[#f5e9dd]/60"
                          title="Edit Session"
                        >
                          <PencilIcon className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(group)}
                          className="rounded-xl h-9 w-9 text-stone-600 hover:text-red-600 hover:bg-red-50"
                          title="Delete Session"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-[#8d4624]/10 text-xs">
                      <div className="p-3 rounded-xl border border-[#8d4624]/15 bg-white/40">
                        <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider flex items-center gap-1">
                          <TagIcon className="w-3 h-3 text-[#8d4624]" /> Sector
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5 truncate">
                          {group.sector}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl border border-[#8d4624]/15 bg-white/40">
                        <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider flex items-center gap-1">
                          <CalendarIcon className="w-3 h-3 text-[#8d4624]" /> Schedule
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5 truncate">
                          {group.schedule?.day}s, {group.schedule?.time}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl border border-[#8d4624]/15 bg-white/40">
                        <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider flex items-center gap-1">
                          <ClockIcon className="w-3 h-3 text-[#8d4624]" /> Format
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5 truncate">
                          {group.schedule?.duration} min • {group.schedule?.frequency}
                        </p>
                      </div>

                      <div className="p-3 rounded-xl border border-[#8d4624]/15 bg-white/40">
                        <span className="text-[10px] font-semibold text-stone-400 uppercase tracking-wider flex items-center gap-1">
                          <UserGroupIcon className="w-3 h-3 text-[#8d4624]" /> Seats
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5">
                          {group.currentParticipants?.length || 0}/{group.maxParticipants} Enrolled
                        </p>
                      </div>
                    </div>

                    {/* Secondary Info & Topics */}
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <LanguageIcon className="w-3.5 h-3.5 text-stone-400" />
                          {group.language}
                        </span>
                        {group.startDate && (
                          <>
                            <span>•</span>
                            <span>
                              Starts{' '}
                              {new Date(group.startDate).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </>
                        )}
                      </div>

                      {group.topics && group.topics.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {group.topics.map((topic, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 bg-[#f5e9dd] text-[#8d4624] text-[10px] font-semibold rounded-md"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Enrolled Participants */}
                    {group.currentParticipants &&
                      group.currentParticipants.length > 0 && (
                        <div className="pt-3 border-t border-[#8d4624]/10">
                          <span className="text-[10px] font-semibold text-stone-500 uppercase tracking-wider block mb-2">
                            Enrolled Participants
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {group.currentParticipants.map((participant, i) => (
                              <span
                                key={i}
                                className="px-2.5 py-1 rounded-full text-xs font-medium bg-white/70 border border-[#8d4624]/20 text-stone-800"
                              >
                                {participant.userName || participant}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>

      {/* Create / Edit Session Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 backdrop-blur-sm bg-stone-900/30 flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl p-6 sm:p-8 max-w-2xl w-full border border-[#8d4624]/20 shadow-xl space-y-5 bg-[#f5e9dd]/95 backdrop-blur-md max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#8d4624]/15 pb-3">
              <div>
                <h2 className="text-xl font-bold text-stone-900">
                  {editingGroup ? 'Edit Group Session' : 'Create Group Session'}
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Configure cohort curriculum, pricing, and recurring schedule
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 hover:bg-[#8d4624]/10 rounded-xl transition-colors text-stone-600"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">
                  Session Title *
                </Label>
                <Input
                  type="text"
                  required
                  value={formData.groupName}
                  onChange={(e) =>
                    setFormData({ ...formData, groupName: e.target.value })
                  }
                  className={inputClass}
                  placeholder="e.g., Women in Technology Growth Workshop"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-stone-600">
                  Description *
                </Label>
                <Textarea
                  required
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  rows={3}
                  className="w-full text-xs rounded-xl border border-[#8d4624]/25 p-3 focus:outline-none focus:ring-1 focus:ring-[#8d4624] bg-transparent text-stone-900"
                  placeholder="Describe cohort takeaways, format, and target founders..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Sector *
                  </Label>
                  <select
                    required
                    value={formData.sector}
                    onChange={(e) =>
                      setFormData({ ...formData, sector: e.target.value })
                    }
                    className={selectClass}
                  >
                    <option value="">Select sector</option>
                    {sectors.map((sector) => (
                      <option key={sector} value={sector}>
                        {sector}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Language *
                  </Label>
                  <select
                    required
                    value={formData.language}
                    onChange={(e) =>
                      setFormData({ ...formData, language: e.target.value })
                    }
                    className={selectClass}
                  >
                    {languages.map((lang) => (
                      <option key={lang} value={lang}>
                        {lang}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Max Participants *
                  </Label>
                  <Input
                    type="number"
                    required
                    min="2"
                    max="50"
                    value={formData.maxParticipants}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        maxParticipants: parseInt(e.target.value, 10) || 2,
                      })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Fee per Session (₹ INR) *
                  </Label>
                  <Input
                    type="number"
                    required
                    min="1"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price: parseFloat(e.target.value) || 0,
                      })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="border-t border-[#8d4624]/15 pt-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#8d4624]">
                  Recurring Schedule
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-stone-600">
                      Day *
                    </Label>
                    <select
                      required
                      value={formData.schedule.day}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          schedule: {
                            ...formData.schedule,
                            day: e.target.value,
                          },
                        })
                      }
                      className={selectClass}
                    >
                      <option value="">Select day</option>
                      {days.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-stone-600">
                      Time *
                    </Label>
                    <Input
                      type="time"
                      required
                      value={formData.schedule.time}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          schedule: {
                            ...formData.schedule,
                            time: e.target.value,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-stone-600">
                      Duration (minutes) *
                    </Label>
                    <Input
                      type="number"
                      required
                      min="30"
                      max="180"
                      step="15"
                      value={formData.schedule.duration}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          schedule: {
                            ...formData.schedule,
                            duration: parseInt(e.target.value, 10) || 60,
                          },
                        })
                      }
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-stone-600">
                      Frequency *
                    </Label>
                    <select
                      required
                      value={formData.schedule.frequency}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          schedule: {
                            ...formData.schedule,
                            frequency: e.target.value,
                          },
                        })
                      }
                      className={selectClass}
                    >
                      {frequencies.map((freq) => (
                        <option key={freq} value={freq}>
                          {freq}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Start Date *
                  </Label>
                  <Input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData({ ...formData, startDate: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    End Date (Optional)
                  </Label>
                  <Input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) =>
                      setFormData({ ...formData, endDate: e.target.value })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Topics (comma-separated)
                  </Label>
                  <Input
                    type="text"
                    value={formData.topics}
                    onChange={(e) =>
                      setFormData({ ...formData, topics: e.target.value })
                    }
                    className={inputClass}
                    placeholder="e.g., Marketing, Sales, Branding"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Meeting Link (Optional)
                  </Label>
                  <Input
                    type="url"
                    value={formData.meetingLink}
                    onChange={(e) =>
                      setFormData({ ...formData, meetingLink: e.target.value })
                    }
                    className={inputClass}
                    placeholder="https://meet.google.com/..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-stone-600">
                    Status *
                  </Label>
                  <select
                    required
                    value={formData.status}
                    onChange={(e) =>
                      setFormData({ ...formData, status: e.target.value })
                    }
                    className={selectClass}
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div
                  onClick={() =>
                    setFormData({ ...formData, isPublic: !formData.isPublic })
                  }
                  className="flex items-center space-x-2.5 h-11 px-3.5 rounded-xl border border-[#8d4624]/25 cursor-pointer hover:border-[#8d4624]/40 transition-colors"
                >
                  <Checkbox
                    checked={formData.isPublic}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, isPublic: Boolean(checked) })
                    }
                    className="border-[#8d4624]/40 data-[state=checked]:bg-[#8d4624] data-[state=checked]:border-[#8d4624]"
                  />
                  <span className="text-xs font-medium text-stone-700">
                    Visible to all entrepreneurs
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#8d4624]/15">
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl text-xs border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 px-5 h-10"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-6 h-10 gap-1.5 shadow-xs"
                >
                  <CheckIcon className="w-4 h-4" />
                  <span>
                    {saving
                      ? editingGroup
                        ? 'Updating...'
                        : 'Creating...'
                      : editingGroup
                      ? 'Update Session'
                      : 'Create Session'}
                  </span>
                </Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Delete Session Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl bg-[#f5e9dd]/95 backdrop-blur-md border border-[#8d4624]/20 p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-stone-900">
              Delete Group Session?
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-600 mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-stone-900">
                {deleteTarget?.groupName}
              </span>
              ? This action is permanent and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl text-xs border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={deleting}
              onClick={confirmDeleteGroup}
              className="rounded-xl text-xs font-semibold px-5"
            >
              {deleting ? 'Deleting...' : 'Delete Session'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Floating Status Notification */}
      <AnimatePresence>
        {message && (
          <motion.div
            key="group-sessions-toast"
            variants={toastVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.25 }}
            className="fixed top-6 right-6 z-50 w-full max-w-sm"
          >
            <div
              className={`p-4 rounded-2xl shadow-xl text-xs font-semibold backdrop-blur-md border ${
                message.toLowerCase().includes('success')
                  ? 'bg-[#f5e9dd]/95 text-[#8d4624] border-[#8d4624]/30'
                  : 'bg-red-50/95 text-red-700 border-red-200'
              }`}
            >
              {message}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default GroupSessions;