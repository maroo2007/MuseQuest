import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { Logo } from '../components/Logo';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer__grid">
        <div className="site-footer__brand">
          <Logo />
          <p>Read the riddle. Find the statue. Discover the museum.</p>
          <div className="hours">
            <Clock aria-hidden="true" />
            <div>
              <strong>Grand Egyptian Museum</strong>
              <span>Open daily, 09:00 to 18:00</span>
              <a href="https://gem.eg/" rel="noreferrer" target="_blank">
                Check gem.eg before you go
              </a>
            </div>
          </div>
        </div>
        <nav aria-label="Explore">
          <h2>Explore</h2>
          <ul>
            <li>
              <Link to="/museums">All museums</Link>
            </li>
            <li>
              <Link to="/museums/grand-egyptian-museum">Grand Egyptian Museum</Link>
            </li>
            <li>
              <Link to="/museums/egyptian-museum-tahrir">Egyptian Museum, Tahrir</Link>
            </li>
            <li>
              <Link to="/#explorers">Top explorers</Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Visitors">
          <h2>Visitors</h2>
          <ul>
            <li>
              <Link to="/#how-it-works">How a visit works</Link>
            </li>
            <li>
              <Link to="/signup">Create an account</Link>
            </li>
            <li>
              <Link to="/signin">Sign in</Link>
            </li>
            <li>
              <Link to="/me">My quests</Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Museum staff">
          <h2>Museum staff</h2>
          <ul>
            <li>
              <Link to="/staff">Curator dashboard</Link>
            </li>
            <li>
              <Link to="/admin">Platform admin</Link>
            </li>
            <li>
              <a href="/images/CREDITS.md">Photo credits</a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="wrap site-footer__base">
        <p>© {new Date().getFullYear()} MuseQuest. Not affiliated with the Grand Egyptian Museum.</p>
        <p>Photographs from Wikimedia Commons under their own licences.</p>
      </div>
    </footer>
  );
}
