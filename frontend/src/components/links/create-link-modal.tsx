'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { X, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { linksApi, domainsApi } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';

const schema = z.object({
  originalUrl: z.string().url('Enter a valid URL'),
  customAlias: z.string().min(3).max(50).regex(/^[a-zA-Z0-9_-]+$/).optional().or(z.literal('')),
  title: z.string().max(200).optional().or(z.literal('')),
  description: z.string().max(500).optional().or(z.literal('')),
  password: z.string().max(128).optional().or(z.literal('')),
  expiresAt: z.string().optional().or(z.literal('')),
  domainId: z.string().optional().or(z.literal('')),
  tags: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  onClose: () => void;
  onCreated: () => void;
}

export function CreateLinkModal({ onClose, onCreated }: Props) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const { data: domains } = useQuery({
    queryKey: ['domains'],
    queryFn: () => domainsApi.list().then((r) => r.data.data),
  });

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const mutation = useMutation({
    mutationFn: (data: any) => linksApi.create(data),
    onSuccess: (res) => {
      toast.success('Link created!');
      onCreated();
    },
    onError: (err: any) => toast.error(err.message),
  });

  const onSubmit = (data: FormData) => {
    const payload: any = { originalUrl: data.originalUrl };
    if (data.customAlias) payload.customAlias = data.customAlias;
    if (data.title) payload.title = data.title;
    if (data.description) payload.description = data.description;
    if (data.password) payload.password = data.password;
    if (data.expiresAt) payload.expiresAt = data.expiresAt;
    if (data.domainId) payload.domainId = data.domainId;
    if (data.tags) payload.tags = data.tags.split(',').map((t) => t.trim()).filter(Boolean);
    mutation.mutate(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-lg card overflow-hidden"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold">Create Short Link</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
          <div>
            <label className="block text-sm font-medium mb-1.5">Destination URL *</label>
            <input {...register('originalUrl')} className="input-base" placeholder="https://example.com/your/long/url" />
            {errors.originalUrl && <p className="text-red-400 text-xs mt-1">{errors.originalUrl.message}</p>}
          </div>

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

          <button type="button" onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center gap-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            Advanced options
          </button>

          <AnimatePresence>
            {showAdvanced && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }} className="space-y-4 overflow-hidden">
                <div>
                  <label className="block text-sm font-medium mb-1.5">Custom Alias</label>
                  <input {...register('customAlias')} className="input-base" placeholder="my-custom-link" />
                  {errors.customAlias && <p className="text-red-400 text-xs mt-1">{errors.customAlias.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Title</label>
                  <input {...register('title')} className="input-base" placeholder="Link title" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Description</label>
                  <textarea {...register('description')} className="input-base min-h-[80px] resize-none" placeholder="Link description" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Tags (comma separated)</label>
                  <input {...register('tags')} className="input-base" placeholder="marketing, social, campaign" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Password Protection</label>
                  <input {...register('password')} type="password" className="input-base" placeholder="Leave empty for no password" />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1.5">Expires At</label>
                  <input {...register('expiresAt')} type="datetime-local" className="input-base"
                    style={{ colorScheme: 'dark' }} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={mutation.isPending} className="btn-primary flex-1 flex items-center justify-center gap-2">
              {mutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Create Link
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
