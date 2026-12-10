import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { db } from '../../firebase';
import { collection, query, getDocs, doc, getDoc } from 'firebase/firestore';
import DashboardLayout from '../../components/DashboardLayout';
import InvestorSidebar from '../../components/InvestorSidebar';
import {
  BanknotesIcon,
  ChartBarIcon,
  BookmarkIcon,
  ArrowTrendingUpIcon,
  UsersIcon,
  BuildingOfficeIcon,
  ArrowUpRightIcon,
  UserCircleIcon
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

const InvestorDashboard = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalInvested: 0,
    activeInvestments: 0,
    savedProjects: 0,
    portfolioCompanies: 0,
    totalReturns: 0,
    totalEquity: 0,
  });
  const [recentInvestments, setRecentInvestments] = useState([]);
  const [trendingProjects, setTrendingProjects] = useState([]);
  const [investorProfile, setInvestorProfile] = useState(null);

  const profileCompletion = useMemo(() => {
    if (!investorProfile) return 0;

    const fields = [
      investorProfile.firstName,
      investorProfile.lastName,
      investorProfile.email,
      investorProfile.phone,
      investorProfile.bio,
      investorProfile.firm,
      investorProfile.address?.city,
      investorProfile.address?.state,
      investorProfile.address?.country,
      investorProfile.investmentAreas?.length > 0,
      investorProfile.investmentRange?.min,
      investorProfile.investmentRange?.max,
      investorProfile.investmentStage?.length > 0,
      investorProfile.socialMedia?.linkedIn,
    ];

    const filledFields = fields.filter(Boolean).length;
    return Math.round((filledFields / fields.length) * 100);
  }, [investorProfile]);

  const isProfileComplete = profileCompletion >= 100;

  useEffect(() => {
    const fetchData = async () => {
      if (!currentUser?.uid) {
        setLoading(false);
        return;
      }

      try {
        const profileRef = doc(db, 'users', currentUser.uid);
        const projectsQuery = query(collection(db, 'investment-projects'));

        const [profileSnap, projectsSnapshot] = await Promise.all([
          getDoc(profileRef),
          getDocs(projectsQuery),
        ]);

        const profileData = profileSnap.exists() ? profileSnap.data() : null;
        if (profileData) {
          setInvestorProfile(profileData);
        }

        const allProjects = projectsSnapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));

        let totalInvested = 0;
        let totalEquity = 0;
        let investmentCount = 0;
        const portfolioCompanies = new Set();
        let totalReturns = 0;
        const myInvestments = [];

        allProjects.forEach((project) => {
          const myInvestmentsInProject =
            project.investors?.filter(
              (inv) => inv.investorId === currentUser.uid
            ) || [];

          myInvestmentsInProject.forEach((investment) => {
            const investmentAmount = Number(investment.amount) || 0;
            const equityPercent = Number(investment.equityPercentage) || 0;

            let growthRate = 0.05;
            if (project.fundingPercentage >= 80) {
              growthRate = 0.2;
            } else if (project.fundingPercentage >= 50) {
              growthRate = 0.12;
            }

            const currentProjectValue = investmentAmount * (1 + growthRate);
            const estimatedReturn = currentProjectValue - investmentAmount;

            totalInvested += investmentAmount;
            totalEquity += equityPercent;
            totalReturns += estimatedReturn;
            investmentCount++;
            if (project.startupId) {
              portfolioCompanies.add(project.startupId);
            }

            const parsedDate =
              typeof investment.date?.toDate === 'function'
                ? investment.date.toDate()
                : investment.date
                ? new Date(investment.date)
                : new Date();

            myInvestments.push({
              ...project,
              myAmount: investmentAmount,
              myEquity: equityPercent,
              investmentDate: parsedDate,
            });
          });
        });

        myInvestments.sort((a, b) => b.investmentDate - a.investmentDate);
        setRecentInvestments(myInvestments.slice(0, 2));

        const trending = allProjects
          .filter((p) => p.status === 'active')
          .sort(
            (a, b) => (b.fundingPercentage || 0) - (a.fundingPercentage || 0)
          )
          .slice(0, 4);
        setTrendingProjects(trending);

        const savedProjects = profileData?.savedProjects || [];

        setStats({
          totalInvested,
          activeInvestments: investmentCount,
          savedProjects: savedProjects.length,
          portfolioCompanies: portfolioCompanies.size,
          totalReturns,
          totalEquity,
        });
      } catch (error) {
        console.error('Error fetching investor dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    const handleFocus = () => fetchData();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [currentUser]);

  const sidebar = useMemo(() => <InvestorSidebar />, []);

  const getDisplayName = () => {
    if (investorProfile?.firstName) return investorProfile.firstName;
    if (currentUser?.displayName) return currentUser.displayName.split(' ')[0];
    return currentUser?.email?.split('@')[0] || 'Investor';
  };

  if (loading) {
    return (
      <DashboardLayout sidebar={sidebar}>
        <div className="space-y-10 pb-16">
          {/* Welcome Header Skeleton */}
          <div className="pt-2 space-y-2">
            <Skeleton className="h-10 w-64 sm:w-96 rounded-xl bg-stone-200/60" />
            <Skeleton className="h-4 w-72 sm:w-80 rounded-lg bg-stone-200/60" />
          </div>

          {/* Metrics Strip Skeleton */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="p-5 rounded-2xl bg-white/60 border border-stone-200/60 space-y-2"
              >
                <Skeleton className="h-3 w-24 rounded-md bg-stone-200/60" />
                <Skeleton className="h-8 w-20 rounded-lg bg-stone-200/70" />
              </div>
            ))}
          </div>

          {/* Main Grid Skeleton */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="p-6 rounded-2xl bg-white/70 border border-stone-200/80 space-y-4">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-44 rounded-lg bg-stone-200/70" />
                  <Skeleton className="h-4 w-16 rounded-md bg-stone-200/60" />
                </div>
                <Skeleton className="h-16 w-full rounded-xl bg-stone-200/50" />
                <Skeleton className="h-16 w-full rounded-xl bg-stone-200/50" />
              </div>

              <div className="p-6 rounded-2xl bg-white/70 border border-stone-200/80 space-y-4">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-48 rounded-lg bg-stone-200/70" />
                  <Skeleton className="h-4 w-16 rounded-md bg-stone-200/60" />
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  <Skeleton className="h-32 rounded-xl bg-stone-200/50" />
                  <Skeleton className="h-32 rounded-xl bg-stone-200/50" />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-white/70 border border-stone-200/80 space-y-4">
                <Skeleton className="h-5 w-40 rounded-lg bg-stone-200/70" />
                <Skeleton className="h-10 w-full rounded-md bg-stone-200/50" />
                <Skeleton className="h-10 w-full rounded-md bg-stone-200/50" />
              </div>
              <div className="p-6 rounded-2xl bg-white/70 border border-stone-200/80 space-y-3">
                <Skeleton className="h-5 w-32 rounded-lg bg-stone-200/70" />
                <Skeleton className="h-2 w-full rounded-full bg-stone-200/60" />
                <Skeleton className="h-9 w-full rounded-xl bg-stone-200/70" />
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout sidebar={sidebar}>
      <div className="space-y-10 pb-16">
        {/* Clean Welcome Header */}
        <div className="pt-2">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
            Welcome back, <span className="text-[#8d4624]">{getDisplayName()}</span>
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Investment portfolio performance, active positions, and vetted deal flow
          </p>
        </div>

        {/* Floating Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
                Total Invested
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <BanknotesIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-stone-900">
              ₹{stats.totalInvested.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
                Investments
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <ChartBarIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-stone-900">
              {stats.activeInvestments}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
                Companies
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <BuildingOfficeIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-stone-900">
              {stats.portfolioCompanies}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
                Saved Deals
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <BookmarkIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-stone-900">
              {stats.savedProjects}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-white/60 dark:bg-stone-900/40 backdrop-blur-lg border border-stone-200/60 shadow-xs space-y-2 col-span-2 md:col-span-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-stone-500 uppercase tracking-wider">
                Total Equity
              </span>
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <ArrowTrendingUpIcon className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl sm:text-3xl font-black text-[#8d4624]">
              {stats.totalEquity.toFixed(2)}%
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Column - Recent Investments & Trending */}
          <div className="lg:col-span-2 space-y-8">
            {/* Recent Investments */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                    Recent Investments
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Latest capital allocations and equity stakes
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/investments')}
                  className="text-xs text-[#8d4624] hover:bg-[#f5e9dd] font-semibold rounded-xl"
                >
                  View All
                </Button>
              </div>

              {recentInvestments.length > 0 ? (
                <div className="space-y-3">
                  {recentInvestments.map((investment, index) => {
                    const myAmount = Number(investment.myAmount) || 0;
                    const myEquity = Number(investment.myEquity) || 0;
                    return (
                      <div
                        key={`${investment.id || 'project'}-${
                          investment.investmentDate?.getTime?.() || index
                        }`}
                        className="p-5 rounded-2xl bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl border border-stone-200/80 hover:border-[#8d4624]/40 shadow-xs transition-all flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <h3 className="text-base font-bold text-stone-900 truncate">
                            {investment.projectName}
                          </h3>
                          <p className="text-xs text-stone-500 mt-0.5">
                            Invested on{' '}
                            {new Date(
                              investment.investmentDate
                            ).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-base font-black text-stone-900">
                            ₹{myAmount.toLocaleString('en-IN')}
                          </div>
                          <Badge className="mt-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold">
                            {myEquity.toFixed(2)}% equity
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-10 rounded-2xl border border-dashed border-stone-300 text-center bg-white/40 backdrop-blur-sm">
                  <div className="w-11 h-11 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                    <BanknotesIcon className="w-5 h-5" />
                  </div>
                  <h4 className="text-base font-semibold text-stone-900">
                    No Investments Yet
                  </h4>
                  <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                    Explore vetted women-led ventures actively raising capital on the platform.
                  </p>
                  <Button
                    onClick={() => navigate('/browse-projects')}
                    className="mt-4 bg-[#8d4624] hover:bg-[#72371c] text-white text-xs rounded-xl px-5 font-semibold"
                  >
                    Browse Projects
                  </Button>
                </div>
              )}
            </div>

            {/* Trending Investment Opportunities */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                    Trending Opportunities
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    High-momentum fundraising campaigns open for investment
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/browse-projects')}
                  className="text-xs text-[#8d4624] hover:bg-[#f5e9dd] font-semibold rounded-xl"
                >
                  View All
                </Button>
              </div>

              {trendingProjects.length > 0 ? (
                <div className="grid md:grid-cols-2 gap-4">
                  {trendingProjects.map((project) => {
                    const pct = Math.round(project.fundingPercentage || 0);
                    return (
                      <div
                        key={project.id}
                        onClick={() => navigate('/browse-projects')}
                        className="group p-5 rounded-2xl bg-white/70 dark:bg-stone-900/60 backdrop-blur-xl border border-stone-200/80 hover:border-[#8d4624]/40 shadow-xs hover:shadow-xl transition-all duration-300 cursor-pointer space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base font-bold text-stone-900 group-hover:text-[#8d4624] transition-colors truncate">
                              {project.projectName}
                            </h3>
                            <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                              <UsersIcon className="w-3.5 h-3.5 text-stone-400" />
                              <span>{project.totalInvestors || 0} investors</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/20 text-[11px] font-semibold">
                              {pct}%
                            </Badge>
                            <div className="w-7 h-7 rounded-full flex items-center justify-center bg-stone-100 text-stone-400 group-hover:bg-[#8d4624] group-hover:text-white transition-colors">
                              <ArrowUpRightIcon className="w-3.5 h-3.5" />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 pt-1">
                          <Progress
                            value={Math.min(pct, 100)}
                            className="h-1.5 bg-stone-100"
                          />
                          <div className="flex items-center justify-between text-xs pt-0.5">
                            <span className="text-stone-500">
                              Goal: ₹
                              {(
                                (Number(project.fundingGoal) || 0) / 100000
                              ).toFixed(1)}
                              L
                            </span>
                            <span className="font-bold text-[#8d4624]">
                              Raised: ₹
                              {(
                                (Number(project.currentFunding) || 0) / 100000
                              ).toFixed(1)}
                              L
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-8 rounded-2xl border border-[#8d4624]/20 text-center">
                  <p className="text-xs text-stone-500">
                    No active fundraising campaigns available right now.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Summary & Profile */}
          <div className="space-y-6">
            {/* Investment Summary */}
            <div className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-4">
              <div className="border-b border-[#8d4624]/15 pb-3">
                <h3 className="text-base font-bold text-stone-900">
                  Portfolio Summary
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Key capital deployment averages
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-[#8d4624]/10">
                  <span className="text-stone-500 font-medium">
                    Active Positions
                  </span>
                  <span className="font-bold text-stone-900">
                    {stats.activeInvestments}
                  </span>
                </div>
                <div className="flex items-center justify-between py-2 border-b border-[#8d4624]/10">
                  <span className="text-stone-500 font-medium">
                    Average Ticket Size
                  </span>
                  <span className="font-bold text-stone-900">
                    ₹
                    {stats.activeInvestments > 0
                      ? Math.round(
                          stats.totalInvested / stats.activeInvestments
                        ).toLocaleString('en-IN')
                      : 0}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-stone-500 font-medium">
                    Combined Equity
                  </span>
                  <span className="font-bold text-[#8d4624]">
                    {stats.totalEquity.toFixed(2)}%
                  </span>
                </div>
              </div>
            </div>

            {/* Profile Completion */}
            {investorProfile && (
              <div className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-stone-900">
                      Investor Profile
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                      {isProfileComplete
                        ? 'Your investment thesis and criteria are verified.'
                        : 'Complete your thesis to match with relevant founders.'}
                    </p>
                  </div>
                  <div className="w-9 h-9 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                    <UserCircleIcon className="w-5 h-5" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-600">
                      Completion
                    </span>
                    <Badge
                      className={`text-[10px] font-semibold ${
                        isProfileComplete
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/25'
                      }`}
                    >
                      {profileCompletion}%
                    </Badge>
                  </div>
                  <Progress
                    value={profileCompletion}
                    className="h-1.5 bg-stone-100"
                  />
                </div>

                <Button
                  onClick={() => navigate('/profile')}
                  className="w-full bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs font-semibold h-9 shadow-xs"
                >
                  {isProfileComplete ? 'View Profile' : 'Complete Profile'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default InvestorDashboard;