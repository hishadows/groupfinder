const CITIES = ["Windsor", "London", "Hamilton", "Toronto", "Niagara Falls", "Brampton", "Ottawa"];

export default function Pathfynder() {
  return (
    <aside className="pf" aria-label="Pathfynder">
      <div className="pf-text">
        <span className="pf-kicker">✦ also built by us · pathfynder.ca</span>
        <h2>
          rideshare you know, <span>now organized.</span>
        </h2>
        <p>
          Tired of scrolling 20 ride groups? Pathfynder pulls rides from WhatsApp groups, Poparide and Facebook into one
          place, sorted by route and time. Set your route once and it pings you when someone&apos;s going your way.
        </p>
        <ul className="pf-perks">
          <li>free forever</li>
          <li>no app download</li>
          <li>no account</li>
          <li>works in Telegram + WhatsApp</li>
        </ul>
        <p className="pf-cities">📍 {CITIES.join(" · ")}</p>
      </div>
      <div className="pf-cta">
        <a className="pf-btn" href="https://www.pathfynder.ca/explore" target="_blank" rel="noopener">
          explore rides →
        </a>
        <a className="pf-link" href="https://www.pathfynder.ca" target="_blank" rel="noopener">
          visit pathfynder.ca
        </a>
      </div>
    </aside>
  );
}
