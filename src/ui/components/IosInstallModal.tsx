import { IconClose, IconInstall } from '@/ui/icons/Icons';

interface IosInstallModalProps {
  readonly onClose: () => void;
}

export function IosInstallModal({ onClose }: IosInstallModalProps) {
  return (
    <div
      className="wb-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="راهنمای افزودن به صفحه اصلی در آیفون و آیپد"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="wb-modal-card">
        <div className="wb-modal-header">
          <h2 style={{ margin: 0, fontSize: 16 }}>نصب روی صفحه اصلی (آیفون و آیپد)</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="بستن"
          >
            <IconClose />
          </button>
        </div>

        <div className="wb-modal-body" style={{ fontSize: 14, lineHeight: 1.8 }}>
          <p style={{ margin: 0 }}>
            برای استفاده تمام‌صفحه و آفلاین در مرورگر Safari مراحل زیر را انجام دهید:
          </p>
          <ol style={{ margin: 0, paddingRight: 20 }}>
            <li>
              در نوار پایین مرورگر روی دکمه اشتراک‌گذاری (<strong>Share</strong>، آیکون مربع و
              فلش رو به بالا) بزنید.
            </li>
            <li>
              صفحه را کمی بالا بکشید و گزینه{' '}
              <strong>Add to Home Screen (افزودن به صفحه اصلی)</strong> را انتخاب کنید.
            </li>
            <li>
              در پایان دکمه <strong>Add</strong> را بزنید تا آیکون تخته تعاملی کنار سایر برنامه‌ها
              قرار بگیرد.
            </li>
          </ol>
        </div>

        <div className="wb-modal-footer">
          <button
            type="button"
            onClick={onClose}
            style={{
              width: '100%',
              background: 'var(--primary)',
              color: '#ffffff',
              borderColor: 'var(--primary)',
            }}
          >
            <IconInstall />
            <span>متوجه شدم</span>
          </button>
        </div>
      </div>
    </div>
  );
}
