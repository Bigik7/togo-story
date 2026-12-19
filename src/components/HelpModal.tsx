export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="scrim" role="dialog" aria-modal="true" aria-labelledby="help-title" data-testid="help">
      <div className="modal help-modal">
        <p className="eyebrow">Comment jouer</p>
        <h2 id="help-title">Lomé, mode d’emploi</h2>
        <ul className="help-list">
          <li>Chaque action avance l’heure. La journée se termine quand tu dors.</li>
          <li>Mange avant que la barre Faim tombe : pleine, tu es repu.</li>
          <li>Postule, puis travaille. L’expérience débloque de meilleurs métiers.</li>
          <li>Le cousin est gratuit. Un vrai toit se paie, toutes les semaines.</li>
          <li>Parle plusieurs fois à la même personne. Un rendez-vous vient après.</li>
          <li>La pluie ralentit la marche. Le délestage gêne le travail d’ordinateur.</li>
        </ul>
        <h3>Clavier, sur grand écran</h3>
        <ul className="help-keys">
          <li><kbd>Flèches</kbd> quartier voisin</li>
          <li><kbd>Entrée</kbd> y aller en zémidjan</li>
          <li><kbd>W</kbd> travailler</li>
          <li><kbd>E</kbd> manger un plat correct</li>
          <li><kbd>R</kbd> se reposer</li>
          <li><kbd>D</kbd> dormir</li>
          <li><kbd>P</kbd> payer le loyer</li>
          <li><kbd>T</kbd> parler à quelqu’un ici</li>
          <li><kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> choix de dialogue</li>
          <li><kbd>Échap</kbd> fermer</li>
        </ul>
        <button type="button" className="btn primary" onClick={onClose}>
          Revenir au quartier
        </button>
      </div>
    </div>
  );
}
