let blockSeq = 0;

export function nextBlockId() {
  blockSeq += 1;
  return Date.now() + blockSeq;
}

export const serialize = (b) => JSON.stringify(b);

export const deserialize = (s) => {
  try {
    const p = JSON.parse(s);
    return Array.isArray(p) ? p : [{ type: 'text', value: s || '', id: 1 }];
  } catch {
    return [{ type: 'text', value: s || '', id: 1 }];
  }
};

// file -> base64
export function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

// Download as .doc
export function downloadAsDoc(blocks, roomName, roomCode) {
  const bodyContent = blocks
    .map((block) => {
      if (block.type === 'text') {
        const escaped = block.value
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        return escaped
          .split('\n')
          .map(
            (l) =>
              `<p style="font-family:Consolas,monospace;font-size:11pt;margin:2pt 0;">${l || '&nbsp;'}</p>`
          )
          .join('');
      }
      if (block.type === 'image') {
        return `<p><img src="${block.value}" style="max-width:600px;border:1px solid #ccc;border-radius:4px;" /></p>`;
      }
      return '';
    })
    .join('<br/>');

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
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${roomName.replace(/[^a-z0-9]/gi, '_')}_${roomCode}.doc`;
  a.click();
  URL.revokeObjectURL(url);
}
