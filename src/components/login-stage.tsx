import type { ReactNode } from 'react';

export type LoginState = 'idle' | 'busy' | 'error' | 'done';
// Long enough to see the cushions settle before the next page opens.
export const LOGIN_DONE_MS = 700;

// Every cushion is drawn twice: bare foam, then the fabric that comes down over it.
const BACKS = [{ x: 64, d: 0.34 }, { x: 162, d: 0.44 }];
const SEATS = [{ x: 60, d: 0.58 }, { x: 161, d: 0.7 }];
const at = (seconds: number) => ({ animationDelay: `${seconds}s` });

function Sofa() {
  return <svg className="sofa-build" viewBox="0 0 320 226" aria-hidden="true">
    <ellipse className="sb-shadow" cx="160" cy="207" rx="132" ry="11" />
    {[58, 116, 192, 250].map((x, i) => <path key={x} className="sb-leg" style={at(0.04 + i * 0.05)} d={`M${x} 176h14l-3 30h-7z`} />)}
    <g className="sb-frame" style={at(0.16)}><rect x="44" y="146" width="232" height="34" rx="6" /><path d="M56 163h208" /></g>
    {BACKS.map(({ x, d }) => <g key={x} className="sb-drop" style={at(d)}><g className="sb-squash" style={at(d + 0.3)}>
      <rect className="sb-foam is-back" x={x} y="54" width="94" height="96" rx="15" />
      <g className="sb-fabric" style={at(d + 0.72)}><rect className="is-back" x={x} y="54" width="94" height="96" rx="15" /><path d={`M${x + 12} 66h70`} /></g>
    </g></g>)}
    <g className="sb-fabric" style={at(1.42)}><rect className="is-base" x="44" y="144" width="232" height="36" rx="7" /></g>
    {SEATS.map(({ x, d }, i) => <g key={x} className="sb-drop" style={at(d)}><g className="sb-squash" style={at(d + 0.3)}><g className={`sb-seat is-seat-${i + 1}`}>
      <rect className="sb-foam" x={x} y="116" width="99" height="40" rx="11" />
      <g className="sb-fabric" style={at(d + 0.66)}><rect className="is-seat" x={x} y="116" width="99" height="40" rx="11" /><path d={`M${x + 11} 146h77`} /></g>
    </g></g></g>)}
    <g className="sb-arm is-left" style={at(0.86)}><rect x="28" y="92" width="38" height="88" rx="17" /><path d="M39 112v56" /></g>
    <g className="sb-arm is-right" style={at(0.94)}><rect x="254" y="92" width="38" height="88" rx="17" /><path d="M281 112v56" /></g>
    <g className="sb-pillow" style={at(1.5)}><g className="sb-squash" style={at(1.86)}><rect x="74" y="78" width="44" height="42" rx="9" transform="rotate(-10 96 99)" /><path transform="rotate(-10 96 99)" d="M82 88h28M82 110h28" /></g></g>
  </svg>;
}

export function LoginStage({ state, title, text, embedded = false, children }: { state: LoginState; title: string; text: string; embedded?: boolean; children: ReactNode }) {
  return <div className={`login-stage is-${state}${embedded ? ' is-embedded' : ''}`}>
    <div className="login-scene"><Sofa /><p className="login-word">dhawan<span>Foam & Sofa Materials</span></p></div>
    <div className="login-card"><h1>{title}</h1><p>{text}</p>{children}</div>
  </div>;
}
