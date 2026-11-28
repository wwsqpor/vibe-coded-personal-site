import { Mail } from 'lucide-react';
import { useApp } from '@/state/AppContext';

export default function Footer() {
  const { t } = useApp();
  return (
    <footer className="mt-8 border-t border-line">
      <div className="page flex flex-col items-start justify-between gap-4 py-10 sm:flex-row sm:items-center">
        <p className="text-sm text-muted">
          © {new Date().getFullYear()} Dmitriy. {t.rights}
        </p>
        <a
          href="mailto:d_cherepkov@kbtu.kz"
          className="group flex items-center gap-2 text-sm text-muted transition-colors hover:text-fg"
        >
          <Mail className="h-4 w-4 transition-colors group-hover:text-accent" />
          d_cherepkov@kbtu.kz
        </a>
      </div>
      <p className="page pb-10 text-xs leading-relaxed text-muted">
        <span className="block max-w-2xl">{t.privacy}</span>
      </p>
    </footer>
  );
}
