# 🧠 NoteMinds

> **Instant · Anonymous · Lab-Built**
>
> A zero-login, real-time collaborative note-sharing tool designed for engineering college lab sessions — where logging into Gmail is risky, phones aren't allowed, and sharing notes across the room is a genuine problem.

---

## 📌 Why NoteMinds?

In engineering college labs (especially in Indian colleges), students face a very specific problem:

- They work on **guest computers** where logging into Gmail, WhatsApp, or Drive is risky
- **Mobile phones are banned** inside labs
- They type important code snippets, answers, and notes during practicals — and **have no way to save or share them**

Existing tools like Google Keep, Pastebin, or PasteRoom either require login or offer only one rigid way to join a room.

**NoteMinds solves this by offering:**
- Zero login, zero account — completely anonymous
- Multiple flexible ways to join a room (short code, QR scan, nearby broadcast)
- Real-time sync across all members
- Auto-expiry for privacy
- Lab-optimised design (dark mode, large fonts, monospace editor)

---

## ✨ Features

### 🏠 Home Screen
| Feature | Description |
|--------|-------------|
| **Create a Room** | Opens a setup modal — set a room name, choose privacy mode, and toggle network broadcast |
| **Join by Code** | Enter your name + 5-digit room code to join instantly |
| **Nearby Lab Rooms** | Auto-discovers rooms broadcast on the same local network — no code needed |
| **Help / Tutorial** | Step-by-step visual walkthrough explaining every feature (? button) |

### 🚪 Room Creation Options
| Option | Description |
|--------|-------------|
| **Room Name** | Custom name like "CS Lab Section B" so friends know which room to join |
| **Broadcast to Local Network** | Toggle to make room visible in Nearby Rooms list |
| **Open** | Anyone with the code joins instantly |
| **Request** | Joiners send their name; owner approves or rejects |
| **Passcode** | A secret word required to enter |

### ✏️ Inside the Room
| Feature | Description |
|--------|-------------|
| **Real-time sync** | All members see every keystroke instantly via WebSocket |
| **Auto-save** | Content saved to server every 1.2 seconds automatically |
| **Image paste** | Paste screenshots directly with `Ctrl+V` — inserts at cursor position |
| **Image drag & drop** | Drag image files directly onto the editor |
| **Image upload** | Click the 🖼 Image button to browse and insert |
| **Mixed content** | Text and images interleaved freely in one document |
| **Floating Copy button** | One-click to copy all text content |
| **Download as .doc** | Export notes + images as a Word document |
| **QR Code** | Show a large QR for friends to scan and join from their phone |
| **Tab indentation** | Tab key inserts 2 spaces — works like a code editor |
| **Active users** | Owner sees all member names live; guests see the count |
| **Room expiry** | Rooms auto-delete after 6 hours for privacy |
| **Admin close** | Owner can close the room immediately for everyone |

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|-----------|---------|
| **React 19** | UI framework |
| **Vite** | Build tool and dev server |
| **React Router DOM v7** | Client-side routing (`/` and `/room/:code`) |
| **Socket.io-client** | Real-time WebSocket communication |
| **qrcode.react** | QR code generation |
| **PrismJS** | Syntax highlighting |
| **Vanilla CSS** | Custom dark theme — no UI framework |

### Backend
| Technology | Purpose |
|-----------|---------|
| **Node.js** | Runtime |
| **Express 5** | HTTP REST API |
| **Socket.io** | WebSocket server for real-time sync |
| **uuid** | Secure owner token generation |
| **nodemon** | Auto-restart in development |
| **In-memory storage** | Rooms stored in a JS object (no database needed) |

---

## 📁 Project Structure

```
NOTE MINDS/
├── client/                         # React frontend (Vite)
│   ├── src/
│   │   ├── main.jsx                # React entry point
│   │   ├── App.jsx                 # Router setup & CSS imports
│   │   ├── config.js               # Backend API_BASE URL
│   │   ├── index.css               # Global base entry
│   │   ├── pages/
│   │   │   ├── Home.jsx            # Home screen + nearby rooms list
│   │   │   └── Room.jsx            # Room workspace + socket lifecycle
│   │   ├── components/
│   │   │   ├── home/
│   │   │   │   ├── CreateRoomModal.jsx # Room setup & privacy modal
│   │   │   │   ├── HelpModal.jsx       # Interactive walkthrough modal
│   │   │   │   └── NameModal.jsx       # Guest name modal for nearby rooms
│   │   │   └── room/
│   │   │       ├── JoinRequestsBar.jsx # Owner join-approval bar
│   │   │       ├── NoteEditor.jsx      # Block editor + floating copy button
│   │   │       ├── QRModal.jsx         # Room QR code modal
│   │   │       ├── RoomFooter.jsx      # Active users & room meta bar
│   │   │       ├── RoomHeader.jsx      # Top bar actions & status pill
│   │   │       └── SecurityScreens.jsx # Passcode / waiting / rejected views
│   │   ├── utils/
│   │   │   └── roomUtils.js        # Block serialization, base64 & .doc export
│   │   └── styles/
│   │       ├── global.css          # Theme variables, resets & shared UI
│   │       ├── home.css            # Home screen & modals styling
│   │       └── room.css            # Room editor, header & QR styling
│   ├── public/
│   ├── index.html
│   └── package.json
│
├── server/
│   ├── index.js                    # Express + Socket.io bootstrap & proxy trust
│   ├── routes/
│   │   └── roomRoutes.js           # REST API routes & IP/prefix discovery
│   ├── sockets/
│   │   └── roomSocket.js           # Real-time Socket.io room handlers
│   ├── store/
│   │   └── rooms.js                # In-memory rooms store & 6-hour cleanup
│   └── package.json
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js v18 or higher
- npm

### 1. Clone the repository

```bash
git clone https://github.com/your-username/noteminds.git
cd noteminds
```

### 2. Start the Backend

```bash
cd server
npm install
npm run dev
```

Server starts at: `http://localhost:5000`

### 3. Start the Frontend

Open a **new terminal**:

```bash
cd client
npm install
npm run dev
```

Frontend starts at: `http://localhost:5173`

### 4. Open in browser

Go to `http://localhost:5173` and start using NoteMinds.

> **For local network sharing (college lab use):**
> Other lab PCs on the same WiFi can access your instance at `http://<your-ip>:5173`
> Find your IP with `ipconfig` (Windows) or `ifconfig` (Linux/Mac)

---

## 🔌 API Reference

### REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/create-room` | Create a new room |
| `GET` | `/nearby-rooms` | List publicly broadcast rooms |
| `GET` | `/room-status/:code` | Get room security type and name |
| `GET` | `/room/:code` | Fetch room content |
| `PUT` | `/room/:code` | Update room content |

#### POST `/create-room` — Request Body
```json
{
  "roomName": "CS Lab Section B",
  "discovery": "visible",
  "security": "open",
  "passcode": ""
}
```

#### POST `/create-room` — Response
```json
{
  "code": "47821",
  "ownerToken": "uuid-v4-string"
}
```

---

### Socket.io Events

#### Client → Server
| Event | Payload | Description |
|-------|---------|-------------|
| `join-room` | `{ roomCode, ownerToken?, passcode?, guestName? }` | Join a room |
| `send-changes` | `{ roomCode, content }` | Broadcast content update |
| `approve-guest` | `{ roomCode, guestId }` | Approve a join request |
| `reject-guest` | `{ roomCode, guestId }` | Reject a join request |
| `admin-close-room` | `roomCode` | Close room for all members |

#### Server → Client
| Event | Payload | Description |
|-------|---------|-------------|
| `join-success` | `{ isOwner, roomName }` | Access granted |
| `join-error` | `message` | Access denied |
| `waiting-for-approval` | — | Request sent, awaiting owner |
| `request-rejected` | — | Owner rejected the request |
| `join-request` | `{ guestId, guestName }` | New join request (owner only) |
| `receive-changes` | `content (JSON string)` | Content updated by a peer |
| `update-users` | `[{ name, isOwner }]` | Live user list update |
| `room-expired` | `message` | Room has been closed |

---

## 🧩 Content Block Format

Room content is stored as a JSON array of blocks, supporting mixed text and images:

```json
[
  { "type": "text",  "value": "// Java code here\nint x = 10;", "id": 1001 },
  { "type": "image", "value": "data:image/png;base64,iVBORw...",  "id": 1002 },
  { "type": "text",  "value": "Notes below the diagram...",       "id": 1003 }
]
```

This format allows text and images to be freely interleaved, all synced in real-time and exported correctly to `.doc`.

---

## 🔐 Security & Privacy

| Concern | How NoteMinds handles it |
|---------|--------------------------|
| No personal data | Zero login, no email, no account |
| Room ownership | Owner gets a UUID token stored in `sessionStorage` — not in the URL |
| Auto-expiry | Rooms are deleted server-side after 6 hours |
| Guest approval | "Request" mode gives owner full control over who enters |
| Passcode protection | "Passcode" mode requires a secret word — validated server-side |
| In-memory only | No database — content never written to disk |

---

## 📱 Usage Scenarios

### Scenario 1: Quick share in the lab
1. You're on Lab PC 7 and just wrote a working Java program
2. Click **Create Room** → name it "Java Prog Lab" → set Open → Create
3. A 5-digit code appears large on screen: **`47821`**
4. Tell your friend sitting 3 rows away: *"Join 47821"*
5. They open NoteMinds, enter their name + code → your code appears instantly

### Scenario 2: QR share during a break
1. Create a room, click **📷 QR** in the toolbar
2. A large QR appears on your screen
3. Your friend scans it with their phone during the lab break
4. They're in — no typing needed

### Scenario 3: Broadcast to the entire class
1. Create a room → toggle **Broadcast to Local Network ON**
2. Friends open NoteMinds → see your room in **Nearby Lab Rooms**
3. They click **Enter →** → enter their name → join instantly, no code required

### Scenario 4: Private group with approval
1. Create a room → choose **Request** mode
2. Friends send join requests with their names
3. You see a notification: *"Sabu wants to join"* → click Accept
4. Only approved people can see the notes

---

## 🗺️ Roadmap

| Phase | Status | Features |
|-------|--------|---------|
| Phase 1 | ✅ Done | Create/join room, short code, auto-save |
| Phase 2 | ✅ Done | Real-time sync via Socket.io |
| Phase 3 | ✅ Done | QR code, room expiry, privacy modes |
| Phase 4 | ✅ Done | Room name, broadcast discovery, help modal |
| Phase 5 | ✅ Done | Image paste, mixed content, download .doc, active users |
| Phase 6 | 🔜 Planned | Syntax highlighting per language (C, Java, Python) |
| Phase 7 | 🔜 Planned | Mobile-first responsive redesign |
| Phase 8 | 🔜 Planned | Persistent rooms with optional password (database backend) |

---

## 🙌 Inspiration

This project was born from a real frustration during computer lab sessions at **National Engineering College, Tuticorin**.

The core insight: **the best tools are built by the people who feel the problem most.**

No login. No friction. Just open, type, share.

---

## 👨‍💻 Author

**Sabarisastha V**

B.Tech IT · National Engineering College, Tuticorin

Aspiring Software Development Engineer → AI/ML 

---

