import { FONTS } from '@/config/assets.manifest';
import type { BoardController } from '@/engine';
import type { FontId, ShapeObjectData, TextObjectData } from '@/types/board';
import {
  IconCopy,
  IconLayers,
  IconLock,
  IconTrash,
  IconUnlock,
} from '@/ui/icons/Icons';
import { ensureFontLoaded } from '@/utils/fonts';
import { widgetRegistry } from '@/widgets/registry';

interface SelectionBarProps {
  readonly board: BoardController;
}

const QUICK_COLORS = ['#1e293b', '#1d4ed8', '#dc2626', '#16a34a', '#d97706', '#7c3aed'];

export function SelectionBar({ board }: SelectionBarProps) {
  const { selection, editingTextId, currentPage } = board;
  if (!selection || editingTextId || !currentPage) {
    return null;
  }

  const selectedObj =
    selection.kind === 'object'
      ? currentPage.objects.find((o) => o.id === selection.id)
      : undefined;
  const selectedStroke =
    selection.kind === 'stroke'
      ? currentPage.strokes.find((s) => s.id === selection.id)
      : undefined;

  if (!selectedObj && !selectedStroke) {
    return null;
  }

  const isLocked = Boolean(selectedObj?.lock);
  const currentColor = selectedObj?.color ?? selectedStroke?.c ?? board.activeColor;

  const applyColor = (color: string) => {
    if (selectedObj) {
      board.updateObject(selectedObj.id, (o) => ({ ...o, color }), true);
    } else if (selectedStroke) {
      board.updateStroke(selectedStroke.id, (s) => ({ ...s, c: color }), true);
    }
  };

  const textData =
    selectedObj?.type === 'text'
      ? (selectedObj.data as unknown as TextObjectData)
      : null;

  const shapeData =
    selectedObj?.type === 'shape'
      ? (selectedObj.data as unknown as ShapeObjectData)
      : null;

  const widgetDef = selectedObj ? widgetRegistry.get(selectedObj.type) : undefined;
  const widgetActions =
    selectedObj && widgetDef?.getActions
      ? widgetDef.getActions(selectedObj, {
          updateData: (updater) => {
            board.updateObject(
              selectedObj.id,
              (o) => ({ ...o, data: updater(o.data) }),
              true
            );
          },
          updateObject: (updater) => {
            board.updateObject(selectedObj.id, updater, true);
          },
          commitStroke: (stroke) => {
            board.commitStroke(stroke);
          },
        })
      : [];

  const showColorSwatches =
    Boolean(selectedStroke) ||
    (selectedObj !== undefined &&
      ['text', 'shape', 'number-line', 'fraction', 'compass', 'tangram'].includes(
        selectedObj.type
      ));

  const applyFont = async (fontId: FontId) => {
    if (!selectedObj || !textData) return;
    await ensureFontLoaded(fontId).catch(() => undefined);
    board.updateObject(
      selectedObj.id,
      (o) => ({
        ...o,
        data: { ...o.data, fontId },
      }),
      true
    );
  };

  return (
    <div className="wb-selection-bar" role="toolbar" aria-label="تنظیمات مورد انتخاب‌شده">
      {showColorSwatches &&
        QUICK_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            className={`wb-color-swatch ${currentColor === color ? 'is-active' : ''}`}
            style={{ width: 26, height: 26, minHeight: 26, backgroundColor: color }}
            onClick={() => applyColor(color)}
            title="تغییر رنگ"
            aria-label={`رنگ ${color}`}
          />
        ))}

      {textData && selectedObj && (
        <>
          <span className="wb-sel-divider" />
          {FONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`icon-btn ${textData.fontId === f.id ? 'is-active' : ''}`}
              onClick={() => void applyFont(f.id)}
              title={`فونت ${f.name}`}
            >
              {f.name}
            </button>
          ))}
          <button
            type="button"
            className={`icon-btn ${textData.bold ? 'is-active' : ''}`}
            onClick={() =>
              board.updateObject(
                selectedObj.id,
                (o) => ({ ...o, data: { ...o.data, bold: !textData.bold } }),
                true
              )
            }
            title="ضخیم"
          >
            B
          </button>
          <span className="wb-sel-divider" />
          <button
            type="button"
            className="icon-btn"
            title="کوچک‌تر کردن اندازه متن"
            onClick={() => board.setTextFontSize(textData.fontSize - 2)}
          >
            A−
          </button>
          <input
            type="number"
            className="wb-font-size-input"
            min={10}
            max={96}
            value={textData.fontSize}
            aria-label="اندازه متن (px)"
            title="اندازه فونت به پیکسل (۱۰ تا ۹۶)"
            onChange={(e) => {
              const next = Number(e.target.value);
              if (Number.isFinite(next) && next >= 10 && next <= 96) {
                board.setTextFontSize(next);
              }
            }}
          />
          <button
            type="button"
            className="icon-btn"
            title="بزرگ‌تر کردن اندازه متن"
            onClick={() => board.setTextFontSize(textData.fontSize + 2)}
          >
            A+
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => board.setEditingTextId(selectedObj.id)}
            title="ویرایش متن"
          >
            ویرایش
          </button>
        </>
      )}

      {shapeData && selectedObj && shapeData.shape !== 'line' && shapeData.shape !== 'arrow' && (
        <>
          <span className="wb-sel-divider" />
          <button
            type="button"
            className={`icon-btn ${shapeData.fillColor ? 'is-active' : ''}`}
            onClick={() =>
              board.updateObject(
                selectedObj.id,
                (o) => ({
                  ...o,
                  data: {
                    ...o.data,
                    fillColor: shapeData.fillColor ? null : `${currentColor}33`,
                  },
                }),
                true
              )
            }
          >
            {shapeData.fillColor ? 'توپُر' : 'توخالی'}
          </button>
        </>
      )}

      {widgetActions.length > 0 && (
        <>
          {showColorSwatches && <span className="wb-sel-divider" />}
          {widgetActions.map((act) => (
            <button
              key={act.id}
              type="button"
              className={`icon-btn ${act.active ? 'is-active' : ''}`}
              onClick={act.run}
              style={{ whiteSpace: 'nowrap' }}
            >
              {act.label}
            </button>
          ))}
        </>
      )}

      <span className="wb-sel-divider" />

      <button
        type="button"
        className="icon-btn"
        onClick={() => board.duplicateSelection()}
        title="تکثیر"
        aria-label="تکثیر"
      >
        <IconCopy />
      </button>

      {selectedObj && (
        <>
          <button
            type="button"
            className={`icon-btn ${selectedObj.above ? 'is-active' : ''}`}
            onClick={() => board.setSelectionLayer(!selectedObj.above)}
            title={selectedObj.above ? 'انتقال پشت دست‌خط‌ها' : 'انتقال روی دست‌خط‌ها'}
            aria-label="تغییر لایه"
          >
            <IconLayers />
          </button>

          <button
            type="button"
            className={`icon-btn ${isLocked ? 'is-active' : ''}`}
            onClick={() => board.toggleLockSelection()}
            title={isLocked ? 'باز کردن قفل' : 'قفل کردن'}
            aria-label="قفل کردن"
          >
            {isLocked ? <IconLock /> : <IconUnlock />}
          </button>
        </>
      )}

      <button
        type="button"
        className="icon-btn danger-btn"
        disabled={isLocked}
        onClick={() => board.deleteSelection()}
        title={isLocked ? 'ابتدا قفل را باز کنید' : 'حذف (Delete)'}
        aria-label="حذف"
      >
        <IconTrash />
      </button>
    </div>
  );
}
