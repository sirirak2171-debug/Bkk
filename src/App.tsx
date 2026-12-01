/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { SchoolMapHUD } from './components/SchoolMapHUD';
import { SchoolSceneManager } from './three/SchoolSceneManager';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<SchoolSceneManager | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeHour, setTimeHour] = useState<number>(11.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Store pending label elements registered before manager mounts
  const pendingLabelsRef = useRef<Map<string, HTMLElement | null>>(new Map());

  const registerLabelRef = useCallback(
    (id: string, el: HTMLElement | null) => {
      pendingLabelsRef.current.set(id, el);
      managerRef.current?.registerLabelElement(id, el);
    },
    [],
  );

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const manager = new SchoolSceneManager(container, {
      onSelectLandmark: (id) => {
        setSelectedId(id);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
    });
    managerRef.current = manager;

    pendingLabelsRef.current.forEach((el, id) => {
      manager.registerLabelElement(id, el);
    });

    return () => {
      manager.dispose();
      managerRef.current = null;
    };
  }, []);

  const handleSelectLandmark = useCallback((id: string | null) => {
    setSelectedId(id);
    managerRef.current?.focusLandmark(id);
  }, []);

  const handleChangeTime = useCallback((hour: number) => {
    setTimeHour(hour);
    managerRef.current?.setTimeOfDay(hour);
  }, []);

  const handleToggleLabels = useCallback(() => {
    setShowLabels((prev) => !prev);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-sky-200">
      {/* Dedicated isolated WebGL canvas container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="แผนที่โรงเรียนบ้านเกาะค่าง 3 มิติ"
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-6 text-center text-white">
          <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-xl">
            <h2 className="font-display text-lg font-bold">
              การแสดงผล 3 มิติถูกขัดจังหวะชั่วคราว
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              กรุณารีเฟรชหน้าเว็บเพื่อโหลดแผนที่โรงเรียน 3 มิติใหม่อีกครั้ง
            </p>
          </div>
        </div>
      )}

      <SchoolMapHUD
        selectedId={selectedId}
        timeHour={timeHour}
        showLabels={showLabels}
        onSelectLandmark={handleSelectLandmark}
        onChangeTime={handleChangeTime}
        onToggleLabels={handleToggleLabels}
        registerLabelRef={registerLabelRef}
      />
    </main>
  );
}
