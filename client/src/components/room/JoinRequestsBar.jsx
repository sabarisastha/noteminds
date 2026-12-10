function JoinRequestsBar({ pendingRequests, onApprove, onReject }) {
  if (!pendingRequests.length) return null;

  return (
    <div className="requests-bar">
      {pendingRequests.map(req => (
        <div key={req.guestId} className="request-item">
          <span className="req-name">👤 <strong>{req.guestName}</strong> wants to join</span>
          <div className="req-actions">
            <button className="approve-btn" onClick={() => onApprove(req.guestId)}>✓ Accept</button>
            <button className="reject-btn" onClick={() => onReject(req.guestId)}>✕ Reject</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default JoinRequestsBar;
