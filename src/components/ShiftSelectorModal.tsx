import { useState } from 'react';
import { useSchedule } from '../context/ScheduleContext';
import { X, Clock, Calendar, Check, Save, Palette } from 'lucide-react';

const COLOR_SWATCHES = [
  '#4BB8A9', '#D4A574', '#5B9BD5', '#E85D5D', '#9B7ED8',
  '#6BCB77', '#F0A500', '#E884A8', '#64748B', '#00BCD4',
];

interface ShiftSelectorModalProps {
  date: string;
  staffId: string;
  staffName: string;
  currentAssignment?: {
    shiftPresetId: string;
    customTimeRange?: { startTime: string; endTime: string };
    notes?: string;
  };
  weekDates?: string[];
  onClose: () => void;
}

export function ShiftSelectorModal({
  date,
  staffId,
  staffName,
  currentAssignment,
  weekDates,
  onClose
}: ShiftSelectorModalProps) {
  const { shiftPresets, assignShift, addShiftPreset, updateShiftPresetColor } = useSchedule();

  const [selectedPresetId, setSelectedPresetId] = useState(currentAssignment?.shiftPresetId || 'shift-off');
  const [customName, setCustomName] = useState('');
  const [customStart, setCustomStart] = useState('09:00');
  const [customEnd, setCustomEnd] = useState('18:00');
  const [customColor, setCustomColor] = useState('#4BB8A9');
  const [saveAsPreset, setSaveAsPreset] = useState(false);
  const [notes, setNotes] = useState(currentAssignment?.notes || '');
  const [activeMode, setActiveMode] = useState<'presets' | 'manual'>('presets');
  const [editingColorPresetId, setEditingColorPresetId] = useState<string | null>(null);

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const getDayName = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { weekday: 'long' });
    } catch {
      return '';
    }
  };

  const hexToRgba = (hex: string, alpha: number): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const handleSave = (applyToWholeWeek: boolean) => {
    let finalPresetId = selectedPresetId;
    let finalCustomRange = undefined;

    if (activeMode === 'presets') {
      finalPresetId = selectedPresetId;
      finalCustomRange = undefined;
    } else {
      if (!customStart || !customEnd) return;
      const formattedStart = formatTimeToAMPM(customStart);
      const formattedEnd = formatTimeToAMPM(customEnd);
      const name = customName.trim() || 'Custom Shift';
      
      finalPresetId = 'custom-range';
      finalCustomRange = { startTime: formattedStart, endTime: formattedEnd };

      if (saveAsPreset) {
        addShiftPreset(name, formattedStart, formattedEnd, customColor);
      }
    }

    if (applyToWholeWeek && weekDates && weekDates.length > 0) {
      weekDates.forEach(d => {
        assignShift(d, staffId, finalPresetId, finalCustomRange, notes);
      });
    } else {
      assignShift(date, staffId, finalPresetId, finalCustomRange, notes);
    }
    
    onClose();
  };

  const formatTimeToAMPM = (timeStr: string): string => {
    const [hourStr, minStr] = timeStr.split(':');
    const hour = parseInt(hourStr, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 === 0 ? 12 : hour % 12;
    return `${displayHour}:${minStr} ${ampm}`;
  };

  return (
    <div className="modal-overlay-new" onClick={onClose}>
      <div className="modal-panel-new glass-panel modal-panel-md" onClick={e => e.stopPropagation()}>
        <div className="modal-header-new">
          <div>
            <h3 className="gold view-header-title-row">
              <Clock size={20} className="gold" /> Assign Shift
            </h3>
            <p className="text-secondary font-size-13 margin-0 margin-top-4">
              <Calendar size={14} className="icon-inline gold" /> {staffName} — {formatDate(date)}
            </p>
          </div>
          <button className="modal-close-btn-new" onClick={onClose} title="Close Modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-new modal-body-padding">
          {/* Tab Selection */}
          <div className="tab-buttons">
            <button
              onClick={() => setActiveMode('presets')}
              className={`preset-tab-btn ${activeMode === 'presets' ? 'active' : ''}`}
              title="Select preset shifts"
            >
              Preset Shifts
            </button>
            <button
              onClick={() => setActiveMode('manual')}
              className={`preset-tab-btn ${activeMode === 'manual' ? 'active' : ''}`}
              title="Manually customize shift times"
            >
              Custom Shift (Manual)
            </button>
          </div>

          {activeMode === 'presets' ? (
            <div className="presets-section">
              <h4 className="preset-header">Choose a Shift Preset:</h4>
              <div className="preset-grid">
                {shiftPresets.map(preset => {
                  const isSelected = selectedPresetId === preset.id;
                  const c = preset.color || '#4BB8A9';
                  return (
                    <div key={preset.id} className="preset-card-wrapper">
                      <div className="display-flex align-center width-100 position-relative">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedPresetId(preset.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              setSelectedPresetId(preset.id);
                            }
                          }}
                          className={`preset-card glass-panel flex-grow ${isSelected ? 'active' : ''}`}
                          title={`Select ${preset.name} shift`}
                          style={{
                            borderColor: isSelected ? c : undefined,
                            background: isSelected ? hexToRgba(c, 0.12) : undefined,
                            paddingRight: '48px',
                          }}
                        >
                          <div className="display-flex align-center gap-10">
                            <span
                              className="shift-color-dot"
                              style={{ background: c }}
                            />
                            <div>
                              <div className="font-size-13 bold" style={{ color: c }}>
                                {preset.name.split(' (')[0]}
                              </div>
                              {preset.startTime && (
                                <div className="text-secondary font-size-11 margin-top-2">
                                  {preset.startTime} - {preset.endTime}
                                </div>
                              )}
                            </div>
                          </div>
                          {isSelected && (
                            <Check 
                              size={16} 
                              style={{ 
                                color: c, 
                                position: 'absolute', 
                                right: '48px', 
                                top: '50%', 
                                transform: 'translateY(-50%)' 
                              }} 
                            />
                          )}
                        </div>

                        {/* Floating palette button positioned on top but outside of the interactive card */}
                        <button
                          type="button"
                          className="color-edit-btn"
                          style={{ 
                            position: 'absolute', 
                            right: '14px', 
                            top: '50%', 
                            transform: 'translateY(-50%)', 
                            zIndex: 3 
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingColorPresetId(editingColorPresetId === preset.id ? null : preset.id);
                          }}
                          title="Change shift color"
                        >
                          <Palette size={13} />
                        </button>
                      </div>
                      {/* Inline color picker for this preset */}
                      {editingColorPresetId === preset.id && (
                        <div className="color-picker-inline">
                          {COLOR_SWATCHES.map(swatch => (
                            <button
                              key={swatch}
                              type="button"
                              className={`color-swatch ${preset.color === swatch ? 'active' : ''}`}
                              style={{ background: swatch }}
                              onClick={() => {
                                updateShiftPresetColor(preset.id, swatch);
                                setEditingColorPresetId(null);
                              }}
                              title={swatch}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="manual-section">
              <div className="input-group-new">
                <label className="gold-text font-size-12">Shift Name</label>
                <input
                  type="text"
                  placeholder="e.g. Mid Shift, Opening, Night"
                  value={customName}
                  onChange={e => setCustomName(e.target.value)}
                  className="text-input-new"
                  required
                />
              </div>

              <div className="input-group-grid">
                <div className="input-group-new">
                  <label className="gold-text font-size-12">Start Time</label>
                  <input
                    type="time"
                    value={customStart}
                    onChange={e => setCustomStart(e.target.value)}
                    className="text-input-new"
                    title="Choose start time"
                    required
                  />
                </div>
                <div className="input-group-new">
                  <label className="gold-text font-size-12">End Time</label>
                  <input
                    type="time"
                    value={customEnd}
                    onChange={e => setCustomEnd(e.target.value)}
                    className="text-input-new"
                    title="Choose end time"
                    required
                  />
                </div>
              </div>

              {/* Color Picker */}
              <div className="input-group-new">
                <label className="gold-text font-size-12">Shift Color</label>
                <div className="color-picker-row">
                  {COLOR_SWATCHES.map(swatch => (
                    <button
                      key={swatch}
                      type="button"
                      className={`color-swatch ${customColor === swatch ? 'active' : ''}`}
                      style={{ background: swatch }}
                      onClick={() => setCustomColor(swatch)}
                      title={swatch}
                    />
                  ))}
                </div>
              </div>

              <label className="checkbox-label-new">
                <input
                  type="checkbox"
                  checked={saveAsPreset}
                  onChange={e => setSaveAsPreset(e.target.checked)}
                  className="checkbox-input-new"
                />
                <span className="gold-text display-flex align-center gap-10">
                  <Save size={14} className="gold" /> Save as reusable shift preset
                </span>
              </label>
            </div>
          )}

          {/* Notes Section */}
          <div className="notes-section-new">
            <label>Shift Notes / Instructions (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Double shift cover, delayed start..."
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className="text-input-new"
            />
          </div>

          {/* Action Footer */}
          <div className="display-flex gap-10 modal-footer-actions">
            <button
              type="button"
              className="btn-secondary flex-1"
              onClick={() => handleSave(false)}
              title={`Apply to ${getDayName(date)} only`}
            >
              Apply to {getDayName(date) || 'Day'}
            </button>
            <button
              type="button"
              className="btn-primary flex-1"
              onClick={() => handleSave(true)}
              title="Apply this shift to all 7 days of the week"
            >
              Apply to Full Week
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
