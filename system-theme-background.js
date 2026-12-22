const SYSTEM_BACKGROUND_LOW_POWER = true;

function ensureBackgroundStyles() {
    const styleId = "systemThemeBackgroundStyles";
    const existing = document.getElementById(styleId);
    if (existing) existing.remove();

    const style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
            .system-theme-background {
                --bg-color: #ececec;
                --data-primary: #3f3f3f;
                --data-secondary: #f36c00;
                --alert-color: #f36c00;
                --inactive-color: #9a9a9a;
                position: fixed;
                inset: 0;
                z-index: 0;
                pointer-events: none;
                background: var(--bg-color);
            }

            .system-theme-background.low-power {
                background:
                    radial-gradient(circle at 50% -20%, rgba(243, 108, 0, 0.08) 0%, transparent 60%),
                    linear-gradient(rgba(0, 0, 0, 0.035) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(0, 0, 0, 0.035) 1px, transparent 1px),
                    var(--bg-color);
                background-size: auto, 32px 32px, 32px 32px, auto;
            }

            .system-theme-background.low-power .fui-svg {
                opacity: 0.78;
                shape-rendering: crispEdges;
            }

            .system-theme-background.low-power .fui-svg .fui-grid-layer {
                display: none;
            }

            .system-theme-background.low-power .fui-svg [style*="animation"] {
                animation: none !important;
            }

            body[data-theme="dark"] .system-theme-background {
                --bg-color: #242424;
                --data-primary: #9e9e9e;
                --data-secondary: #f36c00;
                --alert-color: #f36c00;
                --inactive-color: #4f4f4f;
            }

            body[data-theme="dark"] .system-theme-background.low-power {
                background:
                    radial-gradient(circle at 50% -20%, rgba(243, 108, 0, 0.14) 0%, transparent 60%),
                    linear-gradient(rgba(255, 255, 255, 0.025) 1px, transparent 1px),
                    linear-gradient(90deg, rgba(255, 255, 255, 0.025) 1px, transparent 1px),
                    var(--bg-color);
                background-size: auto, 32px 32px, 32px 32px, auto;
            }

            .system-theme-background .fui-svg {
                width: 100%;
                height: 100%;
                display: block;
                shape-rendering: geometricPrecision;
            }

            .system-theme-background.low-power .fui-svg {
                shape-rendering: auto;
            }

            .system-theme-background .fui-hud-text {
                position: absolute;
                color: var(--data-primary);
                font-size: 10px;
                letter-spacing: 0.1rem;
                text-transform: uppercase;
                line-height: 1.6;
                opacity: 0.6;
                font-family: "JetBrains Mono", monospace, sans-serif;
            }

            .system-theme-background .fui-hud-text .fui-hud-value-online {
                color: #22c55e;
                opacity: 0.95;
            }

            .system-theme-background .fui-hud-text .fui-hud-value-offline {
                color: #ef4444;
                opacity: 0.95;
            }

            .system-theme-background .fui-hud-text .fui-hud-value-orange {
                color: #ff8a00;
                opacity: 0.95;
            }

            .system-theme-background .fui-hud-text .fui-hud-value-green {
                color: #22c55e;
                opacity: 0.95;
            }

            .system-theme-background .fui-status-wrap {
                position: absolute;
                bottom: 32px;
                right: 44px;
            }

            .system-theme-background .fui-status-label {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                background: var(--bg-tertiary, var(--bg));
                color: var(--color-text, #e0e0e0);
                padding: 7px 14px;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.14rem;
                text-transform: uppercase;
                border: 1px solid var(--border-color, #2a2a2a);
                box-shadow: var(--shadow-drop);
                font-family: "JetBrains Mono", monospace, sans-serif;
            }

            .system-theme-background .fui-status-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: #22c55e;
                box-shadow: 0 0 6px #22c55e;
                flex-shrink: 0;
            }

            

            @media (max-width: 768px) {
                .system-theme-background .fui-hud-text {
                    font-size: 9px;
                    letter-spacing: 0.07rem;
                }

                .system-theme-background .fui-status-label {
                    right: 16px;
                    bottom: 16px;
                    padding: 6px 10px;
                    font-size: 9px;
                    letter-spacing: 0.08rem;
                    border-left-width: 4px;
                }
            }
        `;

    document.head.appendChild(style);
}

function syncSystemThemeBackgroundShadow() {
    const lineGroup = document.querySelector("#systemThemeBackground .line-group");
    if (!lineGroup) return;

    const isDark = document.body.getAttribute("data-theme") === "dark" ||
        document.documentElement.hasAttribute("dark-theme");
    lineGroup.setAttribute(
        "filter",
        isDark ? "url(#fui-line-shadow-dark)" : "url(#fui-line-shadow-light)"
    );
}

function observeSystemThemeBackgroundShadow() {
    if (window.__systemThemeBackgroundShadowObserver) return;

    const observer = new MutationObserver(() => syncSystemThemeBackgroundShadow());
    observer.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["dark-theme"] });
    window.__systemThemeBackgroundShadowObserver = observer;
}

function mountSystemThemeBackground() {
    const existing = document.getElementById("systemThemeBackground");
    if (existing) existing.remove();

    ensureBackgroundStyles();
    document.body.setAttribute("data-performance", "low");

    const container = document.createElement("div");
    container.id = "systemThemeBackground";
    container.className = "system-theme-background";
    container.setAttribute("aria-hidden", "true");

    container.innerHTML = `
            <svg class="fui-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice"
                xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <pattern id="crossgrid" width="100" height="100" patternUnits="userSpaceOnUse">
                        <line x1="50" y1="45" x2="50" y2="55" stroke="var(--inactive-color)" stroke-width="1" opacity="0.3" />
                        <line x1="45" y1="50" x2="55" y2="50" stroke="var(--inactive-color)" stroke-width="1" opacity="0.3" />
                    </pattern>
                    <pattern id="fui-hazard" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
                        <rect width="3" height="12" fill="var(--data-primary)" opacity="0.45" />
                    </pattern>
                    <filter id="fui-line-shadow-light" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
                        <feOffset in="SourceAlpha" dx="4" dy="4" result="offset" />
                        <feGaussianBlur in="offset" stdDeviation="2" result="blur" />
                        <feFlood flood-color="#000000" flood-opacity="0.34" result="color" />
                        <feComposite in="color" in2="blur" operator="in" result="shadow" />
                        <feMerge>
                            <feMergeNode in="shadow" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                    <filter id="fui-line-shadow-dark" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
                        <feOffset in="SourceAlpha" dx="4" dy="4" result="offset" />
                        <feGaussianBlur in="offset" stdDeviation="2.5" result="blur" />
                        <feFlood flood-color="#000000" flood-opacity="0.75" result="color" />
                        <feComposite in="color" in2="blur" operator="in" result="shadow" />
                        <feMerge>
                            <feMergeNode in="shadow" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                <rect class="fui-grid-layer" width="100%" height="100%" fill="url(#crossgrid)" />

                <g class="fui-shapes line-group" fill="none" fill-rule="evenodd" filter="url(#fui-line-shadow-light)">
                <polyline points="100,300 100,100 600,100 650,150" stroke="var(--data-primary)" stroke-width="2" fill="none" stroke-dasharray="200 10 10 10 500" />
                <line x1="100" y1="150" x2="120" y2="150" stroke="var(--data-primary)" stroke-width="2" />
                <line x1="100" y1="200" x2="110" y2="200" stroke="var(--data-primary)" stroke-width="2" />
                <line x1="300" y1="100" x2="300" y2="120" stroke="var(--data-primary)" stroke-width="2" />

                <g>
                    <rect x="80" y="700" width="80" height="8" fill="var(--data-primary)" />
                    <rect x="80" y="720" width="120" height="3" fill="var(--data-primary)" />
                    <rect x="80" y="735" width="120" height="8" fill="var(--data-primary)" />
                    <rect x="80" y="750" width="120" height="8" fill="var(--data-primary)" />
                    <rect x="80" y="765" width="80" height="3" fill="var(--data-primary)" />
                </g>

                <polyline points="80,550 400,550 480,630 650,630" stroke="var(--data-primary)" stroke-width="4" fill="none" />
                <polygon points="600,600 900,600 850,680 550,680" fill="var(--data-primary)" />
                <rect x="1400" y="300" width="70" height="50" stroke="var(--data-primary)" stroke-width="10" fill="none" />
                <polyline points="950,600 950,680 1300,680 1450,830 1700,830" stroke="var(--data-primary)" stroke-width="4" fill="none" />

                <polyline points="760,570 820,510 820,380 1080,120" stroke="var(--data-secondary)" stroke-width="2" fill="none" />
                <polyline points="840,360 1070,130 1500,130" stroke="var(--data-secondary)" stroke-width="2" fill="none" />
                <polyline points="500,750 1320,750 1520,950 1700,950" stroke="var(--data-secondary)" stroke-width="2" fill="none" />
                <line x1="200" y1="850" x2="250" y2="850" stroke="var(--inactive-color)" stroke-width="2" />
                <line x1="270" y1="850" x2="400" y2="850" stroke="var(--inactive-color)" stroke-width="2" />
                <polyline points="400,850 450,800 650,800" stroke="var(--inactive-color)" stroke-width="2" fill="none" />

                <!-- Prawa kolumna HUD (zamiast dużych pustych poligonów) -->
                <g transform="translate(1590, 145)" opacity="0.8">
                    <polygon points="18,0 260,0 260,72 242,90 0,90 0,18" fill="none" stroke="var(--data-primary)" stroke-width="2" />
                    <polygon points="210,72 260,72 242,90 194,90" fill="var(--data-secondary)" />
                    <rect x="18" y="16" width="54" height="8" fill="url(#fui-hazard)" />
                    <text x="18" y="64" font-family="JetBrains Mono, monospace" font-size="28" font-weight="700" letter-spacing="4" fill="none" stroke="var(--data-primary)" stroke-width="1.5">02</text>
                    <text x="90" y="44" font-family="JetBrains Mono, monospace" font-size="10" letter-spacing="2" fill="var(--data-secondary)">NODE - LINK</text>
                    <text x="90" y="62" font-family="JetBrains Mono, monospace" font-size="9" letter-spacing="1.5" fill="var(--inactive-color)">SYNC: OPTIMAL</text>
                </g>

                <g transform="translate(1620, 295)" opacity="0.75">
                    <circle cx="56" cy="56" r="52" fill="none" stroke="var(--inactive-color)" stroke-width="1" />
                    <circle cx="56" cy="56" r="52" fill="none" stroke="var(--data-primary)" stroke-width="3" stroke-dasharray="78 220" />
                    <circle cx="56" cy="56" r="38" fill="none" stroke="var(--data-secondary)" stroke-width="2" stroke-dasharray="4 7" />
                    <circle cx="56" cy="56" r="18" fill="none" stroke="var(--data-primary)" stroke-width="1.5" stroke-dasharray="36 18" />
                    <path d="M50 50 L62 62 M62 50 L50 62" stroke="var(--data-secondary)" stroke-width="1.5" />
                    <text x="128" y="44" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="var(--data-primary)">|||</text>
                    <text x="128" y="62" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--inactive-color)">FREQ: 144.8 MHz</text>
                    <text x="128" y="78" font-family="JetBrains Mono, monospace" font-size="9" fill="var(--data-secondary)">STATUS: ACTIVE</text>
                </g>

                <g transform="translate(1610, 465)" opacity="0.75">
                    <polygon points="0,0 36,0 36,140 0,140 0,92 6,84 6,56 0,48" fill="none" stroke="var(--data-primary)" stroke-width="1.5" />
                    <rect x="16" y="8" width="14" height="22" fill="url(#fui-hazard)" />
                    <text x="18" y="126" font-family="JetBrains Mono, monospace" font-size="9" letter-spacing="2" fill="var(--data-primary)" transform="rotate(-90 18 126)">MOD_A</text>

                    <g transform="translate(48, 0)">
                        <polygon points="0,0 36,0 36,130 26,140 0,140" fill="none" stroke="var(--data-primary)" stroke-width="1.5" />
                        <rect x="8" y="8" width="8" height="8" fill="var(--data-secondary)" />
                        <text x="18" y="126" font-family="JetBrains Mono, monospace" font-size="9" letter-spacing="2" fill="var(--data-primary)" transform="rotate(-90 18 126)">MOD_B</text>
                    </g>

                    <g transform="translate(96, 0)">
                        <rect x="0" y="0" width="140" height="10" fill="none" stroke="var(--data-primary)" stroke-width="1" />
                        <rect x="2" y="2" width="92" height="6" fill="var(--data-primary)" />
                        <rect x="0" y="18" width="140" height="10" fill="none" stroke="var(--data-primary)" stroke-width="1" />
                        <rect x="2" y="20" width="118" height="6" fill="var(--data-secondary)" />
                        <rect x="0" y="36" width="140" height="10" fill="none" stroke="var(--data-primary)" stroke-width="1" />
                        <rect x="2" y="38" width="64" height="6" fill="var(--data-primary)" />
                        <rect x="0" y="60" width="140" height="12" fill="url(#fui-hazard)" />
                        <path d="M0 95 L45 95 L65 115 L140 115" stroke="var(--data-primary)" stroke-width="1.5" fill="none" />
                        <circle cx="140" cy="115" r="3.5" fill="var(--data-secondary)" />
                    </g>
                </g>

                <circle cx="1050" cy="200" r="6" fill="var(--alert-color)" />

                <!-- MODUŁ: Circular HUD Scanner (lewy górny) -->
                <g transform="translate(360, 235)" opacity="0.7">
                    <circle cx="0" cy="0" r="68" fill="none" stroke="var(--inactive-color)" stroke-width="1" />
                    <circle cx="0" cy="0" r="68" fill="none" stroke="var(--data-primary)" stroke-width="3" stroke-dasharray="95 260" />
                    <circle cx="0" cy="0" r="52" fill="none" stroke="var(--data-secondary)" stroke-width="2" stroke-dasharray="5 9" />
                    <circle cx="0" cy="0" r="26" fill="none" stroke="var(--data-primary)" stroke-width="1.5" stroke-dasharray="50 25" />
                    <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke="var(--data-secondary)" stroke-width="1.5" />
                </g>

                <!-- MODUŁ: Hexagon + PCB (lewy dolny, pod linią 850) -->
                <g transform="translate(160, 895)" opacity="0.75">
                    <polygon points="40,0 76,20 76,60 40,80 4,60 4,20" fill="none" stroke="var(--data-primary)" stroke-width="2" />
                    <polygon points="40,10 68,25 68,55 40,70 12,55 12,25" fill="var(--inactive-color)" fill-opacity="0.18" />
                    <circle cx="18" cy="22" r="3" fill="var(--data-secondary)" />
                    <path d="M76 40 L140 40 L165 65 L240 65" stroke="var(--data-primary)" stroke-width="1.5" fill="none" />
                    <circle cx="240" cy="65" r="3.5" fill="var(--data-secondary)" />
                </g>

                <!-- MODUŁ: Hazard Stripes (dół-lewo) -->
                <rect x="180" y="655" width="160" height="12" fill="url(#fui-hazard)" />

                <!-- MODUŁ: Cyber Wing Separator (góra-środek) -->
                <g transform="translate(690, 76)" opacity="0.75">
                    <polygon points="24,0 540,0 516,28 0,28" fill="var(--inactive-color)" fill-opacity="0.22" stroke="var(--data-primary)" stroke-width="1.5" />
                    <polygon points="0,34 260,34 248,40 0,40" fill="var(--data-secondary)" opacity="0.8" />
                    <text x="40" y="18" font-family="JetBrains Mono, monospace" font-size="11" letter-spacing="4" fill="var(--data-primary)">SYS_LINK - CORE</text>
                    <text x="420" y="18" font-family="JetBrains Mono, monospace" font-size="11" fill="var(--data-secondary)">[ ACTIVE ]</text>
                </g>

                <!-- MODUŁ: Futuristic Chevrons (góra-lewo) -->
                <g transform="translate(220, 86)" fill="var(--data-primary)" opacity="0.55">
                    <polygon points="0,12 10,0 20,0 10,12" />
                    <polygon points="24,12 34,0 44,0 34,12" />
                    <polygon points="48,12 58,0 68,0 58,12" />
                    <polygon points="72,12 82,0 92,0 82,12" fill="var(--data-secondary)" />
                    <polygon points="96,12 106,0 116,0 106,12" fill="var(--data-secondary)" />
                </g>

                <!-- MODUŁ: System Outline Frame (lewy bok) -->
                <g transform="translate(150, 365)" opacity="0.7">
                    <polygon points="22,0 210,0 210,82 188,104 0,104 0,22" fill="none" stroke="var(--data-primary)" stroke-width="1.5" />
                    <polygon points="22,0 42,0 0,42 0,22" fill="var(--data-secondary)" />
                    <circle cx="176" cy="14" r="2.5" fill="var(--data-primary)" />
                    <circle cx="186" cy="14" r="2.5" fill="var(--data-primary)" />
                    <circle cx="196" cy="14" r="2.5" fill="var(--data-secondary)" />
                    <text x="105" y="52" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" letter-spacing="5" fill="var(--data-primary)">SYSTEM</text>
                    <text x="105" y="72" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" letter-spacing="2" fill="var(--inactive-color)">READY FOR INPUT</text>
                </g>

                <!-- MODUŁ: Telemetry Load Bars (obok ramki SYSTEM) -->
                <g transform="translate(390, 445)" opacity="0.72">
                    <rect x="0" y="0" width="180" height="10" fill="none" stroke="var(--data-primary)" stroke-width="1" />
                    <rect x="2" y="2" width="112" height="6" fill="var(--data-primary)" />
                    <rect x="0" y="16" width="180" height="10" fill="none" stroke="var(--data-primary)" stroke-width="1" />
                    <rect x="2" y="18" width="144" height="6" fill="var(--data-secondary)" />
                    <rect x="0" y="32" width="180" height="10" fill="none" stroke="var(--data-primary)" stroke-width="1" />
                    <rect x="2" y="34" width="84" height="6" fill="var(--data-primary)" />
                </g>

                <!-- MODUŁ: Hex Cut Badge 02 (prawy górny, przed poligonem) -->
                <g transform="translate(1240, 175)" opacity="0.75">
                    <polygon points="16,0 140,0 140,68 124,84 0,84 0,16" fill="none" stroke="var(--data-primary)" stroke-width="2" />
                    <polygon points="104,68 140,68 124,84 92,84" fill="var(--data-secondary)" />
                    <text x="70" y="52" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="28" font-weight="700" letter-spacing="4" fill="none" stroke="var(--data-primary)" stroke-width="1.5">02</text>
                </g>

                <!-- MODUŁ: Vertical Side Pillars (prawy bok, przed poligonem) -->
                <g transform="translate(1390, 470)" opacity="0.7">
                    <polygon points="0,0 32,0 32,140 0,140 0,92 6,84 6,56 0,48" fill="none" stroke="var(--data-primary)" stroke-width="1.5" />
                    <rect x="14" y="8" width="12" height="22" fill="url(#fui-hazard)" />
                    <text x="16" y="126" font-family="JetBrains Mono, monospace" font-size="9" letter-spacing="2" fill="var(--data-primary)" transform="rotate(-90 16 126)">MOD_A</text>

                    <g transform="translate(42, 0)">
                        <polygon points="0,0 32,0 32,130 22,140 0,140" fill="none" stroke="var(--data-primary)" stroke-width="1.5" />
                        <rect x="6" y="8" width="8" height="8" fill="var(--data-secondary)" />
                        <text x="16" y="126" font-family="JetBrains Mono, monospace" font-size="9" letter-spacing="2" fill="var(--data-primary)" transform="rotate(-90 16 126)">MOD_B</text>
                    </g>
                </g>

                <!-- MODUŁ: Horizontal Tag 03 (dół-środek) -->
                <g transform="translate(710, 915)" opacity="0.72">
                    <rect x="0" y="0" width="64" height="52" fill="url(#fui-hazard)" />
                    <rect x="64" y="0" width="320" height="52" fill="var(--inactive-color)" fill-opacity="0.18" stroke="var(--data-primary)" stroke-width="1.5" />
                    <text x="84" y="38" font-family="JetBrains Mono, monospace" font-size="32" font-weight="700" fill="none" stroke="var(--data-primary)" stroke-width="1.5">03</text>
                    <text x="368" y="22" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--data-secondary)">SECTOR_ALPHA</text>
                    <text x="368" y="38" text-anchor="end" font-family="JetBrains Mono, monospace" font-size="10" fill="var(--data-primary)">ID: #884-21</text>
                    <rect x="384" y="0" width="64" height="52" fill="url(#fui-hazard)" />
                </g>

                <!-- MODUŁ: Micro Glyphs & Circuit Traces (dół-prawo, nad linią 950) -->
                <g transform="translate(1520, 875)" opacity="0.75">
                    <path d="M0 12 L55 12 L75 30 L195 30" stroke="var(--data-primary)" stroke-width="2" fill="none" />
                    <path d="M55 12 L70 12 L90 30 L125 30" stroke="var(--data-secondary)" stroke-width="4" fill="none" />
                    <g transform="translate(215, 0)">
                        <polygon points="20,2 38,20 20,38 2,20" fill="none" stroke="var(--data-primary)" stroke-width="2" />
                        <circle cx="20" cy="20" r="5" fill="var(--data-secondary)" />
                        <path d="M20 0v6M20 34v6M0 20h6M34 20h6" stroke="var(--data-primary)" stroke-width="1.5" />
                    </g>
                </g>
                </g>
            </svg>

            <div class="fui-hud-text" data-fui-left style="bottom: 60px; left: 80px;">
                SYS.REQ: <span class="fui-hud-value-orange">TRUE</span><br>
                SEC.LOCK: <span class="fui-hud-value-green">ACTIVE</span><br>
                MEM.ALLOC: <span class="fui-hud-value-orange">0x8F9B2</span>
            </div>

            <div class="fui-hud-text" data-fui-right style="top: 80px; right: 80px; text-align: right;">
                NET.NODE: <span class="fui-hud-value-online">ONLINE</span><br>
                UPLINK: <span class="fui-hud-value-online">CONNECTED</span>
            </div>

            <div class="fui-status-wrap btn-bg">
                <div class="fui-status-label" data-fui-status>
                    <span class="fui-status-dot"></span>
                    <span>SYSTEM LINK ACTIVE</span>
                </div>
            </div>
        `;

    document.body.prepend(container);
    syncSystemThemeBackgroundShadow();
    observeSystemThemeBackgroundShadow();
    connectSystemThemeBackground();

    if (SYSTEM_BACKGROUND_LOW_POWER) {
        container.classList.add("low-power");
        container.querySelectorAll(".fui-svg [style*='animation']").forEach((node) => {
            node.style.animation = "none";
        });
    }
}

function getHeapHexSnapshot() {
    const usedBytes = window.performance?.memory?.usedJSHeapSize;
    if (!Number.isFinite(usedBytes) || usedBytes <= 0) return "N/A";
    return `0x${Math.round(usedBytes).toString(16).toUpperCase()}`;
}

function getCachedHeapHexSnapshot() {
    if (!window.__systemThemeBackgroundState) {
        window.__systemThemeBackgroundState = {
            tickerId: null,
            leftHtml: "",
            rightHtml: "",
            statusText: "",
            lastHeapUpdateAt: 0,
            lastHeapValue: "N/A"
        };
    }

    const state = window.__systemThemeBackgroundState;
    const now = Date.now();
    if (!state.lastHeapUpdateAt || now - state.lastHeapUpdateAt >= 50) {
        state.lastHeapValue = getHeapHexSnapshot();
        state.lastHeapUpdateAt = now;
    }
    return state.lastHeapValue;
}

function getAppVersionLabel() {
    const footerVersion = document.querySelector(".footer-version")?.textContent?.trim();
    if (footerVersion) return footerVersion;
    return "v2.2.0";
}

function updateSystemThemeBackgroundHUD() {
    const container = document.getElementById("systemThemeBackground");
    if (!container) return;

    const leftHud = container.querySelector("[data-fui-left]");
    const rightHud = container.querySelector("[data-fui-right]");
    const statusLabel = container.querySelector("[data-fui-status]");
    const state = window.__systemThemeBackgroundState;
    if (!state) return;
    const isDarkMode = document.body.getAttribute("data-theme") === "dark" ||
        document.documentElement.hasAttribute("dark-theme");
    const isOnline = state.snapshot?.isOnline ?? navigator.onLine;
    const appVersion = state.snapshot?.appVersion ?? getAppVersionLabel();

    const leftHtml = `
            SYS.REQ: <span class="fui-hud-value-orange">TRUE</span><br>
            SEC.LOCK: <span class="fui-hud-value-green">ACTIVE</span><br>
            MEM.ALLOC: <span class="fui-hud-value-orange">${getCachedHeapHexSnapshot()}</span>
        `;
    if (leftHud && state.leftHtml !== leftHtml) {
        leftHud.innerHTML = leftHtml;
        state.leftHtml = leftHtml;
    }

    const nodeClass = isOnline ? "fui-hud-value-online" : "fui-hud-value-offline";
    const uplinkClass = isOnline ? "fui-hud-value-online" : "fui-hud-value-offline";
    const rightHtml = `
            NET.NODE: <span class="${nodeClass}">${isOnline ? "ONLINE" : "OFFLINE"}</span><br>
            UPLINK: <span class="${uplinkClass}">${isOnline ? "CONNECTED" : "DISCONNECTED"}</span>
        `;
    if (rightHud && state.rightHtml !== rightHtml) {
        rightHud.innerHTML = rightHtml;
        state.rightHtml = rightHtml;
    }

    const statusClass = isOnline ? "fui-hud-value-online" : "fui-hud-value-offline";
    const statusHtml = `<span class="fui-status-dot"></span><span class="${statusClass}">${isOnline ? "SYSTEM ONLINE" : "OFFLINE"}</span><span>· ${appVersion} · ${isDarkMode ? "DARK" : "LIGHT"}</span>`;
    if (statusLabel && state.statusText !== statusHtml) {
        statusLabel.innerHTML = statusHtml;
        state.statusText = statusHtml;
    }
}

function startSystemThemeBackgroundTicker() {
    const state = window.__systemThemeBackgroundState;
    if (!state || state.tickerId) return;
    state.tickerId = window.setInterval(updateSystemThemeBackgroundHUD, 100);
}

function stopSystemThemeBackgroundTicker() {
    const state = window.__systemThemeBackgroundState;
    if (!state || !state.tickerId) return;
    window.clearInterval(state.tickerId);
    state.tickerId = null;
}

function connectSystemThemeBackground() {
    if (window.__systemThemeBackgroundConnected) return;
    window.__systemThemeBackgroundConnected = true;
    window.__systemThemeBackgroundState = {
        tickerId: null,
        leftHtml: "",
        rightHtml: "",
        statusText: "",
        lastHeapUpdateAt: 0,
        lastHeapValue: "N/A",
        snapshot: {
            isOnline: navigator.onLine,
            isDarkMode: document.body.getAttribute("data-theme") === "dark" ||
                document.documentElement.hasAttribute("dark-theme"),
            appVersion: getAppVersionLabel()
        }
    };

    updateSystemThemeBackgroundHUD();
    // Aktualizacja tylko przy odswiezeniu strony.
    const themeObserver = new MutationObserver(() => {
        updateSystemThemeBackgroundHUD();
        syncSystemThemeBackgroundShadow();
    });
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["dark-theme"] });
    window.updateSystemThemeBackgroundHUD = updateSystemThemeBackgroundHUD;
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountSystemThemeBackground);
} else {
    mountSystemThemeBackground();
}