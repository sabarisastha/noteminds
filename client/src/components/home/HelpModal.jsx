import { useState } from 'react';

function HelpModal({ onClose }) {
  const [step, setStep] = useState(0);

  const steps = [
    {
      icon: '🏠',
      title: 'Welcome to NoteMinds',
      desc: 'A zero-login, anonymous collaboration tool built for engineering lab sessions. No Gmail. No WhatsApp. Just a room code.',
      visual: (
        <div className="help-visual">
          <div className="hv-box hv-green">Lab PC 1<br /><small>Creates Room</small></div>
          <div className="hv-arrow">→</div>
          <div className="hv-box hv-blue">Lab PC 2<br /><small>Joins Room</small></div>
          <div className="hv-arrow">→</div>
          <div className="hv-box hv-blue">Lab PC 3<br /><small>Joins Room</small></div>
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
            <div className="hv-box hv-green" style={{ fontSize: '0.75rem' }}>Creator<br />📡 Broadcast ON</div>
            <div style={{ textAlign: 'center', color: '#888', fontSize: '0.8rem', margin: '6px 0' }}>↓ appears in list ↓</div>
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
        <div className="help-visual hv-col" style={{ gap: '10px' }}>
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

export default HelpModal;
