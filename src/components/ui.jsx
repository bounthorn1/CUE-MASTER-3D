// Reusable CUE MASTER 3D branded components.
const B = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || './';
export const Logo = ({ variant = 'full', size = 40, className = '' }) => (
  <img className={`logo-img ${className}`} src={`${B}branding/logo-${variant}.svg`} alt="CUE MASTER 3D" height={size} width={variant === 'icon' ? size : undefined} draggable="false" />
);
export const Loading = () => (
  <div className="loading brand-load"><Logo variant="icon" size={96} className="pulse" /><b>CUE MASTER <i>3D</i></b><span>AIM. STRIKE. MASTER.</span><div className="lbar"><i /></div></div>
);
export const Modal = ({ title, children }) => (
  <div className="overlay" role="dialog" aria-modal="true"><div className="panel modal"><Logo variant="icon" size={46} /><h2>{title}</h2>{children}</div></div>
);
export const PowerMeter = ({ value, disabled, onChange }) => {
  const pct = Math.round(value * 100);
  return (
    <div className={`power meter ${disabled ? 'off' : ''}`}><span>Power</span>
      <div className="pm"><i style={{ width: `${pct}%` }} /><input type="range" min="5" max="100" value={pct} disabled={disabled} aria-label="Shot power" onChange={(e) => onChange(+e.target.value / 100)} /></div><b>{pct}%</b></div>
  );
};
export const ModeCard = ({ icon: Icon, title, desc, cta, onClick }) => (
  <button className="card hov tap" onClick={onClick}><Icon className="ico" size={34} /><h3>{title}</h3><p>{desc}</p><span className="gbtn sm">{cta}</span></button>
);
