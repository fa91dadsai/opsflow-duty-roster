import React, { useState } from 'react';
import { useSchedule } from '../context/ScheduleContext';
import { X, Plus, Trash2 } from 'lucide-react';

interface PositionManagerModalProps {
  onClose: () => void;
}

export function PositionManagerModal({ onClose }: PositionManagerModalProps) {
  const { positions, addPosition, deletePosition, staff } = useSchedule();
  const [newPositionName, setNewPositionName] = useState('');
  const [error, setError] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmed = newPositionName.trim();
    if (!trimmed) return;

    // Check for duplicate
    const exists = positions.some(p => p.name.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      setError('This position already exists.');
      return;
    }

    addPosition(trimmed);
    setNewPositionName('');
  };

  const handleDelete = (id: string) => {
    setError('');
    // Check if staff members are currently assigned to this position
    const hasStaff = staff.some(s => s.positionId === id);
    if (hasStaff) {
      setError('Cannot delete position: staff members are currently assigned to it.');
      return;
    }

    deletePosition(id);
  };

  return (
    <div className="modal-overlay-new" onClick={onClose}>
      <div className="modal-panel-new glass-panel modal-panel-sm" onClick={e => e.stopPropagation()}>
        <div className="modal-header-new">
          <div>
            <h3 className="gold">Manage Positions</h3>
            <p className="text-secondary font-size-13 margin-0">Add or remove job roles for the roster</p>
          </div>
          <button className="modal-close-btn-new" onClick={onClose} title="Close Modal">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body-new modal-body-padding">
          {error && (
            <div className="error-banner">
              {error}
            </div>
          )}

          <form onSubmit={handleAdd} className="add-position-form">
            <input
              type="text"
              placeholder="e.g. Runner, Cashier, Busboy..."
              value={newPositionName}
              onChange={e => setNewPositionName(e.target.value)}
              className="text-input-new flex-1"
              required
            />
            <button type="submit" className="btn-primary btn-add-submit" title="Add job position">
              <Plus size={16} /> Add
            </button>
          </form>

          <h4 className="section-header-gold">Current Positions</h4>
          
          <div className="positions-list">
            {positions.map(pos => (
              <div
                key={pos.id}
                className="position-item"
              >
                <span className="gold-text">{pos.name}</span>
                {pos.isCustom ? (
                  <button
                    className="delete-pos-btn"
                    onClick={() => handleDelete(pos.id)}
                    title="Delete Position"
                  >
                    <Trash2 size={16} />
                  </button>
                ) : (
                  <span className="system-badge">System</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
