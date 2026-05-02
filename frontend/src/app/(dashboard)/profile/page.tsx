'use client';

import { useState, useRef } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { usersApi, imagesApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { toast } from 'sonner';
import {
  Loader2, Camera, Trash2, Check, Eye, EyeOff, Mail,
  Lock, User, ImageIcon, ChevronRight, X, Link2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

type PasswordForm = { currentPassword: string; newPassword: string; confirmPassword: string };
type EmailStep = 'idle' | 'verify_old' | 'verify_new' | 'done';

const MAX_IMAGES = 9;
const MAX_PREVIEW_IMAGES = 100;

export default function ProfilePage() {
  const qc = useQueryClient();
  const { user, setUser } = useAuthStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewFileInputRef = useRef<HTMLInputElement>(null);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingPreview, setUploadingPreview] = useState(false);
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);

  const [emailStep, setEmailStep] = useState<EmailStep>('idle');
  const [newEmail, setNewEmail] = useState('');
  const [pendingNewEmail, setPendingNewEmail] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [emailLoading, setEmailLoading] = useState(false);

  const pwForm = useForm<PasswordForm>({
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const { data: images, isLoading: imagesLoading } = useQuery({
    queryKey: ['my-images'],
    queryFn: () => imagesApi.list().then((r) => r.data.data),
  });

  const { data: previewImages, isLoading: previewImagesLoading } = useQuery({
    queryKey: ['preview-images'],
    queryFn: () => imagesApi.listPreviews().then((r) => r.data.data),
  });

  const setAvatarMutation = useMutation({
    mutationFn: (avatarId: string | null) => usersApi.updateProfile({ avatarId }),
    onSuccess: (res) => {
      setUser({ ...user!, ...res.data.data });
      toast.success(res.data.data.avatarId ? 'Avatar updated' : 'Avatar removed');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deleteImageMutation = useMutation({
    mutationFn: (id: string) => imagesApi.delete(id),
    onSuccess: (_, deletedId) => {
      qc.invalidateQueries({ queryKey: ['my-images'] });
      if (user?.avatarId === deletedId) {
        setUser({ ...user!, avatarId: undefined, avatarUrl: undefined });
      }
      toast.success('Image removed');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const deletePreviewMutation = useMutation({
    mutationFn: (id: string) => imagesApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['preview-images'] });
      toast.success('Preview image removed');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const changePwMutation = useMutation({
    mutationFn: (d: PasswordForm) => usersApi.changePassword(d.currentPassword, d.newPassword),
    onSuccess: () => {
      pwForm.reset();
      toast.success('Password changed successfully');
    },
    onError: (err: any) => toast.error(err.message),
  });

  const onPwSubmit = pwForm.handleSubmit((data) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (data.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    changePwMutation.mutate(data);
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      await imagesApi.upload(file);
      qc.invalidateQueries({ queryKey: ['my-images'] });
      toast.success('Image uploaded');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handlePreviewUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPreview(true);
    try {
      await imagesApi.uploadPreview(file);
      qc.invalidateQueries({ queryKey: ['preview-images'] });
      toast.success('Preview image uploaded');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploadingPreview(false);
      if (previewFileInputRef.current) previewFileInputRef.current.value = '';
    }
  };

  const handleInitiateEmailChange = async () => {
    if (!newEmail.trim()) return;
    setEmailLoading(true);
    try {
      await usersApi.initiateEmailChange(newEmail.trim());
      setPendingNewEmail(newEmail.trim());
      setEmailStep('verify_old');
      setEmailCode('');
      toast.success('Verification code sent to your current email');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyOld = async () => {
    if (!emailCode.trim()) return;
    setEmailLoading(true);
    try {
      await usersApi.verifyOldEmailCode(emailCode.trim());
      setEmailStep('verify_new');
      setEmailCode('');
      toast.success('Code verified! Check your new email');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setEmailLoading(false);
    }
  };

  const handleVerifyNew = async () => {
    if (!emailCode.trim()) return;
    setEmailLoading(true);
    try {
      const res = await usersApi.verifyNewEmailCode(emailCode.trim());
      setUser({ ...user!, email: res.data.data.email });
      setEmailStep('done');
      setEmailCode('');
      setNewEmail('');
      toast.success('Email changed successfully!');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setEmailLoading(false);
    }
  };

  const resetEmailFlow = () => {
    setEmailStep('idle');
    setEmailCode('');
    setNewEmail('');
    setPendingNewEmail('');
  };

  const activeImage = images?.find((img: any) => img.id === user?.avatarId);
  const sortedImages = images ? [
    ...(activeImage ? [activeImage] : []),
    ...(images.filter((img: any) => img.id !== user?.avatarId)),
  ] : [];

  return (
    <div className="space-y-8 animate-fade-in max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <User className="w-6 h-6 text-indigo-400" />
          Account Settings
        </h1>
        <p className="text-slate-400 text-sm mt-1">Manage your profile, avatar, and account security</p>
      </div>

      {/* Avatar Gallery */}
      <section className="card space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-slate-400" />
            Profile Photo
            <span className="text-xs text-slate-500 font-normal ml-1">
              {images?.length ?? 0}/{MAX_IMAGES}
            </span>
          </h2>
          {(images?.length ?? 0) < MAX_IMAGES && (
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              className="btn-secondary text-sm flex items-center gap-2 py-1.5"
            >
              {uploadingImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              Upload
            </button>
          )}
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
        </div>

        {/* Current avatar large preview */}
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl overflow-hidden flex-shrink-0 flex items-center justify-center text-2xl font-bold"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            {activeImage ? (
              <img src={activeImage.url} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              (user?.displayName || user?.username || 'U')[0].toUpperCase()
            )}
          </div>
          <div>
            <p className="text-sm font-medium">{user?.displayName || user?.username}</p>
            <p className="text-xs text-slate-500">@{user?.username}</p>
            {user?.avatarId && (
              <button
                onClick={() => setAvatarMutation.mutate(null)}
                className="text-xs text-slate-500 hover:text-red-400 transition-colors mt-1.5 flex items-center gap-1"
              >
                <X className="w-3 h-3" /> Remove avatar
              </button>
            )}
          </div>
        </div>

        {/* Image grid */}
        {imagesLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-slate-500" /></div>
        ) : images?.length > 0 ? (
          <div className="grid grid-cols-3 gap-3">
            {sortedImages.map((img: any) => {
              const isActive = img.id === user?.avatarId;
              return (
                <div
                  key={img.id}
                  className="relative group aspect-square rounded-xl overflow-hidden"
                  style={{
                    border: isActive ? '2px solid #10b981' : '1px solid var(--glass-border)',
                    boxShadow: isActive ? '0 0 10px rgba(16,185,129,0.35)' : undefined,
                    cursor: isActive ? 'default' : 'pointer',
                  }}
                  onClick={() => { if (!isActive) setAvatarMutation.mutate(img.id); }}
                >
                  <img
                    src={img.url || `/uploads/${img.filename}`}
                    alt="uploaded"
                    className="w-full h-full object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />

                  {/* Active badge */}
                  {isActive && (
                    <div className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ background: '#10b981' }}>
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}

                  {/* Hover: dark overlay + "Set as avatar" hint (desktop only) */}
                  {!isActive && (
                    <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity items-end justify-center pb-2 hidden sm:flex"
                      style={{ background: 'rgba(0,0,0,0.45)' }}>
                      <span className="text-xs text-white font-medium">Set as avatar</span>
                    </div>
                  )}

                  {/* Delete button — always visible on touch, hover-only on desktop */}
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteImageMutation.mutate(img.id); }}
                    disabled={deleteImageMutation.isPending}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity touch-visible"
                    style={{ background: 'rgba(239,68,68,0.85)' }}
                  >
                    <Trash2 className="w-3 h-3 text-white" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 rounded-xl" style={{ border: '1px dashed rgba(255,255,255,0.1)' }}>
            <Camera className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No photos yet</p>
            <p className="text-slate-600 text-xs mt-1">Upload up to {MAX_IMAGES} profile photos</p>
          </div>
        )}
      </section>

      {/* Link Preview Images Gallery */}
      <section className="card space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2">
            <Link2 className="w-4 h-4 text-slate-400" />
            Link Preview Images
            <span className="text-xs text-slate-500 font-normal ml-1">
              {previewImages?.length ?? 0}/{MAX_PREVIEW_IMAGES}
            </span>
          </h2>
          {(previewImages?.length ?? 0) < MAX_PREVIEW_IMAGES && (
            <button
              onClick={() => previewFileInputRef.current?.click()}
              disabled={uploadingPreview}
              className="btn-secondary text-sm flex items-center gap-2 py-1.5"
            >
              {uploadingPreview ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
              Upload
            </button>
          )}
          <input ref={previewFileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePreviewUpload} />
        </div>

        <p className="text-xs text-slate-500 -mt-2">
          These images appear as OG/social media previews on your short links. Independent from profile photos.
        </p>

        {previewImagesLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin text-slate-500" /></div>
        ) : previewImages?.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {(previewImages as any[]).map((img: any) => (
              <div key={img.id} className="relative group aspect-video rounded-xl overflow-hidden"
                style={{ border: '1px solid var(--glass-border)' }}>
                <img src={img.url || `/uploads/${img.filename}`} alt="preview" className="w-full h-full object-cover" />
                <button
                  onClick={() => deletePreviewMutation.mutate(img.id)}
                  disabled={deletePreviewMutation.isPending}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity touch-visible"
                  style={{ background: 'rgba(239,68,68,0.85)' }}
                >
                  <Trash2 className="w-3 h-3 text-white" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 rounded-xl" style={{ border: '1px dashed rgba(255,255,255,0.1)' }}>
            <Link2 className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No preview images yet</p>
            <p className="text-slate-600 text-xs mt-1">Upload images to use as OG previews on your links</p>
          </div>
        )}
      </section>

      {/* Change Password */}
      <section className="card space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          <Lock className="w-4 h-4 text-slate-400" />
          Change Password
        </h2>
        <form onSubmit={onPwSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1.5">Current Password</label>
            <div className="relative">
              <input
                {...pwForm.register('currentPassword', { required: true })}
                type={showCurrentPw ? 'text' : 'password'}
                className="input-base pr-10"
                placeholder="Your current password"
                autoComplete="current-password"
              />
              <button type="button" onClick={() => setShowCurrentPw(!showCurrentPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">New Password</label>
            <div className="relative">
              <input
                {...pwForm.register('newPassword', { required: true, minLength: 8 })}
                type={showNewPw ? 'text' : 'password'}
                className="input-base pr-10"
                placeholder="Min 8 characters"
                autoComplete="new-password"
              />
              <button type="button" onClick={() => setShowNewPw(!showNewPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200">
                {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1.5">Confirm New Password</label>
            <input
              {...pwForm.register('confirmPassword', { required: true })}
              type="password"
              className="input-base"
              placeholder="Repeat new password"
              autoComplete="new-password"
            />
          </div>
          <button type="submit" disabled={changePwMutation.isPending}
            className="btn-primary flex items-center gap-2">
            {changePwMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Update Password
          </button>
        </form>
      </section>

      {/* Change Email */}
      <section className="card space-y-4">
        <h2 className="font-semibold flex items-center gap-2">
          <Mail className="w-4 h-4 text-slate-400" />
          Change Email
        </h2>
        <p className="text-xs text-slate-500">Current email: <span className="text-slate-300">{user?.email}</span></p>

        <AnimatePresence mode="wait">
          {emailStep === 'idle' && (
            <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1.5">New Email Address</label>
                <input
                  type="email"
                  className="input-base"
                  placeholder="new@example.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleInitiateEmailChange()}
                />
              </div>
              <button
                onClick={handleInitiateEmailChange}
                disabled={!newEmail.trim() || emailLoading}
                className="btn-primary flex items-center gap-2"
              >
                {emailLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
                Continue
              </button>
            </motion.div>
          )}

          {emailStep === 'verify_old' && (
            <motion.div key="verify_old" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="p-3 rounded-xl text-sm" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                A 6-digit code was sent to your current email: <span className="text-indigo-300 font-medium">{user?.email}</span>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Enter code from current email</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input-base text-center text-2xl tracking-[0.5em] font-mono"
                  placeholder="000000"
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
              <div className="flex gap-2">
                <button onClick={handleVerifyOld} disabled={emailCode.length !== 6 || emailLoading}
                  className="btn-primary flex items-center gap-2">
                  {emailLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Verify
                </button>
                <button onClick={resetEmailFlow} className="btn-secondary text-sm">Cancel</button>
              </div>
            </motion.div>
          )}

          {emailStep === 'verify_new' && (
            <motion.div key="verify_new" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="p-3 rounded-xl text-sm" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)' }}>
                A 6-digit code was sent to your new email: <span className="text-indigo-300 font-medium">{pendingNewEmail}</span>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Enter code from new email</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input-base text-center text-2xl tracking-[0.5em] font-mono"
                  placeholder="000000"
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
              <div className="flex gap-2">
                <button onClick={handleVerifyNew} disabled={emailCode.length !== 6 || emailLoading}
                  className="btn-primary flex items-center gap-2">
                  {emailLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  Confirm Change
                </button>
                <button onClick={resetEmailFlow} className="btn-secondary text-sm">Cancel</button>
              </div>
            </motion.div>
          )}

          {emailStep === 'done' && (
            <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="p-4 rounded-xl text-sm flex items-center gap-3"
              style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)' }}>
              <Check className="w-5 h-5 text-emerald-400 flex-shrink-0" />
              <div>
                <p className="text-emerald-400 font-medium">Email changed successfully!</p>
                <p className="text-slate-400 text-xs mt-0.5">Your new email is <span className="text-slate-200">{user?.email}</span></p>
              </div>
              <button onClick={resetEmailFlow} className="ml-auto text-xs text-slate-500 hover:text-slate-300">Dismiss</button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
