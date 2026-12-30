import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Download,
  FileJson,
  Globe,
  Laptop,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export interface DownloadModalProps {
  open: boolean;
  onClose: () => void;
  onDownloadSnapshot?: () => void;
  onStayInWeb?: () => void;
}

export const DownloadCenterModal: React.FC<DownloadModalProps> = ({
  open,
  onClose,
  onDownloadSnapshot,
  onStayInWeb,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [downloadedSnapshot, setDownloadedSnapshot] = useState(false);

  if (!open) return null;

  const handleInstall = async () => {
    if (isInstallable) {
      await install();
    }
  };

  const handleSnapshot = () => {
    if (!onDownloadSnapshot) return;
    onDownloadSnapshot();
    setDownloadedSnapshot(true);
    window.setTimeout(() => setDownloadedSnapshot(false), 3000);
  };

  const handleStay = () => {
    if (onStayInWeb) onStayInWeb();
    onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-center-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 shadow-xl animate-scale-in">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="download-center-title"
              className="text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              Download CampusCore or Stay on Web
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Install as an app for offline access, export a safe backup, or keep running right here in the website.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close download options"
            className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* One-Click Install / Status Card */}
        <div className="mt-5 rounded-xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/70 dark:bg-indigo-950/40 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-9 w-9 rounded-lg bg-indigo-700 text-white flex items-center justify-center shrink-0">
                {isInstalled ? <CheckCircle2 className="h-4.5 w-4.5" /> : <Download className="h-4.5 w-4.5" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {isInstalled ? 'CampusCore App Installed' : 'Install as App (Recommended)'}
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isInstalled
                    ? 'Already installed on this device. Offline caching is active.'
                    : isInstallable
                    ? 'Ready for one-click install directly from this website.'
                    : isIOS
                    ? 'On iPhone/iPad: tap Share in Safari, then Add to Home Screen.'
                    : 'Use the browser menu or address-bar Install icon to add CampusCore to your device.'}
                </p>
              </div>
            </div>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={handleInstall}
                className="h-10 px-4 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 btn-press"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Install Now</span>
              </button>
            )}
          </div>
        </div>

        {/* Device Guide */}
        <div className="mt-4 space-y-2.5">
          {[
            {
              icon: Smartphone,
              name: 'Android (Chrome / Edge)',
              steps: 'Tap the browser menu (⋮) and choose "Install app" or "Add to Home screen".',
            },
            {
              icon: Smartphone,
              name: 'iPhone & iPad (Safari)',
              steps: 'Tap the Share icon, scroll down, and tap "Add to Home Screen".',
            },
            {
              icon: Laptop,
              name: 'Windows / macOS / Linux',
              steps: 'Click the Install icon inside your browser address bar to run as a standalone app.',
            },
          ].map((target) => {
            const Icon = target.icon;
            return (
              <div
                key={target.name}
                className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3"
              >
                <div className="h-8 w-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-indigo-700 dark:text-indigo-300 shrink-0">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{target.name}</p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {target.steps}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional In-Website Data Snapshot Download */}
        {onDownloadSnapshot && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
            <div className="flex items-start gap-3">
              <div className="h-8 w-8 rounded-lg bg-teal-50 dark:bg-teal-950/60 flex items-center justify-center text-teal-700 dark:text-teal-300 shrink-0">
                <FileJson className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Download Offline Backup (.json)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Saves a sanitized copy of colleges, roster, events &amp; notices (no passwords).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSnapshot}
              className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 text-xs font-semibold hover:bg-teal-100 dark:hover:bg-teal-900/60 whitespace-nowrap shrink-0"
            >
              {downloadedSnapshot ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Save .json</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Footer Actions: Explicit Stay & Run in Website */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Globe className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>Your session stays active in this browser.</span>
          </span>
          <button
            type="button"
            onClick={handleStay}
            className="h-10 px-5 inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 text-sm font-semibold whitespace-nowrap btn-press"
          >
            <Globe className="h-4 w-4" />
            <span>Stay &amp; Run in Website</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

interface PWAInstallButtonProps {
  compact?: boolean;
  onDownloadSnapshot?: () => void;
  onStayInWeb?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  onDownloadSnapshot,
  onStayInWeb,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [modalOpen, setModalOpen] = useState(false);

  const handleClick = async () => {
    if (isInstallable && !onDownloadSnapshot) {
      await install();
      return;
    }
    setModalOpen(true);
  };

  if (isInstalled && !onDownloadSnapshot) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 ${
          isInstallable
            ? 'bg-indigo-700 text-white hover:bg-indigo-800 dark:bg-indigo-600 dark:hover:bg-indigo-500'
            : 'border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
        } ${compact ? 'h-9 px-3 text-xs font-semibold' : 'w-full h-10 px-3.5 text-sm font-medium'}`}
        aria-label={isInstalled ? 'App installed — open download and backup options' : 'Download or install CampusCore app'}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isInstalled ? 'App & Backup' : isIOS ? 'Download / iOS' : 'Download App'}
        </span>
      </button>

      <DownloadCenterModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onDownloadSnapshot={onDownloadSnapshot}
        onStayInWeb={onStayInWeb}
      />
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 inline-flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline mode — displaying cached ID, tickets &amp; notices</span>
    </div>
  );
};
