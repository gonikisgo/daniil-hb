export function GymIcon() {
  return (
    <svg viewBox="0 0 124 90" aria-hidden="true">
      <defs>
        <linearGradient id="gymSteel" x2="0" y2="1">
          <stop stopColor="#29252b" />
          <stop offset=".18" stopColor="#eee8d7" />
          <stop offset=".35" stopColor="#fff" />
          <stop offset=".47" stopColor="#737881" />
          <stop offset=".68" stopColor="#23252d" />
          <stop offset=".92" stopColor="#c8c0af" />
          <stop offset="1" stopColor="#514d4d" />
        </linearGradient>
        <linearGradient id="gymRubber" x2="0" y2="1">
          <stop stopColor="#ff9378" />
          <stop offset=".16" stopColor="#cd261e" />
          <stop offset=".58" stopColor="#8b1010" />
          <stop offset="1" stopColor="#36070c" />
        </linearGradient>
        <radialGradient id="gymDisc" cx=".28" cy=".2" r=".92">
          <stop stopColor="#ff5c41" />
          <stop offset=".65" stopColor="#d41d1b" />
          <stop offset="1" stopColor="#72080d" />
        </radialGradient>
      </defs>
      <g transform="rotate(-16 62 45)" stroke="#28090a" strokeWidth="1.1">
        <rect
          x="3"
          y="39"
          width="118"
          height="12"
          rx="3"
          fill="url(#gymSteel)"
        />
        {[0, 1].map((n) => (
          <g key={n} transform={n ? "translate(68 0)" : "translate(0 0)"}>
            <rect
              x="10"
              y="13"
              width="29"
              height="64"
              rx="13"
              fill="url(#gymRubber)"
            />
            <ellipse cx="22" cy="45" rx="13" ry="31.6" fill="url(#gymRubber)" />
            <ellipse
              cx="34"
              cy="45"
              rx="19"
              ry="32"
              fill="url(#gymDisc)"
              stroke="#ff8c65"
            />
            <ellipse
              cx="34"
              cy="45"
              rx="16"
              ry="28"
              fill="none"
              stroke="#800c0a"
              strokeWidth="2"
            />
            <ellipse cx="34" cy="45" rx="8" ry="12" fill="url(#gymSteel)" />
            <g
              fill="#fff4dd"
              stroke="none"
              fontFamily="Arial,sans-serif"
              fontWeight="1000"
              textAnchor="middle"
            >
              <text x="34" y="32" fontSize="12">
                100
              </text>
              <text x="34" y="67" fontSize="10">
                KG
              </text>
            </g>
            <rect
              x="34"
              y="39"
              width={n ? 19 : 31}
              height="12"
              fill="url(#gymSteel)"
              stroke="none"
            />
          </g>
        ))}
        <ellipse
          cx="121"
          cy="45"
          rx="2.5"
          ry="6"
          fill="#403d3a"
          stroke="#a9a9a8"
        />
      </g>
    </svg>
  );
}
