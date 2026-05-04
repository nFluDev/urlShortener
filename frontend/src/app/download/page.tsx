'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, Monitor, Apple, Terminal, Smartphone, ChevronDown, ExternalLink, AlertCircle, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/logo';

const RELEASES_API = 'https://api.github.com/repos/nFluDev/urlShortener/releases/latest';

type Asset = { name: string; browser_download_url: string; size: number };
type Release = { tag_name: string; published_at: string; assets: Asset[] };

type OS = 'windows' | 'macos' | 'linux' | 'android' | 'unknown';

function detectOS(): OS {
  if (typeof navigator === 'undefined') return 'unknown';
  const ua = navigator.userAgent;
  const platform = (navigator as unknown as { userAgentData?: { platform: string } })
    .userAgentData?.platform ?? navigator.platform ?? '';

  if (/android/i.test(ua)) return 'android';
  if (/mac/i.test(platform) || /macintosh/i.test(ua)) return 'macos';
  if (/win/i.test(platform) || /windows/i.test(ua)) return 'windows';
  if (/linux/i.test(platform)) return 'linux';
  return 'unknown';
}

function fmtSize(b: number) {
  const mb = b / 1024 / 1024;
  return mb < 1 ? `${Math.round(b / 1024)} KB` : `${mb.toFixed(1)} MB`;
}

function categorize(assets: Asset[]) {
  const find = (pred: (n: string) => boolean) => assets.find(a => pred(a.name));
  return {
    windows: {
      msi: find(n => n.endsWith('.msi')),
      exe: find(n => n.endsWith('.exe') || n.includes('setup')),
    },
    macos: {
      dmg: find(n => n.endsWith('.dmg')),
    },
    linux: {
      appimage: find(n => n.toLowerCase().endsWith('.appimage')),
      deb: find(n => n.endsWith('.deb')),
      rpm: find(n => n.endsWith('.rpm')),
    },
    android: {
      apk: find(n => n.endsWith('.apk')),
    },
  };
}

const macosSteps = [
  'İndirilen .dmg dosyasına çift tıkla ve nFlu\'yu Applications klasörüne sürükle.',
  'nFlu\'yu açmaya çalış — "Apple, doğrulayamıyor…" uyarısı çıkacak, Tamam\'a bas.',
  'System Settings → Privacy & Security bölümünü aç.',
  'Aşağı kaydır, nFlu\'nun yanında "Open Anyway / Yine de Aç" butonunu gör.',
  '"Open Anyway"e tıkla, çıkan dialogdan "Open"ı onayla.',
  'Uygulama açıldı — bir sonraki açışta uyarı çıkmaz.',
];

function MacOSGuide() {
  const [open, setOpen] = useState(false);
  return (
    <div className="card mt-4 border border-yellow-500/20 bg-yellow-500/5">
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2 text-yellow-400 font-medium text-sm">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          macOS kurulum kılavuzu — Gatekeeper uyarısını aşma
        </div>
        <ChevronDown className={`w-4 h-4 text-yellow-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ol
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden mt-4 space-y-2"
          >
            {macosSteps.map((step, i) => (
              <li key={i} className="flex items-start gap-3 text-sm text-slate-300">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-yellow-500/20 text-yellow-400 text-xs flex items-center justify-center font-bold">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

type DownloadBtnProps = { asset: Asset | undefined; label: string; sub?: string; primary?: boolean };
function DownloadBtn({ asset, label, sub, primary }: DownloadBtnProps) {
  if (!asset) return null;
  return (
    <a
      href={asset.browser_download_url}
      className={primary ? 'btn-primary flex items-center gap-2' : 'btn-secondary flex items-center gap-2 text-sm'}
    >
      <Download className="w-4 h-4" />
      <span>{label}</span>
      {sub && <span className="opacity-60 text-xs">{sub}</span>}
      <span className="ml-auto opacity-50 text-xs">{fmtSize(asset.size)}</span>
    </a>
  );
}

type PlatformCardProps = {
  icon: React.ReactNode;
  title: string;
  detected: boolean;
  children: React.ReactNode;
};
function PlatformCard({ icon, title, detected, children }: PlatformCardProps) {
  return (
    <div className={`card ${detected ? 'ring-1 ring-indigo-500/50' : ''} relative`}>
      {detected && (
        <span className="absolute top-3 right-3 text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
          Senin platformen
        </span>
      )}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.2)' }}>
          {icon}
        </div>
        <h3 className="font-semibold">{title}</h3>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

export default function DownloadPage() {
  const [release, setRelease] = useState<Release | null>(null);
  const [loading, setLoading] = useState(true);
  const [os, setOS] = useState<OS>('unknown');

  useEffect(() => {
    setOS(detectOS());
    fetch(RELEASES_API)
      .then(r => r.json())
      .then((data: Release) => setRelease(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const cats = release ? categorize(release.assets) : null;

  const primaryAsset = cats
    ? os === 'windows' ? cats.windows.msi
    : os === 'macos' ? cats.macos.dmg
    : os === 'linux' ? cats.linux.appimage
    : os === 'android' ? cats.android.apk
    : null
    : null;

  const primaryLabel =
    os === 'windows' ? 'Windows için indir (.msi)'
    : os === 'macos' ? 'macOS için indir (.dmg)'
    : os === 'linux' ? 'Linux için indir (.AppImage)'
    : os === 'android' ? 'Android APK indir'
    : 'İndir';

  return (
    <div className="min-h-screen flex flex-col">
      {/* Navbar */}
      <nav className="flex items-center justify-between pl-6 pr-14 py-4 glass border-b border-white/5">
        <Link href="/"><Logo /></Link>
        <Link href="/dashboard" className="btn-secondary text-sm">Dashboard</Link>
      </nav>

      <main className="flex-1 px-4 py-16 max-w-4xl mx-auto w-full">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-5"
            style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}>
            <Download className="w-3 h-3" />
            {release ? `Sürüm ${release.tag_name}` : 'Desktop & Mobil'}
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            nFlu'yu <span className="gradient-text">indir</span>
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto">
            Windows, macOS, Linux ve Android için native uygulama. Web sitesinin tüm özellikleri, masaüstü deneyimiyle.
          </p>

          {/* Smart primary download button */}
          {loading ? (
            <div className="mt-8 flex justify-center">
              <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
            </div>
          ) : primaryAsset ? (
            <div className="mt-8 flex flex-col items-center gap-3">
              <a
                href={primaryAsset.browser_download_url}
                className="btn-primary text-base px-8 py-3 flex items-center gap-2"
              >
                <Download className="w-5 h-5" />
                {primaryLabel}
                <span className="opacity-60 text-sm ml-1">{fmtSize(primaryAsset.size)}</span>
              </a>
              {os === 'windows' && cats?.windows.exe && (
                <a href={cats.windows.exe.browser_download_url} className="text-sm text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1">
                  <Download className="w-3 h-3" />
                  Portable .exe olarak da indir
                </a>
              )}
            </div>
          ) : !loading && (
            <div className="mt-8 flex items-center justify-center gap-2 text-slate-400 text-sm">
              <AlertCircle className="w-4 h-4" />
              Henüz yayınlanmış bir sürüm yok — yakında!
            </div>
          )}

          {os === 'macos' && <MacOSGuide />}
        </motion.div>

        {/* All platforms grid */}
        {cats && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <h2 className="text-lg font-semibold mb-5 text-slate-300">Tüm platformlar</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <PlatformCard icon={<Monitor className="w-5 h-5 text-indigo-400" />} title="Windows" detected={os === 'windows'}>
                <DownloadBtn asset={cats.windows.msi} label="Windows Installer" sub=".msi · x64" primary />
                <DownloadBtn asset={cats.windows.exe} label="Windows Portable" sub=".exe · x64" />
              </PlatformCard>

              <PlatformCard icon={<Apple className="w-5 h-5 text-indigo-400" />} title="macOS" detected={os === 'macos'}>
                <DownloadBtn asset={cats.macos.dmg} label="macOS Universal" sub=".dmg · ARM + Intel" primary />
                {os === 'macos' && <MacOSGuide />}
              </PlatformCard>

              <PlatformCard icon={<Terminal className="w-5 h-5 text-indigo-400" />} title="Linux" detected={os === 'linux'}>
                <DownloadBtn asset={cats.linux.appimage} label="AppImage" sub=".AppImage · x64" primary />
                <DownloadBtn asset={cats.linux.deb} label="Debian/Ubuntu" sub=".deb · x64" />
                <DownloadBtn asset={cats.linux.rpm} label="Fedora/RHEL" sub=".rpm · x64" />
              </PlatformCard>

              <PlatformCard icon={<Smartphone className="w-5 h-5 text-indigo-400" />} title="Android" detected={os === 'android'}>
                <DownloadBtn asset={cats.android.apk} label="Android APK" sub="Android 7+ (API 24)" primary />
                <p className="text-xs text-slate-500 mt-2">
                  APK'yı yüklemek için Ayarlar → Güvenlik → Bilinmeyen kaynaklara izin ver seçeneğini etkinleştir.
                </p>
              </PlatformCard>
            </div>

            {/* Requirements note */}
            <div className="mt-6 p-4 rounded-xl text-sm text-slate-400 space-y-1"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Windows 10/11 x64 — MSI veya EXE</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> macOS 10.15+ (Catalina ve üstü, Tahoe dahil) — Universal Binary</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Linux x64 — AppImage, .deb, .rpm</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Android 7.0+ (API 24) — APK sideload</div>
            </div>

            {/* GitHub link */}
            <div className="mt-4 text-center">
              <a
                href="https://github.com/nFluDev/urlShortener/releases"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Tüm sürümleri GitHub Releases'de gör
              </a>
            </div>
          </motion.div>
        )}
      </main>

      <footer className="px-6 py-6 border-t border-white/5 text-sm text-slate-500 flex items-center justify-between">
        <span>© 2025 nFlu</span>
        <Link href="/" className="hover:text-slate-300 transition-colors">Ana sayfa</Link>
      </footer>
    </div>
  );
}
