import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface JobPosition {
  id: string;
  name: string; // e.g. Captain, Supervisor, Host, Waiter, Housekeeping, Runner, etc.
  isCustom: boolean;
}

export interface StaffMember {
  id: string;
  rowType?: 'staff' | 'separator' | 'day_header';
  name: string;
  positionId: string;
  phone?: string;
  isActive: boolean;
}

export interface ShiftPreset {
  id: string;
  name: string; // e.g. "1:00 PM - 10:00 PM", "Off", "Vacation"
  startTime?: string; // e.g. "13:00"
  endTime?: string; // e.g. "22:00"
  color: string; // hex color e.g. "#4BB8A9"
  isOff: boolean;
  isVacation: boolean;
  isCustom: boolean;
}

export interface ScheduleAssignment {
  shiftPresetId: string;
  customTimeRange?: {
    startTime: string;
    endTime: string;
  };
  notes?: string;
}

// Key is YYYY-MM-DD, inner key is staffId, value is the assignment
export type WeeklySchedule = Record<string, Record<string, ScheduleAssignment>>;

interface ScheduleContextType {
  positions: JobPosition[];
  staff: StaffMember[];
  shiftPresets: ShiftPreset[];
  schedule: WeeklySchedule;
  addPosition: (name: string) => void;
  deletePosition: (id: string) => void;
  addStaff: (name: string, positionId: string, phone?: string) => void;
  addSeparatorRow: () => void;
  addDayHeaderRow: () => void;
  updateStaff: (id: string, name: string, positionId: string, phone?: string, isActive?: boolean) => void;
  deleteStaff: (id: string) => void;
  updateStaffOrder: (newStaffList: StaffMember[]) => void;
  addShiftPreset: (name: string, startTime: string, endTime: string, color: string) => void;
  updateShiftPresetColor: (id: string, color: string) => void;
  deleteShiftPreset: (id: string) => void;
  assignShift: (date: string, staffId: string, shiftPresetId: string, customTimeRange?: { startTime: string; endTime: string }, notes?: string) => void;
  resetSchedule: () => void;
  loadDemoData: () => void;
}

const ScheduleContext = createContext<ScheduleContextType | undefined>(undefined);

const DEFAULT_POSITIONS: JobPosition[] = [
  { id: 'pos-supervisor', name: 'Supervisor', isCustom: false },
  { id: 'pos-captain', name: 'Captain', isCustom: false },
  { id: 'pos-host', name: 'Host', isCustom: false },
  { id: 'pos-waiter', name: 'Waiter', isCustom: false },
  { id: 'pos-housekeeping', name: 'Housekeeping', isCustom: false },
];

const DEFAULT_SHIFTS: ShiftPreset[] = [
  { id: 'shift-off', name: 'Off', color: '#64748B', isOff: true, isVacation: false, isCustom: false },
  { id: 'shift-vacation', name: 'Vacation', color: '#E85D5D', isOff: false, isVacation: true, isCustom: false },
  { id: 'shift-1', name: '1:00 PM - 10:00 PM', startTime: '13:00', endTime: '22:00', color: '#4BB8A9', isOff: false, isVacation: false, isCustom: false },
  { id: 'shift-2', name: '5:00 PM - 2:00 AM', startTime: '17:00', endTime: '02:00', color: '#D4A574', isOff: false, isVacation: false, isCustom: false },
  { id: 'shift-3', name: '4:00 PM - 1:00 AM', startTime: '16:00', endTime: '01:00', color: '#5B9BD5', isOff: false, isVacation: false, isCustom: false },
];

const DEMO_STAFF: StaffMember[] = [
  { id: 'staff-1', name: 'Rania', positionId: 'pos-supervisor', isActive: true },
  { id: 'staff-2', name: 'Fadi', positionId: 'pos-supervisor', isActive: true },
  { id: 'staff-3', name: 'Samer', positionId: 'pos-captain', isActive: true },
  { id: 'staff-4', name: 'Ahmad', positionId: 'pos-captain', isActive: true },
  { id: 'staff-5', name: 'Lina', positionId: 'pos-host', isActive: true },
  { id: 'staff-6', name: 'Sara', positionId: 'pos-host', isActive: true },
  { id: 'staff-7', name: 'Ali', positionId: 'pos-waiter', isActive: true },
  { id: 'staff-8', name: 'Omar', positionId: 'pos-waiter', isActive: true },
  { id: 'staff-9', name: 'Jana', positionId: 'pos-waiter', isActive: true },
  { id: 'staff-10', name: 'Zain', positionId: 'pos-waiter', isActive: true },
  { id: 'staff-11', name: 'Abu Mohammad', positionId: 'pos-housekeeping', isActive: true },
  { id: 'staff-12', name: 'Um Ahmad', positionId: 'pos-housekeeping', isActive: true },
];

export function ScheduleProvider({ children }: { children: React.ReactNode }) {
  const [positions, setPositions] = useState<JobPosition[]>(() => {
    const saved = localStorage.getItem('opsflow_positions_en');
    return saved ? JSON.parse(saved) : DEFAULT_POSITIONS;
  });

  const [staff, setStaff] = useState<StaffMember[]>(() => {
    const saved = localStorage.getItem('opsflow_staff_en');
    return saved ? JSON.parse(saved) : DEMO_STAFF;
  });

  const [shiftPresets, setShiftPresets] = useState<ShiftPreset[]>(() => {
    const saved = localStorage.getItem('opsflow_shifts_en');
    return saved ? JSON.parse(saved) : DEFAULT_SHIFTS;
  });

  const [schedule, setSchedule] = useState<WeeklySchedule>(() => {
    const saved = localStorage.getItem('opsflow_schedule_en');
    return saved ? JSON.parse(saved) : {};
  });

  // Sync to local storage on changes
  useEffect(() => {
    localStorage.setItem('opsflow_positions_en', JSON.stringify(positions));
  }, [positions]);

  useEffect(() => {
    localStorage.setItem('opsflow_staff_en', JSON.stringify(staff));
  }, [staff]);

  useEffect(() => {
    localStorage.setItem('opsflow_shifts_en', JSON.stringify(shiftPresets));
  }, [shiftPresets]);

  useEffect(() => {
    localStorage.setItem('opsflow_schedule_en', JSON.stringify(schedule));
  }, [schedule]);

  const addPosition = useCallback((name: string) => {
    const id = `pos-custom-${crypto.randomUUID()}`;
    setPositions(prev => [...prev, { id, name, isCustom: true }]);
  }, []);

  const deletePosition = useCallback((id: string) => {
    setPositions(prev => prev.filter(pos => pos.id !== id));
  }, []);

  const addStaff = useCallback((name: string, positionId: string, phone?: string) => {
    const id = `staff-${crypto.randomUUID()}`;
    setStaff(prev => [...prev, { id, rowType: 'staff', name, positionId, phone, isActive: true }]);
  }, []);

  const addSeparatorRow = useCallback(() => {
    const id = `separator-${crypto.randomUUID()}`;
    setStaff(prev => [...prev, { id, rowType: 'separator', name: '', positionId: '', isActive: true }]);
  }, []);

  const addDayHeaderRow = useCallback(() => {
    const id = `day_header-${crypto.randomUUID()}`;
    setStaff(prev => [...prev, { id, rowType: 'day_header', name: '', positionId: '', isActive: true }]);
  }, []);

  const updateStaff = useCallback((id: string, name: string, positionId: string, phone?: string, isActive: boolean = true) => {
    setStaff(prev => prev.map(s => s.id === id ? { ...s, name, positionId, phone, isActive } : s));
  }, []);

  const deleteStaff = useCallback((id: string) => {
    setStaff(prev => prev.filter(s => s.id !== id));
    // Remove assignments
    setSchedule(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(date => {
        if (updated[date][id]) {
          const dayCopy = { ...updated[date] };
          delete dayCopy[id];
          updated[date] = dayCopy;
        }
      });
      return updated;
    });
  }, []);

  const addShiftPreset = useCallback((name: string, startTime: string, endTime: string, color: string) => {
    const id = `shift-custom-${crypto.randomUUID()}`;
    setShiftPresets(prev => [...prev, {
      id,
      name: `${name} (${startTime} - ${endTime})`,
      startTime,
      endTime,
      color,
      isOff: false,
      isVacation: false,
      isCustom: true
    }]);
  }, []);

  const updateShiftPresetColor = useCallback((id: string, color: string) => {
    setShiftPresets(prev => prev.map(s => s.id === id ? { ...s, color } : s));
  }, []);

  const deleteShiftPreset = useCallback((id: string) => {
    setShiftPresets(prev => prev.filter(s => s.id !== id));
  }, []);

  const assignShift = useCallback((
    date: string,
    staffId: string,
    shiftPresetId: string,
    customTimeRange?: { startTime: string; endTime: string },
    notes?: string
  ) => {
    setSchedule(prev => {
      const dateEntries = prev[date] || {};
      const newAssignment: ScheduleAssignment = {
        shiftPresetId,
        customTimeRange,
        notes
      };

      return {
        ...prev,
        [date]: {
          ...dateEntries,
          [staffId]: newAssignment
        }
      };
    });
  }, []);

  const updateStaffOrder = useCallback((newStaffList: StaffMember[]) => {
    setStaff(newStaffList);
  }, []);

  const resetSchedule = useCallback(() => {
    setSchedule({});
  }, []);

  const loadDemoData = useCallback(() => {
    setPositions(DEFAULT_POSITIONS);
    setStaff(DEMO_STAFF);
    setShiftPresets(DEFAULT_SHIFTS);
    setSchedule({});
  }, []);

  return (
    <ScheduleContext.Provider
      value={{
        positions,
        staff,
        shiftPresets,
        schedule,
        addPosition,
        deletePosition,
        addStaff,
        addSeparatorRow,
        addDayHeaderRow,
        updateStaff,
        deleteStaff,
        updateStaffOrder,
        addShiftPreset,
        updateShiftPresetColor,
        deleteShiftPreset,
        assignShift,
        resetSchedule,
        loadDemoData
      }}
    >
      {children}
    </ScheduleContext.Provider>
  );
}

export function useSchedule() {
  const context = useContext(ScheduleContext);
  if (context === undefined) {
    throw new Error('useSchedule must be used within a ScheduleProvider');
  }
  return context;
}
