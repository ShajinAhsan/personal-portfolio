/**
 * Pure vector SVG + GPU-composited CSS animation for GoLinux Academy.
 * 0 KB client JS; automatically pauses offscreen/hidden via AnimationPauser (data-pause).
 */
export default function TuxShellScene() {
  return (
    <div
      data-pause=""
      className="relative aspect-square w-full overflow-hidden rounded-[18px] bg-[#121210] [contain:strict]"
    >
      <svg
        viewBox="0 0 360 360"
        role="img"
        aria-label="Animated editorial illustration of Tux the Linux penguin setting down a command-line terminal, waddling off right, and another penguin walking in from the left to pick it back up"
        className="h-full w-full block"
      >
        <defs>
          {/* Subtle studio radial ambient light on obsidian stage */}
          <radialGradient id="tux-stage-glow" cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#262622" stopOpacity="0.65" />
            <stop offset="68%" stopColor="#141412" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#121210" stopOpacity="0" />
          </radialGradient>

          {/* Subtle glossy charcoal sheen for Tux silhouette */}
          <linearGradient id="tux-body-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#252522" />
            <stop offset="35%" stopColor="#181816" />
            <stop offset="100%" stopColor="#111110" />
          </linearGradient>

          {/* Crisp pear-shaped white belly with soft floor-bounce shading */}
          <linearGradient id="tux-belly-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F5F4EE" />
            <stop offset="78%" stopColor="#EFECE4" />
            <stop offset="100%" stopColor="#D9D6CC" />
          </linearGradient>

          {/* Warm ochre-gold beak & webbed feet */}
          <linearGradient id="tux-beak-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F0B954" />
            <stop offset="100%" stopColor="#CF8C29" />
          </linearGradient>
          <linearGradient id="tux-beak-bot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C47F1E" />
            <stop offset="100%" stopColor="#9D6214" />
          </linearGradient>
          <linearGradient id="tux-foot-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E4A53C" />
            <stop offset="100%" stopColor="#B8781C" />
          </linearGradient>

          {/* Terminal chassis screen sheen */}
          <linearGradient id="tux-term-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1D1D1A" />
            <stop offset="55%" stopColor="#141412" />
            <stop offset="100%" stopColor="#10100E" />
          </linearGradient>
        </defs>

        {/* Stage background + subtle inner border framing */}
        <rect width="360" height="360" fill="#121210" />
        <rect width="360" height="360" fill="url(#tux-stage-glow)" />

        {/* Layer 1: Independent floor contact shadows */}
        <ellipse
          cx="180"
          cy="296"
          rx="68"
          ry="9"
          fill="#050504"
          opacity="0.72"
          className="tux-shadow-tux"
        />
        <ellipse
          cx="180"
          cy="298"
          rx="64"
          ry="7"
          fill="#040403"
          opacity="0.2"
          className="tux-shadow-term"
        />

        {/* Layer 2: Tux Character Body (sits behind the terminal) */}
        <g className="tux-travel">
          <g className="tux-crouch">
            <g className="tux-waddle">
              {/* Left webbed foot */}
              <g className="tux-foot-l">
                <path
                  d="M159 278 C153 277, 141 278, 134 285 C131 288, 133 292, 139 292 C143 292, 147 290, 151 292 C156 293, 162 292, 166 290 C170 288, 168 279, 159 278 Z"
                  fill="url(#tux-foot-grad)"
                  stroke="#7D4E0E"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
                <path
                  d="M145 289 L152 282 M156 290 L159 282"
                  stroke="#9C6314"
                  strokeWidth="1"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </g>

              {/* Right webbed foot */}
              <g className="tux-foot-r">
                <path
                  d="M201 278 C207 277, 219 278, 226 285 C229 288, 227 292, 221 292 C217 292, 213 290, 209 292 C204 293, 198 292, 194 290 C190 288, 192 279, 201 278 Z"
                  fill="url(#tux-foot-grad)"
                  stroke="#7D4E0E"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />
                <path
                  d="M215 289 L208 282 M204 290 L201 282"
                  stroke="#9C6314"
                  strokeWidth="1"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </g>

              {/* Back left flipper arm (swings outward while walking) */}
              <g className="tux-wing-l">
                <path
                  d="M142 134 C122 148, 106 175, 104 200 C103 211, 111 216, 120 212 C130 206, 138 189, 146 172 Z"
                  fill="url(#tux-body-grad)"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.35"
                  strokeLinejoin="round"
                />
              </g>

              {/* Back right flipper arm (swings outward while walking) */}
              <g className="tux-wing-r">
                <path
                  d="M218 134 C238 148, 254 175, 256 200 C257 211, 249 216, 240 212 C230 206, 222 189, 214 172 Z"
                  fill="url(#tux-body-grad)"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.35"
                  strokeLinejoin="round"
                />
              </g>

              {/* Main penguin torso & head silhouette */}
              <path
                d="M180 62 C202 62, 215 78, 216 104 C217 122, 226 142, 232 168 C240 202, 238 248, 222 272 C212 286, 198 288, 180 288 C162 288, 148 286, 138 272 C122 248, 120 202, 128 168 C134 142, 143 122, 144 104 C145 78, 158 62, 180 62 Z"
                fill="url(#tux-body-grad)"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.4"
              />

              {/* Pear-shaped white belly */}
              <path
                d="M180 118 C196 118, 207 132, 215 162 C224 198, 224 244, 210 268 C202 281, 192 284, 180 284 C168 284, 158 281, 150 268 C136 244, 136 198, 145 162 C153 132, 164 118, 180 118 Z"
                fill="url(#tux-belly-grad)"
              />

              {/* Subtle head brow sheen */}
              <path
                d="M158 74 C168 67, 192 67, 202 74"
                fill="none"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Eyes with natural occasional blink */}
              <g className="tux-eyes">
                <ellipse cx="163" cy="98" rx="4.2" ry="6.2" fill="#0B0B0A" />
                <circle cx="161.6" cy="95.4" r="1.2" fill="#FFFFFF" opacity="0.45" />
                <ellipse cx="197" cy="98" rx="4.2" ry="6.2" fill="#0B0B0A" />
                <circle cx="195.6" cy="95.4" r="1.2" fill="#FFFFFF" opacity="0.45" />
              </g>

              {/* Faceted golden-ochre beak */}
              <g>
                {/* Lower mandible */}
                <path
                  d="M161 112 Q180 128 199 112 Q180 119 161 112 Z"
                  fill="url(#tux-beak-bot)"
                />
                {/* Upper beak */}
                <path
                  d="M158 111 C166 105, 174 99, 180 99 C186 99, 194 105, 202 111 C193 116, 186 119, 180 119 C174 119, 167 116, 158 111 Z"
                  fill="url(#tux-beak-top)"
                  stroke="#9C6314"
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />
                {/* Center ridge highlight */}
                <path
                  d="M180 100.5 L180 116.5"
                  stroke="#FCE09B"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  opacity="0.45"
                />
              </g>
            </g>
          </g>
        </g>

        {/* Layer 3: The Terminal (drops cleanly onto floor, reacts with logout/login, gets lifted back up) */}
        <g className="tux-term">
          <rect
            x="114"
            y="152"
            width="132"
            height="92"
            rx="7"
            fill="url(#tux-term-bg)"
            stroke="#7C7C77"
            strokeWidth="1.5"
          />
          {/* Subtle inner screen inset */}
          <rect
            x="116.5"
            y="154.5"
            width="127"
            height="87"
            rx="5"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />

          {/* Emerald prompt chevron (brief subtle bright pulse on pickup) */}
          <path
            d="M126 168 L133 173 L126 178"
            fill="none"
            stroke="#16C784"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="tux-prompt-glow"
          />

          {/* Calm blinking lime underscore cursor (visible while held) */}
          <rect
            x="137"
            y="177.5"
            width="9"
            height="2.2"
            rx="0.8"
            fill="#E6FF55"
            className="tux-cursor"
          />

          {/* Subtle reaction when dropped onto the floor */}
          <text
            x="138"
            y="177"
            fill="#F0B954"
            fontSize="10.5"
            letterSpacing="0.8"
            className="mono tux-react-drop"
          >
            logout
          </text>

          {/* Subtle reaction when picked up by the next penguin */}
          <text
            x="138"
            y="177"
            fill="#16C784"
            fontSize="10.5"
            letterSpacing="0.8"
            className="mono tux-react-pick"
          >
            login
          </text>
        </g>

        {/* Subtle floor landing dust puffs (only appear on drop impact) */}
        <g fill="#E6E4DC" opacity="0" className="tux-dust-l">
          <circle cx="116" cy="296" r="4.5" />
          <circle cx="107" cy="298" r="2.8" />
        </g>
        <g fill="#E6E4DC" opacity="0" className="tux-dust-r">
          <circle cx="244" cy="296" r="4.5" />
          <circle cx="253" cy="298" r="2.8" />
        </g>

        {/* Layer 4: Foreground Flipper Paws (wrap cleanly IN FRONT of terminal edges when holding/lifting) */}
        <g className="tux-travel">
          <g className="tux-crouch">
            <g className="tux-waddle">
              {/* Left holding paw */}
              <path
                d="M111 178 C103 189, 102 204, 108 212 C114 218, 125 217, 130 212 C133 209, 132 202, 126 198 C120 194, 117 187, 116 179 Z"
                fill="#181816"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.25"
                strokeLinejoin="round"
                className="tux-paw-l"
              />
              {/* Right holding paw */}
              <path
                d="M249 178 C257 189, 258 204, 252 212 C246 218, 235 217, 230 212 C227 209, 228 202, 234 198 C240 194, 243 187, 244 179 Z"
                fill="#181816"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.25"
                strokeLinejoin="round"
                className="tux-paw-r"
              />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}
