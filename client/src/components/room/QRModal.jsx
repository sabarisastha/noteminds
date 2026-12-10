import { QRCodeSVG } from 'qrcode.react';

function QRModal({ roomName, roomCode, onClose }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="qr-modal" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h3>Scan to Join</h3>
        <p className="qr-room-name">{roomName}</p>
        <div className="qr-wrap">
          <QRCodeSVG
            value={`${window.location.protocol}//${window.location.host}/room/${roomCode}`}
            size={260}
            bgColor="#1a1a1a"
            fgColor="#22c55e"
            level="H"
          />
        </div>
        <div className="qr-code-display">Room Code: <strong>{roomCode}</strong></div>
        <button className="primary-btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

export default QRModal;
