import { Bot } from 'lucide-react';
import { isMockMode } from '../utils/api';

export default function TypingIndicator() {
  return (
    <div className="typing">
      <div className="message-avatar">
        <Bot size={16} />
      </div>
      <div className="typing__box">
        <div className="typing__dots">
          <span className="typing__dot" />
          <span className="typing__dot" />
          <span className="typing__dot" />
        </div>
        <p className="typing__text">
          {isMockMode() ? 'Updating layout…' : 'Gemini is updating the layout…'}
        </p>
      </div>
    </div>
  );
}
