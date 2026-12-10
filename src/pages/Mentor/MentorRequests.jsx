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
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import DashboardLayout from '../../components/DashboardLayout';
import MentorSidebar from '../../components/MentorSidebar';
import {
  CheckIcon,
  XMarkIcon,
  InboxIcon,
  EnvelopeIcon,
  ClockIcon,
  ChatBubbleLeftRightIcon,
} from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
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

export default function MentorRequests() {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [message, setMessage] = useState('');
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const { currentUser } = useAuth();

  const sidebar = useMemo(() => <MentorSidebar />, []);

  const showToast = (text) => {
    setMessage(text);
    setTimeout(() => setMessage(''), 3500);
  };

  const formatTimestamp = (timestamp) => {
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
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const fetchPendingRequests = useCallback(async () => {
    if (!currentUser?.uid) {
      setLoading(false);
      return;
    }
    try {
      const q = query(
        collection(db, 'connections'),
        where('mentorId', '==', currentUser.uid),
        where('status', '==', 'pending'),
        where('paymentStatus', '==', 'pending'),
        where('mentorType', '==', 'personal')
      );
      const querySnapshot = await getDocs(q);
      const requests = querySnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
      }));
      setPendingRequests(requests);
    } catch (error) {
      console.error('Error fetching pending requests:', error);
      setPendingRequests([]);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    fetchPendingRequests();
  }, [fetchPendingRequests]);

  const confirmAccept = async () => {
    if (!acceptTarget) return;
    const request = acceptTarget;

    setProcessingId(request.id);
    try {
      const connectionRef = doc(db, 'connections', request.id);
      await updateDoc(connectionRef, { status: 'accepted' });

      await addDoc(collection(db, 'notifications'), {
        userId: request.entrepreneurId,
        title: 'Mentor accepted your request',
        message: `${
          currentUser.displayName || 'Your mentor'
        } has accepted your personal mentoring request. Click to complete payment and start your sessions.`,
        type: 'mentor-connection-accepted',
        link: '/mentors',
        connectionId: request.id,
        read: false,
        createdAt: serverTimestamp(),
      });

      setAcceptTarget(null);
      showToast('Request accepted successfully! Entrepreneur notified.');
      await fetchPendingRequests();
    } catch (error) {
      console.error('Error accepting request:', error);
      showToast(`Failed to accept request: ${error.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    const connectionId = rejectTarget.id;

    setProcessingId(connectionId);
    try {
      const connectionRef = doc(db, 'connections', connectionId);
      await updateDoc(connectionRef, {
        status: 'rejected',
        rejectionReason: rejectionReason.trim(),
      });

      setRejectTarget(null);
      setRejectionReason('');
      showToast('Request declined.');
      await fetchPendingRequests();
    } catch (error) {
      console.error('Error rejecting request:', error);
      showToast(`Failed to decline request: ${error.message}`);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <>
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-6 pb-20">
          {/* Header */}
          {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Connection <span className="text-[#8d4624]">Requests</span>
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-stone-500">
                Review incoming 1-on-1 mentorship inquiries from founders
              </p>
            </div>

            {!loading && (
              <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/25 text-xs font-semibold px-3 py-1 rounded-full w-fit">
                {pendingRequests.length} Pending Review
              </Badge>
            )}
          </div> */}

          {/* Content */}
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="p-6 rounded-2xl border border-[#8d4624]/20 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <Skeleton className="w-11 h-11 rounded-full bg-stone-200/70" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-5 w-40 rounded-md bg-stone-200/70" />
                        <Skeleton className="h-3 w-32 rounded-md bg-stone-200/60" />
                      </div>
                    </div>
                    <Skeleton className="h-6 w-24 rounded-full bg-stone-200/60" />
                  </div>
                  <Skeleton className="h-20 w-full rounded-xl bg-stone-200/50" />
                  <div className="flex justify-end gap-2.5 pt-2 border-t border-[#8d4624]/10">
                    <Skeleton className="h-9 w-24 rounded-xl bg-stone-200/60" />
                    <Skeleton className="h-9 w-32 rounded-xl bg-stone-200/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : pendingRequests.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-3xl border border-[#8d4624]/20">
              <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                <InboxIcon className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-stone-900">
                No Pending Requests
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                When entrepreneurs request a personal advisory session with you,
                their inquiry details will appear here for review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingRequests.map((request) => {
                const founderName = request.entrepreneurName || 'Entrepreneur';
                const isProcessing = processingId === request.id;

                return (
                  <div
                    key={request.id}
                    className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/35 transition-all space-y-4"
                  >
                    {/* Card Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-11 h-11 rounded-full bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 flex items-center justify-center font-bold text-sm shrink-0">
                          {founderName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-stone-900 truncate">
                            {founderName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-stone-500">
                            {request.entrepreneurEmail && (
                              <span className="inline-flex items-center gap-1 truncate">
                                <EnvelopeIcon className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                                {request.entrepreneurEmail}
                              </span>
                            )}
                            {request.entrepreneurEmail && <span>•</span>}
                            <span className="inline-flex items-center gap-1">
                              <ClockIcon className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                              {formatTimestamp(request.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <Badge
                        variant="outline"
                        className="border-amber-300 bg-amber-50/70 text-amber-800 text-[11px] font-semibold w-fit shrink-0"
                      >
                        Pending Review
                      </Badge>
                    </div>

                    {/* Request Message Box */}
                    <div className="p-4 rounded-xl border border-[#8d4624]/15 bg-white/40 space-y-1.5">
                      <span className="text-[10px] font-semibold text-[#8d4624] uppercase tracking-wider flex items-center gap-1.5">
                        <ChatBubbleLeftRightIcon className="w-3.5 h-3.5" />
                        Inquiry Message
                      </span>
                      <p className="text-xs sm:text-sm text-stone-700 whitespace-pre-wrap leading-relaxed">
                        {request.requestMessage || 'No message provided.'}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#8d4624]/10">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isProcessing}
                        onClick={() => {
                          setRejectTarget(request);
                          setRejectionReason('');
                        }}
                        className="rounded-xl border-[#8d4624]/25 text-stone-600 hover:text-red-600 hover:bg-red-50 hover:border-red-200 text-xs font-semibold px-4 h-9 gap-1.5"
                      >
                        <XMarkIcon className="w-4 h-4" />
                        <span>Decline</span>
                      </Button>
                      <Button
                        size="sm"
                        disabled={isProcessing}
                        onClick={() => setAcceptTarget(request)}
                        className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-5 h-9 gap-1.5 shadow-xs"
                      >
                        <CheckIcon className="w-4 h-4" />
                        <span>
                          {isProcessing ? 'Processing...' : 'Accept Request'}
                        </span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>

      {/* Accept Request Confirmation Dialog */}
      <Dialog
        open={!!acceptTarget}
        onOpenChange={(open) => !open && setAcceptTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl bg-[#f5e9dd]/95 backdrop-blur-md border border-[#8d4624]/20 p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-stone-900">
              Accept Mentorship Request?
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-600 mt-1 leading-relaxed">
              Accepting{' '}
              <span className="font-semibold text-stone-900">
                {acceptTarget?.entrepreneurName || 'this entrepreneur'}
              </span>
              &apos;s request will notify them to complete session payment and
              activate your 1-on-1 advisory chat.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!!processingId}
              onClick={() => setAcceptTarget(null)}
              className="rounded-xl text-xs border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!!processingId}
              onClick={confirmAccept}
              className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-5"
            >
              {processingId ? 'Accepting...' : 'Confirm & Accept'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Decline Request Modal */}
      <Dialog
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectionReason('');
          }
        }}
      >
        <DialogContent className="max-w-md rounded-3xl bg-[#f5e9dd]/95 backdrop-blur-md border border-[#8d4624]/20 p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-stone-900">
              Decline Mentorship Request
            </DialogTitle>
            <DialogDescription className="text-xs text-stone-600 mt-1 leading-relaxed">
              Optionally share a brief note explaining why you are unable to
              take on{' '}
              <span className="font-semibold text-stone-900">
                {rejectTarget?.entrepreneurName || 'this founder'}
              </span>
              &apos;s request right now.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5 mt-2">
            <Label className="text-xs font-semibold text-stone-600">
              Reason (Optional)
            </Label>
            <Textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Currently at full mentorship capacity for this quarter..."
              className="w-full text-xs rounded-xl border border-[#8d4624]/25 p-3 focus:outline-none focus:ring-1 focus:ring-[#8d4624] bg-white/60"
            />
          </div>

          <DialogFooter className="mt-5 flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!!processingId}
              onClick={() => {
                setRejectTarget(null);
                setRejectionReason('');
              }}
              className="rounded-xl text-xs border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              variant="destructive"
              disabled={!!processingId}
              onClick={confirmReject}
              className="rounded-xl text-xs font-semibold px-5"
            >
              {processingId ? 'Declining...' : 'Decline Request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Floating Status Notification */}
      <AnimatePresence>
        {message && (
          <motion.div
            key="mentor-requests-toast"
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