function RoomFooter({ activeCount, isOwner, guestNames, myName, roomCode, onCopyCode }) {
  return (
    <footer className="room-bottom-bar">
      <div className="users-info">
        {isOwner ? (
          <span>
            👥 Active ({activeCount}):&nbsp;
            <strong>You (Owner)</strong>
            {guestNames.length > 0 && <span>, {guestNames.join(', ')}</span>}
          </span>
        ) : (
          <span>
            👥 {activeCount} active &nbsp;·&nbsp; You: <strong>{myName}</strong>
          </span>
        )}
      </div>
      <div className="room-meta">
        ⏱ ~6 hours left &nbsp;·&nbsp;
        <span style={{ cursor: 'pointer' }} onClick={onCopyCode}>
          Code: <strong>{roomCode}</strong>
        </span>
      </div>
    </footer>
  );
}

export default RoomFooter;
