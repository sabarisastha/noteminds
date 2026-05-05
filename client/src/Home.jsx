import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = window.location.hostname === "localhost" 
  ? "http://localhost:5000" 
  : "https://noteminds-backend.onrender.com";
//const API_BASE = "https://4z610b36-5000.inc1.devtunnels.ms";
// Use an environment variable, or fallback to localhost for dev



// ── Help Modal ────────────────────────────────────────────────
function HelpModal({ onClose }) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: '🏠',
      title: 'Welcome to NoteMinds',
      desc: 'A zero-login, anonymous collaboration tool built for engineering lab sessions. No Gmail. No WhatsApp. Just a room code.',
      visual: (
        <div className="help-visual">
          <div className="hv-box hv-green">Lab PC 1<br/><small>Creates Room</small></div>
          <div className="hv-arrow">→</div>
          <div className="hv-box hv-blue">Lab PC 2<br/><small>Joins Room</small></div>
          <div className="hv-arrow">→</div>
          <div className="hv-box hv-blue">Lab PC 3<br/><small>Joins Room</small></div>
        </div>
      ),
    },
    {
      icon: '➕',
      title: 'Creating a Room',
      desc: 'Click "Create Room" → Give your room a name (e.g. "CS Lab Sec B") → Choose who can join → Room opens instantly with a 5-digit code.',
      visual: (
        <div className="help-visual hv-col">
          <div className="hv-step"><span className="hv-num">1</span> Enter a Room Name <span className="hv-tag">e.g. "OS Lab Today"</span></div>
          <div className="hv-step"><span className="hv-num">2</span> Choose Privacy <span className="hv-tag">Open / Request / Passcode</span></div>
          <div className="hv-step"><span className="hv-num">3</span> Toggle Broadcast <span className="hv-tag">to appear in Nearby Rooms</span></div>
          <div className="hv-step"><span className="hv-num">4</span> Click Create → You get a <span className="hv-tag">5-digit code</span></div>
        </div>
      ),
    },
    {
      icon: '🚪',
      title: 'Joining a Room',
      desc: 'Ask your friend for the 5-digit room code. Enter your name so the room owner knows who you are. Then click Join.',
      visual: (
        <div className="help-visual hv-col">
          <div className="hv-step"><span className="hv-num">1</span> Get the code from your friend <span className="hv-tag">e.g. 47821</span></div>
          <div className="hv-step"><span className="hv-num">2</span> Enter your name <span className="hv-tag">so owner knows who's joining</span></div>
          <div className="hv-step"><span className="hv-num">3</span> Hit Join → Notes sync instantly</div>
        </div>
      ),
    },
    {
      icon: '📡',
      title: 'Nearby Rooms (Local Network)',
      desc: 'If the room creator enables "Broadcast to Local Network", their room appears in the Nearby Lab Rooms list — no code needed!',
      visual: (
        <div className="help-visual hv-col">
          <div className="hv-broadcast-demo">
            <div className="hv-box hv-green" style={{fontSize:'0.75rem'}}>Creator<br/>📡 Broadcast ON</div>
            <div style={{textAlign:'center', color:'#888', fontSize:'0.8rem', margin:'6px 0'}}>↓ appears in list ↓</div>
            <div className="hv-room-item">📋 OS Lab Today <span className="hv-badge">Open</span></div>
            <div className="hv-room-item">📋 Java Practical <span className="hv-badge hv-badge-yellow">Request</span></div>
          </div>
        </div>
      ),
    },
    {
      icon: '🔒',
      title: 'Privacy Modes',
      desc: 'Three ways to control who enters your room. Choose based on how secure you need it.',
      visual: (
        <div className="help-visual hv-col" style={{gap:'10px'}}>
          <div className="hv-privacy"><span>🔓</span> <div><strong>Open</strong> — Anyone with the code can join instantly.</div></div>
          <div className="hv-privacy"><span>👤</span> <div><strong>Request</strong> — Joiners send their name; you approve or reject.</div></div>
          <div className="hv-privacy"><span>🔑</span> <div><strong>Passcode</strong> — Only people who know the secret word can enter.</div></div>
        </div>
      ),
    },
    {
      icon: '📋',
      title: 'Inside the Room',
      desc: 'Type your notes, code, or anything. Everything auto-saves and syncs to all members in real-time.',
      visual: (
        <div className="help-visual hv-col">
          <div className="hv-step">✅ <strong>Auto-save</strong> — saves every 1.5 seconds</div>
          <div className="hv-step">✅ <strong>Real-time sync</strong> — all members see changes live</div>
          <div className="hv-step">✅ <strong>Floating Copy</strong> — copy all notes with one click</div>
          <div className="hv-step">✅ <strong>QR Code</strong> — friends scan to join from their phone</div>
          <div className="hv-step">✅ <strong>Room expires</strong> — auto-deleted after 6 hours for privacy</div>
        </div>
      ),
    },
  ];

  const current = steps[step];

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="help-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <div className="help-header">
          <div className="help-icon">{current.icon}</div>
          <h2>{current.title}</h2>
          <p>{current.desc}</p>
        </div>

        <div className="help-visual-wrap">{current.visual}</div>

        <div className="help-nav">
          <div className="help-dots">
            {steps.map((_, i) => (
              <button
                key={i}
                className={`help-dot ${i === step ? 'help-dot-active' : ''}`}
                onClick={() => setStep(i)}
              />
            ))}
          </div>
          <div className="help-nav-btns">
            {step > 0 && (
              <button className="help-btn-ghost" onClick={() => setStep(s => s - 1)}>← Back</button>
            )}
            {step < steps.length - 1 ? (
              <button className="help-btn-primary" onClick={() => setStep(s => s + 1)}>Next →</button>
            ) : (
              <button className="help-btn-primary" onClick={onClose}>Got it! 🚀</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Create Room Modal ─────────────────────────────────────────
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

        {/* Broadcast Toggle — PROMINENT */}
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

// ── Name Modal (for Nearby Room join) ────────────────────────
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

// ── Home Screen ───────────────────────────────────────────────
function Home() {
  const [joinCode, setJoinCode]       = useState('');
  const [joinName, setJoinName]       = useState('');
  const [nearbyRooms, setNearbyRooms] = useState([]);
  const [showCreate, setShowCreate]   = useState(false);
  const [showHelp, setShowHelp]       = useState(false);
  const [joinError, setJoinError]     = useState('');
  const [nearbyJoin, setNearbyJoin]   = useState(null); // room object pending name
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNearby = async () => {
      try {
        const res = await fetch(`${API_BASE}/nearby-rooms`);
        setNearbyRooms(await res.json());
      } catch (_) {}
    };
    fetchNearby();
    const interval = setInterval(fetchNearby, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleJoin = async () => {
    const code = joinCode.trim();
    const name = joinName.trim();
    if (!code) return setJoinError('Enter a room code.');
    if (!name) return setJoinError('Enter your name so the owner knows who you are.');
    try {
      const res = await fetch(`${API_BASE}/room-status/${code}`);
      if (!res.ok) return setJoinError('Room not found. Check the code.');
      sessionStorage.setItem(`guestName_${code}`, name);
      navigate(`/room/${code}`);
    } catch {
      setJoinError('Server offline. Make sure the backend is running.');
    }
  };

  return (
    <div className="home-wrap">
      {/* Help button */}
      <button className="help-fab" onClick={() => setShowHelp(true)} title="How does NoteMinds work?">
        ?
      </button>

      <div className="home-inner">
        {/* Header */}
        <div className="home-header">
          <div className="home-logo">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect x="2" y="2" width="13" height="13" rx="3" fill="#4caf50" opacity="0.9"/>
              <rect x="19" y="2" width="13" height="13" rx="3" fill="#4caf50" opacity="0.5"/>
              <rect x="2" y="19" width="13" height="13" rx="3" fill="#4caf50" opacity="0.5"/>
              <rect x="19" y="19" width="13" height="13" rx="3" fill="#4caf50" opacity="0.2"/>
            </svg>
            <span>NoteMinds</span>
          </div>
          <p className="home-tagline">Instant · Anonymous · Lab-Built</p>
        </div>

        <div className="home-grid">
          {/* LEFT — Join */}
          <div className="home-card">
            <div className="card-head">
              <div className="card-tag">Join a Room</div>
              <div className="card-head-icon">🚪</div>
            </div>
            <div className="field-group">
              <input
                className="field-input"
                placeholder="Your name (e.g. Sabu)"
                value={joinName}
                maxLength={30}
                onChange={e => { setJoinName(e.target.value); setJoinError(''); }}
              />
              <div className="code-join-row">
                <input
                  className="field-input code-field"
                  placeholder="5-digit code"
                  value={joinCode}
                  maxLength={5}
                  onChange={e => { setJoinCode(e.target.value.replace(/\D/g, '')); setJoinError(''); }}
                  onKeyDown={e => e.key === 'Enter' && handleJoin()}
                />
                <button className="join-btn" onClick={handleJoin}>Join →</button>
              </div>
              {joinError && <div className="field-error">{joinError}</div>}
              <p className="field-hint">Your name helps the room owner know who's joining.</p>
            </div>
          </div>

          {/* RIGHT — Create */}
          <div className="home-card home-card-create" onClick={() => setShowCreate(true)}>
            <div className="create-content">
              <div className="create-big-icon">+</div>
              <div className="create-label">Create a Room</div>
              <div className="create-sub">Set a name, choose privacy, start sharing instantly.</div>
            </div>
          </div>
        </div>

        {/* Nearby Rooms */}
        <div className="nearby-section">
          <div className="nearby-header">
            <div className="nearby-title">
              <span className="nearby-dot" />
              📡 Nearby Lab Rooms
            </div>
            <span className="nearby-sub">Rooms broadcast on your local network</span>
          </div>

          {nearbyRooms.length === 0 ? (
            <div className="nearby-empty">
              <div className="nearby-empty-icon">📭</div>
              <div>No rooms broadcasting nearby.</div>
              <div className="nearby-empty-hint">When someone creates a room with <strong>"Broadcast to Local Network"</strong> enabled, it appears here — no code needed!</div>
            </div>
          ) : (
            <div className="nearby-list">
              {nearbyRooms.map(room => (
                <div key={room.code} className="nearby-item" onClick={() => setNearbyJoin(room)}>
                  <div className="nearby-item-left">
                    <div className="nearby-room-name">{room.roomName || `Room ${room.code}`}</div>
                    <div className="nearby-room-code">Code: {room.code}</div>
                  </div>
                  <button className="nearby-join-btn">Enter →</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="home-footer-note">
          No login · No account · Rooms auto-expire after 6 hours
        </div>
      </div>

      {showCreate && (
        <CreateRoomModal
          onClose={() => setShowCreate(false)}
          onCreate={(code) => { setShowCreate(false); navigate(`/room/${code}`); }}
        />
      )}
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      {nearbyJoin && (
        <NameModal
          room={nearbyJoin}
          onConfirm={(name) => {
            sessionStorage.setItem(`guestName_${nearbyJoin.code}`, name);
            navigate(`/room/${nearbyJoin.code}`);
          }}
          onClose={() => setNearbyJoin(null)}
        />
      )}
    </div>
  );
}

export default Home;