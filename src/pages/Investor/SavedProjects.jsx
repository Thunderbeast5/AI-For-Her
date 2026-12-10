import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import DashboardLayout from '../../components/DashboardLayout';
import InvestorSidebar from '../../components/InvestorSidebar';
import { db } from '../../firebase';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  arrayRemove,
} from 'firebase/firestore';
import {
  BookmarkIcon,
  TrashIcon,
  CurrencyRupeeIcon,
  CalendarIcon,
  UsersIcon,
  BuildingOfficeIcon,
  ChartBarIcon,
  LightBulbIcon,
  EyeIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';

const toastVariants = {
  initial: { opacity: 0, y: -20, scale: 0.95 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -20, scale: 0.95 },
};

const SavedProjects = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [savedProjects, setSavedProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewingProject, setViewingProject] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [message, setMessage] = useState('');

  const showToast = (text, duration = 3500) => {
    setMessage(text);
    setTimeout(() => setMessage(''), duration);
  };

  useEffect(() => {
    const fetchSavedProjects = async () => {
      if (!currentUser?.uid) {
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userRef);

        if (userDoc.exists()) {
          const savedProjectIds = userDoc.data().savedProjects || [];

          if (savedProjectIds.length > 0) {
            // Chunk into batches of 10 to respect Firestore 'in' query limit
            const chunks = [];
            for (let i = 0; i < savedProjectIds.length; i += 10) {
              chunks.push(savedProjectIds.slice(i, i + 10));
            }

            const snapshots = await Promise.all(
              chunks.map((chunk) =>
                getDocs(
                  query(
                    collection(db, 'investment-projects'),
                    where('__name__', 'in', chunk)
                  )
                )
              )
            );

            const projectsData = snapshots.flatMap((snap) =>
              snap.docs.map((docSnap) => ({
                id: docSnap.id,
                ...docSnap.data(),
              }))
            );

            // Enrich startup metadata if startupId is stored as a string ID
            const enrichedProjects = await Promise.all(
              projectsData.map(async (project) => {
                const startupRefValue = project.startupId;
                if (
                  startupRefValue &&
                  typeof startupRefValue === 'object' &&
                  (startupRefValue.name || startupRefValue.founderName)
                ) {
                  return project;
                }

                const startupIdString =
                  typeof startupRefValue === 'string'
                    ? startupRefValue
                    : (startupRefValue &&
                        typeof startupRefValue === 'object' &&
                        (startupRefValue._id || startupRefValue.id)) ||
                      null;

                if (startupIdString) {
                  try {
                    const startupSnap = await getDoc(
                      doc(db, 'startups', startupIdString)
                    );
                    if (startupSnap.exists()) {
                      return {
                        ...project,
                        startupId: {
                          id: startupIdString,
                          ...startupSnap.data(),
                        },
                      };
                    }
                  } catch (err) {
                    console.error(
                      'Error fetching startup details for saved project:',
                      err
                    );
                  }
                }

                return project;
              })
            );

            setSavedProjects(enrichedProjects);
          } else {
            setSavedProjects([]);
          }
        }
      } catch (error) {
        console.error('Error fetching saved projects:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchSavedProjects();

    const handleFocus = () => fetchSavedProjects();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [currentUser]);

  const handleUnsaveProject = async (projectId) => {
    if (!currentUser?.uid) return;
    setRemovingId(projectId);
    try {
      const userRef = doc(db, 'users', currentUser.uid);
      await updateDoc(userRef, {
        savedProjects: arrayRemove(projectId),
      });
      setSavedProjects((prev) => prev.filter((p) => p.id !== projectId));
      if (viewingProject?.id === projectId) {
        setViewingProject(null);
      }
      showToast('Project removed from saved list.');
    } catch (error) {
      console.error('Error unsaving project:', error);
      showToast('Failed to remove project. Please try again.');
    } finally {
      setRemovingId(null);
    }
  };

  const filteredProjects = useMemo(() => {
    if (!searchQuery.trim()) return savedProjects;
    const q = searchQuery.toLowerCase();
    return savedProjects.filter((project) => {
      const name = (
        project.projectName ||
        project.startupId?.name ||
        ''
      ).toLowerCase();
      const desc = (project.projectDescription || '').toLowerCase();
      const founder = (project.startupId?.founderName || '').toLowerCase();
      const industry = (project.startupId?.industry || '').toLowerCase();
      return (
        name.includes(q) ||
        desc.includes(q) ||
        founder.includes(q) ||
        industry.includes(q)
      );
    });
  }, [savedProjects, searchQuery]);

  const sidebar = useMemo(() => <InvestorSidebar />, []);

  return (
    <>
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-6 pb-20">
          {/* Header */}
          {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Saved <span className="text-[#8d4624]">Opportunities</span>
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-stone-500">
                Shortlisted fundraising campaigns and due-diligence dossiers
              </p>
            </div>

            {!loading && savedProjects.length > 0 && (
              <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/25 text-xs font-semibold px-3 py-1 rounded-full w-fit">
                {savedProjects.length} Shortlisted
              </Badge>
            )}
          </div> */}

          {/* Search Bar */}
          {!loading && savedProjects.length > 0 && (
            <div className="relative max-w-md">
              <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <Input
                type="text"
                placeholder="Search saved ventures by name, founder, or sector..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] focus-visible:border-[#8d4624] text-stone-900 placeholder:text-stone-400"
              />
            </div>
          )}

          {/* Content */}
          {loading ? (
            <div className="grid md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="p-6 rounded-2xl border border-[#8d4624]/20 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 flex-1">
                      <Skeleton className="h-5 w-44 rounded-md bg-stone-200/70" />
                      <Skeleton className="h-3 w-28 rounded-md bg-stone-200/60" />
                    </div>
                    <Skeleton className="h-8 w-8 rounded-xl bg-stone-200/60" />
                  </div>
                  <Skeleton className="h-10 w-full rounded-md bg-stone-200/60" />
                  <Skeleton className="h-2 w-full rounded-full bg-stone-200/60" />
                  <div className="grid grid-cols-2 gap-2.5">
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-[#8d4624]/10">
                    <Skeleton className="h-5 w-24 rounded-md bg-stone-200/60" />
                    <Skeleton className="h-9 w-28 rounded-xl bg-stone-200/70" />
                  </div>
                </div>
              ))}
            </div>
          ) : savedProjects.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-3xl border border-[#8d4624]/20">
              <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                <BookmarkIcon className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-stone-900">
                No Saved Projects Yet
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Bookmark fundraising campaigns while browsing to compare equity terms and track round progress here.
              </p>
              <Button
                onClick={() => navigate('/browse-projects')}
                className="mt-5 bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs px-5 h-10 font-semibold"
              >
                Browse Projects
              </Button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-14 p-8 rounded-3xl border border-[#8d4624]/20">
              <MagnifyingGlassIcon className="w-10 h-10 text-[#8d4624] mx-auto mb-3 opacity-60" />
              <h3 className="text-base font-bold text-stone-900">
                No saved projects match your search
              </h3>
              <p className="text-xs text-stone-500 mt-1">
                Try searching with a different venture name, founder, or sector.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {filteredProjects.map((project) => {
                const daysLeft = project.fundingDeadline
                  ? Math.ceil(
                      (new Date(project.fundingDeadline) - new Date()) /
                        (1000 * 60 * 60 * 24)
                    )
                  : 0;
                const pct = Math.round(project.fundingPercentage || 0);
                const isRemoving = removingId === project.id;

                return (
                  <div
                    key={project.id}
                    className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/40 transition-all flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-bold text-stone-900 truncate">
                            {project.projectName ||
                              project.startupId?.name ||
                              'Untitled Venture'}
                          </h3>
                          <p className="text-xs text-[#8d4624] font-medium truncate mt-0.5">
                            by {project.startupId?.founderName || 'Entrepreneur'}
                          </p>
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={isRemoving}
                          onClick={() => handleUnsaveProject(project.id)}
                          className="rounded-xl h-9 w-9 text-stone-500 hover:text-red-600 hover:bg-red-50 shrink-0"
                          title="Remove from saved"
                        >
                          <TrashIcon className="w-4 h-4" />
                        </Button>
                      </div>

                      {/* Description */}
                      <p className="text-xs sm:text-sm text-stone-600 line-clamp-2 leading-relaxed">
                        {project.projectDescription}
                      </p>

                      {/* Fundraising Progress */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-stone-600">
                            Raised ({pct}%)
                          </span>
                          <span className="font-bold text-[#8d4624]">
                            ₹{(project.currentFunding || 0).toLocaleString('en-IN')}{' '}
                            <span className="text-stone-400 font-normal">
                              / ₹{(project.fundingGoal || 0).toLocaleString('en-IN')}
                            </span>
                          </span>
                        </div>
                        <Progress
                          value={Math.min(pct, 100)}
                          className="h-2 bg-stone-100"
                        />
                      </div>

                      {/* Metadata Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase flex items-center gap-1">
                            <CurrencyRupeeIcon className="w-3 h-3 text-[#8d4624]" />
                            Min. Ticket
                          </span>
                          <p className="text-xs font-bold text-stone-900 mt-0.5 truncate">
                            ₹{(project.minimumInvestment || 0).toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase block">
                            Equity
                          </span>
                          <p className="text-xs font-bold text-stone-900 mt-0.5">
                            {project.equityOffered}%
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase flex items-center gap-1">
                            <CalendarIcon className="w-3 h-3 text-[#8d4624]" />
                            Days Left
                          </span>
                          <p className="text-xs font-bold text-stone-900 mt-0.5">
                            {daysLeft > 0 ? daysLeft : 0}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase flex items-center gap-1">
                            <UsersIcon className="w-3 h-3 text-[#8d4624]" />
                            Investors
                          </span>
                          <p className="text-xs font-bold text-stone-900 mt-0.5">
                            {project.totalInvestors || 0}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer Tags & Action */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#8d4624]/10">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="border-[#8d4624]/25 text-[#8d4624] text-[10px] font-semibold"
                        >
                          {project.startupId?.stage || 'Growth'}
                        </Badge>
                        <Badge className="bg-[#f5e9dd] text-[#8d4624] border-none text-[10px] font-semibold">
                          {project.startupId?.industry || 'General'}
                        </Badge>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => setViewingProject(project)}
                        className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9 px-4 gap-1.5 shadow-xs"
                      >
                        <EyeIcon className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DashboardLayout>

      {/* Project Detail Dossier Modal */}
      <Dialog
        open={!!viewingProject}
        onOpenChange={(open) => !open && setViewingProject(null)}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] p-0 flex flex-col rounded-3xl border border-[#8d4624]/20 bg-[#f5e9dd]/95 backdrop-blur-md shadow-2xl overflow-hidden">
          {viewingProject && (
            <>
              {/* Solid Terracotta Header */}
              <div className="bg-[#8d4624] text-white p-6 shrink-0 flex items-center justify-between gap-4">
                <div>
                  <DialogTitle className="text-xl font-bold text-white">
                    {viewingProject.projectName}
                  </DialogTitle>
                  <div className="flex flex-wrap items-center gap-2 mt-1.5">
                    {viewingProject.startupId?.industry && (
                      <Badge className="bg-white/20 text-white hover:bg-white/30 border-none text-[11px]">
                        {viewingProject.startupId.industry}
                      </Badge>
                    )}
                    {viewingProject.startupId?.stage && (
                      <Badge className="bg-white/20 text-white hover:bg-white/30 border-none text-[11px]">
                        {viewingProject.startupId.stage}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] text-white/70 uppercase block">
                    Equity Offered
                  </span>
                  <span className="text-lg font-bold text-white">
                    {viewingProject.equityOffered}%
                  </span>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
                {/* Investment Overview */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                    <CurrencyRupeeIcon className="w-4 h-4" /> Investment Overview
                  </h4>
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Funding Goal
                        </span>
                        <p className="text-base font-bold text-stone-900 mt-0.5">
                          ₹{(viewingProject.fundingGoal || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Current Funding
                        </span>
                        <p className="text-base font-bold text-emerald-700 mt-0.5">
                          ₹{(viewingProject.currentFunding || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Remaining
                        </span>
                        <p className="text-base font-bold text-[#8d4624] mt-0.5">
                          ₹
                          {Math.max(
                            0,
                            (viewingProject.fundingGoal || 0) -
                              (viewingProject.currentFunding || 0)
                          ).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <Progress
                      value={Math.min(
                        viewingProject.fundingPercentage || 0,
                        100
                      )}
                      className="h-2 bg-stone-200/70"
                    />

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#8d4624]/10 text-xs">
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Min. Ticket
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5">
                          ₹
                          {(
                            viewingProject.minimumInvestment || 0
                          ).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Equity Offered
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5">
                          {viewingProject.equityOffered}%
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Valuation
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5">
                          ₹
                          {(
                            (viewingProject.valuationAmount || 0) / 10000000
                          ).toFixed(1)}{' '}
                          Cr
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Investors
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5">
                          {viewingProject.totalInvestors || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Project Details */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                    <BuildingOfficeIcon className="w-4 h-4" /> Project Details
                  </h4>
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3 text-xs">
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Description
                      </span>
                      <p className="text-sm text-stone-700 mt-0.5 leading-relaxed">
                        {viewingProject.projectDescription}
                      </p>
                    </div>
                    {viewingProject.fundingPurpose && (
                      <div className="pt-2 border-t border-[#8d4624]/10">
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Use of Capital
                        </span>
                        <p className="text-stone-700 mt-0.5 leading-relaxed">
                          {viewingProject.fundingPurpose}
                        </p>
                      </div>
                    )}
                    {viewingProject.revenueModel && (
                      <div className="pt-2 border-t border-[#8d4624]/10">
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Revenue Model
                        </span>
                        <p className="text-stone-700 mt-0.5 leading-relaxed">
                          {viewingProject.revenueModel}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Financials */}
                {(viewingProject.currentRevenue > 0 ||
                  viewingProject.projectedRevenue > 0 ||
                  viewingProject.monthlyBurnRate > 0 ||
                  viewingProject.customerBase > 0) && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                      <ChartBarIcon className="w-4 h-4" /> Financials &amp; Traction
                    </h4>
                    <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 grid grid-cols-2 gap-3 text-xs">
                      {viewingProject.currentRevenue > 0 && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Current Revenue
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            ₹{viewingProject.currentRevenue.toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                      {viewingProject.projectedRevenue > 0 && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Projected Revenue
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            ₹{viewingProject.projectedRevenue.toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                      {viewingProject.monthlyBurnRate > 0 && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Monthly Burn Rate
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            ₹{viewingProject.monthlyBurnRate.toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                      {viewingProject.customerBase > 0 && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Customer Base
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            {viewingProject.customerBase.toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Team */}
                {(viewingProject.keyTeamMembers?.length > 0 ||
                  viewingProject.teamSize) && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                      <UsersIcon className="w-4 h-4" /> Team
                    </h4>
                    <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3 text-xs">
                      {viewingProject.teamSize && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Team Size
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            {viewingProject.teamSize} members
                          </p>
                        </div>
                      )}
                      {viewingProject.keyTeamMembers?.length > 0 && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block mb-1.5">
                            Key Team Members
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {viewingProject.keyTeamMembers.map((member, idx) => (
                              <Badge
                                key={idx}
                                variant="outline"
                                className="border-[#8d4624]/30 text-[#8d4624] text-[11px] bg-white/50"
                              >
                                {member}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Market */}
                {(viewingProject.marketSize ||
                  viewingProject.competitiveAdvantage) && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                      <LightBulbIcon className="w-4 h-4" /> Market &amp; Competition
                    </h4>
                    <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3 text-xs">
                      {viewingProject.marketSize && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Market Size
                          </span>
                          <p className="text-stone-700 mt-0.5 leading-relaxed">
                            {viewingProject.marketSize}
                          </p>
                        </div>
                      )}
                      {viewingProject.competitiveAdvantage && (
                        <div className="pt-2 border-t border-[#8d4624]/10">
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Competitive Advantage
                          </span>
                          <p className="text-stone-700 mt-0.5 leading-relaxed">
                            {viewingProject.competitiveAdvantage}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="p-4 bg-white/70 border-t border-[#8d4624]/15 shrink-0 flex items-center justify-end gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => setViewingProject(null)}
                  className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs px-4"
                >
                  Close
                </Button>
                <Button
                  variant="outline"
                  disabled={removingId === viewingProject.id}
                  onClick={() => handleUnsaveProject(viewingProject.id)}
                  className="rounded-xl border-[#8d4624]/30 text-stone-600 hover:text-red-600 hover:bg-red-50 hover:border-red-200 text-xs px-4 gap-1.5"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </Button>
                <Button
                  onClick={() => {
                    setViewingProject(null);
                    navigate('/browse-projects');
                  }}
                  className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-5"
                >
                  Invest Now
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Floating Status Notification */}
      <AnimatePresence>
        {message && (
          <motion.div
            key="saved-projects-toast"
            variants={toastVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.25 }}
            className="fixed top-6 right-6 z-50 w-full max-w-sm"
          >
            <div
              className={`p-4 rounded-2xl shadow-xl text-xs font-semibold backdrop-blur-md border ${
                message.toLowerCase().includes('removed')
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

export default SavedProjects;