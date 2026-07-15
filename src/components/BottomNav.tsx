import { CalendarDays, Gift, Home, LineChart, Settings } from 'lucide-react';
import type { Screen } from '@/App';

const ITEMS: { id: Screen; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'calendar', label: 'Calendario', icon: CalendarDays },
  { id: 'progress', label: 'Progreso', icon: LineChart },
  { id: 'free', label: 'Libres', icon: Gift },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

interface BottomNavProps {
  current: Screen;
  onNavigate: (screen: Screen) => void;
}

export function BottomNav({ current, onNavigate }: BottomNavProps) {
  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur safe-bottom"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around px-1">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const active = current === id;
          return (
            <li key={id} className="flex-1">
              <button
                onClick={() => onNavigate(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[11px] font-medium transition-colors ${
                  active ? 'text-primary' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon size={22} aria-hidden strokeWidth={active ? 2.4 : 2} />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
