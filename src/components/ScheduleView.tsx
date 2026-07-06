import React, { useState, useMemo, useRef, useEffect } from 'react';
import './ScheduleView.css';
import { useSchedule } from '../context/ScheduleContext';
import type { StaffMember } from '../context/ScheduleContext';
import { ShiftSelectorModal } from './ShiftSelectorModal';
import { PositionManagerModal } from './PositionManagerModal';
import {
  Calendar,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Edit2,
  RefreshCw,
  Home,
  UserPlus,
  X
} from 'lucide-react';

interface ScheduleViewProps {
  onBackToPortal?: () => void;
}

const hexToRgba = (hex: string, alpha: number): string => {
  if (!hex) return '';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

interface ShiftBadgeProps {
  badge: { label: string; color: string; isEmpty: boolean };
  assignment?: { notes?: string };
}

function ShiftBadge({ badge, assignment }: ShiftBadgeProps) {
  const badgeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (badgeRef.current) {
      if (badge.isEmpty) {
        badgeRef.current.style.background = '';
        badgeRef.current.style.border = '';
        badgeRef.current.style.color = '';
      } else {
        badgeRef.current.style.background = hexToRgba(badge.color, 0.1);
        badgeRef.current.style.border = `1px solid ${hexToRgba(badge.color, 0.3)}`;
        badgeRef.current.style.color = badge.color;
      }
    }
  }, [badge.isEmpty, badge.color]);

  return (
    <div 
      ref={badgeRef}
      className={`shift-cell-badge min-height-36 display-flex align-center justify-between ${badge.isEmpty ? 'shift-empty' : ''}`}
    >
      <span>{badge.label}</span>
      {assignment?.notes && (
        <span 
          className="roster-shift-notes"
          title={assignment.notes}
        >
          * {assignment.notes}
        </span>
      )}
    </div>
  );
}

export function ScheduleView({ onBackToPortal }: ScheduleViewProps) {
  const {
    positions,
    staff,
    shiftPresets,
    schedule,
    addStaff,
    updateStaff,
    deleteStaff,
    updateStaffOrder,
    addSeparatorRow,
    addDayHeaderRow,
    loadDemoData
  } = useSchedule();

  // Selected week start date (always a Saturday)
  const [selectedSaturday, setSelectedSaturday] = useState<Date>(() => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 6 ? 0 : -day - 1);
    const sat = new Date(today.setDate(diff));
    sat.setHours(0, 0, 0, 0);
    return sat;
  });

  // Modals state
  const [isPositionModalOpen, setIsPositionModalOpen] = useState(false);
  const [isStaffFormOpen, setIsStaffFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  
  // Staff form inputs
  const [staffName, setStaffName] = useState('');
  const [staffPositionId, setStaffPositionId] = useState(positions[0]?.id || '');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffActive, setStaffActive] = useState(true);

  // Active cell selection for shift assignment
  const [activeCell, setActiveCell] = useState<{ date: string; staffId: string; staffName: string } | null>(null);

  // Generate the 7 days of the week starting from Saturday to Friday
  const weekDays = useMemo(() => {
    const days = [];
    const namesEn = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    for (let i = 0; i < 7; i++) {
      const date = new Date(selectedSaturday);
      date.setDate(selectedSaturday.getDate() + i);
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;

      days.push({
        dateStr,
        dayNameEn: namesEn[i],
        displayDate: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      });
    }
    return days;
  }, [selectedSaturday]);

  // Navigate weeks
  const handlePrevWeek = () => {
    const prev = new Date(selectedSaturday);
    prev.setDate(selectedSaturday.getDate() - 7);
    setSelectedSaturday(prev);
  };

  const handleNextWeek = () => {
    const next = new Date(selectedSaturday);
    next.setDate(selectedSaturday.getDate() + 7);
    setSelectedSaturday(next);
  };

  const handleCurrentWeek = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 6 ? 0 : -day - 1);
    const sat = new Date(today.setDate(diff));
    sat.setHours(0, 0, 0, 0);
    setSelectedSaturday(sat);
  };

  // Staff Form Handlers
  const handleOpenAddStaff = () => {
    setEditingStaff(null);
    setStaffName('');
    setStaffPositionId(positions[0]?.id || '');
    setStaffPhone('');
    setStaffActive(true);
    setIsStaffFormOpen(true);
  };

  const handleOpenEditStaff = (member: StaffMember) => {
    setEditingStaff(member);
    setStaffName(member.name);
    setStaffPositionId(member.positionId);
    setStaffPhone(member.phone || '');
    setStaffActive(member.isActive);
    setIsStaffFormOpen(true);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName.trim()) return;

    if (editingStaff) {
      updateStaff(editingStaff.id, staffName.trim(), staffPositionId, staffPhone.trim(), staffActive);
    } else {
      addStaff(staffName.trim(), staffPositionId, staffPhone.trim());
    }

    setIsStaffFormOpen(false);
    setEditingStaff(null);
    setStaffName('');
  };

  // ── Drag-and-Drop reordering ──
  const draggedStaffId = useRef<string | null>(null);
  const [dragOverStaffId, setDragOverStaffId] = useState<string | null>(null);

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>, staffId: string) => {
    draggedStaffId.current = staffId;
    e.dataTransfer.effectAllowed = 'move';
    // Make the row semi-transparent while dragging
    (e.currentTarget as HTMLElement).classList.add('dragging-row');
  };

  const handleDragEnd = (e: React.DragEvent<HTMLTableRowElement>) => {
    (e.currentTarget as HTMLElement).classList.remove('dragging-row');
    setDragOverStaffId(null);
    draggedStaffId.current = null;
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>, targetStaffId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedStaffId.current && draggedStaffId.current !== targetStaffId) {
      setDragOverStaffId(targetStaffId);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLTableRowElement>, targetStaffId: string) => {
    e.preventDefault();
    setDragOverStaffId(null);
    const sourceId = draggedStaffId.current;
    if (!sourceId || sourceId === targetStaffId) return;

    const newStaff = [...staff];
    const sourceIndex = newStaff.findIndex(s => s.id === sourceId);
    const targetIndex = newStaff.findIndex(s => s.id === targetStaffId);
    if (sourceIndex === -1 || targetIndex === -1) return;

    const [moved] = newStaff.splice(sourceIndex, 1);
    newStaff.splice(targetIndex, 0, moved);
    updateStaffOrder(newStaff);
  };

  // Calculate dynamic daily coverage metrics for each day
  const dailyCoverage = useMemo(() => {
    const coverage: Record<string, Record<string, number>> = {};

    weekDays.forEach(day => {
      coverage[day.dateStr] = {};
      positions.forEach(pos => {
        coverage[day.dateStr][pos.id] = 0;
      });

      const daySchedule = schedule[day.dateStr] || {};
      Object.keys(daySchedule).forEach(staffId => {
        const assignment = daySchedule[staffId];
        const member = staff.find(s => s.id === staffId);
        
        if (member && assignment) {
          const isOff = assignment.shiftPresetId === 'shift-off';
          const isVacation = assignment.shiftPresetId === 'shift-vacation';
          if (!isOff && !isVacation) {
            coverage[day.dateStr][member.positionId] = (coverage[day.dateStr][member.positionId] || 0) + 1;
          }
        }
      });
    });

    return coverage;
  }, [weekDays, positions, staff, schedule]);

  const formatTimeTo12Hour = (time24: string): string => {
    if (!time24) return '';
    const [hourStr, minStr] = time24.split(':');
    let hour = parseInt(hourStr, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    hour = hour % 12;
    hour = hour === 0 ? 12 : hour;
    return `${hour}:${minStr} ${ampm}`;
  };

  const getShiftBadgeStyle = (assignment?: { shiftPresetId: string; customTimeRange?: { startTime: string; endTime: string } }) => {
    if (!assignment) return { label: '+', color: '', isEmpty: true };

    const preset = shiftPresets.find(p => p.id === assignment.shiftPresetId);
    const color = preset?.color || '#9cd4e4';

    if (assignment.shiftPresetId === 'shift-off') {
      return { label: 'OFF', color: preset?.color || '#64748B', isEmpty: false };
    }
    if (assignment.shiftPresetId === 'shift-vacation') {
      return { label: 'VACATION', color: preset?.color || '#E85D5D', isEmpty: false };
    }

    if (assignment.customTimeRange) {
      return { 
        label: `${assignment.customTimeRange.startTime} - ${assignment.customTimeRange.endTime}`,
        color: '#9cd4e4',
        isEmpty: false
      };
    }

    if (preset) {
      const times = preset.startTime && preset.endTime 
        ? `${formatTimeTo12Hour(preset.startTime)} - ${formatTimeTo12Hour(preset.endTime)}` 
        : '';
      return {
        label: times || preset.name,
        color,
        isEmpty: false
      };
    }

    return { label: 'Scheduled', color: '#9cd4e4', isEmpty: false };
  };

  return (
    <div className="dashboard-layout-full w-full">
      <main className="main-content-wide w-full">
        
        {/* Header Controls */}
        <div className="view-header view-header-row mb-24">
          <div>
            <div className="view-header-title-row">
              {onBackToPortal && (
                <button 
                  onClick={onBackToPortal} 
                  className="btn-secondary btn-back-portal" 
                  title="Go to OpsFlow Main Portal"
                >
                  <Home size={16} /> Portal
                </button>
              )}
              <h2 className="heading-hero margin-0">Weekly Schedule</h2>
            </div>
            <p className="text-secondary text-secondary-sub">Weekly employee duty roster</p>
          </div>

          <div className="display-flex align-center gap-10">
            <button 
              className="btn-secondary btn-header-action" 
              onClick={() => setIsPositionModalOpen(true)}
              title="Manage Job Positions/Departments"
            >
              <Briefcase size={16} className="gold" /> Positions
            </button>
            <button 
              className="btn-primary btn-header-action" 
              onClick={handleOpenAddStaff}
              title="Add a new staff member to roster"
            >
              <UserPlus size={16} /> Add Staff
            </button>
            <div className="display-flex gap-5 header-actions-divider">
              <button 
                className="btn-secondary btn-header-action" 
                onClick={addSeparatorRow}
                title="Add a visual separator line"
              >
                + Line
              </button>
              <button 
                className="btn-secondary btn-header-action" 
                onClick={addDayHeaderRow}
                title="Add a day names/dates header row"
              >
                + Days Header
              </button>
            </div>
            <button 
              className="btn-secondary ml-5" 
              onClick={loadDemoData}
              title="Reset & Load Demo Data"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {/* Week Selector bar */}
        <div className="date-selector-panel">
          <div className="date-title-wrap">
            <Calendar size={18} className="gold" />
            <span className="date-title-text">
              Week of {weekDays[0].displayDate} - {weekDays[6].displayDate}, {selectedSaturday.getFullYear()}
            </span>
          </div>

          <div className="date-nav-buttons">
            <button className="btn-secondary" onClick={handlePrevWeek} title="Previous Week">
              <ChevronLeft size={16} />
            </button>
            <button className="btn-secondary font-size-13" onClick={handleCurrentWeek} title="Jump to Current Week">
              This Week
            </button>
            <button className="btn-secondary" onClick={handleNextWeek} title="Next Week">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className={`roster-grid-layout ${isStaffFormOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
          
          {/* Main Roster Grid */}
          <div className="glass-panel table-container-clean">
            <table className="roster-table width-100">
              <thead>
                <tr className="roster-header-row roster-days-row">
                  <th className="roster-header-name border-bottom-none"></th>
                  <th className="roster-header-name border-bottom-none"></th>
                  {weekDays.map(day => (
                    <th 
                      key={`day-${day.dateStr}`} 
                      className="roster-header-cell text-center border-bottom-none pb-4"
                    >
                      <div className="bold font-size-13 gold-text">{day.dayNameEn}</div>
                    </th>
                  ))}
                </tr>
                <tr className="roster-header-row roster-dates-row">
                  <th className="roster-header-name border-top-none pt-4">Position</th>
                  <th className="roster-header-name border-top-none pt-4">Name</th>
                  {weekDays.map(day => (
                    <th 
                      key={`date-${day.dateStr}`} 
                      className="roster-header-cell text-center border-top-none pt-4"
                    >
                      <div className="roster-date-badge display-inline-block">
                        {day.displayDate}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {staff.map((member, index) => {
                  const pos = positions.find(p => p.id === member.positionId);
                  const posName = pos?.name || 'Unknown';
                  
                  const prevMember = index > 0 ? staff[index - 1] : null;
                  const isNewPosition = member.rowType !== 'separator' && member.rowType !== 'day_header' && 
                                        prevMember && prevMember.rowType !== 'separator' && prevMember.rowType !== 'day_header' && 
                                        prevMember.positionId !== member.positionId;

                  if (member.rowType === 'separator') {
                    return (
                      <tr 
                        key={member.id} 
                        className={`roster-separator-row ${dragOverStaffId === member.id ? 'drag-over-row' : ''}`}
                        draggable
                        onDragStart={e => handleDragStart(e, member.id)}
                        onDragEnd={handleDragEnd}
                        onDragOver={e => handleDragOver(e, member.id)}
                        onDrop={e => handleDrop(e, member.id)}
                      >
                        <td colSpan={2 + weekDays.length}>
                          <div className="roster-separator-line"></div>
                          <div className="separator-content">
                            <button onClick={() => deleteStaff(member.id)} className="btn-delete-row" title="Delete Separator Line">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  if (member.rowType === 'day_header') {
                    return (
                      <tr 
                        key={member.id} 
                        className={`roster-dayheader-row ${dragOverStaffId === member.id ? 'drag-over-row' : ''}`}
                        draggable
                        onDragStart={e => handleDragStart(e, member.id)}
                        onDragEnd={handleDragEnd}
                        onDragOver={e => handleDragOver(e, member.id)}
                        onDrop={e => handleDrop(e, member.id)}
                      >
                        <td colSpan={2} className="position-relative">
                          <div className="separator-content separator-content-left">
                            <button onClick={() => deleteStaff(member.id)} className="btn-delete-row" title="Delete Days Header">
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                        {weekDays.map(day => (
                          <td key={`h-${member.id}-${day.dateStr}`} className="text-center font-size-12 gold-text bold">
                            {day.dayNameEn} <br/>
                            <span className="text-secondary font-weight-normal">{day.displayDate}</span>
                          </td>
                        ))}
                      </tr>
                    );
                  }

                  return (
                    <tr 
                      key={member.id} 
                      className={`roster-staff-row ${member.isActive ? 'active' : 'inactive'} ${dragOverStaffId === member.id ? 'drag-over-row' : ''} ${isNewPosition ? 'position-separator' : ''}`}
                      draggable
                      onDragStart={e => handleDragStart(e, member.id)}
                      onDragEnd={handleDragEnd}
                      onDragOver={e => handleDragOver(e, member.id)}
                      onDrop={e => handleDrop(e, member.id)}
                    >
                      {/* Column 1: Position */}
                      <td className="roster-staff-cell roster-position-text">
                        {posName}
                      </td>

                      {/* Column 2: Name */}
                      <td className="roster-staff-cell">
                        <div className="roster-staff-wrapper">
                          <div>
                            <div className="roster-staff-name">{member.name}</div>
                            {member.phone && (
                              <div className="roster-staff-phone">
                                {member.phone}
                              </div>
                            )}
                          </div>
                          <div className="staff-actions-hover display-flex gap-10">
                            <button 
                              onClick={() => handleOpenEditStaff(member)}
                              className="btn-edit-staff"
                              title="Edit Staff Member Details"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button 
                              onClick={() => deleteStaff(member.id)}
                              className="btn-delete-staff"
                              title="Remove Staff Member from System"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Columns 3-9: Shifts */}
                      {weekDays.map(day => {
                        const assignment = schedule[day.dateStr]?.[member.id];
                        const badge = getShiftBadgeStyle(assignment);

                        return (
                          <td 
                            key={day.dateStr}
                            onClick={() => setActiveCell({ date: day.dateStr, staffId: member.id, staffName: member.name })}
                            className="roster-cell-day"
                          >
                            <ShiftBadge badge={badge} assignment={assignment} />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}

                <tr className="roster-coverage-row">
                  <td colSpan={2} className="roster-coverage-label">
                    Daily Staffing:
                  </td>
                  {weekDays.map(day => {
                    const counts: Record<string, number> = dailyCoverage[day.dateStr] || {};
                    const hasActiveCoverage = Object.keys(counts).some(key => counts[key] > 0);

                    return (
                      <td 
                        key={day.dateStr} 
                        className="roster-coverage-cell"
                      >
                        <div className="roster-coverage-wrapper">
                          {hasActiveCoverage ? (
                            positions.map(pos => {
                              const count = counts[pos.id] || 0;
                              if (count === 0) return null;
                              const shortName = pos.name.substring(0, 3).toUpperCase();
                              return (
                                <div 
                                  key={pos.id} 
                                  className="roster-coverage-item coverage-item-active"
                                  title={`${pos.name}: ${count}`}
                                >
                                  <span>{shortName}</span>
                                  <span className="bold">{count}</span>
                                </div>
                              );
                            })
                          ) : (
                            <span className="text-muted font-size-11 opacity-60">No coverage</span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Right Staff Panel (Add / Edit) */}
          {isStaffFormOpen && (
            <div className="glass-panel roster-sidebar-panel">
              <div className="roster-sidebar-header">
                <h3 className="gold margin-0">{editingStaff ? 'Edit Staff' : 'Add Staff'}</h3>
                <button 
                  onClick={() => setIsStaffFormOpen(false)}
                  className="btn-delete-staff"
                  title="Close Sidebar Panel"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveStaff} className="manual-section">
                <div className="input-group-new">
                  <label className="gold-text font-size-12">Full Name (Arabic / English)</label>
                  <input
                    type="text"
                    value={staffName}
                    onChange={e => setStaffName(e.target.value)}
                    placeholder="e.g. Samer (سامر)"
                    className="text-input-new"
                    required
                  />
                </div>

                <div className="input-group-new">
                  <label className="gold-text font-size-12">Position / Role</label>
                  <select
                    value={staffPositionId}
                    onChange={e => setStaffPositionId(e.target.value)}
                    className="text-input-new select-input-dark"
                    title="Select Position"
                    required
                  >
                    {positions.map(pos => (
                      <option key={pos.id} value={pos.id}>{pos.name}</option>
                    ))}
                  </select>
                </div>

                <div className="input-group-new">
                  <label className="gold-text font-size-12">Phone Number (Optional)</label>
                  <input
                    type="text"
                    value={staffPhone}
                    onChange={e => setStaffPhone(e.target.value)}
                    placeholder="e.g. 079xxxxxxx"
                    className="text-input-new"
                  />
                </div>

                {editingStaff && (
                  <label className="checkbox-label-new">
                    <input
                      type="checkbox"
                      checked={staffActive}
                      onChange={e => setStaffActive(e.target.checked)}
                      className="checkbox-input-new"
                    />
                    <span>Staff is active</span>
                  </label>
                )}

                <button type="submit" className="btn-primary btn-staff-submit" title="Save Staff details">
                  {editingStaff ? 'Save Changes' : 'Register Staff'}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Popups & Modals */}
      {isPositionModalOpen && (
        <PositionManagerModal onClose={() => setIsPositionModalOpen(false)} />
      )}

      {activeCell && (
        <ShiftSelectorModal
          date={activeCell.date}
          staffId={activeCell.staffId}
          staffName={activeCell.staffName}
          currentAssignment={schedule[activeCell.date]?.[activeCell.staffId]}
          weekDates={weekDays.map(d => d.dateStr)}
          onClose={() => setActiveCell(null)}
        />
      )}
    </div>
  );
}



