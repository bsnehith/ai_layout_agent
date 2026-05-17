import { useState } from 'react';
import { ArrowUp, Loader2 } from 'lucide-react';

export default function ChatInput({ onSend, disabled }) {
  const [value, setValue] = useState('');
  const hasText = value.trim().length > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim() || disabled) return;
    onSend(value);
    setValue('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <form className="chat-footer" onSubmit={handleSubmit}>
      <div className="chat-input-wrap">
        <textarea
          className="chat-input"
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="e.g. Convert this design to 9:16…"
        />
        <button
          type="submit"
          className="btn btn--primary"
          disabled={disabled || !hasText}
          aria-label="Send message"
        >
          {disabled ? (
            <Loader2 size={20} className="animate-spin" />
          ) : (
            <ArrowUp size={20} />
          )}
        </button>
      </div>
      <p className="chat-input-hint">
        <span className="hidden sm:inline">Press Enter to send · </span>
        Shift+Enter for new line
      </p>
    </form>
  );
}
