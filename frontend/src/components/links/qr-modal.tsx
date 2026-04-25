'use client';

import { useQuery } from '@tanstack/react-query';
import { X, Download } from 'lucide-react';
import { motion } from 'framer-motion';
import { linksApi } from '@/lib/api';
import type { Link } from '@/types';

interface Props {
  link: Link;
  onClose: () => void;
}

export function QRModal({ link, onClose }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['qr', link.id],
    queryFn: () => linksApi.qr(link.id, 'png').then((r) => r.data.data.qr),
  });

  const handleDownload = () => {
    if (!data) return;
    const a = document.createElement('a');
    a.href = data;
    a.download = `qr-${link.shortCode || link.customAlias}.png`;
    a.click();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-sm card text-center"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">QR Code</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-slate-400 mb-4 truncate">{link.shortUrl}</p>

        <div className="flex items-center justify-center mb-4 p-4 rounded-xl bg-white">
          {isLoading ? (
            <div className="w-48 h-48 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : data ? (
            <img src={data} alt="QR Code" className="w-48 h-48" />
          ) : null}
        </div>

        <button onClick={handleDownload} disabled={!data} className="btn-primary w-full flex items-center justify-center gap-2">
          <Download className="w-4 h-4" /> Download PNG
        </button>
      </motion.div>
    </div>
  );
}
