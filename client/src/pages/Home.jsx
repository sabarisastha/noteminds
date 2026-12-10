import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../config';
import HelpModal from '../components/home/HelpModal';
import CreateRoomModal from '../components/home/CreateRoomModal';
import NameModal from '../components/home/NameModal';

function Home() {
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [nearbyRooms, setNearbyRooms] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [nearbyJoin, setNearbyJoin] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNearby = async () => {
      try {
        const res = await fetch(`${API_BASE}/nearby-rooms`);
        setNearbyRooms(await res.json());
      } catch {
        /* ignore offline polling */
      }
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
      <button className="help-fab" onClick={() => setShowHelp(true)} title="How does NoteMinds work?">
        ?
      </button>

      <div className="home-inner">
        <div className="home-header">
          <div className="home-logo">
            <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
              <rect x="2" y="2" width="13" height="13" rx="3" fill="#4caf50" opacity="0.9" />
              <rect x="19" y="2" width="13" height="13" rx="3" fill="#4caf50" opacity="0.5" />
              <rect x="2" y="19" width="13" height="13" rx="3" fill="#4caf50" opacity="0.5" />
              <rect x="19" y="19" width="13" height="13" rx="3" fill="#4caf50" opacity="0.2" />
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
              <div className="nearby-empty-hint">
                When someone creates a room with <strong>"Broadcast to Local Network"</strong> enabled, it appears here — no code needed!
              </div>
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
