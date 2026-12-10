function SecurityScreens({
  accessState,
  guestPasscode,
  setGuestPasscode,
  myName,
  onSubmitPasscode,
  onBackHome,
}) {
  if (accessState === 'need-passcode') {
    return (
      <div className="security-overlay">
        <div className="security-box">
          <div className="sec-box-icon">🔒</div>
          <h2>Passcode Required</h2>
          <p className="sec-box-sub">This room is protected. Enter the passcode to continue.</p>
          <input
            className="field-input"
            type="password"
            placeholder="Enter passcode..."
            value={guestPasscode}
            autoFocus
            style={{ textAlign: 'center' }}
            onChange={e => setGuestPasscode(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && onSubmitPasscode()}
          />
          <button className="primary-btn" onClick={onSubmitPasscode}>
            Join Room →
          </button>
        </div>
      </div>
    );
  }

  if (accessState === 'waiting') {
    return (
      <div className="security-overlay">
        <div className="security-box">
          <div className="sec-box-icon" style={{ fontSize: '2.5rem', animation: 'spin-slow 2s linear infinite' }}>⏳</div>
          <h2>Waiting for Approval</h2>
          <p className="sec-box-sub">The room owner has been notified. Hang tight!</p>
          <div className="waiting-name">Joining as: <strong>{myName}</strong></div>
        </div>
      </div>
    );
  }

  if (accessState === 'rejected') {
    return (
      <div className="security-overlay">
        <div className="security-box">
          <div className="sec-box-icon">❌</div>
          <h2>Access Denied</h2>
          <p className="sec-box-sub">The room owner declined your request.</p>
          <button className="primary-btn" onClick={onBackHome}>← Back to Home</button>
        </div>
      </div>
    );
  }

  return null;
}

export default SecurityScreens;
