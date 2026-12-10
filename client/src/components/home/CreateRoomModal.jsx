import { useState } from 'react';
import { API_BASE } from '../../config';

function CreateRoomModal({ onClose, onCreate }) {
  const [roomName, setRoomName] = useState('');
  const [isVisible, setIsVisible] = useState(false);
  const [security, setSecurity] = useState('open');
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const securityOptions = [
    { type: 'open', icon: '🔓', label: 'Open', desc: 'Anyone with code joins instantly' },
    { type: 'request', icon: '👤', label: 'Request', desc: 'You approve each joiner' },
    { type: 'passcode', icon: '🔑', label: 'Passcode', desc: 'Requires a secret word' },
  ];

  const handleCreate = async () => {
    if (!roomName.trim()) return setError('Please give your room a name.');
    if (security === 'passcode' && !passcode.trim()) return setError('Please set a passcode.');
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/create-room`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomName: roomName.trim(),
          discovery: isVisible ? 'visible' : 'hidden',
          security,
          passcode,
        }),
      });
      const data = await res.json();
      if (data.code) {
        sessionStorage.setItem(`ownerToken_${data.code}`, data.ownerToken);
        onCreate(data.code);
      }
    } catch {
      setError('Server offline. Make sure your backend is running.');
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="create-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h2 className="modal-title">🆕 Create a Room</h2>

        {/* Room Name */}
        <div className="modal-field">
          <label className="field-label">Room Name <span className="field-req">*</span></label>
          <input
            className="field-input"
            placeholder='e.g. "CS Lab Section B" or "Java Practical"'
            value={roomName}
            maxLength={40}
            onChange={e => { setRoomName(e.target.value); setError(''); }}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
            autoFocus
          />
          <span className="field-hint">So your friends know which room to join.</span>
        </div>

        {/* Broadcast Toggle */}
        <div
          className={`broadcast-toggle ${isVisible ? 'broadcast-on' : ''}`}
          onClick={() => setIsVisible(v => !v)}
        >
          <div className="broadcast-left">
            <div className="broadcast-icon">📡</div>
            <div>
              <div className="broadcast-title">Broadcast to Local Network</div>
              <div className="broadcast-desc">
                Your room appears in the <strong>Nearby Lab Rooms</strong> list — friends can join without needing the code.
              </div>
            </div>
          </div>
          <div className={`toggle-pill ${isVisible ? 'toggle-on' : ''}`}>
            <div className="toggle-knob" />
          </div>
        </div>

        {/* Privacy */}
        <div className="modal-field">
          <label className="field-label">Who can join?</label>
          <div className="security-grid">
            {securityOptions.map(opt => (
              <div
                key={opt.type}
                className={`sec-card ${security === opt.type ? 'sec-active' : ''}`}
                onClick={() => { setSecurity(opt.type); setError(''); }}
              >
                <div className="sec-icon">{opt.icon}</div>
                <div className="sec-label">{opt.label}</div>
                <div className="sec-desc">{opt.desc}</div>
              </div>
            ))}
          </div>
          {security === 'passcode' && (
            <input
              className="field-input"
              placeholder="Set a passcode (e.g. cs101today)"
              value={passcode}
              onChange={e => { setPasscode(e.target.value); setError(''); }}
              style={{ marginTop: '10px' }}
            />
          )}
        </div>

        {error && <div className="modal-error">{error}</div>}

        <button className="modal-create-btn" onClick={handleCreate} disabled={loading}>
          {loading ? <span className="mini-spin" /> : '🚀 Create Room'}
        </button>
      </div>
    </div>
  );
}

export default CreateRoomModal;
