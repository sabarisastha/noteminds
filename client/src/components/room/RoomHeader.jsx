function RoomHeader({
  roomName,
  roomCode,
  codeCopied,
  status,
  isOwner,
  fileInputRef,
  onBack,
  onCopyCode,
  onShowQR,
  onDownloadDoc,
  onCloseRoom,
  onFileInput,
}) {
  return (
    <header className="room-topbar">
      <div className="rtb-left">
        <button className="back-btn" onClick={onBack}>← NoteMinds</button>
        <div className="room-name-chip">
          <span className="live-dot" /> {roomName}
        </div>
      </div>

      <div className="rtb-center">
        <div className="code-chip" onClick={onCopyCode} title="Click to copy">
          <span className="code-chip-label">CODE</span>
          <span className="code-chip-val">{roomCode}</span>
          <span className="code-chip-copy">{codeCopied ? '✓' : '⎘'}</span>
        </div>
      </div>

      <div className="rtb-right">
        <span className={`status-pill status-${status.includes('Saved') ? 'saved' : status === 'Live' ? 'live' : 'typing'}`}>
          {status}
        </span>
        <button className="icon-action-btn" onClick={onShowQR}>📷 QR</button>
        <button className="icon-action-btn" onClick={() => fileInputRef.current?.click()}>🖼 Image</button>
        <button className="icon-action-btn" onClick={onDownloadDoc}>⬇ .doc</button>
        {isOwner && (
          <button
            className="icon-action-btn danger-btn"
            onClick={() => window.confirm('Close room for everyone?') && onCloseRoom()}
          >
            Close Room
          </button>
        )}
        <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFileInput} />
      </div>
    </header>
  );
}

export default RoomHeader;
