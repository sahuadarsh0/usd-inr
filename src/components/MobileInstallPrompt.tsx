import React, { useState } from 'react';
import { isIOSSafari, type MobileOS } from '../utils/platform';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface MobileInstallPromptProps {
  mobileOS: MobileOS;
  isStandalone: boolean;
  visible: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onDismiss: () => void;
  onInstalled: () => void;
}

export const MobileInstallPrompt: React.FC<MobileInstallPromptProps> = ({
  mobileOS,
  isStandalone,
  visible,
  deferredPrompt,
  onDismiss,
  onInstalled,
}) => {
  const [sheetOpen, setSheetOpen] = useState(false);

  if (isStandalone || (mobileOS !== 'ios' && mobileOS !== 'android') || !visible) {
    return null;
  }

  const handleInstallClick = async () => {
    if (mobileOS === 'android' && deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        onInstalled();
      }
      return;
    }
    setSheetOpen(true);
  };

  const iosSafari = isIOSSafari();

  return (
    <>
      <section
        className="install-bar"
        aria-label="Install USD₹ on phone"
        data-platform={mobileOS}
      >
        <div className="install-copy">
          <span className="install-badge" aria-hidden="true">
            $₹
          </span>
          <span className="install-label">
            {mobileOS === 'ios' ? 'Add to iPhone' : 'Install on phone'}
          </span>
        </div>

        <div className="install-actions">
          <button
            type="button"
            className="install-cta"
            onClick={handleInstallClick}
          >
            Install
          </button>
          <button
            type="button"
            className="install-dismiss"
            onClick={onDismiss}
            aria-label="Dismiss"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      </section>

      {sheetOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Install instructions"
          onClick={() => setSheetOpen(false)}
        >
          <div className="sheet-card" onClick={(e) => e.stopPropagation()}>
            <div className="sheet-head">
              <span className="sheet-title">
                {mobileOS === 'ios' ? 'Add to Home Screen' : 'Install App'}
              </span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSheetOpen(false)}
                aria-label="Close"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            {mobileOS === 'ios' ? (
              <ol className="steps-list">
                <li>
                  <span className="step-glyph" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                      <polyline points="16 6 12 2 8 6" />
                      <line x1="12" y1="2" x2="12" y2="15" />
                    </svg>
                  </span>
                  <span>
                    Tap <strong>Share</strong> in {iosSafari ? 'Safari' : 'the toolbar'}
                  </span>
                </li>
                <li>
                  <span className="step-glyph" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="3" width="18" height="18" rx="4" />
                      <path d="M12 8v8M8 12h8" />
                    </svg>
                  </span>
                  <span>
                    Tap <strong>Add to Home Screen</strong>
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="steps-list">
                <li>
                  <span className="step-glyph" aria-hidden="true">⋮</span>
                  <span>
                    Tap browser menu <strong>⋮</strong>
                  </span>
                </li>
                <li>
                  <span className="step-glyph" aria-hidden="true">+</span>
                  <span>
                    Tap <strong>Install app</strong>
                  </span>
                </li>
              </ol>
            )}
          </div>
        </div>
      )}
    </>
  );
};
