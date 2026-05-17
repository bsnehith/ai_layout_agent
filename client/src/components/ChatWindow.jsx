import { useEffect, useRef } from 'react';
import { Wand2, MessageSquare } from 'lucide-react';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';

function EmptyState() {
  return (
    <div className="chat-empty">
      <div className="chat-empty__icon">
        <Wand2 size={28} />
      </div>
      <h3 className="chat-empty__title">Describe your layout change</h3>
      <p className="chat-empty__text">
        Gemini reads your instruction and returns updated layout JSON — preview
        and JSON panel refresh automatically.
      </p>
      <p className="mt-4 flex items-center gap-1.5 text-xs text-zinc-500">
        <MessageSquare size={14} />
        Use a quick prompt below
      </p>
    </div>
  );
}

export default function ChatWindow({ messages, loading }) {
  const bottomRef = useRef(null);
  const showEmpty = messages.length <= 1 && !loading;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  return (
    <div className="scroll-area chat-messages flex min-h-0 flex-1 flex-col">
      {showEmpty ? (
        <EmptyState />
      ) : (
        messages.map((m, i) => (
          <MessageBubble
            key={`${m.role}-${i}-${m.content.slice(0, 20)}`}
            role={m.role}
            content={m.content}
            index={i}
          />
        ))
      )}
      {loading && <TypingIndicator />}
      <div ref={bottomRef} className="h-1 shrink-0" />
    </div>
  );
}
