import { useState, useEffect, useMemo } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase';
import {
  collection,
  query,
  getDocs,
  doc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  getDoc,
} from 'firebase/firestore';
import DashboardLayout from '../../components/DashboardLayout';
import InvestorSidebar from '../../components/InvestorSidebar';
import {
  MagnifyingGlassIcon,
  FunnelIcon,
  UsersIcon,
  CheckCircleIcon,
  BookmarkIcon,
  EyeIcon,
  BuildingOfficeIcon,
  LightBulbIcon,
  CurrencyRupeeIcon,
  ChartBarIcon,
  LinkIcon,
  ArrowTopRightOnSquareIcon
} from '@heroicons/react/24/outline';
import { BookmarkIcon as BookmarkSolidIcon } from '@heroicons/react/24/solid';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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

const BrowseProjects = () => {
  const { currentUser } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  const [investmentAmount, setInvestmentAmount] = useState('');
  const [investing, setInvesting] = useState(false);
  const [investmentSuccess, setInvestmentSuccess] = useState(false);
  const [savedProjects, setSavedProjects] = useState([]);
  const [savingProject, setSavingProject] = useState(null);
  const [viewingProject, setViewingProject] = useState(null);
  const [message, setMessage] = useState('');

  const categories = [
    'all',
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

  const showToast = (text, duration = 3500) => {
    setMessage(text);
    setTimeout(() => setMessage(''), duration);
  };

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const projectsQuery = query(collection(db, 'investment-projects'));
        const projectsSnapshot = await getDocs(projectsQuery);
        const projectsData = projectsSnapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));

        const enhancedProjects = await Promise.all(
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
                const startupRef = doc(db, 'startups', startupIdString);
                const startupSnap = await getDoc(startupRef);
                if (startupSnap.exists()) {
                  const startupData = startupSnap.data();
                  return {
                    ...project,
                    startupId: {
                      id: startupIdString,
                      ...startupData,
                    },
                  };
                }
              } catch (err) {
                console.error(
                  'Error fetching startup for project',
                  project.id,
                  err
                );
              }
            }

            return project;
          })
        );

        setProjects(enhancedProjects);
      } catch (error) {
        console.error('Error fetching projects:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();

    const handleFocus = () => fetchProjects();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  useEffect(() => {
    const fetchSavedProjects = async () => {
      if (!currentUser?.uid) return;
      try {
        const userRef = doc(db, 'users', currentUser.uid);
        const userDoc = await getDoc(userRef);
        if (userDoc.exists()) {
          setSavedProjects(userDoc.data().savedProjects || []);
        }
      } catch (error) {
        console.error('Error fetching saved projects:', error);
      }
    };

    fetchSavedProjects();
  }, [currentUser]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return projects.filter((project) => {
      const name = (
        project.projectName ||
        project.startupId?.name ||
        ''
      ).toLowerCase();
      const desc = (project.projectDescription || '').toLowerCase();
      const founder = (project.startupId?.founderName || '').toLowerCase();
      const matchesSearch =
        !q || name.includes(q) || desc.includes(q) || founder.includes(q);
      const matchesCategory =
        selectedCategory === 'all' ||
        project.startupId?.industry === selectedCategory;
      const isActive =
        project.status === 'active' || project.status === 'funded';
      return matchesSearch && matchesCategory && isActive;
    });
  }, [projects, searchQuery, selectedCategory]);

  const handleInvest = async () => {
    if (!investmentAmount || !selectedProject) return;

    const amount = parseFloat(investmentAmount);
    if (Number.isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid investment amount.');
      return;
    }

    if (amount < selectedProject.minimumInvestment) {
      showToast(
        `Minimum investment is ₹${selectedProject.minimumInvestment.toLocaleString('en-IN')}.`
      );
      return;
    }

    if (
      selectedProject.maximumInvestment &&
      amount > selectedProject.maximumInvestment
    ) {
      showToast(
        `Maximum investment is ₹${selectedProject.maximumInvestment.toLocaleString('en-IN')}.`
      );
      return;
    }

    const remainingFunding =
      selectedProject.fundingGoal - (selectedProject.currentFunding || 0);
    if (amount > remainingFunding) {
      showToast(
        `Only ₹${remainingFunding.toLocaleString('en-IN')} remaining in this round.`
      );
      return;
    }

    setInvesting(true);

    try {
      const projectRef = doc(db, 'investment-projects', selectedProject.id);
      const newFunding = (selectedProject.currentFunding || 0) + amount;
      const newFundingPercentage =
        (newFunding / selectedProject.fundingGoal) * 100;

      const equityPercentage =
        selectedProject.fundingGoal > 0 && selectedProject.equityOffered
          ? (amount / selectedProject.fundingGoal) *
            selectedProject.equityOffered
          : 0;

      const newInvestorEntry = {
        investorId: currentUser.uid,
        investorName: currentUser.displayName || currentUser.email,
        amount,
        equityPercentage,
        date: new Date(),
      };

      const existingInvestors = Array.isArray(selectedProject.investors)
        ? selectedProject.investors
        : [];
      const uniqueInvestorIds = new Set([
        ...existingInvestors.map((inv) => inv.investorId),
        currentUser.uid,
      ]);
      const newTotalInvestors = uniqueInvestorIds.size;

      await updateDoc(projectRef, {
        currentFunding: newFunding,
        fundingPercentage: newFundingPercentage,
        investors: arrayUnion(newInvestorEntry),
        totalInvestors: newTotalInvestors,
      });

      setInvestmentSuccess(true);

      setProjects((prevProjects) =>
        prevProjects.map((p) =>
          p.id === selectedProject.id
            ? {
                ...p,
                currentFunding: newFunding,
                fundingPercentage: newFundingPercentage,
                totalInvestors: newTotalInvestors,
                investors: [...existingInvestors, newInvestorEntry],
              }
            : p
        )
      );

      setSelectedProject((prev) =>
        prev
          ? {
              ...prev,
              currentFunding: newFunding,
              fundingPercentage: newFundingPercentage,
              totalInvestors: newTotalInvestors,
              investors: [...existingInvestors, newInvestorEntry],
            }
          : prev
      );

      setTimeout(() => {
        setSelectedProject(null);
        setInvestmentAmount('');
        setInvestmentSuccess(false);
      }, 2000);
    } catch (error) {
      console.error('Error investing:', error);
      showToast('Failed to process investment. Please try again.');
    } finally {
      setInvesting(false);
    }
  };

  const handleSaveProject = async (projectId, e) => {
    if (e) e.stopPropagation();
    if (!currentUser?.uid || !projectId) return;
    setSavingProject(projectId);

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const isSaved = savedProjects.includes(projectId);

      if (isSaved) {
        await updateDoc(userRef, {
          savedProjects: arrayRemove(projectId),
        });
        setSavedProjects((prev) => prev.filter((id) => id !== projectId));
        showToast('Removed from saved projects.');
      } else {
        await updateDoc(userRef, {
          savedProjects: arrayUnion(projectId),
        });
        setSavedProjects((prev) => [...prev, projectId]);
        showToast('Project saved successfully.');
      }
    } catch (error) {
      console.error('Error saving project:', error);
      showToast('Failed to update saved status.');
    } finally {
      setSavingProject(null);
    }
  };

  const sidebar = useMemo(() => <InvestorSidebar />, []);

  const inputClass =
    'h-11 rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] focus-visible:border-[#8d4624] text-stone-900 placeholder:text-stone-400';

  return (
    <>
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-6 pb-20">
          {/* Header */}
          {/* <div className="pt-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              Investment <span className="text-[#8d4624]">Opportunities</span>
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-stone-500">
              Discover vetted women-led ventures, review equity terms, and deploy capital
            </p>
          </div> */}

          {/* Search & Industry Filter */}
          <div className="space-y-4">
            <div className="relative">
              <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
              <Input
                type="text"
                placeholder="Search by venture name, founder, or thesis..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${inputClass} pl-10`}
              />
            </div>

            <div className="p-3 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-2.5">
              <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                <FunnelIcon className="w-3.5 h-3.5 text-[#8d4624]" />
                <span>Industry Sector</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-[#8d4624] text-white shadow-xs'
                          : 'text-stone-600 hover:text-[#8d4624] hover:bg-[#8d4624]/10'
                      }`}
                    >
                      {category === 'all' ? 'All Industries' : category}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Results Count */}
          {!loading && (
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                {filteredProjects.length}{' '}
                {filteredProjects.length === 1
                  ? 'Opportunity Available'
                  : 'Opportunities Available'}
              </p>
            </div>
          )}

          {/* Projects Grid / Loading / Empty State */}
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
                    <Skeleton className="h-8 w-16 rounded-xl bg-stone-200/60" />
                  </div>
                  <Skeleton className="h-10 w-full rounded-md bg-stone-200/60" />
                  <Skeleton className="h-2 w-full rounded-full bg-stone-200/60" />
                  <div className="grid grid-cols-2 gap-2.5">
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                    <Skeleton className="h-12 rounded-xl bg-stone-200/50" />
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-[#8d4624]/10">
                    <Skeleton className="h-5 w-24 rounded-md bg-stone-200/60" />
                    <div className="flex gap-2">
                      <Skeleton className="h-9 w-24 rounded-xl bg-stone-200/60" />
                      <Skeleton className="h-9 w-24 rounded-xl bg-stone-200/70" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-16 p-8 rounded-3xl border border-[#8d4624]/20">
              <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                <MagnifyingGlassIcon className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-stone-900">
                No Investment Opportunities Found
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                {projects.length === 0
                  ? 'No ventures are currently raising capital on the platform.'
                  : 'Try searching with broader terms or clearing your active industry filter.'}
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {filteredProjects.map((project) => {
                const remainingFunding =
                  (project.fundingGoal || 0) - (project.currentFunding || 0);
                const remainingDays = project.fundingDeadline
                  ? Math.ceil(
                      (new Date(project.fundingDeadline) - new Date()) /
                        (1000 * 60 * 60 * 24)
                    )
                  : 0;
                const pct = Math.round(project.fundingPercentage || 0);
                const isSaved = savedProjects.includes(project.id);

                const projectTitle =
                  project.projectName ||
                  project.startupId?.name ||
                  project.name ||
                  'Untitled Venture';

                const founderDisplay =
                  project.startupId?.founderName ||
                  project.startupId?.name ||
                  `${project.startupId?.firstName || ''} ${
                    project.startupId?.lastName || ''
                  }`.trim() ||
                  project.startupId?.ownerName ||
                  project.startupId?.email ||
                  'Entrepreneur';

                return (
                  <div
                    key={project.id}
                    className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/40 transition-all flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-4">
                      {/* Card Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-bold text-stone-900 truncate">
                            {projectTitle}
                          </h3>
                          <p className="text-xs text-[#8d4624] font-medium truncate mt-0.5">
                            by {founderDisplay}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 text-[11px] font-semibold gap-1">
                            <UsersIcon className="w-3.5 h-3.5" />
                            <span>{project.totalInvestors || 0}</span>
                          </Badge>

                          <button
                            type="button"
                            onClick={(e) => handleSaveProject(project.id, e)}
                            disabled={savingProject === project.id}
                            className="p-2 rounded-xl border border-[#8d4624]/20 hover:bg-[#f5e9dd]/60 transition-colors"
                            title={isSaved ? 'Remove bookmark' : 'Save project'}
                          >
                            {isSaved ? (
                              <BookmarkSolidIcon className="w-4 h-4 text-[#8d4624]" />
                            ) : (
                              <BookmarkIcon className="w-4 h-4 text-stone-500 hover:text-[#8d4624]" />
                            )}
                          </button>
                        </div>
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
                        <div className="flex justify-between text-[11px] text-stone-500">
                          <span>
                            Remaining: ₹{Math.max(0, remainingFunding).toLocaleString('en-IN')}
                          </span>
                          <span>
                            {remainingDays > 0
                              ? `${remainingDays} days left`
                              : 'Closing soon'}
                          </span>
                        </div>
                      </div>

                      {/* Terms Grid */}
                      <div className="grid grid-cols-3 gap-2.5">
                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase block">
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
                          <span className="text-[10px] font-semibold text-stone-400 uppercase block">
                            Valuation
                          </span>
                          <p className="text-xs font-bold text-stone-900 mt-0.5 truncate">
                            ₹{((project.valuationAmount || 0) / 10000000).toFixed(1)} Cr
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer Tags & Actions */}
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

                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewingProject(project)}
                          className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs font-semibold h-9 px-3.5 gap-1.5"
                        >
                          <EyeIcon className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            setInvestmentAmount('');
                            setInvestmentSuccess(false);
                            setSelectedProject(project);
                          }}
                          className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9 px-4 shadow-xs"
                        >
                          Invest Now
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

      {/* Invest Modal */}
      <Dialog
        open={!!selectedProject}
        onOpenChange={(open) => {
          if (!open && !investing) {
            setSelectedProject(null);
            setInvestmentAmount('');
            setInvestmentSuccess(false);
          }
        }}
      >
        <DialogContent className="max-w-xl rounded-3xl bg-[#f5e9dd]/95 backdrop-blur-md border border-[#8d4624]/20 p-6 sm:p-8">
          {selectedProject &&
            (investmentSuccess ? (
              <div className="text-center py-8 space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
                  <CheckCircleIcon className="w-8 h-8" />
                </div>
                <DialogTitle className="text-xl font-bold text-stone-900">
                  Investment Confirmed
                </DialogTitle>
                <p className="text-xs text-stone-600 max-w-sm mx-auto leading-relaxed">
                  Your capital commitment to{' '}
                  <span className="font-semibold text-stone-900">
                    {selectedProject.projectName}
                  </span>{' '}
                  has been recorded in your portfolio.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="border-b border-[#8d4624]/15 pb-3">
                  <DialogTitle className="text-xl font-bold text-stone-900">
                    Invest in {selectedProject.projectName}
                  </DialogTitle>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Review round parameters and specify your investment ticket
                  </p>
                </div>

                {/* Round Summary */}
                <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Funding Goal
                      </span>
                      <p className="font-bold text-stone-900 mt-0.5">
                        ₹{(selectedProject.fundingGoal || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Raised
                      </span>
                      <p className="font-bold text-emerald-700 mt-0.5">
                        ₹{(selectedProject.currentFunding || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Remaining
                      </span>
                      <p className="font-bold text-[#8d4624] mt-0.5">
                        ₹
                        {Math.max(
                          0,
                          (selectedProject.fundingGoal || 0) -
                            (selectedProject.currentFunding || 0)
                        ).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Valuation
                      </span>
                      <p className="font-bold text-stone-900 mt-0.5">
                        ₹
                        {(
                          (selectedProject.valuationAmount || 0) / 10000000
                        ).toFixed(2)}{' '}
                        Cr
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-[#8d4624]/10 text-xs">
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Min. Investment
                      </span>
                      <p className="font-semibold text-stone-900 mt-0.5">
                        ₹
                        {(
                          selectedProject.minimumInvestment || 0
                        ).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Total Equity Pool
                      </span>
                      <p className="font-semibold text-stone-900 mt-0.5">
                        {selectedProject.equityOffered}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Amount Input */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-stone-600">
                    Investment Amount (₹ INR) *
                  </Label>
                  <Input
                    type="number"
                    value={investmentAmount}
                    onChange={(e) => setInvestmentAmount(e.target.value)}
                    placeholder={`Minimum ₹${(
                      selectedProject.minimumInvestment || 0
                    ).toLocaleString('en-IN')}`}
                    className={`${inputClass} bg-white/60`}
                    disabled={investing}
                  />
                  {investmentAmount && parseFloat(investmentAmount) > 0 && (
                    <p className="text-xs text-[#8d4624] font-semibold">
                      Estimated equity allocation:{' '}
                      {(
                        (parseFloat(investmentAmount) /
                          selectedProject.fundingGoal) *
                        selectedProject.equityOffered
                      ).toFixed(4)}
                      %
                    </p>
                  )}
                </div>

                {/* Modal Actions */}
                <div className="flex justify-end gap-2.5 pt-3 border-t border-[#8d4624]/15">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={investing}
                    onClick={() => setSelectedProject(null)}
                    className="rounded-xl text-xs border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 px-5 h-10"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={investing || !investmentAmount}
                    onClick={handleInvest}
                    className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-6 h-10 shadow-xs"
                  >
                    {investing ? 'Processing...' : 'Confirm Investment'}
                  </Button>
                </div>
              </div>
            ))}
        </DialogContent>
      </Dialog>

      {/* Detailed Project Dossier Modal */}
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
                {/* Round Metrics */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                    <CurrencyRupeeIcon className="w-4 h-4" /> Round Overview
                  </h4>
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Funding Goal
                        </span>
                        <p className="text-sm font-bold text-stone-900 mt-0.5">
                          ₹{(viewingProject.fundingGoal || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Raised
                        </span>
                        <p className="text-sm font-bold text-emerald-700 mt-0.5">
                          ₹{(viewingProject.currentFunding || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Min. Ticket
                        </span>
                        <p className="text-sm font-bold text-stone-900 mt-0.5">
                          ₹
                          {(
                            viewingProject.minimumInvestment || 0
                          ).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Valuation
                        </span>
                        <p className="text-sm font-bold text-[#8d4624] mt-0.5">
                          ₹
                          {(
                            (viewingProject.valuationAmount || 0) / 10000000
                          ).toFixed(1)}{' '}
                          Cr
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
                  </div>
                </div>

                {/* Venture Summary */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                    <BuildingOfficeIcon className="w-4 h-4" /> Venture Summary
                  </h4>
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3">
                    <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                      {viewingProject.projectDescription}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2.5 border-t border-[#8d4624]/10 text-xs">
                      {viewingProject.startupId?.founderName && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Founder
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            {viewingProject.startupId.founderName}
                          </p>
                        </div>
                      )}
                      {viewingProject.startupId?.location && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Location
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            {viewingProject.startupId.location}
                          </p>
                        </div>
                      )}
                      {viewingProject.startupId?.teamSize && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Team Size
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            {viewingProject.startupId.teamSize} members
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Problem & Solution */}
                {(viewingProject.problemStatement ||
                  viewingProject.startupId?.problemStatement ||
                  viewingProject.solution ||
                  viewingProject.startupId?.solution) && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                      <LightBulbIcon className="w-4 h-4" /> Strategy &amp; Solution
                    </h4>
                    <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3 text-xs">
                      {(viewingProject.problemStatement ||
                        viewingProject.startupId?.problemStatement) && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Problem Statement
                          </span>
                          <p className="text-stone-700 mt-0.5 leading-relaxed">
                            {viewingProject.problemStatement ||
                              viewingProject.startupId?.problemStatement}
                          </p>
                        </div>
                      )}
                      {(viewingProject.solution ||
                        viewingProject.startupId?.solution) && (
                        <div className="pt-2 border-t border-[#8d4624]/10">
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Solution
                          </span>
                          <p className="text-stone-700 mt-0.5 leading-relaxed">
                            {viewingProject.solution ||
                              viewingProject.startupId?.solution}
                          </p>
                        </div>
                      )}
                      {(viewingProject.targetMarket ||
                        viewingProject.startupId?.targetMarket) && (
                        <div className="pt-2 border-t border-[#8d4624]/10">
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Target Market
                          </span>
                          <p className="text-stone-700 mt-0.5 leading-relaxed">
                            {viewingProject.targetMarket ||
                              viewingProject.startupId?.targetMarket}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Financials & Traction */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                    <ChartBarIcon className="w-4 h-4" /> Financials &amp; Traction
                  </h4>
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-3 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div>
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Current Revenue
                        </span>
                        <p className="font-semibold text-stone-900 mt-0.5">
                          ₹
                          {(
                            viewingProject.currentRevenue ??
                            viewingProject.startupId?.currentRevenue ??
                            0
                          ).toLocaleString('en-IN')}
                        </p>
                      </div>
                      {(viewingProject.projectedRevenue ||
                        viewingProject.startupId?.projectedRevenue) && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Projected Revenue
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            ₹
                            {Number(
                              viewingProject.projectedRevenue ||
                                viewingProject.startupId?.projectedRevenue
                            ).toLocaleString('en-IN')}
                          </p>
                        </div>
                      )}
                      {(viewingProject.revenueModel ||
                        viewingProject.startupId?.revenueModel) && (
                        <div>
                          <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                            Revenue Model
                          </span>
                          <p className="font-semibold text-stone-900 mt-0.5">
                            {viewingProject.revenueModel ||
                              viewingProject.startupId?.revenueModel}
                          </p>
                        </div>
                      )}
                    </div>

                    {(viewingProject.investmentUse ||
                      viewingProject.startupId?.investmentUse) && (
                      <div className="pt-2 border-t border-[#8d4624]/10">
                        <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                          Use of Capital
                        </span>
                        <p className="text-stone-700 mt-0.5 leading-relaxed">
                          {viewingProject.investmentUse ||
                            viewingProject.startupId?.investmentUse}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Links */}
                {(viewingProject.startupId?.website ||
                  viewingProject.pitchDeckUrl ||
                  viewingProject.startupId?.pitchDeck) && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                      <LinkIcon className="w-4 h-4" /> Documents &amp; Links
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {viewingProject.startupId?.website && (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs gap-1.5 bg-white/50"
                        >
                          <a
                            href={viewingProject.startupId.website}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>Website</span>
                            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                          </a>
                        </Button>
                      )}
                      {(viewingProject.pitchDeckUrl ||
                        viewingProject.startupId?.pitchDeck) && (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs gap-1.5 bg-white/50"
                        >
                          <a
                            href={
                              viewingProject.pitchDeckUrl ||
                              viewingProject.startupId?.pitchDeck
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <span>Pitch Deck</span>
                            <ArrowTopRightOnSquareIcon className="w-3.5 h-3.5" />
                          </a>
                        </Button>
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
                  onClick={(e) => handleSaveProject(viewingProject.id, e)}
                  className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs px-4 gap-1.5"
                >
                  {savedProjects.includes(viewingProject.id) ? (
                    <>
                      <BookmarkSolidIcon className="w-4 h-4" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <BookmarkIcon className="w-4 h-4" />
                      <span>Save Project</span>
                    </>
                  )}
                </Button>
                <Button
                  onClick={() => {
                    const target = viewingProject;
                    setViewingProject(null);
                    setInvestmentAmount('');
                    setInvestmentSuccess(false);
                    setSelectedProject(target);
                  }}
                  className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold px-5"
                >
                  Invest in Project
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
            key="browse-projects-toast"
            variants={toastVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.25 }}
            className="fixed top-6 right-6 z-50 w-full max-w-sm"
          >
            <div
              className={`p-4 rounded-2xl shadow-xl text-xs font-semibold backdrop-blur-md border ${
                message.toLowerCase().includes('success') ||
                message.toLowerCase().includes('saved')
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

export default BrowseProjects;