import { useState, useEffect, useCallback, useMemo } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
} from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import MentorSidebar from '../../components/MentorSidebar';
import UnifiedChat from '../../components/UnifiedChat';
import {
  UserGroupIcon,
  PlusIcon,
  MagnifyingGlassIcon,
  UsersIcon,
  LanguageIcon,
  TagIcon,
  TrashIcon,
  PauseIcon,
  PlayIcon,
  ChatBubbleLeftRightIcon
} from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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

export default function MyGroups() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [myGroups, setMyGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [message, setMessage] = useState('');

  const sidebar = useMemo(() => <MentorSidebar />, []);

  const showToast = (text, duration = 3500) => {
    setMessage(text);
    setTimeout(() => setMessage(''), duration);
  };

  const fetchMyGroups = useCallback(async () => {
    if (!currentUser?.uid) {
      setLoading(false);
      return;
    }
    try {
      const q = query(
        collection(db, 'mentorGroups'),
        where('mentorId', '==', currentUser.uid)
      );
      const querySnapshot = await getDocs(q);
      const groups = querySnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setMyGroups(groups);
    } catch (error) {
      console.error('Error fetching groups:', error);
      setMyGroups([]);
      showToast('Failed to load groups. Please try again.', 4000);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchMyGroups();
  }, [fetchMyGroups]);

  const handleOpenGroupChat = (group) => {
    setActiveChat({
      type: 'group',
      id: group.id,
      groupType: 'mentor',
      groupName: group.groupName,
    });
  };

  const confirmDeleteGroup = async () => {
    if (!deleteTarget) return;
    const groupId = deleteTarget.id;

    setDeletingId(groupId);
    try {
      await deleteDoc(doc(db, 'mentorGroups', groupId));
      setDeleteTarget(null);
      showToast('Group deleted successfully.');
      await fetchMyGroups();
    } catch (error) {
      console.error('Error deleting group:', error);
      showToast(`Failed to delete group: ${error.message}`, 4000);
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleStatus = async (groupId, currentStatus) => {
    setTogglingId(groupId);
    try {
      const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
      const groupRef = doc(db, 'mentorGroups', groupId);
      await updateDoc(groupRef, { status: newStatus });
      showToast(
        `Group ${
          newStatus === 'active' ? 'activated' : 'paused'
        } successfully.`
      );
      await fetchMyGroups();
    } catch (error) {
      console.error('Error updating group status:', error);
      showToast('Failed to update group status.', 4000);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredGroups = useMemo(() => {
    if (!searchTerm.trim()) return myGroups;
    const q = searchTerm.toLowerCase();
    return myGroups.filter((group) => {
      const name = (group.groupName || '').toLowerCase();
      const sector = (group.sector || '').toLowerCase();
      const desc = (group.description || '').toLowerCase();
      const topicMatch = group.topics?.some((t) =>
        t.toLowerCase().includes(q)
      );
      return name.includes(q) || sector.includes(q) || desc.includes(q) || topicMatch;
    });
  }, [myGroups, searchTerm]);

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
        <div className="space-y-6 pb-20">
          {/* Header & Primary Action */}
          {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Community <span className="text-[#8d4624]">Groups</span>
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-stone-500">
                Manage open peer circles, moderate discussions, and guide founders
              </p>
            </div>

            <Button
              onClick={() => navigate('/mentor/create-group')}
              className="bg-[#8d4624] hover:bg-[#72371c] text-white shadow-xs rounded-xl px-5 h-11 font-medium gap-2 shrink-0 w-fit"
            >
              <PlusIcon className="w-4 h-4" />
              <span>Create New Group</span>
            </Button>
          </div> */}

          {/* Search Bar */}
          {!loading && myGroups.length > 0 && (
            <div className="relative max-w-md">
              <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <Input
                type="text"
                placeholder="Search groups by name, sector, or topic..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11 rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] focus-visible:border-[#8d4624] text-stone-900 placeholder:text-stone-400"
              />
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#8d4624]/20 overflow-hidden space-y-4 pb-6"
                >
                  <Skeleton className="w-full h-40 rounded-none bg-stone-200/70" />
                  <div className="px-6 space-y-3">
                    <div className="flex justify-between items-start gap-2">
                      <Skeleton className="h-5 w-36 rounded-md bg-stone-200/70" />
                      <Skeleton className="h-5 w-16 rounded-full bg-stone-200/60" />
                    </div>
                    <Skeleton className="h-10 w-full rounded-md bg-stone-200/60" />
                    <div className="space-y-1.5 pt-2 border-t border-[#8d4624]/10">
                      <Skeleton className="h-3 w-28 rounded-md bg-stone-200/60" />
                      <Skeleton className="h-3 w-32 rounded-md bg-stone-200/60" />
                    </div>
                    <div className="pt-2 space-y-2">
                      <Skeleton className="h-9 w-full rounded-xl bg-stone-200/70" />
                      <div className="grid grid-cols-2 gap-2">
                        <Skeleton className="h-9 rounded-xl bg-stone-200/60" />
                        <Skeleton className="h-9 rounded-xl bg-stone-200/60" />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : myGroups.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-3xl border border-[#8d4624]/20">
              <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                <UserGroupIcon className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-stone-900">
                No Community Groups Yet
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Create your first open sector circle to connect with entrepreneurs and facilitate peer discussions.
              </p>
              <Button
                onClick={() => navigate('/mentor/create-group')}
                className="mt-5 bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs px-5 h-10 font-semibold gap-1.5"
              >
                <PlusIcon className="w-4 h-4" />
                <span>Create Your First Group</span>
              </Button>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="text-center py-14 p-8 rounded-3xl border border-[#8d4624]/20">
              <MagnifyingGlassIcon className="w-10 h-10 text-[#8d4624] mx-auto mb-3 opacity-60" />
              <h3 className="text-base font-bold text-stone-900">
                No groups match your search
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                Try searching with a different group name, sector, or topic.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredGroups.map((group) => {
                const memberCount =
                  group.participants?.length ||
                  group.currentParticipants?.length ||
                  0;
                const isActive = group.status === 'active';
                const isToggling = togglingId === group.id;

                return (
                  <div
                    key={group.id}
                    className="rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/35 transition-all overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {/* Group Banner / Monogram */}
                      {group.groupImage ? (
                        <img
                          src={group.groupImage}
                          alt={group.groupName}
                          className="w-full h-40 object-cover border-b border-[#8d4624]/15"
                        />
                      ) : (
                        <div className="w-full h-40 bg-[#f5e9dd]/80 border-b border-[#8d4624]/15 flex items-center justify-center">
                          <div className="w-16 h-16 rounded-2xl bg-[#8d4624] text-white flex items-center justify-center text-2xl font-extrabold shadow-xs">
                            {group.groupName?.charAt(0)?.toUpperCase() || 'G'}
                          </div>
                        </div>
                      )}

                      <div className="p-6 pb-4 space-y-3">
                        {/* Header */}
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-bold text-stone-900 line-clamp-1">
                            {group.groupName}
                          </h3>
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold capitalize shrink-0 ${
                              isActive
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-stone-200 bg-stone-100 text-stone-600'
                            }`}
                          >
                            {group.status || 'active'}
                          </Badge>
                        </div>

                        <p className="text-xs text-stone-600 line-clamp-2 leading-relaxed">
                          {group.description}
                        </p>

                        {/* Metadata */}
                        <div className="space-y-1.5 pt-2 border-t border-[#8d4624]/10 text-xs text-stone-500">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5">
                              <UsersIcon className="w-3.5 h-3.5 text-stone-400" />
                              <span>Members</span>
                            </span>
                            <span className="font-semibold text-stone-800">
                              {memberCount}/{group.maxParticipants}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5">
                              <TagIcon className="w-3.5 h-3.5 text-stone-400" />
                              <span>Sector</span>
                            </span>
                            <span className="font-medium text-stone-700 truncate max-w-[150px]">
                              {group.sector}
                            </span>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-1.5">
                              <LanguageIcon className="w-3.5 h-3.5 text-stone-400" />
                              <span>Language</span>
                            </span>
                            <span className="font-medium text-stone-700">
                              {group.language}
                            </span>
                          </div>
                        </div>

                        {/* Topics */}
                        {group.topics && group.topics.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {group.topics.slice(0, 3).map((topic, i) => (
                              <span
                                key={i}
                                className="px-2 py-0.5 bg-[#f5e9dd] text-[#8d4624] text-[10px] font-medium rounded-md"
                              >
                                {topic}
                              </span>
                            ))}
                            {group.topics.length > 3 && (
                              <span className="px-2 py-0.5 bg-stone-100 text-stone-600 text-[10px] font-medium rounded-md">
                                +{group.topics.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="px-6 pb-6 pt-3 border-t border-[#8d4624]/10 space-y-2">
                      <Button
                        size="sm"
                        onClick={() => handleOpenGroupChat(group)}
                        className="w-full bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9 gap-1.5 shadow-xs"
                      >
                        <ChatBubbleLeftRightIcon className="w-4 h-4" />
                        <span>Open Chat</span>
                      </Button>

                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isToggling}
                          onClick={() =>
                            handleToggleStatus(group.id, group.status)
                          }
                          className="rounded-xl border-[#8d4624]/25 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs font-semibold h-9 gap-1.5"
                        >
                          {isActive ? (
                            <>
                              <PauseIcon className="w-3.5 h-3.5" />
                              <span>Pause</span>
                            </>
                          ) : (
                            <>
                              <PlayIcon className="w-3.5 h-3.5" />
                              <span>Activate</span>
                            </>
                          )}
                        </Button>

                        <Button
                          size="sm"
                          variant="outline"
                          disabled={deletingId === group.id}
                          onClick={() => setDeleteTarget(group)}
                          className="rounded-xl border-[#8d4624]/25 text-stone-600 hover:text-red-600 hover:bg-red-50 hover:border-red-200 text-xs font-semibold h-9 gap-1.5"
                        >
                          <TrashIcon className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>

      {/* Delete Group Confirmation Dialog */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl bg-[#f5e9dd]/95 backdrop-blur-md border border-[#8d4624]/20 p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-stone-900">
              Delete Community Group?
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-600 mt-1 leading-relaxed">
              Are you sure you want to delete{' '}
              <span className="font-semibold text-stone-900">
                {deleteTarget?.groupName}
              </span>
              ? This action is permanent and will remove all group history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!!deletingId}
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl text-xs border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={!!deletingId}
              onClick={confirmDeleteGroup}
              className="rounded-xl text-xs font-semibold px-5"
            >
              {deletingId ? 'Deleting...' : 'Delete Group'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Floating Status Notification */}
      <AnimatePresence>
        {message && (
          <motion.div
            key="mygroups-toast"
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
}