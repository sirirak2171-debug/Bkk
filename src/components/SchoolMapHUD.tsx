import React, { useState } from 'react';
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Home,
  MapPin,
  Moon,
  Sun,
  Sunset,
  X,
} from 'lucide-react';
import { LANDMARKS, TIME_PRESETS, type LandmarkInfo } from '../data/schoolData';

interface SchoolMapHUDProps {
  selectedId: string | null;
  timeHour: number;
  showLabels: boolean;
  onSelectLandmark: (id: string | null) => void;
  onChangeTime: (hour: number) => void;
  onToggleLabels: () => void;
  registerLabelRef: (id: string, el: HTMLElement | null) => void;
}

function formatThaiClock(hour: number): string {
  const normalized = ((hour % 24) + 24) % 24;
  const hh = Math.floor(normalized);
  const mm = Math.round((normalized - hh) * 60) % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} น.`;
}

function getTimePhase(hour: number): {
  label: string;
  isNight: boolean;
  kind: 'morning' | 'day' | 'sunset' | 'night';
} {
  if (hour >= 5.5 && hour < 9) {
    return { label: 'ยามเช้า', isNight: false, kind: 'morning' };
  }
  if (hour >= 9 && hour < 16.5) {
    return { label: 'กลางวัน', isNight: false, kind: 'day' };
  }
  if (hour >= 16.5 && hour < 19.0) {
    return { label: 'ยามเย็น', isNight: hour >= 18.2, kind: 'sunset' };
  }
  return { label: 'กลางคืน', isNight: true, kind: 'night' };
}

export const SchoolMapHUD: React.FC<SchoolMapHUDProps> = ({
  selectedId,
  timeHour,
  showLabels,
  onSelectLandmark,
  onChangeTime,
  onToggleLabels,
  registerLabelRef,
}) => {
  const [menuOpen, setMenuOpen] = useState(true);
  const [timeOpen, setTimeOpen] = useState(true);
  const phase = getTimePhase(timeHour);
  const isNight = phase.isNight;

  const selectedLandmark: LandmarkInfo | undefined = LANDMARKS.find(
    (l) => l.id === selectedId,
  );
  const selectedIndex = LANDMARKS.findIndex((l) => l.id === selectedId);

  const panelSurface = isNight
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80 shadow-xl'
    : 'bg-white/94 text-slate-800 border-slate-200/90 shadow-lg';

  const mutedText = isNight ? 'text-slate-400' : 'text-slate-500';
  const dividerBorder = isNight ? 'border-slate-800' : 'border-slate-100';

  const handleStepLandmark = (dir: -1 | 1) => {
    if (selectedIndex === -1) {
      onSelectLandmark(LANDMARKS[0].id);
      return;
    }
    const next = (selectedIndex + dir + LANDMARKS.length) % LANDMARKS.length;
    onSelectLandmark(LANDMARKS[next].id);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* 1. Floating 3D-Projected Thai Building Labels */}
      <div
        className={
          showLabels
            ? 'pointer-events-none absolute inset-0'
            : 'pointer-events-none hidden'
        }
      >
        {LANDMARKS.map((lm) => {
          const isActive = lm.id === selectedId;
          return (
            <button
              key={lm.id}
              ref={(el) => registerLabelRef(lm.id, el)}
              type="button"
              onClick={() => onSelectLandmark(lm.id)}
              style={{
                willChange: 'transform, opacity',
                opacity: 0,
              }}
              className="group pointer-events-auto absolute left-0 top-0 flex flex-col items-center focus:outline-none"
              title={`คลิกเพื่อดู ${lm.name}`}
            >
              <span
                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-transform duration-150 group-hover:scale-105 ${
                  isActive
                    ? 'border-amber-400 bg-amber-500 text-white shadow-md'
                    : isNight
                      ? 'border-slate-600 bg-slate-900/95 text-slate-100 shadow-md group-hover:border-sky-400'
                      : 'border-slate-200 bg-white/96 text-slate-800 shadow-md group-hover:border-sky-500'
                }`}
              >
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: isActive ? '#ffffff' : lm.markerColor,
                  }}
                />
                <span>{lm.shortLabel}</span>
              </span>
              <span
                className="h-2.5 w-0.5"
                style={{
                  backgroundColor: isActive ? '#f59e0b' : lm.markerColor,
                }}
              />
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: isActive ? '#f59e0b' : lm.markerColor,
                }}
              />
            </button>
          );
        })}
      </div>

      {/* 2. Top Header Bar */}
      <header className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-3">
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-2.5 transition-colors duration-200 ${panelSurface}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white">
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-base font-bold leading-tight tracking-tight sm:text-lg">
              โรงเรียนบ้านเกาะค่าง
            </h1>
            <p className={`text-xs ${mutedText}`}>
              สพป.สงขลา เขต 3 · แผนที่ 3 มิติ
            </p>
          </div>
        </div>

        {/* Top-Right Quick Actions */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLabels}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors duration-150 ${panelSurface} ${
              isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
          >
            {showLabels ? (
              <EyeOff className="h-4 w-4 text-sky-500" />
            ) : (
              <Eye className="h-4 w-4 text-sky-500" />
            )}
            <span className="hidden sm:inline">
              {showLabels ? 'ซ่อนป้ายชื่อ' : 'แสดงป้ายชื่อ'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectLandmark(null)}
            className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md whitespace-nowrap transition-colors duration-150 hover:bg-sky-700"
          >
            <Home className="h-4 w-4" />
            <span>ภาพรวมโรงเรียน</span>
          </button>
        </div>
      </header>

      {/* 3. Left Sidebar Menu: เลือกดูแต่ละอาคาร */}
      <aside className="pointer-events-none absolute left-4 top-22 bottom-24 flex items-start">
        {menuOpen ? (
          <div
            className={`pointer-events-auto flex max-h-full w-64 flex-col rounded-xl border transition-colors duration-200 sm:w-72 ${panelSurface}`}
          >
            <div
              className={`flex items-center justify-between border-b px-3.5 py-2.5 ${dividerBorder}`}
            >
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-sky-500" />
                <span className="font-display text-sm font-semibold">
                  สถานที่ภายในโรงเรียน
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="พับเมนูสถานที่"
                className={`rounded-lg p-1 transition-colors ${
                  isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>

            <nav
              aria-label="รายชื่ออาคารและสถานที่"
              className="school-scroll flex-1 space-y-1 overflow-y-auto p-2"
            >
              <button
                type="button"
                onClick={() => onSelectLandmark(null)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                  selectedId === null
                    ? 'bg-sky-600 text-white'
                    : isNight
                      ? 'text-slate-200 hover:bg-slate-800'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Home className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">มุมมองภาพรวมทั้งหมด</span>
              </button>

              {LANDMARKS.map((lm) => {
                const active = lm.id === selectedId;
                return (
                  <button
                    key={lm.id}
                    type="button"
                    onClick={() => onSelectLandmark(lm.id)}
                    className={`flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                      active
                        ? 'bg-sky-600 text-white'
                        : isNight
                          ? 'text-slate-200 hover:bg-slate-800'
                          : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: active ? '#ffffff' : lm.markerColor,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-semibold">
                        {lm.name}
                      </div>
                      <div
                        className={`truncate text-[11px] ${
                          active ? 'text-sky-100' : mutedText
                        }`}
                      >
                        {lm.zone} · {lm.floorsLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${panelSurface} ${
              isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
          >
            <Building2 className="h-4 w-4 text-sky-500" />
            <span>เลือกอาคาร</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </aside>

      {/* 4. Right Day/Night Time Control Panel */}
      <aside className="pointer-events-none absolute right-4 top-22 flex flex-col items-end gap-2">
        {timeOpen ? (
          <div
            className={`pointer-events-auto w-56 rounded-xl border p-3.5 transition-colors duration-200 sm:w-60 ${panelSurface}`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {phase.kind === 'night' ? (
                  <Moon className="h-4 w-4 shrink-0 text-amber-300" />
                ) : phase.kind === 'sunset' ? (
                  <Sunset className="h-4 w-4 shrink-0 text-orange-500" />
                ) : (
                  <Sun className="h-4 w-4 shrink-0 text-amber-500" />
                )}
                <span className="font-display text-sm font-semibold whitespace-nowrap">
                  {phase.label}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                  {formatThaiClock(timeHour)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimeOpen(false)}
                  aria-label="พับแถบปรับเวลา"
                  className={`rounded-lg p-1 transition-colors ${
                    isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                  }`}
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-3">
              <div
                className="relative flex h-6 items-center rounded-full px-1"
                style={{
                  background:
                    'linear-gradient(90deg, #1e293b 0%, #fb923c 16%, #38bdf8 45%, #fb923c 72%, #0f172a 100%)',
                }}
              >
                <input
                  type="range"
                  aria-label="ปรับเวลา กลางวัน และ กลางคืน"
                  min={5}
                  max={23}
                  step={0.1}
                  value={timeHour}
                  onChange={(e) => onChangeTime(parseFloat(e.target.value))}
                  className="time-slider w-full"
                />
              </div>
              <div className={`mt-1 flex justify-between text-[11px] ${mutedText}`}>
                <span>05:00</span>
                <span>12:00</span>
                <span>23:00</span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-1">
              {TIME_PRESETS.map((preset) => {
                const isCurrent = Math.abs(timeHour - preset.hour) < 0.8;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeTime(preset.hour)}
                    className={`rounded-lg py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      isCurrent
                        ? 'bg-amber-500 text-white shadow-sm'
                        : isNight
                          ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <p className={`mt-2.5 text-[11px] leading-snug ${mutedText}`}>
              {isNight
                ? 'เปิดไฟอาคารและไฟถนนอัตโนมัติ'
                : 'เลื่อนแถบไปทางขวาเพื่อเปิดโหมดกลางคืน'}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setTimeOpen(true)}
            aria-label="เปิดแถบปรับเวลา"
            className={`pointer-events-auto flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${panelSurface} ${
              isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-50'
            }`}
          >
            <ChevronLeft className="h-4 w-4" />
            {phase.kind === 'night' ? (
              <Moon className="h-4 w-4 text-amber-300" />
            ) : phase.kind === 'sunset' ? (
              <Sunset className="h-4 w-4 text-orange-500" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )}
            <span>{phase.label}</span>
            <span className="font-mono text-[11px] tabular-nums opacity-80">
              {formatThaiClock(timeHour)}
            </span>
          </button>
        )}
      </aside>

      {/* 5. Bottom Selected Landmark Detail Card */}
      {selectedLandmark ? (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
          <div
            className={`pointer-events-auto w-full max-w-xl rounded-xl border p-4 transition-colors duration-200 ${panelSurface}`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <MapPin
                    className="h-4 w-4 shrink-0"
                    style={{ color: selectedLandmark.markerColor }}
                  />
                  <h2 className="font-display truncate text-base font-bold sm:text-lg">
                    {selectedLandmark.name}
                  </h2>
                </div>
                <p className={`mt-0.5 text-xs ${mutedText}`}>
                  {selectedLandmark.zone} · {selectedLandmark.floorsLabel} ·{' '}
                  {selectedLandmark.roofColorName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onSelectLandmark(null)}
                aria-label="ปิดรายละเอียดและกลับสู่มุมมองรวม"
                className={`rounded-lg p-1.5 transition-colors ${
                  isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p
              className={`mt-2 text-xs leading-relaxed sm:text-sm ${
                isNight ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {selectedLandmark.description}
            </p>

            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleStepLandmark(-1)}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    isNight
                      ? 'border-slate-700 hover:bg-slate-800'
                      : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>ก่อนหน้า</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStepLandmark(1)}
                  className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    isNight
                      ? 'border-slate-700 hover:bg-slate-800'
                      : 'border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>ถัดไป</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectLandmark(null)}
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-sky-700"
              >
                กลับภาพรวม
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex justify-center">
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs ${panelSurface}`}
          >
            ลากเพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกป้ายชื่อหรืออาคารเพื่อเข้าชมใกล้ๆ
          </div>
        </div>
      )}
    </div>
  );
};
