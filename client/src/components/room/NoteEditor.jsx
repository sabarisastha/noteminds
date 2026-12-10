function NoteEditor({
  blocks,
  isConnected,
  isOwner,
  myName,
  copied,
  activeBlockRef,
  cursorPosRef,
  textareaRefs,
  pendingFocusRef,
  updateTextBlock,
  removeImageBlock,
  handlePaste,
  handleDrop,
  handleCopyAll,
}) {
  return (
    <div
      className="editor-outer"
      onDragOver={e => e.preventDefault()}
      onDrop={e => handleDrop(e, activeBlockRef.current)}
    >
      <div className="rich-editor">
        {blocks.map((block, idx) => {
          if (block.type === 'image') {
            return (
              <div key={block.id} className="image-block">
                <img src={block.value} alt="pasted" className="pasted-image" />
                <button className="img-remove-btn" onClick={() => removeImageBlock(block.id)} title="Remove">✕</button>
              </div>
            );
          }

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

      <button
        className={`float-copy-btn ${copied ? 'float-copy-success' : ''}`}
        onClick={handleCopyAll}
      >
        {copied ? '✓ Copied!' : '⎘ Copy All Text'}
      </button>
    </div>
  );
}

export default NoteEditor;
