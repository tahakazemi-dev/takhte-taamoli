import { Suspense, lazy, useState } from 'react';
import { useBoardController } from '@/engine';
import { CanvasStage } from '@/ui/components/CanvasStage';
import { IosInstallModal } from '@/ui/components/IosInstallModal';
import { SelectionBar } from '@/ui/components/SelectionBar';
import { Sidebar } from '@/ui/components/Sidebar';
import { TopBar } from '@/ui/components/TopBar';
import { IconSidebarToggle } from '@/ui/icons/Icons';
import { usePwaStatus } from '@/utils/pwa';

const PdfImportModal = lazy(() => import('@/ui/components/PdfImportModal'));

export function App() {
  const board = useBoardController();
  const pwa = usePwaStatus();
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const handleInstallClick = () => {
    void pwa.triggerInstall().then((result) => {
      if (result === 'ios-guide') {
        setIosGuideOpen(true);
      }
    });
  };

  return (
    <div className="wb-root">
      <TopBar board={board} pwa={pwa} onInstallClick={handleInstallClick} />

      <div className="wb-workspace">
        <Sidebar
          board={board}
          pwa={pwa}
          onOpenPdfModal={() => setPdfModalOpen(true)}
          onInstallClick={handleInstallClick}
        />

        <CanvasStage board={board} />

        {board.sidebarCollapsed && (
          <button
            type="button"
            className="wb-reopen-sidebar-btn"
            onClick={() => board.setSidebarCollapsed(false)}
            title="باز کردن نوار ابزار"
          >
            <IconSidebarToggle />
            <span>ابزارها</span>
          </button>
        )}

        <SelectionBar board={board} />
      </div>

      {pdfModalOpen && (
        <Suspense fallback={null}>
          <PdfImportModal board={board} onClose={() => setPdfModalOpen(false)} />
        </Suspense>
      )}

      {iosGuideOpen && (
        <IosInstallModal onClose={() => setIosGuideOpen(false)} />
      )}
    </div>
  );
}
