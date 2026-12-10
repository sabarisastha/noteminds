import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API_BASE } from '../config';
import {
  nextBlockId,
  serialize,
  deserialize,
  fileToBase64,
  downloadAsDoc,
} from '../utils/roomUtils';
import SecurityScreens from '../components/room/SecurityScreens';
import RoomHeader from '../components/room/RoomHeader';
import JoinRequestsBar from '../components/room/JoinRequestsBar';
import NoteEditor from '../components/room/NoteEditor';
import RoomFooter from '../components/room/RoomFooter';
import QRModal from '../components/room/QRModal';

const socket = io(API_BASE);

function Room() {
  const { roomCode } = useParams();
  const navigate = useNavigate();

  const [blocks, setBlocks] = useState([{ type: 'text', value: '', id: 1 }]);
  const [roomName, setRoomName] = useState('');
  const [isOwner, setIsOwner] = useState(false);
  const [users, setUsers] = useState([]);
  const [status, setStatus] = useState('Connecting...');
  const [showQR, setShowQR] = useState(false);
  const [isConnected, setIsConnected] = useState(socket.connected);
  const [accessState, setAccessState] = useState('checking');
  const [guestPasscode, setGuestPasscode] = useState('');
  const [pendingRequests, setPendingRequests] = useState([]);
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  const activeBlockRef = useRef(1);
  const cursorPosRef = useRef(0);
  const textareaRefs = useRef({});
  const fileInputRef = useRef();
  const pendingFocusRef = useRef(null);

  const myName = sessionStorage.getItem(`guestName_${roomCode}`) || 'Anonymous';

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const res = await fetch(`${API_BASE}/room-status/${roomCode}`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setRoomName(data.roomName || `Room ${roomCode}`);

        const ownerToken = sessionStorage.getItem(`ownerToken_${roomCode}`);
        if (ownerToken) socket.emit('join-room', { roomCode, ownerToken });
        else if (data.security === 'passcode') setAccessState('need-passcode');
        else socket.emit('join-room', { roomCode, guestName: myName });
      } catch {
        alert('Room does not exist or has expired.');
        navigate('/');
      }
    };
    checkAccess();

    socket.on('connect', () => setIsConnected(true));
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('join-success', (data) => {
      setAccessState('granted');
      setIsOwner(data.isOwner || false);
      setRoomName(data.roomName || `Room ${roomCode}`);
      setStatus('Live');
    });

    socket.on('join-error', (msg) => {
      if (msg !== 'Incorrect passcode') {
        alert(msg);
        navigate('/');
      } else {
        alert('Wrong passcode, try again.');
      }
    });

    socket.on('waiting-for-approval', () => setAccessState('waiting'));
    socket.on('request-rejected', () => setAccessState('rejected'));

    socket.on('join-request', (req) => {
      setPendingRequests(p =>
        p.find(x => x.guestId === req.guestId) ? p : [...p, req]
      );
    });

    socket.on('receive-changes', (val) => {
      setBlocks(deserialize(val));
    });

    socket.on('update-users', (userList) => {
      setUsers(Array.isArray(userList) ? userList : []);
    });

    socket.on('room-expired', (msg) => {
      alert(msg || 'Room has been closed.');
      navigate('/');
    });

    return () => socket.removeAllListeners();
  }, [roomCode, navigate, myName]);

  useEffect(() => {
    if (!pendingFocusRef.current) return;
    const { blockId, pos } = pendingFocusRef.current;
    pendingFocusRef.current = null;
    const ta = textareaRefs.current[blockId];
    if (ta) {
      ta.focus();
      try {
        ta.setSelectionRange(pos, pos);
      } catch {
        /* ignore selection error */
      }
    }
  });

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
      } catch {
        /* ignore autosave failure */
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [blocks, accessState, roomCode]);

  const emitChange = useCallback((nb) => {
    socket.emit('send-changes', { roomCode, content: serialize(nb) });
    setStatus('Typing…');
  }, [roomCode]);

  const updateTextBlock = (id, value) => {
    const nb = blocks.map(b => b.id === id ? { ...b, value } : b);
    setBlocks(nb);
    emitChange(nb);
  };

  const addImageBlock = useCallback(async (file, sourceBlockId, cursorPos) => {
    if (!file?.type.startsWith('image/')) return;

    const base64 = await fileToBase64(file);
    const beforeId = nextBlockId();
    const imgId = nextBlockId();
    const afterId = nextBlockId();

    const sourceBlock = blocks.find(b => b.id === sourceBlockId);
    const sourceTxt = sourceBlock?.value || '';
    const textBefore = typeof cursorPos === 'number' ? sourceTxt.slice(0, cursorPos) : sourceTxt;
    const textAfter = typeof cursorPos === 'number' ? sourceTxt.slice(cursorPos) : '';

    const idx = blocks.findIndex(b => b.id === sourceBlockId);

    const newBlocks = [
      ...blocks.slice(0, idx),
      { type: 'text', value: textBefore, id: beforeId },
      { type: 'image', value: base64, id: imgId },
      { type: 'text', value: textAfter, id: afterId },
      ...blocks.slice(idx + 1),
    ];

    setBlocks(newBlocks);
    emitChange(newBlocks);

    pendingFocusRef.current = { blockId: afterId, pos: 0 };
  }, [blocks, emitChange]);

  const removeImageBlock = (id) => {
    let nb = blocks.filter(b => b.id !== id);
    if (!nb.length) nb = [{ type: 'text', value: '', id: nextBlockId() }];
    setBlocks(nb);
    emitChange(nb);
  };

  const handlePaste = async (e, blockId) => {
    const imgItem = Array.from(e.clipboardData.items).find(i => i.type.startsWith('image/'));
    if (imgItem) {
      e.preventDefault();
      const cursorPos = e.target.selectionStart;
      await addImageBlock(imgItem.getAsFile(), blockId, cursorPos);
    }
  };

  const handleDrop = async (e, blockId) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith('image/')) {
      const cursorPos = cursorPosRef.current;
      await addImageBlock(file, blockId, cursorPos);
    }
  };

  const handleFileInput = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const blockId = activeBlockRef.current;
      const cursorPos = cursorPosRef.current;
      await addImageBlock(file, blockId, cursorPos);
    }
    e.target.value = '';
  };

  const handleCopyAll = () => {
    const text = blocks.filter(b => b.type === 'text').map(b => b.value).join('\n\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleApprove = (guestId) => {
    socket.emit('approve-guest', { roomCode, guestId });
    setPendingRequests(p => p.filter(r => r.guestId !== guestId));
  };

  const handleReject = (guestId) => {
    socket.emit('reject-guest', { roomCode, guestId });
    setPendingRequests(p => p.filter(r => r.guestId !== guestId));
  };

  if (accessState === 'need-passcode' || accessState === 'waiting' || accessState === 'rejected') {
    return (
      <SecurityScreens
        accessState={accessState}
        guestPasscode={guestPasscode}
        setGuestPasscode={setGuestPasscode}
        myName={myName}
        onSubmitPasscode={() => socket.emit('join-room', { roomCode, passcode: guestPasscode })}
        onBackHome={() => navigate('/')}
      />
    );
  }

  const activeCount = users.length || 1;
  const guestNames = users.filter(u => !u.isOwner).map(u => u.name);

  return (
    <div className="room-wrap">
      <RoomHeader
        roomName={roomName}
        roomCode={roomCode}
        codeCopied={codeCopied}
        status={status}
        isOwner={isOwner}
        fileInputRef={fileInputRef}
        onBack={() => navigate('/')}
        onCopyCode={handleCopyCode}
        onShowQR={() => setShowQR(true)}
        onDownloadDoc={() => downloadAsDoc(blocks, roomName, roomCode)}
        onCloseRoom={() => socket.emit('admin-close-room', roomCode)}
        onFileInput={handleFileInput}
      />

      {!isConnected && (
        <div className="offline-banner">⚠️ Connection lost. Reconnecting to lab network…</div>
      )}

      {isOwner && (
        <JoinRequestsBar
          pendingRequests={pendingRequests}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}

      <NoteEditor
        blocks={blocks}
        isConnected={isConnected}
        isOwner={isOwner}
        myName={myName}
        copied={copied}
        activeBlockRef={activeBlockRef}
        cursorPosRef={cursorPosRef}
        textareaRefs={textareaRefs}
        pendingFocusRef={pendingFocusRef}
        updateTextBlock={updateTextBlock}
        removeImageBlock={removeImageBlock}
        handlePaste={handlePaste}
        handleDrop={handleDrop}
        handleCopyAll={handleCopyAll}
      />

      <RoomFooter
        activeCount={activeCount}
        isOwner={isOwner}
        guestNames={guestNames}
        myName={myName}
        roomCode={roomCode}
        onCopyCode={handleCopyCode}
      />

      {showQR && (
        <QRModal
          roomName={roomName}
          roomCode={roomCode}
          onClose={() => setShowQR(false)}
        />
      )}
    </div>
  );
}

export default Room;
