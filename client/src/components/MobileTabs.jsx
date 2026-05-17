import { motion } from 'framer-motion';
import { Code2, LayoutGrid, MessageSquare } from 'lucide-react';

const TABS = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'preview', label: 'Preview', icon: LayoutGrid },
  { id: 'json', label: 'JSON', icon: Code2 },
];

export default function MobileTabs({ active, onChange }) {
  return (
    <nav className="mobile-tabs" aria-label="Main navigation">
      <div className="mobile-tabs__inner">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              className={`mobile-tab ${isActive ? 'mobile-tab--active' : ''}`}
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive && (
                <motion.span
                  layoutId="tab-indicator"
                  className="mobile-tab__indicator"
                  transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                />
              )}
              <Icon className="mobile-tab__icon" strokeWidth={2} />
              <span className="mobile-tab__label">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

