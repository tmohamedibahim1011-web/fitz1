import { Link } from 'react-router-dom';
import { Gift } from 'lucide-react';
import { useCart } from '../context/CartContext';

// Shown when the cart has earned a free Mini that hasn't been added yet.
const ComboNudge = ({ onNavigate }) => {
  const { unclaimedMinis } = useCart();
  if (unclaimedMinis < 1) return null;

  return (
    <Link
      to="/products"
      onClick={onNavigate}
      className="flex items-center gap-2 mb-4 p-3 bg-soft-gold/30 border border-luxury-gold/40 text-xs text-primary-text hover:bg-soft-gold/50 transition-colors"
    >
      <Gift size={16} className="flex-shrink-0" />
      <span>
        New Year Combo: you get <strong>{unclaimedMinis} Mini Parallettes free</strong>. Tap to add {unclaimedMinis > 1 ? 'them' : 'it'}.
      </span>
    </Link>
  );
};

export default ComboNudge;
