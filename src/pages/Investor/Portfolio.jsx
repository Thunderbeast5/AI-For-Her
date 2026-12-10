import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import DashboardLayout from '../../components/DashboardLayout';
import InvestorSidebar from '../../components/InvestorSidebar';
import { db } from '../../firebase';
import { collection, query, onSnapshot } from 'firebase/firestore';
import {
  BriefcaseIcon,
  ArrowTrendingUpIcon,
  ClockIcon,
  ChartPieIcon,
  BanknotesIcon,
  BuildingOfficeIcon,
  TrophyIcon,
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

const Portfolio = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [investments, setInvestments] = useState([]);
  const [selectedInvestment, setSelectedInvestment] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState({
    totalInvested: 0,
    totalEquity: 0,
    portfolioValue: 0,
    totalReturns: 0,
    activeProjects: 0,
    totalTransactions: 0,
    avgInvestment: 0,
  });

  useEffect(() => {
    if (!currentUser?.uid) {
      setLoading(false);
      return undefined;
    }

    const projectsQuery = query(collection(db, 'investment-projects'));
    const unsubscribe = onSnapshot(
      projectsQuery,
      (querySnapshot) => {
        const allProjects = querySnapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
        }));

        const myInvestments = [];
        let totalInv = 0;
        let totalEq = 0;
        const uniqueProjects = new Set();

        allProjects.forEach((project) => {
          const investorData =
            project.investors?.filter(
              (inv) => inv.investorId === currentUser.uid
            ) || [];

          if (investorData.length > 0) {
            uniqueProjects.add(project.id);
          }

          investorData.forEach((investment, idx) => {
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

            totalInv += investmentAmount;
            totalEq += equityPercent;

            const parsedDate =
              typeof investment.date?.toDate === 'function'
                ? investment.date.toDate()
                : investment.date
                ? new Date(investment.date)
                : new Date();

            myInvestments.push({
              investmentId:
                investment.id ||
                `${project.id}-${parsedDate.getTime()}-${idx}`,
              projectId: project.id,
              projectName: project.projectName || 'Untitled Venture',
              startupName: project.startupId?.name || 'Venture Profile',
              industry: project.startupId?.industry || 'General',
              stage: project.startupId?.stage || 'Growth',
              investedAmount: investmentAmount,
              equityPercentage: equityPercent,
              investmentDate: parsedDate,
              status: investment.status || 'confirmed',
              fundingProgress: project.fundingPercentage || 0,
              currentValue: currentProjectValue,
              estimatedReturn,
              roi:
                investmentAmount > 0
                  ? (estimatedReturn / investmentAmount) * 100
                  : 0,
              totalInvestors: project.totalInvestors || 0,
              fundingGoal: project.fundingGoal || 0,
              currentFunding: project.currentFunding || 0,
            });
          });
        });

        myInvestments.sort((a, b) => b.investmentDate - a.investmentDate);
        setInvestments(myInvestments);

        const totalReturns = myInvestments.reduce(
          (sum, inv) => sum + inv.estimatedReturn,
          0
        );
        const portfolioValue = totalInv + totalReturns;
        const totalTransactions = myInvestments.length;

        setStats({
          totalInvested: totalInv,
          totalEquity: totalEq,
          portfolioValue,
          totalReturns,
          activeProjects: uniqueProjects.size,
          totalTransactions,
          avgInvestment:
            totalTransactions > 0 ? totalInv / totalTransactions : 0,
        });

        setLoading(false);
      },
      (error) => {
        console.error('Error fetching portfolio:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [currentUser]);

  const filteredInvestments = useMemo(() => {
    if (!searchQuery.trim()) return investments;
    const q = searchQuery.toLowerCase();
    return investments.filter(
      (inv) =>
        inv.projectName?.toLowerCase().includes(q) ||
        inv.startupName?.toLowerCase().includes(q) ||
        inv.industry?.toLowerCase().includes(q) ||
        inv.stage?.toLowerCase().includes(q)
    );
  }, [investments, searchQuery]);

  const sidebar = useMemo(() => <InvestorSidebar />, []);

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
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="p-5 rounded-2xl border border-[#8d4624]/20 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Skeleton className="h-3 w-24 rounded-md bg-stone-200/60" />
                  <Skeleton className="w-9 h-9 rounded-xl bg-stone-200/70" />
                </div>
                <Skeleton className="h-8 w-24 rounded-lg bg-stone-200/70" />
              </div>
            ))}
          </div>

          {/* Distribution Skeleton */}
          <div className="p-6 rounded-2xl border border-[#8d4624]/20 space-y-4">
            <Skeleton className="h-5 w-44 rounded-md bg-stone-200/70" />
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <Skeleton className="h-10 w-full rounded-xl bg-stone-200/50" />
                <Skeleton className="h-10 w-full rounded-xl bg-stone-200/50" />
              </div>
              <div className="space-y-3">
                <Skeleton className="h-10 w-full rounded-xl bg-stone-200/50" />
                <Skeleton className="h-10 w-full rounded-xl bg-stone-200/50" />
              </div>
            </div>
          </div>

          {/* Investment Grid Skeleton */}
          <div className="grid md:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="p-6 rounded-2xl border border-[#8d4624]/20 space-y-4"
              >
                <div className="flex justify-between items-start">
                  <div className="space-y-1.5">
                    <Skeleton className="h-5 w-40 rounded-md bg-stone-200/70" />
                    <Skeleton className="h-4 w-24 rounded-md bg-stone-200/60" />
                  </div>
                  <Skeleton className="h-5 w-16 rounded-full bg-stone-200/60" />
                </div>
                <Skeleton className="h-16 w-full rounded-xl bg-stone-200/50" />
              </div>
            ))}
          </div>
        </div>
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
              Investment <span className="text-[#8d4624]">Portfolio</span>
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-stone-500">
              Monitor equity positions, capital allocation, and estimated venture valuations
            </p>
          </div> */}

          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Total Invested
                </span>
                <p className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
                  ₹{Math.round(stats.totalInvested).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <BanknotesIcon className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Total Equity
                </span>
                <p className="text-2xl sm:text-3xl font-black text-[#8d4624] mt-1">
                  {(Number(stats.totalEquity) || 0).toFixed(2)}%
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <ChartPieIcon className="w-5 h-5" />
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-transparent border border-[#8d4624]/20 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                  Active Ventures
                </span>
                <p className="text-2xl sm:text-3xl font-black text-stone-900 mt-1">
                  {stats.activeProjects}
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center shrink-0">
                <BriefcaseIcon className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Portfolio Distribution */}
          {investments.length > 0 && (
            <div className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-5">
              <div className="flex items-center justify-between border-b border-[#8d4624]/15 pb-3">
                <div>
                  <h2 className="text-base font-bold text-stone-900">
                    Portfolio Distribution
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Allocation weight across top active holdings
                  </p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                  <ChartPieIcon className="w-4 h-4" />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* By Amount */}
                <div className="space-y-3">
                  <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                    By Investment Amount
                  </span>
                  <div className="space-y-3">
                    {investments.slice(0, 5).map((inv) => {
                      const amt = Number(inv.investedAmount) || 0;
                      const totalInv = Number(stats.totalInvested) || 0;
                      const pct = totalInv > 0 ? (amt / totalInv) * 100 : 0;
                      return (
                        <div
                          key={`amt-${inv.investmentId}`}
                          className="p-3 rounded-xl border border-[#8d4624]/15 bg-white/40 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-stone-800 truncate pr-2">
                              {inv.projectName}
                            </span>
                            <span className="font-bold text-stone-900 shrink-0">
                              ₹{amt.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <Progress
                            value={Math.min(pct, 100)}
                            className="h-1.5 bg-stone-100"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* By Equity */}
                <div className="space-y-3">
                  <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block">
                    By Equity Ownership
                  </span>
                  <div className="space-y-3">
                    {investments.slice(0, 5).map((inv) => {
                      const eq = Number(inv.equityPercentage) || 0;
                      const totalEq = Number(stats.totalEquity) || 0;
                      const pct = totalEq > 0 ? (eq / totalEq) * 100 : 0;
                      return (
                        <div
                          key={`eq-${inv.investmentId}`}
                          className="p-3 rounded-xl border border-[#8d4624]/15 bg-white/40 space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-stone-800 truncate pr-2">
                              {inv.projectName}
                            </span>
                            <span className="font-bold text-[#8d4624] shrink-0">
                              {eq.toFixed(2)}%
                            </span>
                          </div>
                          <Progress
                            value={Math.min(pct, 100)}
                            className="h-1.5 bg-stone-100"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* All Investments */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-stone-900 tracking-tight">
                  All Investments
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Click any holding to inspect detailed valuation and return metrics
                </p>
              </div>
              <Badge className="bg-[#f5e9dd] text-[#8d4624] border border-[#8d4624]/25 text-xs font-semibold px-3 py-0.5 rounded-full w-fit">
                {investments.length}{' '}
                {investments.length === 1 ? 'Holding' : 'Holdings'}
              </Badge>
            </div>

            {investments.length > 0 && (
              <div className="relative max-w-md">
                <MagnifyingGlassIcon className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
                <Input
                  type="text"
                  placeholder="Filter holdings by venture, sector, or stage..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-11 rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] focus-visible:border-[#8d4624] text-stone-900 placeholder:text-stone-400"
                />
              </div>
            )}

            {investments.length === 0 ? (
              <div className="text-center py-16 p-8 rounded-3xl border border-[#8d4624]/20">
                <div className="w-12 h-12 rounded-2xl bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center mx-auto mb-3">
                  <BriefcaseIcon className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-stone-900">
                  No Investments Yet
                </h3>
                <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto leading-relaxed">
                  Explore vetted women-led ventures to begin building your equity portfolio.
                </p>
                <Button
                  onClick={() => navigate('/browse-projects')}
                  className="mt-5 bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs px-5 h-10 font-semibold"
                >
                  Browse Projects
                </Button>
              </div>
            ) : filteredInvestments.length === 0 ? (
              <div className="text-center py-14 p-8 rounded-3xl border border-[#8d4624]/20">
                <MagnifyingGlassIcon className="w-10 h-10 text-[#8d4624] mx-auto mb-3 opacity-60" />
                <h3 className="text-base font-bold text-stone-900">
                  No holdings match your search
                </h3>
                <p className="text-xs text-stone-500 mt-1">
                  Try searching with a different venture name, sector, or stage.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-6">
                {filteredInvestments.map((investment) => (
                  <div
                    key={investment.investmentId}
                    onClick={() => setSelectedInvestment(investment)}
                    className="p-6 rounded-2xl bg-transparent border border-[#8d4624]/20 hover:border-[#8d4624]/40 transition-all cursor-pointer flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-base font-bold text-stone-900 truncate">
                            {investment.projectName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <Badge className="bg-[#f5e9dd] text-[#8d4624] border-none text-[10px] font-semibold">
                              {investment.industry}
                            </Badge>
                            <Badge
                              variant="outline"
                              className="border-[#8d4624]/25 text-[#8d4624] text-[10px] font-semibold"
                            >
                              {investment.stage}
                            </Badge>
                          </div>
                        </div>

                        <Badge
                          className={`text-[11px] font-semibold shrink-0 ${
                            investment.roi >= 0
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {investment.roi >= 0 ? '+' : ''}
                          {investment.roi.toFixed(1)}%
                        </Badge>
                      </div>

                      {/* Financial Summary Tiles */}
                      <div className="grid grid-cols-3 gap-2.5 pt-2">
                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase block">
                            Invested
                          </span>
                          <p className="text-xs font-bold text-stone-900 mt-0.5 truncate">
                            ₹{investment.investedAmount.toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase block">
                            Est. Value
                          </span>
                          <p className="text-xs font-bold text-emerald-700 mt-0.5 truncate">
                            ₹
                            {Math.round(investment.currentValue).toLocaleString(
                              'en-IN'
                            )}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl border border-[#8d4624]/15 bg-white/40">
                          <span className="text-[10px] font-semibold text-stone-400 uppercase block">
                            Equity
                          </span>
                          <p className="text-xs font-bold text-[#8d4624] mt-0.5">
                            {(Number(investment.equityPercentage) || 0).toFixed(
                              2
                            )}
                            %
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#8d4624]/10 flex items-center justify-between text-xs text-stone-500">
                      <span className="inline-flex items-center gap-1.5">
                        <ClockIcon className="w-3.5 h-3.5 text-stone-400" />
                        {new Date(investment.investmentDate).toLocaleDateString(
                          'en-IN',
                          {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          }
                        )}
                      </span>
                      <span className="font-medium text-stone-700">
                        Round: {Math.round(investment.fundingProgress)}% funded
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </DashboardLayout>

      {/* Investment Detail Modal */}
      <Dialog
        open={!!selectedInvestment}
        onOpenChange={(open) => !open && setSelectedInvestment(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] p-0 flex flex-col rounded-3xl border border-[#8d4624]/20 bg-[#f5e9dd]/95 backdrop-blur-md shadow-2xl overflow-hidden">
          {selectedInvestment && (
            <>
              {/* Solid Terracotta Header */}
              <div className="bg-[#8d4624] text-white p-6 shrink-0 flex items-center justify-between gap-4">
                <div>
                  <DialogTitle className="text-xl font-bold text-white">
                    {selectedInvestment.projectName}
                  </DialogTitle>
                  <p className="text-xs text-white/80 mt-0.5">
                    {selectedInvestment.startupName}
                  </p>
                </div>

                <Badge className="bg-white/20 text-white hover:bg-white/30 border-none text-xs font-semibold shrink-0">
                  {selectedInvestment.roi >= 0 ? '+' : ''}
                  {selectedInvestment.roi.toFixed(1)}% Est. ROI
                </Badge>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 min-h-0 overflow-y-auto p-6 space-y-5">
                {/* Key Metric Tiles */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Invested Amount
                      </span>
                      <BanknotesIcon className="w-4 h-4 text-[#8d4624]" />
                    </div>
                    <p className="text-xl font-black text-stone-900">
                      ₹
                      {selectedInvestment.investedAmount.toLocaleString(
                        'en-IN'
                      )}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Estimated Value
                      </span>
                      <ArrowTrendingUpIcon className="w-4 h-4 text-emerald-600" />
                    </div>
                    <p className="text-xl font-black text-emerald-700">
                      ₹
                      {Math.round(
                        selectedInvestment.currentValue
                      ).toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Equity Owned
                      </span>
                      <ChartPieIcon className="w-4 h-4 text-[#8d4624]" />
                    </div>
                    <p className="text-xl font-black text-[#8d4624]">
                      {(
                        Number(selectedInvestment.equityPercentage) || 0
                      ).toFixed(2)}
                      %
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        Estimated Gain
                      </span>
                      <TrophyIcon className="w-4 h-4 text-[#8d4624]" />
                    </div>
                    <p
                      className={`text-xl font-black ${
                        selectedInvestment.estimatedReturn >= 0
                          ? 'text-emerald-700'
                          : 'text-red-700'
                      }`}
                    >
                      {selectedInvestment.estimatedReturn >= 0 ? '+' : ''}₹
                      {Math.round(
                        selectedInvestment.estimatedReturn
                      ).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>

                {/* Holding Metadata */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2 flex items-center gap-1.5">
                    <BuildingOfficeIcon className="w-4 h-4" /> Holding Details
                  </h4>
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Investment Date
                      </span>
                      <p className="font-semibold text-stone-900 mt-0.5">
                        {new Date(
                          selectedInvestment.investmentDate
                        ).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Status
                      </span>
                      <p className="font-semibold text-emerald-700 capitalize mt-0.5">
                        {selectedInvestment.status}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Industry Sector
                      </span>
                      <p className="font-semibold text-stone-900 mt-0.5">
                        {selectedInvestment.industry}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] text-stone-400 font-semibold uppercase block">
                        Venture Stage
                      </span>
                      <p className="font-semibold text-stone-900 mt-0.5">
                        {selectedInvestment.stage}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Round Progress */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8d4624] mb-2">
                    Round Fundraising Progress
                  </h4>
                  <div className="p-4 rounded-2xl bg-white/60 border border-[#8d4624]/15 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-600 font-medium">
                        ₹
                        {(
                          selectedInvestment.currentFunding || 0
                        ).toLocaleString('en-IN')}{' '}
                        raised of ₹
                        {(selectedInvestment.fundingGoal || 0).toLocaleString(
                          'en-IN'
                        )}
                      </span>
                      <span className="font-bold text-[#8d4624]">
                        {Math.round(selectedInvestment.fundingProgress)}%
                      </span>
                    </div>
                    <Progress
                      value={Math.min(
                        selectedInvestment.fundingProgress,
                        100
                      )}
                      className="h-2 bg-stone-200/70"
                    />
                    <p className="text-[11px] text-stone-500 pt-1">
                      Total Co-Investors: {selectedInvestment.totalInvestors}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-4 bg-white/70 border-t border-[#8d4624]/15 shrink-0 flex justify-end">
                <Button
                  variant="outline"
                  onClick={() => setSelectedInvestment(null)}
                  className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs px-5"
                >
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Portfolio;