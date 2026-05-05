import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react';

//const API_BASE = "https://4z610b36-5000.inc1.devtunnels.ms";
const API_BASE = window.location.hostname === "localhost" 
  ? "http://localhost:5000" 
  : "https://noteminds-backend.onrender.com";

const socket = io(API_BASE);

// ── Download as .doc ──────────────────────────────────────────
function downloadAsDoc(blocks, roomName, roomCode) {
  const bodyContent = blocks.map(block => {
    if (block.type === 'text') {
      const escaped = block.value
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      return escaped.split('\n')
        .map(l => `<p style="font-family:Consolas,monospace;font-size:11pt;margin:2pt 0;">${l || '&nbsp;'}</p>`)
        .join('');
    }
    if (block.type === 'image') {
      return `<p><img src="${block.value}" style="max-width:600px;border:1px solid #ccc;border-radius:4px;" /></p>`;
    }
    return '';
  }).join('<br/>');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"/><title>${roomName}</title>
    <style>
      body { font-family: Consolas, monospace; font-size: 11pt; margin: 40pt; color: #222; }
      h2   { font-family: Arial; color: #1a5c1a; border-bottom: 1px solid #ccc; padding-bottom: 4pt; }
      .meta{ font-family: Arial; font-size: 9pt; color: #888; margin-bottom: 20pt; }
    </style>
    </head>
    <body>
      <h2>📋 ${roomName}</h2>
      <div class="meta">Room Code: ${roomCode} · NoteMinds · ${new Date().toLocaleString()}</div>
      ${bodyContent}
    </body></html>`;

  const blob = new Blob([html], { type: 'application/msword' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url;
  a.download = `${roomName.replace(/[^a-z0-9]/gi, '_')}_${roomCode}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}

// ── file → base64 ─────────────────────────────────────────────
function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload  = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// ── Room ──────────────────────────────────────────────────────
function Room() {
  const { roomCode } = useParams();
  const navigate     = useNavigate();

  /* blocks: [{ type:'text'|'image', value:string, id:number }] */
  const [blocks, setBlocks]                   = useState([{ type:'text', value:'', id:1 }]);
  const [roomName, setRoomName]               = useState('');
  const [isOwner, setIsOwner]                 = useState(false);
  const [users, setUsers]                     = useState([]);          // [{ name, isOwner }]
  const [status, setStatus]                   = useState('Connecting...');
  const [showQR, setShowQR]                   = useState(false);
  const [isConnected, setIsConnected]         = useState(socket.connected);
  const [accessState, setAccessState]         = useState('checking');
  const [guestPasscode, setGuestPasscode]     = useState('');
  const [pendingRequests, setPendingRequests] = useState([]);
  const [copied, setCopied]                   = useState(false);
  const [codeCopied, setCodeCopied]           = useState(false);

  // Track which block is focused AND the cursor position inside it
  const activeBlockRef    = useRef(1);          // block id
  const cursorPosRef      = useRef(0);          // selectionStart inside that block
  const textareaRefs      = useRef({});         // blockId -> textarea DOM node
  const fileInputRef      = useRef();
  const pendingFocusRef   = useRef(null);       // { blockId, pos } — focus after render

  const myName = sessionStorage.getItem(`guestName_${roomCode}`) || 'Anonymous';

  const serialize   = (b) => JSON.stringify(b);
  const deserialize = (s) => {
    try {
      const p = JSON.parse(s);
      return Array.isArray(p) ? p : [{ type:'text', value: s || '', id: 1 }];
    } catch {
      return [{ type:'text', value: s || '', id: 1 }];
    }
  };

  // ── Socket setup ────────────────────────────────────────────
  useEffect(() => {
    const checkAccess = async () => {
      try {
        const res  = await fetch(`${API_BASE}/room-status/${roomCode}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setRoomName(data.roomName || `Room ${roomCode}`);

        const ownerToken = sessionStorage.getItem(`ownerToken_${roomCode}`);
        if (ownerToken)                      socket.emit('join-room', { roomCode, ownerToken });
        else if (data.security === 'passcode') setAccessState('need-passcode');
        else                                 socket.emit('join-room', { roomCode, guestName: myName });
      } catch {
        alert('Room does not exist or has expired.');
        navigate('/');
      }
    };
    checkAccess();

    socket.on('connect',    () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('join-success', (data) => {
      setAccessState('granted');
      setIsOwner(data.isOwner || false);
      setRoomName(data.roomName || `Room ${roomCode}`);
      setStatus('Live');
    });

    socket.on('join-error', (msg) => {
      if (msg !== 'Incorrect passcode') { alert(msg); navigate('/'); }
      else alert('Wrong passcode, try again.');
    });

    socket.on('waiting-for-approval', () => setAccessState('waiting'));
    socket.on('request-rejected',     () => setAccessState('rejected'));

    socket.on('join-request', (req) => {
      setPendingRequests(p =>
        p.find(x => x.guestId === req.guestId) ? p : [...p, req]
      );
    });

    socket.on('receive-changes', (val) => {
      setBlocks(deserialize(val));
    });

    // NEW: server sends full user list [{ name, isOwner }]
    socket.on('update-users', (userList) => {
      setUsers(Array.isArray(userList) ? userList : []);
    });

    socket.on('room-expired', (msg) => {
      alert(msg || 'Room has been closed.');
      navigate('/');
    });

    return () => socket.removeAllListeners();
  }, [roomCode, navigate, myName]);

  // ── Apply pending focus after render ────────────────────────
  useEffect(() => {
    if (!pendingFocusRef.current) return;
    const { blockId, pos } = pendingFocusRef.current;
    pendingFocusRef.current = null;
    const ta = textareaRefs.current[blockId];
    if (ta) {
      ta.focus();
      try { ta.setSelectionRange(pos, pos); } catch (_) {}
    }
  });

  // ── Auto-save ────────────────────────────────────────────────
  useEffect(() => {
    if (accessState !== 'granted') return;
    const t = setTimeout(async () => {
      try {
        await fetch(`${API_BASE}/room/${roomCode}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: serialize(blocks) }),
        });
        setStatus('Saved ✓');
        setTimeout(() => setStatus('Live'), 1500);
      } catch {}
    }, 1200);
    return () => clearTimeout(t);
  }, [blocks, accessState, roomCode]);

  // ── Emit helper ──────────────────────────────────────────────
  const emitChange = (nb) => {
    socket.emit('send-changes', { roomCode, content: serialize(nb) });
    setStatus('Typing…');
  };

  // ── Update text block ────────────────────────────────────────
  const updateTextBlock = (id, value) => {
    const nb = blocks.map(b => b.id === id ? { ...b, value } : b);
    setBlocks(nb);
    emitChange(nb);
  };

  // ── Insert image at active cursor position ───────────────────
  const addImageBlock = useCallback(async (file, sourceBlockId, cursorPos) => {
    if (!file?.type.startsWith('image/')) return;

    const base64  = await fileToBase64(file);
    const imgId   = Date.now();
    const afterId = Date.now() + 1;
    const beforeId = Date.now() + 2;

    // Split the source text block at the cursor
    const sourceBlock = blocks.find(b => b.id === sourceBlockId);
    const sourceTxt   = sourceBlock?.value || '';
    const textBefore  = typeof cursorPos === 'number' ? sourceTxt.slice(0, cursorPos) : sourceTxt;
    const textAfter   = typeof cursorPos === 'number' ? sourceTxt.slice(cursorPos)    : '';

    const idx = blocks.findIndex(b => b.id === sourceBlockId);

    // Replace current block with: [textBefore block] [image] [textAfter block]
    const newBlocks = [
      ...blocks.slice(0, idx),
      { type: 'text',  value: textBefore, id: beforeId },
      { type: 'image', value: base64,     id: imgId    },
      { type: 'text',  value: textAfter,  id: afterId  },
      ...blocks.slice(idx + 1),
    ];

    setBlocks(newBlocks);
    emitChange(newBlocks);

    // Move cursor to the start of the text block after the image
    pendingFocusRef.current = { blockId: afterId, pos: 0 };
  }, [blocks]);

  // ── Remove image ─────────────────────────────────────────────
  const removeImageBlock = (id) => {
    let nb = blocks.filter(b => b.id !== id);
    if (!nb.length) nb = [{ type: 'text', value: '', id: Date.now() }];
    setBlocks(nb); emitChange(nb);
  };

  // ── Paste handler ────────────────────────────────────────────
  const handlePaste = async (e, blockId) => {
    const imgItem = Array.from(e.clipboardData.items).find(i => i.type.startsWith('image/'));
    if (imgItem) {
      e.preventDefault();
      const cursorPos = e.target.selectionStart;
      await addImageBlock(imgItem.getAsFile(), blockId, cursorPos);
    }
    // Plain text paste falls through to textarea natively
  };

  // ── Drop handler ─────────────────────────────────────────────
  const handleDrop = async (e, blockId) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('image/')) {
      const cursorPos = cursorPosRef.current;
      await addImageBlock(file, blockId, cursorPos);
    }
  };

  // ── File input ───────────────────────────────────────────────
  const handleFileInput = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const blockId   = activeBlockRef.current;
      const cursorPos = cursorPosRef.current;
      await addImageBlock(file, blockId, cursorPos);
    }
    e.target.value = '';
  };

  // ── Copy all text ─────────────────────────────────────────────
  const handleCopyAll = () => {
    const text = blocks.filter(b => b.type === 'text').map(b => b.value).join('\n\n');
    navigator.clipboard.writeText(text);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCodeCopied(true); setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleApprove = (guestId) => {
    socket.emit('approve-guest', { roomCode, guestId });
    setPendingRequests(p => p.filter(r => r.guestId !== guestId));
  };
  const handleReject = (guestId) => {
    socket.emit('reject-guest', { roomCode, guestId });
    setPendingRequests(p => p.filter(r => r.guestId !== guestId));
  };

  // ── Security screens ──────────────────────────────────────────
  if (accessState === 'need-passcode') return (
    <div className="security-overlay">
      <div className="security-box">
        <div className="sec-box-icon">🔒</div>
        <h2>Passcode Required</h2>
        <p className="sec-box-sub">This room is protected. Enter the passcode to continue.</p>
        <input
          className="field-input" type="password" placeholder="Enter passcode..."
          value={guestPasscode} autoFocus style={{ textAlign: 'center' }}
          onChange={e => setGuestPasscode(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && socket.emit('join-room', { roomCode, passcode: guestPasscode })}
        />
        <button className="primary-btn" onClick={() => socket.emit('join-room', { roomCode, passcode: guestPasscode })}>
          Join Room →
        </button>
      </div>
    </div>
  );

  if (accessState === 'waiting') return (
    <div className="security-overlay">
      <div className="security-box">
        <div className="sec-box-icon" style={{ fontSize: '2.5rem', animation: 'spin-slow 2s linear infinite' }}>⏳</div>
        <h2>Waiting for Approval</h2>
        <p className="sec-box-sub">The room owner has been notified. Hang tight!</p>
        <div className="waiting-name">Joining as: <strong>{myName}</strong></div>
      </div>
    </div>
  );

  if (accessState === 'rejected') return (
    <div className="security-overlay">
      <div className="security-box">
        <div className="sec-box-icon">❌</div>
        <h2>Access Denied</h2>
        <p className="sec-box-sub">The room owner declined your request.</p>
        <button className="primary-btn" onClick={() => navigate('/')}>← Back to Home</button>
      </div>
    </div>
  );

  // ── Active users display ──────────────────────────────────────
  const activeCount   = users.length || 1;
  const guestNames    = users.filter(u => !u.isOwner).map(u => u.name);

  // ── Main workspace ────────────────────────────────────────────
  return (
    <div className="room-wrap">

      {/* TOP BAR */}
      <header className="room-topbar">
        <div className="rtb-left">
          <button className="back-btn" onClick={() => navigate('/')}>← NoteMinds</button>
          <div className="room-name-chip">
            <span className="live-dot" /> {roomName}
          </div>
        </div>

        <div className="rtb-center">
          <div className="code-chip" onClick={handleCopyCode} title="Click to copy">
            <span className="code-chip-label">CODE</span>
            <span className="code-chip-val">{roomCode}</span>
            <span className="code-chip-copy">{codeCopied ? '✓' : '⎘'}</span>
          </div>
        </div>

        <div className="rtb-right">
          <span className={`status-pill status-${status.includes('Saved') ? 'saved' : status === 'Live' ? 'live' : 'typing'}`}>
            {status}
          </span>
          <button className="icon-action-btn" onClick={() => setShowQR(true)}>📷 QR</button>
          <button className="icon-action-btn" onClick={() => fileInputRef.current?.click()}>🖼 Image</button>
          <button className="icon-action-btn" onClick={() => downloadAsDoc(blocks, roomName, roomCode)}>⬇ .doc</button>
          {isOwner && (
            <button className="icon-action-btn danger-btn"
              onClick={() => window.confirm('Close room for everyone?') && socket.emit('admin-close-room', roomCode)}>
              Close Room
            </button>
          )}
          <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleFileInput} />
        </div>
      </header>

      {!isConnected && (
        <div className="offline-banner">⚠️ Connection lost. Reconnecting to lab network…</div>
      )}

      {/* APPROVAL REQUESTS (owner only) */}
      {isOwner && pendingRequests.length > 0 && (
        <div className="requests-bar">
          {pendingRequests.map(req => (
            <div key={req.guestId} className="request-item">
              <span className="req-name">👤 <strong>{req.guestName}</strong> wants to join</span>
              <div className="req-actions">
                <button className="approve-btn" onClick={() => handleApprove(req.guestId)}>✓ Accept</button>
                <button className="reject-btn"  onClick={() => handleReject(req.guestId)}>✕ Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* RICH EDITOR */}
      <div
        className="editor-outer"
        onDragOver={e => e.preventDefault()}
        onDrop={e => handleDrop(e, activeBlockRef.current)}
      >
        <div className="rich-editor">
          {blocks.map((block, idx) => {

            if (block.type === 'image') return (
              <div key={block.id} className="image-block">
                <img src={block.value} alt="pasted" className="pasted-image" />
                <button className="img-remove-btn" onClick={() => removeImageBlock(block.id)} title="Remove">✕</button>
              </div>
            );

            // TEXT BLOCK
            const isFirst = idx === 0 && blocks.length === 1;
            return (
              <textarea
                key={block.id}
                ref={el => {
                  textareaRefs.current[block.id] = el;
                }}
                className="code-editor block-textarea"
                value={block.value}
                spellCheck={false}
                disabled={!isConnected}
                placeholder={isFirst
                  ? (isOwner
                    ? `Start typing your notes or code here...\n\n• Paste images with Ctrl+V\n• Drag & drop images\n• Tab for indentation\n• Everyone sees changes live`
                    : `You joined as ${myName}. Start typing here!`)
                  : ''}
                onFocus={() => {
                  activeBlockRef.current = block.id;
                }}
                onSelect={e => {
                  // Track cursor position continuously
                  cursorPosRef.current = e.target.selectionStart;
                  activeBlockRef.current = block.id;
                }}
                onClick={e => {
                  cursorPosRef.current = e.target.selectionStart;
                  activeBlockRef.current = block.id;
                }}
                onKeyUp={e => {
                  cursorPosRef.current = e.target.selectionStart;
                }}
                onChange={e => {
                  cursorPosRef.current = e.target.selectionStart;
                  updateTextBlock(block.id, e.target.value);
                }}
                onPaste={e => handlePaste(e, block.id)}
                onDrop={e => handleDrop(e, block.id)}
                onKeyDown={e => {
                  if (e.key === 'Tab') {
                    e.preventDefault();
                    const s = e.target.selectionStart;
                    const end = e.target.selectionEnd;
                    const newVal = block.value.substring(0, s) + '  ' + block.value.substring(end);
                    updateTextBlock(block.id, newVal);
                    // restore cursor after state update
                    pendingFocusRef.current = { blockId: block.id, pos: s + 2 };
                  }
                }}
                style={{
                  minHeight: isFirst && blocks.length === 1
                    ? '100%'
                    : `${Math.max(60, (block.value.split('\n').length + 1) * 26)}px`,
                }}
              />
            );
          })}
        </div>

        {/* FLOATING COPY BUTTON */}
        <button
          className={`float-copy-btn ${copied ? 'float-copy-success' : ''}`}
          onClick={handleCopyAll}
        >
          {copied ? '✓ Copied!' : '⎘ Copy All Text'}
        </button>
      </div>

      {/* FOOTER - Active Users */}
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
          <span style={{ cursor: 'pointer' }} onClick={handleCopyCode}>
            Code: <strong>{roomCode}</strong>
          </span>
        </div>
      </footer>

      {/* QR MODAL */}
      {showQR && (
        <div className="modal-overlay" onClick={() => setShowQR(false)}>
          <div className="qr-modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowQR(false)}>✕</button>
            <h3>Scan to Join</h3>
            <p className="qr-room-name">{roomName}</p>
            <div className="qr-wrap">
              <QRCodeSVG
                value={`${window.location.protocol}//${window.location.host}/room/${roomCode}`}
                size={260} bgColor="#1a1a1a" fgColor="#22c55e" level="H"
              />
            </div>
            <div className="qr-code-display">Room Code: <strong>{roomCode}</strong></div>
            <button className="primary-btn" onClick={() => setShowQR(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Room;