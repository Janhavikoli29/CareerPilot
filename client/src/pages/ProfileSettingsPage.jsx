import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { profileService } from '../services/profileService';
import {
  GraduationCap,
  Award,
  Link as LinkIcon,
  Briefcase,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Plus,
  X
} from 'lucide-react';

export const ProfileSettingsPage = () => {
  const { updateUser } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [formData, setFormData] = useState({
    fullName: '',
    collegeName: '',
    branch: 'Computer Science',
    graduationYear: 2026,
    cgpa: '8.0',
    skills: [],
    preferredRoles: [],
    preferredLocations: [],
    linkedin: '',
    github: '',
    phone: '',
    bio: ''
  });

  const [skillInput, setSkillInput] = useState('');
  const [roleInput, setRoleInput] = useState('');
  const [locationInput, setLocationInput] = useState('');

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await profileService.getProfile();
        if (res.success && res.data) {
          const { user: u, profile: p } = res.data;
          setFormData({
            fullName: u.fullName || '',
            collegeName: p?.collegeName || u.college || '',
            branch: p?.branch || 'Computer Science',
            graduationYear: p?.graduationYear || 2026,
            cgpa: p?.cgpa !== undefined && p?.cgpa !== null ? String(p.cgpa) : '8.0',
            skills: p?.skills || [],
            preferredRoles: p?.preferredRoles || [],
            preferredLocations: p?.preferredLocations || [],
            linkedin: p?.linkedin || '',
            github: p?.github || '',
            phone: p?.phone || '',
            bio: p?.bio || ''
          });
        }
      } catch (err) {
        setErrorMsg(err.message || 'Failed to load profile details');
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'graduationYear' ? Number(value) : value
    }));
  };

  const addTag = (field, inputValue, clearFn) => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    setFormData((prev) => {
      if (prev[field].some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
        return prev;
      }
      return { ...prev, [field]: [...prev[field], trimmed] };
    });
    clearFn('');
  };

  const removeTag = (field, itemToRemove) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((item) => item !== itemToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    setSuccessMsg('');
    setErrorMsg('');

    const trimmedName = formData.fullName.trim();
    if (trimmedName.length < 2) {
      setErrorMsg('Full name must be at least 2 characters');
      return;
    }

    const numericCgpa = Number(formData.cgpa);
    if (formData.cgpa === '' || isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 10) {
      setErrorMsg('CGPA must be a valid number between 0 and 10');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        fullName: trimmedName,
        collegeName: formData.collegeName.trim(),
        cgpa: numericCgpa
      };
      const res = await profileService.updateProfile(payload);
      if (res.success) {
        setSuccessMsg('Profile updated successfully!');
        toast.success('Profile saved successfully');
        if (res.data.user) {
          updateUser(res.data.user, res.data.profile);
        }
      }
    } catch (err) {
      const msg = err.message || 'Failed to update profile';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-textPrimary tracking-tight">
          Profile Settings
        </h1>
        <p className="text-sm text-textSecondary mt-1">
          Keep your academics, technical skills, and career preferences updated for accurate job eligibility &amp; AI matching
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        {successMsg && (
          <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-success text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-danger text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Academic Information */}
          <div>
            <h3 className="text-sm font-bold text-textPrimary uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" />
              Academic Credentials
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="fullName"
                  required
                  minLength={2}
                  value={formData.fullName}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  College / University *
                </label>
                <input
                  type="text"
                  name="collegeName"
                  required
                  value={formData.collegeName}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Branch / Department
                </label>
                <select
                  name="branch"
                  value={formData.branch}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                >
                  <option value="Computer Science">Computer Science</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Data Science & AI">Data Science & AI</option>
                  <option value="Electronics & Communication">Electronics & Communication</option>
                  <option value="Electrical Engineering">Electrical Engineering</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Graduation Year
                  </label>
                  <select
                    name="graduationYear"
                    value={formData.graduationYear}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                  >
                    <option value={2024}>2024</option>
                    <option value={2025}>2025</option>
                    <option value={2026}>2026</option>
                    <option value={2027}>2027</option>
                    <option value={2028}>2028</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    CGPA (0 - 10)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    name="cgpa"
                    required
                    value={formData.cgpa}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Technical Skills */}
          <div>
            <h3 className="text-sm font-bold text-textPrimary uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" />
              Technical Skills &amp; Proficiencies
            </h3>

            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag('skills', skillInput, setSkillInput);
                    }
                  }}
                  placeholder="Type a skill (e.g. React, Docker, Python) and press Enter..."
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => addTag('skills', skillInput, setSkillInput)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Add
                </button>
              </div>

              <div className="flex flex-wrap gap-2 min-h-[40px] p-3 rounded-xl bg-slate-50/70 border border-slate-200">
                {formData.skills.length === 0 ? (
                  <span className="text-xs text-textSecondary italic">
                    No skills added yet. Add your core languages, frameworks and tools.
                  </span>
                ) : (
                  formData.skills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-50 border border-indigo-100 text-primary text-xs font-semibold"
                    >
                      {skill}
                      <button
                        type="button"
                        aria-label={`Remove ${skill}`}
                        onClick={() => removeTag('skills', skill)}
                        className="hover:text-danger text-slate-400 transition"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Section 2B: Career Preferences (Preferred Roles & Locations) */}
          <div>
            <h3 className="text-sm font-bold text-textPrimary uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary" />
              Role &amp; Location Preferences (Used by AI Matchmaker)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Preferred Roles */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Preferred Roles
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={roleInput}
                    onChange={(e) => setRoleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('preferredRoles', roleInput, setRoleInput);
                      }
                    }}
                    placeholder="e.g. Backend Engineer"
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-primary focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('preferredRoles', roleInput, setRoleInput)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2.5 rounded-xl bg-slate-50/70 border border-slate-200">
                  {formData.preferredRoles.length === 0 ? (
                    <span className="text-[11px] text-textSecondary italic">No preferred roles set</span>
                  ) : (
                    formData.preferredRoles.map((role) => (
                      <span
                        key={role}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium"
                      >
                        {role}
                        <button
                          type="button"
                          aria-label={`Remove ${role}`}
                          onClick={() => removeTag('preferredRoles', role)}
                          className="hover:text-danger text-slate-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>

              {/* Preferred Locations */}
              <div className="space-y-2.5">
                <label className="block text-xs font-semibold text-slate-700 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  Preferred Locations
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={locationInput}
                    onChange={(e) => setLocationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTag('preferredLocations', locationInput, setLocationInput);
                      }
                    }}
                    placeholder="e.g. Bangalore, Remote"
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-primary focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => addTag('preferredLocations', locationInput, setLocationInput)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 min-h-[38px] p-2.5 rounded-xl bg-slate-50/70 border border-slate-200">
                  {formData.preferredLocations.length === 0 ? (
                    <span className="text-[11px] text-textSecondary italic">No preferred locations set</span>
                  ) : (
                    formData.preferredLocations.map((loc) => (
                      <span
                        key={loc}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-medium"
                      >
                        {loc}
                        <button
                          type="button"
                          aria-label={`Remove ${loc}`}
                          onClick={() => removeTag('preferredLocations', loc)}
                          className="hover:text-danger text-slate-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Professional Links & Bio */}
          <div>
            <h3 className="text-sm font-bold text-textPrimary uppercase tracking-wider mb-4 pb-2 border-b border-slate-100 flex items-center gap-2">
              <LinkIcon className="w-4 h-4 text-primary" />
              Links &amp; Contact Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  LinkedIn URL
                </label>
                <input
                  type="url"
                  name="linkedin"
                  value={formData.linkedin}
                  onChange={handleChange}
                  placeholder="https://linkedin.com/in/username"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  GitHub Profile URL
                </label>
                <input
                  type="url"
                  name="github"
                  value={formData.github}
                  onChange={handleChange}
                  placeholder="https://github.com/username"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Short Professional Summary / Bio ({formData.bio.length}/500)
              </label>
              <textarea
                name="bio"
                rows={3}
                maxLength={500}
                value={formData.bio}
                onChange={handleChange}
                placeholder="Briefly describe your career aspirations, engineering passions, and background..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-primary focus:bg-white transition resize-none"
              />
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-primary text-white text-xs font-semibold rounded-xl hover:bg-primary-hover shadow-sm transition flex items-center gap-2 disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <span>Save Profile Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
