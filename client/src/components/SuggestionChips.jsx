import { Sparkles } from 'lucide-react';

const SUGGESTIONS = [
  'Convert this design to 9:16',
  'Move the headline to the top',
  'Keep the product large',
  'Move the offer badge higher',
  'Make the headline smaller',
  'Change the headline color to red',
  'Make the discount badge bigger',
  'Center the product',
];

export default function SuggestionChips({ onSelect, disabled }) {
  return (
    <div className="chips-row">
      <p className="chips-label">
        <Sparkles size={12} />
        Quick prompts
      </p>
      <div className="chips-scroll">
        {SUGGESTIONS.map((text) => (
          <button
            key={text}
            type="button"
            className="chip"
            disabled={disabled}
            onClick={() => onSelect(text)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
