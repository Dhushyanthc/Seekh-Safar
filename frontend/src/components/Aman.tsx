// Aman, the host: reference/art/aman.template.svg as a component. Expressions and arm poses are the
// prototype's `ex` and `POSE` tables (renderVals).
import type { Expr } from '../flow/types';

type Part =
  | 'eyesOpen'
  | 'eyesHappy'
  | 'browCalm'
  | 'browUp'
  | 'browWorried'
  | 'mTalk'
  | 'mHappy'
  | 'mWorried'
  | 'mThink';
type PoseName =
  'rest' | 'offer' | 'thumb' | 'face' | 'explain' | 'ear' | 'point' | 'down' | 'think' | 'wave' | 'roll';
type Hand = 'fist' | 'point' | 'thumb' | 'palm';

const EX: Record<Expr, [Part, Part, Part, PoseName]> = {
  wave: ['eyesOpen', 'browUp', 'mHappy', 'wave'],
  talk: ['eyesOpen', 'browCalm', 'mTalk', 'rest'],
  explain: ['eyesOpen', 'browCalm', 'mTalk', 'explain'],
  offer: ['eyesOpen', 'browUp', 'mTalk', 'offer'],
  think: ['eyesOpen', 'browUp', 'mThink', 'think'],
  happy: ['eyesHappy', 'browUp', 'mHappy', 'rest'],
  cheer: ['eyesHappy', 'browUp', 'mHappy', 'thumb'],
  worried: ['eyesOpen', 'browWorried', 'mWorried', 'face'],
  point: ['eyesOpen', 'browUp', 'mTalk', 'point'],
  down: ['eyesOpen', 'browUp', 'mTalk', 'down'],
  ear: ['eyesOpen', 'browUp', 'mThink', 'ear'],
  rewind: ['eyesOpen', 'browUp', 'mTalk', 'roll'],
};

// [shoulder deg, elbow deg, hand, gesture motion]: a 2-joint arm fitted to each target
const POSE: Record<PoseName, [number, number, Hand, string]> = {
  rest: [-13.6, 14.7, 'fist', ''],
  offer: [-35, -110, 'point', 'nudge'],
  thumb: [-122.9, -63.8, 'thumb', ''],
  face: [-177.5, -42.4, 'palm', ''],
  explain: [-64.1, -102.8, 'palm', 'explain'],
  ear: [-161.2, -42.4, 'palm', ''],
  point: [-160.1, -13.4, 'point', ''],
  down: [-35, -110, 'point', 'nudge'],
  think: [79.7, 99.4, 'fist', ''],
  wave: [-127.6, -56.6, 'palm', 'waving'],
  roll: [-93.3, -98.2, 'fist', 'roll'],
};

export default function Aman({ expr, talking }: { expr: Expr; talking: boolean }) {
  const ex = EX[expr] ?? EX.talk;
  const [sa, ea, hand, armFx] = POSE[ex[3]] ?? POSE.rest;
  const on = (p: Part) => (ex.includes(p) && !(talking && p.startsWith('m')) ? 'inline' : 'none');
  const handOn = (h: Hand) => (hand === h ? 'inline' : 'none');
  const headCls = expr === 'worried' ? 'headShake' : talking ? 'headTalk' : 'headIdle';
  const joint = {
    transformBox: 'view-box' as const,
    transition: 'transform .6s cubic-bezier(.3,.9,.35,1.12)',
  };

  return (
    <svg
      className="bob"
      width="136"
      height="176"
      viewBox="6 0 120 155"
      role="img"
      aria-label="Aman, video ke host"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        <clipPath id="armClip">
          <rect x="-40" y="-40" width="220" height="196" />
        </clipPath>
        <radialGradient id="amanHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#D2AEFF" stopOpacity=".95" />
          <stop offset="100%" stopColor="#D2AEFF" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle
        className="halo"
        cx="60"
        cy="64"
        r="58"
        fill="url(#amanHalo)"
        style={{ animation: talking ? 'haloP 1.1s ease-in-out infinite' : 'none' }}
      />
      <ellipse cx="60" cy="152" rx="48" ry="4" fill="#DCCBF5" />
      <g className="breath">
        <path d="M8 155 C10 121 29 106 60 106 C91 106 110 121 112 155 Z" fill="#4C6E9E" />
        <path
          d="M30 124 C32 138 34 148 34 155 M90 124 C88 138 86 148 86 155"
          fill="none"
          stroke="#3B5A85"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d="M49 106 L60 124 L71 106 Z" fill="#EDE7DD" />
        <path
          d="M45 106 L60 127 L75 106"
          fill="none"
          stroke="#3B5A85"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path d="M60 127 V155" stroke="#3B5A85" strokeWidth="2" />
        <circle cx="60" cy="136" r="1.6" fill="#EDE7DD" />
        <circle cx="60" cy="147" r="1.6" fill="#EDE7DD" />
        <rect x="51" y="86" width="18" height="24" rx="7" fill="#B57650" />
      </g>
      <g className={headCls}>
        <ellipse cx="34" cy="60" rx="5" ry="8" fill="#B97A50" />
        <ellipse cx="86" cy="60" rx="5" ry="8" fill="#B97A50" />
        <ellipse cx="60" cy="58" rx="26" ry="30" fill="#C8875A" />
        <path
          d="M34 56 C31 29 45 20 60 20 C77 20 90 30 86 56 C83 43 75 37 60 37 C46 37 37 43 34 56 Z"
          fill="#1F1611"
        />
        <path d="M43 28 C50 16 68 15 77 25 C67 22 56 23 43 28 Z" fill="#1F1611" />
        <path
          d="M35 63 C36 82 47 92 60 92 C73 92 84 82 85 63 C80 73 72 76 60 76 C48 76 40 73 35 63 Z"
          fill="#2B1E16"
        />
        <path
          d="M49 70 C53 67 57 68 60 69.5 C63 68 67 67 71 70 C66 71.5 63 71.5 60 70.5 C57 71.5 54 71.5 49 70 Z"
          fill="#2B1E16"
        />
        <ellipse cx="44" cy="66" rx="4" ry="2.4" fill="#D9776A" opacity=".25" />
        <ellipse cx="76" cy="66" rx="4" ry="2.4" fill="#D9776A" opacity=".25" />
        <g style={{ display: on('eyesOpen') }}>
          <ellipse cx="49" cy="58" rx="2.7" ry="3.1" fill="#1F1611" />
          <ellipse cx="71" cy="58" rx="2.7" ry="3.1" fill="#1F1611" />
          <circle cx="50" cy="57" r=".9" fill="#fff" />
          <circle cx="72" cy="57" r=".9" fill="#fff" />
          <ellipse className="lid" cx="49" cy="57.8" rx="3.8" ry="4.2" fill="#C8875A" />
          <ellipse className="lid" cx="71" cy="57.8" rx="3.8" ry="4.2" fill="#C8875A" />
        </g>
        <g style={{ display: on('eyesHappy') }}>
          <path
            d="M45.5 59 q3.5 -4 7 0 M67.5 59 q3.5 -4 7 0"
            fill="none"
            stroke="#1F1611"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
        <g style={{ display: on('browCalm') }}>
          <path
            d="M44 50 q5 -3 10 0 M66 50 q5 -3 10 0"
            fill="none"
            stroke="#1F1611"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
        <g style={{ display: on('browUp') }}>
          <path
            d="M44 48 q5 -4 10 -1 M66 47 q5 -1 10 1"
            fill="none"
            stroke="#1F1611"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
        <g style={{ display: on('browWorried') }}>
          <path
            d="M44 50 q5 -1 10 -4 M66 46 q5 3 10 4"
            fill="none"
            stroke="#1F1611"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
        <g style={{ display: on('mTalk') }}>
          <ellipse cx="60" cy="79" rx="5.5" ry="3.6" fill="#6E2A1C" />
          <path d="M55.5 78 h9" stroke="#F3E6DC" strokeWidth="1.6" strokeLinecap="round" />
        </g>
        <g style={{ display: on('mHappy') }}>
          <path d="M51 76 q9 10 18 0 Z" fill="#6E2A1C" />
          <path d="M52.5 77 h15" stroke="#F3E6DC" strokeWidth="2" strokeLinecap="round" />
        </g>
        <g style={{ display: on('mWorried') }}>
          <path d="M53 81 q7 -6 14 0" fill="none" stroke="#F3E6DC" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <g style={{ display: on('mThink') }}>
          <path d="M55 79 q5 -2 10 1" fill="none" stroke="#F3E6DC" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <g style={{ display: talking ? 'inline' : 'none' }}>
          <ellipse className="flap" cx="60" cy="79.5" rx="5.8" ry="4.4" fill="#6E2A1C" />
        </g>
      </g>
      <g>
        <rect
          x="19.5"
          y="117"
          width="13"
          height="40"
          rx="6.5"
          fill="#3A5885"
          stroke="#263D63"
          strokeWidth="1.3"
        />
        <path
          d="M18.5 121 a8 8 0 0 1 15 0"
          fill="none"
          stroke="#263D63"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </g>
      <g clipPath="url(#armClip)">
        <g style={{ filter: 'drop-shadow(0 1.6px 1.4px rgba(20,30,64,.38))' }}>
          <g style={{ ...joint, transform: `rotate(${sa}deg)`, transformOrigin: '94px 117px' }}>
            <rect
              x="87.5"
              y="114"
              width="13"
              height="33"
              rx="6.5"
              fill="#3A5885"
              stroke="#263D63"
              strokeWidth="1.3"
            />
            <path d="M89.5 124 V141" stroke="#5A7BAA" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
            <g style={{ ...joint, transform: `rotate(${ea}deg)`, transformOrigin: '94px 145px' }}>
              <g className={armFx}>
                <rect
                  x="88.5"
                  y="140"
                  width="11"
                  height="26"
                  rx="5.5"
                  fill="#3A5885"
                  stroke="#263D63"
                  strokeWidth="1.3"
                />
                <rect
                  x="88"
                  y="161"
                  width="12"
                  height="5.5"
                  rx="2.5"
                  fill="#EDE7DD"
                  stroke="#263D63"
                  strokeWidth="1"
                />
                <rect x="91" y="165.5" width="6" height="4" fill="#B57650" />
                <g style={{ display: handOn('fist') }}>
                  <circle cx="94" cy="173" r="6.6" fill="#C8875A" />
                  <path
                    d="M90 175.5 q4 2 8 0"
                    fill="none"
                    stroke="#A86A45"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </g>
                <g style={{ display: handOn('point') }}>
                  <circle cx="94" cy="171.5" r="6" fill="#C8875A" />
                  <path d="M95 173 V182.5" stroke="#C8875A" strokeWidth="4.6" strokeLinecap="round" />
                  <path
                    d="M89.5 172 q-2 4 1 6"
                    fill="none"
                    stroke="#A86A45"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </g>
                <g style={{ display: handOn('thumb') }}>
                  <rect x="87.5" y="166" width="13" height="12" rx="5" fill="#C8875A" />
                  <path
                    d="M90 170 h8 M90 173.5 h8"
                    stroke="#A86A45"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  <path d="M99.5 172 V184" stroke="#C8875A" strokeWidth="5.2" strokeLinecap="round" />
                </g>
                <g style={{ display: handOn('palm') }}>
                  <ellipse cx="94" cy="172" rx="6.6" ry="7.4" fill="#C8875A" />
                  <path
                    d="M89.8 176 v8 M93 177 v9 M96.2 177 v8.5 M99 175.5 v6.5"
                    stroke="#C8875A"
                    strokeWidth="2.9"
                    strokeLinecap="round"
                  />
                  <path d="M87.6 170 l-4.5 4" stroke="#C8875A" strokeWidth="3" strokeLinecap="round" />
                </g>
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
