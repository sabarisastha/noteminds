import { useState } from 'react';

function NameModal({ room, onConfirm, onClose }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = () => {
    if (!name.trim()) return setError('Please enter your name.');
    onConfirm(name.trim());
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="create-modal" style={{ maxWidth: 380 }} onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', marginBottom: 8 }}>👤</div>
          <h2 className="modal-title">What's your name?</h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text2)', marginTop: 6 }}>
            Joining <strong style={{ color: 'var(--accent)' }}>{room.roomName || `Room ${room.code}`}</strong>
            <br />The room owner will see your name.
          </p>
        </div>
        <div className="modal-field">
          <input
            className="field-input"
            placeholder="e.g. Sabu, Priya, Rahul..."
            value={name}
            maxLength={30}
            autoFocus
            onChange={e => { setName(e.target.value); setError(''); }}
            onKeyDown={e => e.key === 'Enter' && handleConfirm()}
            style={{ textAlign: 'center', fontSize: '1rem' }}
          />
          {error && <div className="field-error">{error}</div>}
        </div>
        <button className="modal-create-btn" onClick={handleConfirm}>
          Enter Room →
        </button>
      </div>
    </div>
  );
}

export default NameModal;
