import { motion } from 'framer-motion';
import { Bot, User } from 'lucide-react';

export default function MessageBubble({ role, content, index }) {
  const isUser = role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.2) }}
      className={`message-row ${isUser ? 'message-row--user' : ''}`}
    >
      <div className="message-avatar">
        {isUser ? <User size={16} /> : <Bot size={16} />}
      </div>
      <div className={`bubble ${isUser ? 'bubble--user' : 'bubble--assistant'}`}>
        {content}
      </div>
    </motion.div>
  );
}
