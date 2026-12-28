import { Link } from 'react-router-dom';
import { colors } from '../utils/theme';

const linkStyle: React.CSSProperties = {
  color: colors.textSecondary,
  fontSize: '13px',
  textDecoration: 'none',
};

/** Liens légaux obligatoires, à afficher en pied de page. */
export default function LegalFooter() {
  return (
    <footer
      style={{
        borderTop: '1px solid #EEE',
        marginTop: '40px',
        paddingTop: '16px',
        paddingBottom: '24px',
        display: 'flex',
        flexWrap: 'wrap',
        gap: '16px',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Link to="/mentions-legales" style={linkStyle}>
        Mentions légales
      </Link>
      <Link to="/cgu" style={linkStyle}>
        CGU / CGV
      </Link>
      <Link to="/confidentialite" style={linkStyle}>
        Confidentialité
      </Link>
      <Link to="/help" style={linkStyle}>
        Aide
      </Link>
      <span style={{ ...linkStyle, color: '#9AA0A6' }}>© {new Date().getFullYear()} SOLID'EAT</span>
    </footer>
  );
}
