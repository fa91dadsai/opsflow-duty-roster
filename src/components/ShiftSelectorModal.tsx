import React, { useState, useRef, useEffect } from 'react';
import { useSchedule } from '../context/ScheduleContext';
import { X, Clock, Calendar, Check, Save, Palette } from 'lucide-react';

const COLOR_SWATCHES = [
  '#4BB8A9', '#D4A574', '#5B9BD5', '#E85D5D', '#9B7ED8',
  '#6BCB77', '#F0A500', '#E884A8', '#64748B', '#00BCD4',
];

const hexToRgba = (hex: string, alpha: number): string => {
  if (!hex) return '';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

interface ColorSwatchButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  swatch: string;
  isActive: boolean;
  onChooseColor: (color: string) => void;
}

function ColorSwatchButton({ swatch, isActive, onChooseColor, ...props }: ColorSwatchButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.style.background = swatch;
    }
  }, [swatch]);

  return (
    <button
      ref={ref}
      type="button"
      className={`color-swatch ${isActive ? 'active' : ''}`}
      onClick={() => onChooseColor(swatch)}
      title={swatch}
      {...props}
    />
  );
}

interface PresetCardProps {
  preset: { id: string; name: string; color?: string; startTime?: string; endTime?: string };
  isSelected: boolean;
  onSelect: (presetId: string) => void;
}

function PresetCard({ preset, isSelected, onSelect }: PresetCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const checkRef = useRef<any>(null);

  const c = preset.color || '#4BB8A9';

  useEffect(() => {
    if (cardRef.current) {
      cardRef.current.style.borderColor = isSelected ? c : '';
      cardRef.current.style.background = isSelected ? hexToRgba(c, 0.12) : '';
    }
    if (dotRef.current) {
      dotRef.current.style.background = c;
    }
    if (nameRef.current) {
      nameRef.current.style.color = c;
    }
    if (checkRef.current) {
      checkRef.current.style.color = c;
    }
  }, [isSelected, c]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(preset.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onSelect(preset.id);
        }
      }}
      className={`preset-card glass-panel flex-grow preset-card-padding ${isSelected ? 'active' : ''}`}
      title={`Select ${preset.name} shift`}
      ref={cardRef}
    >
      <div className="display-flex align-center gap-10">
        <span
          ref={dotRef}
          className="shift-color-dot"
        />
        <div>
          <div ref={nameRef} className="font-size-13 bold">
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
          ref={checkRef}
          size={16} 
          className="preset-check-icon"
        />
      )}
    </div>
  );
}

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
                  return (
                    <div key={preset.id} className="preset-card-wrapper">
                      <div className="display-flex align-center width-100 position-relative">
                        <PresetCard 
                          preset={preset}
                          isSelected={isSelected}
                          onSelect={setSelectedPresetId}
                        />

                        {/* Floating palette button */}
                        <button
                          type="button"
                          className="color-edit-btn"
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
                            <ColorSwatchButton 
                              key={swatch}
                              swatch={swatch}
                              isActive={preset.color === swatch}
                              onChooseColor={(color) => {
                                updateShiftPresetColor(preset.id, color);
                                setEditingColorPresetId(null);
                              }}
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
                    <ColorSwatchButton 
                      key={swatch}
                      swatch={swatch}
                      isActive={customColor === swatch}
                      onChooseColor={setCustomColor}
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
