'use client';

import { useState, useCallback } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  X, Loader2, ChevronDown, ChevronUp, Calendar, Clock, Image as ImageIcon,
  Upload, ChevronLeft, ChevronRight, Check,
} from 'lucide-react';
import { toast } from 'sonner';
import { linksApi, domainsApi, imagesApi } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

// ── Duration → Date ──────────────────────────────────────────────────────────
interface Duration { years: number; months: number; weeks: number; days: number; hours: number; minutes: number; seconds: number; }

function durationToDate(d: Duration): Date | null {
  const total = d.seconds + d.minutes * 60 + d.hours * 3600 + d.days * 86400
    + d.weeks * 604800 + d.months * 2592000 + d.years * 31536000;
  if (total <= 0) return null;
  return new Date(Date.now() + total * 1000);
}

function formatExpiry(date: Date): string {
  return date.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// ── Custom Calendar Picker ────────────────────────────────────────────────────
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Mo','Tu','We','Th','Fr','Sa','Su'];

function CalendarPicker({ value, onChange, onClose }: { value: Date | null; onChange: (d: Date) => void; onClose: () => void }) {
  const now = value || new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [time, setTime] = useState({ h: value ? value.getHours() : 23, m: value ? value.getMinutes() : 59 });

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const offset = (firstDay === 0 ? 6 : firstDay - 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); };
  const nextMonth = () => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); };

  const selectDay = (day: number) => {
    const d = new Date(viewYear, viewMonth, day, time.h, time.m);
    onChange(d);
  };

  const confirm = () => {
    if (value) {
      const d = new Date(value);
      d.setHours(time.h, time.m, 0, 0);
      onChange(d);
    }
    onClose();
  };

  const today = new Date();
  const selectedDay = value && value.getFullYear() === viewYear && value.getMonth() === viewMonth ? value.getDate() : null;

  return (
    <div className="mt-3 rounded-xl border border-white/10 overflow-hidden" style={{ background: 'rgba(15,23,42,0.98)' }}>
      {/* Month nav */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
        <button type="button" onClick={prevMonth} className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold">{MONTHS[viewMonth]} {viewYear}</span>
        <button type="button" onClick={nextMonth} className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      {/* Day grid */}
      <div className="p-3">
        <div className="grid grid-cols-7 mb-1">
          {DAYS.map(d => <div key={d} className="text-center text-xs text-slate-500 py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-0.5">
          {Array.from({ length: offset }).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const isPast = new Date(viewYear, viewMonth, day) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
            const isSel = selectedDay === day;
            const isToday = today.getDate() === day && today.getMonth() === viewMonth && today.getFullYear() === viewYear;
            return (
              <button
                key={day} type="button" disabled={isPast}
                onClick={() => selectDay(day)}
                className={cn(
                  'text-xs py-1.5 rounded-lg transition-all font-medium',
                  isPast && 'text-slate-700 cursor-not-allowed',
                  !isPast && !isSel && 'text-slate-300 hover:bg-white/10',
                  isToday && !isSel && 'text-indigo-400',
                  isSel && 'text-white',
                )}
                style={isSel ? { background: 'linear-gradient(135deg,#6366f1,#a855f7)' } : {}}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>
      {/* Time */}
      <div className="px-4 pb-3 flex items-center gap-3 border-t border-white/8 pt-3">
        <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
        <div className="flex items-center gap-2 flex-1">
          <input type="number" min={0} max={23} value={time.h}
            onChange={e => setTime(t => ({ ...t, h: Math.min(23, Math.max(0, +e.target.value)) }))}
            className="w-14 text-center text-sm font-mono rounded-lg px-2 py-1.5 border border-white/10 bg-white/5 focus:outline-none focus:border-indigo-500" />
          <span className="text-slate-400 font-bold">:</span>
          <input type="number" min={0} max={59} value={time.m}
            onChange={e => setTime(t => ({ ...t, m: Math.min(59, Math.max(0, +e.target.value)) }))}
            className="w-14 text-center text-sm font-mono rounded-lg px-2 py-1.5 border border-white/10 bg-white/5 focus:outline-none focus:border-indigo-500" />
        </div>
        <button type="button" onClick={confirm} disabled={!value}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
          style={{ background: 'linear-gradient(135deg,#6366f1,#a855f7)' }}>
          Done
        </button>
      </div>
    </div>
  );
}

// ── Image Picker ──────────────────────────────────────────────────────────────
function ImagePicker({ selected, onSelect }: { selected: string | null; onSelect: (id: string | null, url: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);

  const { data: images, refetch } = useQuery({
    queryKey: ['preview-images'],
    queryFn: () => imagesApi.listPreviews().then(r => r.data.data),
    enabled: open,
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await imagesApi.uploadPreview(file);
      await refetch();
      const img = res.data.data;
      const url = img.url || `/uploads/${img.filename}`;
      onSelect(img.id, url);
      setSelectedUrl(url);
      setOpen(false);
      toast.success('Image uploaded');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSelect = (img: any) => {
    const url = img.url || `/uploads/${img.filename}`;
    onSelect(img.id, url);
    setSelectedUrl(url);
    setOpen(false);
  };

  const handleRemove = () => {
    onSelect(null, null);
    setSelectedUrl(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="block text-sm font-medium">Preview Image</label>
        <div className="flex gap-2">
          {selected && (
            <button type="button" onClick={handleRemove}
              className="text-xs text-red-400 hover:text-red-300">Remove</button>
          )}
          <button type="button" onClick={() => setOpen(!open)}
            className="text-xs text-indigo-400 hover:text-indigo-300">
            {open ? 'Close' : selected ? 'Change' : 'Select'}
          </button>
        </div>
      </div>

      {selected && !open && selectedUrl && (
        <div className="h-24 rounded-lg overflow-hidden border border-white/10">
          <img src={selectedUrl} className="w-full h-full object-cover" alt="preview" />
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="border border-white/10 rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.5)' }}>
              <label className="flex items-center gap-2 cursor-pointer px-3 py-2 rounded-lg border border-dashed border-white/20 hover:border-indigo-500/50 transition-colors mb-3 text-sm text-slate-400 hover:text-slate-200">
                {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                Upload new image
                <input type="file" accept="image/*" className="hidden" onChange={handleUpload} disabled={uploading} />
              </label>
              {images?.length ? (
                <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                  {(images as any[]).map((img: any) => (
                    <button key={img.id} type="button"
                      onClick={() => handleSelect(img)}
                      className={cn('relative aspect-video rounded-lg overflow-hidden border-2 transition-all',
                        selected === img.id ? 'border-indigo-500' : 'border-transparent hover:border-white/30')}>
                      <img src={img.url || `/uploads/${img.filename}`} className="w-full h-full object-cover" alt="" />
                      {selected === img.id && (
                        <div className="absolute inset-0 flex items-center justify-center bg-indigo-500/30">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-2">No images yet. Upload one above.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Expires Section ───────────────────────────────────────────────────────────
const DURATION_FIELDS: { key: keyof Duration; label: string; max: number }[] = [
  { key: 'years',   label: 'yr',  max: 100 },
  { key: 'months',  label: 'mo',  max: 12  },
  { key: 'weeks',   label: 'wk',  max: 52  },
  { key: 'days',    label: 'd',   max: 365 },
  { key: 'hours',   label: 'h',   max: 23  },
  { key: 'minutes', label: 'm',   max: 59  },
  { key: 'seconds', label: 's',   max: 59  },
];

const ZERO_DURATION: Duration = { years: 0, months: 0, weeks: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

type ExpiryMode = 'never' | 'duration' | 'date';

function ExpiresSection({ value, onChange }: { value: string | undefined; onChange: (iso: string | undefined) => void }) {
  const [mode, setMode] = useState<ExpiryMode>('never');
  const [duration, setDuration] = useState<Duration>(ZERO_DURATION);
  const [pickedDate, setPickedDate] = useState<Date | null>(null);
  const [showCalendar, setShowCalendar] = useState(false);

  const expiryFromDuration = durationToDate(duration);
  const expiryDate = mode === 'duration' ? expiryFromDuration : mode === 'date' ? pickedDate : null;

  const updateField = (key: keyof Duration, raw: string) => {
    const n = Math.max(0, parseInt(raw) || 0);
    const next = { ...duration, [key]: n };
    setDuration(next);
    const d = durationToDate(next);
    onChange(d ? d.toISOString() : undefined);
  };

  const switchMode = (m: ExpiryMode) => {
    setMode(m);
    if (m === 'never') { onChange(undefined); setDuration(ZERO_DURATION); setPickedDate(null); }
    if (m === 'duration') { const d = durationToDate(duration); onChange(d ? d.toISOString() : undefined); }
    if (m === 'date') { onChange(pickedDate ? pickedDate.toISOString() : undefined); }
  };

  return (
    <div>
      <label className="block text-sm font-medium mb-2">Expires</label>
      {/* Mode tabs */}
      <div className="flex gap-1 p-1 rounded-xl mb-3" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
        {(['never', 'duration', 'date'] as ExpiryMode[]).map(m => (
          <button key={m} type="button" onClick={() => switchMode(m)}
            className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-all capitalize"
            style={mode === m ? { background: 'rgba(99,102,241,0.25)', color: '#a5b4fc' } : { color: '#64748b' }}>
            {m === 'never' ? 'Never' : m === 'duration' ? 'Duration' : 'Pick Date'}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {mode === 'duration' && (
          <motion.div key="dur" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            <div className="grid grid-cols-7 gap-1">
              {DURATION_FIELDS.map(({ key, label }) => (
                <div key={key} className="flex flex-col items-center gap-1">
                  <input
                    type="number" min={0} max={999} value={duration[key] || ''}
                    placeholder="0"
                    onChange={e => updateField(key, e.target.value)}
                    className="w-full text-center text-sm font-mono rounded-lg px-1 py-2 border border-white/10 bg-white/5 focus:outline-none focus:border-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="text-xs text-slate-500">{label}</span>
                </div>
              ))}
            </div>
            {expiryFromDuration && (
              <p className="text-xs text-indigo-400 mt-2 flex items-center gap-1.5">
                <Clock className="w-3 h-3" /> Expires {formatExpiry(expiryFromDuration)}
              </p>
            )}
          </motion.div>
        )}

        {mode === 'date' && (
          <motion.div key="date" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            <button type="button" onClick={() => setShowCalendar(!showCalendar)}
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/8 transition-colors text-sm text-left">
              <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
              <span className={pickedDate ? 'text-slate-200' : 'text-slate-500'}>
                {pickedDate ? formatExpiry(pickedDate) : 'Select expiry date & time'}
              </span>
            </button>
            <AnimatePresence>
              {showCalendar && (
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
                  <CalendarPicker
                    value={pickedDate}
                    onChange={(d) => { setPickedDate(d); onChange(d.toISOString()); }}
                    onClose={() => setShowCalendar(false)}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Schema ────────────────────────────────────────────────────────────────────
const schema = z.object({
  originalUrl: z.string().url('Enter a valid URL'),
  customAlias: z.string().min(3).max(50).regex(/^[a-zA-Z0-9_-]+$/).optional().or(z.literal('')),
  title: z.string().max(200).optional().or(z.literal('')),
  description: z.string().max(500).optional().or(z.literal('')),
  password: z.string().max(128).optional().or(z.literal('')),
  domainId: z.string().optional().or(z.literal('')),
  tags: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props { onClose: () => void; onCreated: () => void; }

// ── Main Modal ────────────────────────────────────────────────────────────────
export function CreateLinkModal({ onClose, onCreated }: Props) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | undefined>(undefined);
  const [previewImageId, setPreviewImageId] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const isAdmin = typeof window !== 'undefined'
    ? (() => { try { const s = JSON.parse(localStorage.getItem('auth-storage') || '{}'); return s?.state?.user?.role === 'ADMIN'; } catch { return false; } })()
    : false;

  const { data: domains } = useQuery({
    queryKey: ['domains'],
    queryFn: () => domainsApi.list().then((r) => r.data.data),
  });

  const { register, handleSubmit, watch, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const selectedDomainId = watch('domainId');
  const selectedDomain = domains?.find((d: any) => d.id === selectedDomainId);
  const showAliasField = isAdmin || !!selectedDomainId;

  const mutation = useMutation({
    mutationFn: (data: any) => linksApi.create(data),
    onSuccess: () => { toast.success('Link created!'); onCreated(); },
    onError: (err: any) => toast.error(err.message),
  });

  const onSubmit = (data: FormData) => {
    const payload: any = { originalUrl: data.originalUrl };
    if (data.customAlias) payload.customAlias = data.customAlias;
    if (data.title) payload.title = data.title;
    if (data.description) payload.description = data.description;
    if (data.password) payload.password = data.password;
    if (expiresAt) payload.expiresAt = expiresAt;
    if (data.domainId) payload.domainId = data.domainId;
    if (data.tags) payload.tags = data.tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (previewImageId) payload.previewImageId = previewImageId;
    mutation.mutate(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}>
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg card overflow-hidden">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">Create Short Link</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
          {/* URL */}
          <div>
            <label className="block text-sm font-medium mb-1.5">Destination URL *</label>
            <input {...register('originalUrl')} className="input-base" placeholder="https://example.com/your/long/url" />
            {errors.originalUrl && <p className="text-red-400 text-xs mt-1">{errors.originalUrl.message}</p>}
          </div>

          {/* Domain */}
          {domains?.filter((d: any) => d.isVerified).length > 0 && (
            <div>
              <label className="block text-sm font-medium mb-1.5">Domain</label>
              <select {...register('domainId')} className="input-base">
                <option value="">r.nflu.dev (default)</option>
                {domains.filter((d: any) => d.isVerified).map((d: any) => (
                  <option key={d.id} value={d.id}>{d.domain}</option>
                ))}
              </select>
            </div>
          )}

          {/* Advanced toggle */}
          <button type="button" onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            Advanced options
          </button>

          <AnimatePresence>
            {showAdvanced && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} className="space-y-4 overflow-hidden">

                {showAliasField && (
                  <div>
                    <label className="block text-sm font-medium mb-1.5 flex items-center gap-2">
                      {selectedDomain ? 'Custom Path' : 'Custom Alias'}
                      {isAdmin && !selectedDomain && (
                        <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b' }}>Admin</span>
                      )}
                    </label>
                    {selectedDomain && (
                      <p className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
                        {selectedDomain.domain}/<span style={{ color: 'var(--accent)' }}>your-path</span>
                      </p>
                    )}
                    <input
                      {...register('customAlias')}
                      className="input-base"
                      placeholder={selectedDomain ? 'my-custom-path' : 'my-custom-alias'}
                    />
                    {errors.customAlias && <p className="text-red-400 text-xs mt-1">{errors.customAlias.message}</p>}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium mb-1.5">Title <span className="text-slate-500 text-xs">(shown in embeds)</span></label>
                  <input {...register('title')} className="input-base" placeholder="Link title" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Description <span className="text-slate-500 text-xs">(shown in embeds)</span></label>
                  <textarea {...register('description')} className="input-base min-h-[72px] resize-none" placeholder="Link description" />
                </div>

                <ImagePicker
                  selected={previewImageId}
                  onSelect={(id, url) => { setPreviewImageId(id); setPreviewImageUrl(url); }}
                />

                <div>
                  <label className="block text-sm font-medium mb-1.5">Tags <span className="text-slate-500 text-xs">(comma separated)</span></label>
                  <input {...register('tags')} className="input-base" placeholder="marketing, social, campaign" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Password Protection</label>
                  <input {...register('password')} type="password" className="input-base" placeholder="Leave empty for no password" />
                </div>

                <ExpiresSection value={expiresAt} onChange={setExpiresAt} />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={mutation.isPending}
              className="btn-primary flex-1 flex items-center justify-center gap-2">
              {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Create Link
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
