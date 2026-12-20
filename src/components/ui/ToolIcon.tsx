import {
  CircleDot,
  Coins,
  Dices,
  Hash,
  ListChecks,
  Palette,
  Scale,
  Shuffle,
  Sparkles,
  Ticket,
  Type,
  Users,
} from 'lucide-react';
import type { ToolId } from '../../types/app';

interface ToolIconProps {
  id: ToolId;
  className?: string;
}

export function ToolIcon({ id, className = 'w-6 h-6' }: ToolIconProps) {
  switch (id) {
    case 'wheel':
      return <CircleDot className={className} />;
    case 'dice':
      return <Dices className={className} />;
    case 'coin':
      return <Coins className={className} />;
    case 'raffle':
      return <Ticket className={className} />;
    case 'number':
      return <Hash className={className} />;
    case 'picker':
      return <ListChecks className={className} />;
    case 'teams':
      return <Users className={className} />;
    case 'letter':
      return <Type className={className} />;
    case 'color':
      return <Palette className={className} />;
    case 'either':
      return <Scale className={className} />;
    case 'shuffle':
      return <Shuffle className={className} />;
    case 'lucky':
      return <Sparkles className={className} />;
  }
}
