import { useState, useMemo } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import mentorGroupsApi from '../../api/mentorGroups';
import DashboardLayout from '../../components/DashboardLayout';
import MentorSidebar from '../../components/MentorSidebar';
import {
  UserGroupIcon,
  ArrowLeftIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const toastVariants = {
  initial: { opacity: 0, y: -20, scale: 0.95 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -20, scale: 0.95 },
};

export default function CreateGroup() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [formData, setFormData] = useState({
    groupName: '',
    description: '',
    sector: 'Technology',
    language: 'English',
    maxParticipants: 50,
    topics: '',
    rules: '',
    groupImage: '',
  });

  const sidebar = useMemo(() => <MentorSidebar />, []);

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

  const showToast = (text, duration = 3500) => {
    setMessage(text);
    setTimeout(() => setMessage(''), duration);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.groupName.trim()) {
      showToast('Please enter a group name.');
      return;
    }

    if (!formData.description.trim()) {
      showToast('Please enter a group description.');
      return;
    }

    setLoading(true);
    try {
      const topicsArray = formData.topics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      const rulesArray = formData.rules
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

      const groupData = {
        mentorId: currentUser.uid,
        mentorName:
          `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim() ||
          currentUser.displayName ||
          currentUser.email,
        groupName: formData.groupName.trim(),
        description: formData.description.trim(),
        sector: formData.sector,
        language: formData.language,
        maxParticipants: parseInt(formData.maxParticipants, 10) || 50,
        topics: topicsArray,
        rules: rulesArray,
        groupImage: formData.groupImage.trim(),
        schedule: {
          day: 'Monday',
          time: '00:00',
          duration: 60,
          frequency: 'Weekly',
        },
        price: 0,
        startDate: new Date(),
        status: 'active',
      };

      await mentorGroupsApi.create(groupData);
      showToast('Group created successfully! Entrepreneurs can now join.');
      navigate('/mentor/my-groups');
    } catch (error) {
      console.error('Error creating group:', error);
      showToast(
        'Failed to create group: ' +
          (error.response?.data?.message || error.message),
        5000
      );
    } finally {
      setLoading(false);
    }
  };

  const sectionClass =
    'p-6 sm:p-8 rounded-2xl bg-transparent border border-[#8d4624]/20 space-y-6 transition-colors';
  const inputClass =
    'h-11 rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] focus-visible:border-[#8d4624] transition-all text-stone-900 placeholder:text-stone-400';
  const selectClass =
    'w-full h-11 rounded-xl border border-[#8d4624]/25 bg-transparent px-3 text-sm text-stone-900 shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#8d4624] transition-all';

  return (
    <>
      <DashboardLayout sidebar={sidebar}>
        <div className="w-full space-y-6 pb-20">
          {/* Header */}
          {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                Create <span className="text-[#8d4624]">Community Group</span>
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-stone-500">
                Launch an open sector circle for peer discussion, Q&amp;A, and shared learning
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate('/mentor/my-groups')}
              className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 w-fit text-xs px-4 gap-1.5"
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
              <span>Back to My Groups</span>
            </Button>
          </div> */}

          {/* Form Container */}
          <form onSubmit={handleSubmit} className={sectionClass}>
            {/* Section Title */}
            <div className="flex items-center gap-2.5 border-b border-[#8d4624]/15 pb-3">
              <div className="w-8 h-8 rounded-lg bg-[#f5e9dd] text-[#8d4624] flex items-center justify-center">
                <UserGroupIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-stone-900">
                  Group Configuration
                </h2>
                <p className="text-xs text-stone-500">
                  Core identity, sector focus, and community guidelines
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {/* Group Name */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-stone-600">
                  Group Name *
                </Label>
                <Input
                  type="text"
                  name="groupName"
                  value={formData.groupName}
                  onChange={handleChange}
                  placeholder="e.g., Women Tech Entrepreneurs Community"
                  className={inputClass}
                  required
                />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-stone-600">
                  Group Description *
                </Label>
                <Textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe what your group is about, what members can learn, and who should join..."
                  rows={4}
                  className="rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] text-stone-900 placeholder:text-stone-400"
                  required
                />
              </div>

              {/* Sector and Language */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-stone-600">
                    Industry Sector
                  </Label>
                  <select
                    name="sector"
                    value={formData.sector}
                    onChange={handleChange}
                    className={selectClass}
                  >
                    {sectors.map((sector) => (
                      <option key={sector} value={sector}>
                        {sector}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-stone-600">
                    Primary Language
                  </Label>
                  <select
                    name="language"
                    value={formData.language}
                    onChange={handleChange}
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

              {/* Max Participants & Cover Image */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-stone-600">
                    Maximum Participants
                  </Label>
                  <Input
                    type="number"
                    name="maxParticipants"
                    value={formData.maxParticipants}
                    onChange={handleChange}
                    min={10}
                    max={1000}
                    className={inputClass}
                  />
                  <p className="text-[11px] text-stone-400">
                    Recommended: 50 to 200 members for active discussions
                  </p>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-stone-600">
                    Group Image URL (Optional)
                  </Label>
                  <Input
                    type="url"
                    name="groupImage"
                    value={formData.groupImage}
                    onChange={handleChange}
                    placeholder="https://example.com/group-image.jpg"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Topics */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-stone-600">
                  Focus Topics (comma-separated)
                </Label>
                <Input
                  type="text"
                  name="topics"
                  value={formData.topics}
                  onChange={handleChange}
                  placeholder="e.g., Startup Funding, Marketing, Product Development"
                  className={inputClass}
                />
              </div>

              {/* Group Rules */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-stone-600">
                  Community Guidelines (one per line)
                </Label>
                <Textarea
                  name="rules"
                  value={formData.rules}
                  onChange={handleChange}
                  placeholder={`Be respectful to all members\nNo spam or unsolicited promotional links\nKeep discussions relevant to the sector`}
                  rows={4}
                  className="rounded-xl bg-transparent border-[#8d4624]/25 focus-visible:ring-[#8d4624] text-stone-900 placeholder:text-stone-400"
                />
              </div>

              {/* Community Access Note */}
              <div className="p-4 rounded-xl border border-[#8d4624]/20 bg-[#f5e9dd]/40 flex items-start gap-3">
                <InformationCircleIcon className="w-5 h-5 text-[#8d4624] shrink-0 mt-0.5" />
                <div className="text-xs text-stone-700 space-y-1 leading-relaxed">
                  <p className="font-semibold text-stone-900">
                    Open Community Format
                  </p>
                  <p className="text-stone-600">
                    Free groups are open to all entrepreneurs without entry fees or manual approval, allowing members to participate in group discussions immediately.
                  </p>
                </div>
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-[#8d4624]/15">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/mentor/my-groups')}
                disabled={loading}
                className="rounded-xl border-[#8d4624]/30 text-[#8d4624] hover:bg-[#8d4624]/10 text-xs px-5 h-10"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-[#8d4624] hover:bg-[#72371c] text-white rounded-xl text-xs px-6 h-10 font-semibold gap-2 shadow-xs"
              >
                <UserGroupIcon className="w-4 h-4" />
                <span>{loading ? 'Creating...' : 'Create Group'}</span>
              </Button>
            </div>
          </form>
        </div>
      </DashboardLayout>

      {/* Floating Status Notification */}
      <AnimatePresence>
        {message && (
          <motion.div
            key="create-group-toast"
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