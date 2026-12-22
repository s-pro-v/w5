/**
 * CYBER_RADIO_V8 — modal odtwarzacz + mini player (persystencja w localStorage)
 */
(function () {
    const STORAGE_KEY = "cyber_radio_v8_state";

    const STATIONS = [
        { id: 1, name: "VOX Dance", genre: "Dance/Disco", cover: "https://images.unsplash.com/photo-1651439401606-fd2e05286dcb?q=80&w=600", stream: "https://ic1.smcdn.pl/6180-2.aac", country: "PL", cors: true },
        { id: 2, name: "Radio Party-Energy2000", genre: "Trance/Dance", cover: "https://images.unsplash.com/photo-1486556396467-d83d2b23514b?q=80&w=600", stream: "https://s2.radioparty.pl:8015/energy2000", country: "PL" },
        { id: 3, name: "RadioParty VocalTrance", genre: "Vocal Trance", cover: "https://images.unsplash.com/photo-1643335622021-6fe038ccf08b?q=80&w=600", stream: "https://s2.radioparty.pl:8025/vocaltrance", country: "PL" },
        { id: 4, name: "Radio Party-Revma", genre: "Trance/Dance", cover: "https://images.unsplash.com/photo-1536852281373-656571dde83b?q=80&w=600", stream: "https://n12a-eu.rcs.revma.com/s4exa6c6y33vv?rj-ttl=5&rj-tok=AAABmraaUwIABuTCOFmJbF78Sw", country: "PL" },
        { id: 5, name: "RadioParty House", genre: "House/Club", cover: "https://images.unsplash.com/photo-1598387993240-44b625d97d7f?q=80&w=600", stream: "https://s2.radioparty.pl:8010/house", country: "PL" },
        { id: 6, name: "RMF MAXX", genre: "Pop/Dance", cover: "https://images.unsplash.com/photo-1630395822762-98eec16c4ba1?q=80&w=600", stream: "https://rs6-krk2.rmfstream.pl/RMFMAXXX48", country: "PL" },
    ];

    const DEFAULT_COVER = "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=600";

    class CyberRadio {
        constructor() {
            this.audio = null;
            this.modal = null;
            this.modalOverlay = null;
            this.miniBar = null;
            this.ui = {};
            this.audioCtx = null;
            this.analyser = null;
            this.gainNode = null;
            this.source = null;
            this.dataArray = null;
            this.timeArray = null;
            this.animId = null;
            this.isPlaying = false;
            this.currentStationId = null;
            this.volume = 0.4;
            this.vizMode = "radial";
            this._escHandler = null;
            this._playToken = 0;
            this._audioGraphReady = false;
        }

        init() {
            this.loadState();
            this.createAudio();
            this.restoreStationSource();
            this.createMiniPlayer();
            this.bindNavButton();
        }

        loadState() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (!raw) return;
                const data = JSON.parse(raw);
                if (typeof data.volume === "number") this.volume = data.volume;
                if (data.stationId) this.currentStationId = data.stationId;
                if (data.vizMode === "bars" || data.vizMode === "radial") this.vizMode = data.vizMode;
            } catch (_) { /* ignore */ }
        }

        saveState() {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                volume: this.volume,
                stationId: this.currentStationId,
                vizMode: this.vizMode,
            }));
        }

        getStation(id) {
            return STATIONS.find((s) => s.id === id);
        }

        getCurrentStation() {
            return this.getStation(this.currentStationId);
        }

        createAudio() {
            this.audio = document.createElement("audio");
            this.audio.id = "cyber-radio-audio";
            this.audio.preload = "none";
            this.audio.volume = this.volume;
            document.body.appendChild(this.audio);

            this.audio.addEventListener("playing", () => this.onPlaying());
            this.audio.addEventListener("pause", () => this.onPause());
            this.audio.addEventListener("ended", () => this.onPause());
            this.audio.addEventListener("error", () => {
                const station = this.getCurrentStation();
                if (station && this.ui.title) {
                    this.ui.title.textContent = "BŁĄD STREAMU";
                }
            });
        }

        restoreStationSource() {
            const station = this.getCurrentStation();
            if (!station) return;
            this.updateNowPlaying(station);
        }

        hasAudioSource() {
            const src = this.audio?.src || "";
            return src.length > 0 && src !== window.location.href;
        }

        isSameStream(station) {
            if (!station?.stream || !this.audio?.src) return false;
            const current = this.audio.src;
            const target = station.stream;
            return current === target || current.endsWith(target);
        }

        applyStationStream(station) {
            this._playToken = (this._playToken || 0) + 1;
            const token = this._playToken;

            this.audio.pause();
            this.currentStationId = station.id;

            if (!this._audioGraphReady) {
                this.audio.crossOrigin = "anonymous";
            }

            if (this.isSameStream(station)) {
                this.audio.removeAttribute("src");
                this.audio.load();
            }

            this.audio.src = station.stream;
            this.audio.load();

            this.updateNowPlaying(station);
            this.saveState();
            this.renderStationList();
            this.syncModalUI();

            this.playWhenReady(token);
        }

        playWhenReady(token) {
            const tryPlay = () => {
                if (token !== this._playToken) return;
                this.resumeAudioContext();
                const playPromise = this.audio.play();
                if (playPromise?.catch) {
                    playPromise.catch(() => {
                        if (token !== this._playToken) return;
                        if (this.ui.title) this.ui.title.textContent = "BŁĄD STREAMU";
                    });
                }
            };

            if (this.audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
                tryPlay();
                return;
            }

            const onReady = () => {
                this.audio.removeEventListener("canplay", onReady);
                tryPlay();
            };

            this.audio.addEventListener("canplay", onReady, { once: true });

            window.setTimeout(() => {
                this.audio.removeEventListener("canplay", onReady);
                if (token === this._playToken && this.audio.paused) {
                    tryPlay();
                }
            }, 2500);
        }

        bindNavButton() {
            const attach = () => {
                const btn = document.getElementById("cyberRadioNavBtn");
                if (!btn || btn.dataset.cyberRadioBound === "1") return false;
                btn.dataset.cyberRadioBound = "1";
                btn.addEventListener("click", (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.openModal();
                });
                return true;
            };

            if (attach()) return;

            const root = document.getElementById("root") || document.body;
            const observer = new MutationObserver(() => {
                if (attach()) observer.disconnect();
            });
            observer.observe(root, { childList: true, subtree: true });
        }

        createMiniPlayer() {
            this.miniBar = document.createElement("div");
            this.miniBar.className = "cyber-radio-mini cyber-radio-root";
            this.miniBar.innerHTML = `
                <div class="btn-bg">
                    <div class="cyber-radio-mini-thumb">
                        <img src="${DEFAULT_COVER}" alt="" id="cyber-radio-mini-cover">
                    </div>
                </div>
                <div class="cyber-radio-mini-info">
                    <div class="cyber-radio-mini-title" id="cyber-radio-mini-title">CYBER RADIO</div>
                    <div class="cyber-radio-mini-genre" id="cyber-radio-mini-genre">Gotowy do odtwarzania</div>
                </div>
                <div class="cyber-radio-mini-controls">
                    <div class="btn-bg">
                        <button type="button" class="cyber-radio-mini-btn" id="cyber-radio-mini-play" title="Play / Pause">
                            <i class="fas fa-play"></i>
                        </button>
                    </div>
                    <div class="cyber-radio-mini-vol-wrap">
                        <div class="btn-bg">
                            <input type="range" class="cyber-radio-mini-vol" id="cyber-radio-mini-vol" min="0" max="1" step="0.01" value="${this.volume}" aria-label="Głośność">
                        </div>
                        <span class="cyber-radio-mini-vol-label" id="cyber-radio-mini-vol-label">${Math.round(this.volume * 100)}%</span>
                    </div>
                    <div class="btn-bg">
                        <button type="button" class="cyber-radio-mini-btn" id="cyber-radio-mini-toggle" title="Otwórz radio">
                            <i class="fas fa-expand"></i>
                        </button>
                    </div>
                </div>
            `;
            this.mountMiniPlayer();

            this.ui.miniCover = this.miniBar.querySelector("#cyber-radio-mini-cover");
            this.ui.miniTitle = this.miniBar.querySelector("#cyber-radio-mini-title");
            this.ui.miniGenre = this.miniBar.querySelector("#cyber-radio-mini-genre");
            this.ui.miniPlay = this.miniBar.querySelector("#cyber-radio-mini-play");
            this.ui.miniVol = this.miniBar.querySelector("#cyber-radio-mini-vol");
            this.ui.miniVolLabel = this.miniBar.querySelector("#cyber-radio-mini-vol-label");
            this.ui.miniToggle = this.miniBar.querySelector("#cyber-radio-mini-toggle");
            this.ui.miniToggleIcon = this.ui.miniToggle?.querySelector("i");

            this.ui.miniPlay.addEventListener("click", () => this.togglePlay());
            this.ui.miniVol.addEventListener("input", (e) => this.setVolume(Number(e.target.value)));
            this.ui.miniToggle.addEventListener("click", () => this.toggleModal());
            this.updateVolumeIndicator();
            this.updateMiniModalButtons();

            if (this.currentStationId) {
                const station = this.getCurrentStation();
                if (station) this.updateNowPlaying(station);
            }
        }

        mountMiniPlayer() {
            const attach = () => {
                const host = document.querySelector(".datetime-container");
                if (!host || host.contains(this.miniBar)) return false;
                host.appendChild(this.miniBar);
                return true;
            };

            if (attach()) return;

            const root = document.getElementById("root") || document.body;
            const observer = new MutationObserver(() => {
                if (attach()) observer.disconnect();
            });
            observer.observe(root, { childList: true, subtree: true });
        }

        buildModalMarkup() {
            return `
                <div class="cyber-radio-root cyber-radio-master">
                    <div class="cyber-radio-bg-layer" aria-hidden="true">
                        <svg class="cyber-radio-pcb cyber-radio-pcb-tl" viewBox="0 0 220 120" fill="none">
                            <path d="M0 24 L50 24 L74 48 L150 48" stroke="currentColor" stroke-width="1.5" />
                            <circle cx="150" cy="48" r="3" fill="currentColor" />
                            <path d="M0 64 L85 64 L105 84 L190 84" stroke="currentColor" stroke-width="1" />
                            <circle cx="190" cy="84" r="2.5" fill="currentColor" />
                        </svg>
                        <svg class="cyber-radio-pcb cyber-radio-pcb-br" viewBox="0 0 220 120" fill="none">
                            <path d="M220 96 L160 96 L136 72 L60 72" stroke="currentColor" stroke-width="1.5" />
                            <circle cx="60" cy="72" r="3" fill="currentColor" />
                            <path d="M220 52 L130 52 L110 32 L30 32" stroke="currentColor" stroke-width="1" />
                            <circle cx="30" cy="32" r="2.5" fill="currentColor" />
                        </svg>
                        <div class="cyber-radio-bg-hatch"></div>
                    </div>
                    <div class="cyber-radio-screw s-tl"></div>
                    <div class="cyber-radio-screw s-tr"></div>
                    <div class="cyber-radio-screw s-bl"></div>
                    <div class="cyber-radio-screw s-br"></div>

                    <header class="cyber-radio-header">
                        <div class="cyber-radio-brand-wrap">
                            <div class="cyber-radio-wing-tag">V8</div>
                            <div class="cyber-radio-brand">V_RADIO | ONLINE_V8</div>
                        </div>
                        <div class="cyber-radio-hud-line"></div>
                        <div class="cyber-radio-status-wrap">
                            <svg class="cyber-radio-radar" id="cyber-radio-radar" viewBox="0 0 120 120" aria-hidden="true">
                                <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="2" opacity="0.35" />
                                <circle cx="60" cy="60" r="52" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="85 245" class="cr-radar-ring" />
                                <circle cx="60" cy="60" r="38" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="6 8" class="cr-radar-ring-rev" />
                                <circle cx="60" cy="60" r="10" fill="currentColor" opacity="0.8" />
                            </svg>
                            <div class="cyber-radio-status" id="cyber-radio-status">STATUS: STABLE</div>
                        </div>
                    </header>

                    <main class="cyber-radio-main-grid">
                        <section class="cyber-radio-station-col">
                            <div class="cyber-radio-list-head">
                                <div class="cyber-radio-list-label">KANAŁY_RADIO_PL [<span id="cyber-radio-count">${STATIONS.length}</span>]</div>
                                <div class="cyber-radio-hazard-strip"></div>
                            </div>
                            <div class="cyber-radio-list" id="cyber-radio-list"></div>
                        </section>

                        <section class="cyber-radio-console-col">
                            <div class="cyber-radio-display">
                                <div class="cyber-radio-vinyl">
                                    <div class="cyber-radio-brackets">
                                        <div class="cyber-radio-brackets-inner"></div>
                                        <div class="btn-bg">
                                            <div class="cyber-radio-cover" id="cyber-radio-cover-wrap">
                                                <img src="${DEFAULT_COVER}" id="cyber-radio-cover" alt="Cover">
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <div class="cyber-radio-now-title" id="cyber-radio-title">AWAITING_INPUT</div>
                                        <div class="cyber-radio-now-genre" id="cyber-radio-genre">Ready to link</div>
                                    </div>
                                </div>
                                <div class="cyber-radio-viz">
                                    <canvas id="cyber-radio-canvas"></canvas>
                                    <div class="cyber-radio-viz-tag">
                                        <span class="cr-viz-left"><span class="cr-viz-dot"></span>AUDIO SPECTRUM</span>
                                        <span class="cr-viz-right">
                                            <span>48kHz · FFT 1024</span>
                                            <button type="button" class="cyber-radio-viz-mode-btn" id="cyber-radio-viz-mode" title="Zmień tryb wizualizera">${this.vizMode === "radial" ? "RADIAL 3D" : "BARS"}</button>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div class="cyber-radio-controls">
                                <div class="btn-bg">
                                    <button type="button" class="cyber-radio-phys-btn" id="cyber-radio-vol-down" title="Ciszej">
                                        <i class="fa-solid fa-volume-low"></i>
                                    </button>
                                </div>
                                <div class="btn-bg">
                                    <button type="button" class="cyber-radio-phys-btn main" id="cyber-radio-play">
                                        <i class="fa-solid fa-play" id="cyber-radio-play-icon"></i>
                                    </button>
                                </div>
                                <div class="btn-bg">
                                    <button type="button" class="cyber-radio-phys-btn" id="cyber-radio-vol-up" title="Głośniej">
                                        <i class="fa-solid fa-volume-high"></i>
                                    </button>
                                </div>
                                <div class="cyber-radio-gain">
                                    <label for="cyber-radio-volume">MASTER_GAIN_CONTROL</label>
                                    <div class="btn-bg btn-bg-full">
                                        <input type="range" id="cyber-radio-volume" min="0" max="1" step="0.01" value="${this.volume}">
                                    </div>
                                </div>
                                <div class="cyber-radio-latency">VOLUME<span id="cyber-radio-vol-label">${Math.round(this.volume * 100)}%</span></div>
                            </div>
                        </section>
                    </main>

                    <footer class="cyber-radio-footer">
                        <div class="cyber-radio-footer-chip"><span class="cr-f-key">SILNIK</span><span id="cyber-radio-f-engine">48kHz STEREO</span></div>
                        <div class="cyber-radio-footer-line"></div>
                        <div class="cyber-radio-footer-chip cr-f-center"><span class="cr-f-dot" id="cyber-radio-f-dot"></span><span id="cyber-radio-f-station">GOTOWY - PL</span></div>
                        <div class="cyber-radio-footer-line"></div>
                        <div class="cyber-radio-footer-chip"><span class="cr-f-key">TRYB</span><span id="cyber-radio-f-mode">STANDBY</span></div>
                    </footer>
                </div>
            `;
        }

        isModalOpen() {
            return Boolean(
                this.modalOverlay?.parentNode &&
                this.modalOverlay.classList.contains("active")
            );
        }

        toggleModal() {
            if (this.isModalOpen()) {
                this.closeModal();
            } else {
                this.openModal();
            }
        }

        updateMiniModalButtons() {
            const open = this.isModalOpen();
            if (this.ui.miniToggleIcon) {
                this.ui.miniToggleIcon.className = open ? "fas fa-compress" : "fas fa-expand";
            }
            if (this.ui.miniToggle) {
                this.ui.miniToggle.title = open ? "Zwiń radio" : "Otwórz radio";
                this.ui.miniToggle.classList.toggle("active", open);
            }
        }

        openModal() {
            if (this.isModalOpen()) return;

            if (!this.modal) {
                this.modalOverlay = document.createElement("div");
                this.modalOverlay.className = "modal-overlay cyber-radio-overlay";
                this.modalOverlay.addEventListener("click", (e) => {
                    if (e.target === this.modalOverlay) this.closeModal();
                });

                this.modal = document.createElement("div");
                this.modal.className = "modal-content cyber-radio-modal";

                const header = document.createElement("div");
                header.className = "modal-header";
                header.innerHTML = `
                    <h2 class="modal-title"><i class="fas fa-broadcast-tower"></i> CYBER RADIO V8</h2>
                    <div class="btn-bg">
                        <button type="button" class="modal-close" aria-label="Zamknij"><i class="fas fa-times"></i></button>
                    </div>
                `;
                header.querySelector(".modal-close").addEventListener("click", () => this.closeModal());

                const body = document.createElement("div");
                body.className = "modal-body";
                body.innerHTML = this.buildModalMarkup();

                this.modal.appendChild(header);
                this.modal.appendChild(body);
                this.modalOverlay.appendChild(this.modal);

                this.bindModalUI(body);
            }

            document.body.appendChild(this.modalOverlay);
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    this.modalOverlay.classList.add("active");
                    this.updateMiniModalButtons();
                });
            });

            this.renderStationList();
            this.syncModalUI();
            this.syncModalBounds();
            this.resizeCanvas();
            if (this.isPlaying) this.draw();

            this._escHandler = (e) => {
                if (e.key === "Escape") this.closeModal();
            };
            document.addEventListener("keydown", this._escHandler);

            if (!this._resizeBound) {
                this._resizeBound = () => {
                    this.syncModalBounds();
                    this.resizeCanvas();
                };
                window.addEventListener("resize", this._resizeBound);
            }
        }

        syncModalBounds() {
            if (!this.modal) return;
            const target = document.querySelector("#root .content-wrapper") || document.querySelector(".content-wrapper");
            if (!target) return;
            const rect = target.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                this.modal.style.width = `${Math.round(rect.width)}px`;
                this.modal.style.maxWidth = `${Math.round(rect.width)}px`;
                this.modal.style.height = `${Math.round(rect.height)}px`;
                this.modal.style.maxHeight = `${Math.round(rect.height)}px`;
            }
        }

        closeModal() {
            if (!this.modalOverlay) return;
            this.modalOverlay.classList.remove("active");
            this.updateMiniModalButtons();
            setTimeout(() => {
                if (this.modalOverlay?.parentNode) {
                    this.modalOverlay.parentNode.removeChild(this.modalOverlay);
                }
                this.updateMiniModalButtons();
            }, 250);
            if (this._escHandler) {
                document.removeEventListener("keydown", this._escHandler);
                this._escHandler = null;
            }
        }

        bindModalUI(body) {
            this.ui.list = body.querySelector("#cyber-radio-list");
            this.ui.cover = body.querySelector("#cyber-radio-cover");
            this.ui.coverWrap = body.querySelector("#cyber-radio-cover-wrap");
            this.ui.title = body.querySelector("#cyber-radio-title");
            this.ui.genre = body.querySelector("#cyber-radio-genre");
            this.ui.playBtn = body.querySelector("#cyber-radio-play");
            this.ui.playIcon = body.querySelector("#cyber-radio-play-icon");
            this.ui.vol = body.querySelector("#cyber-radio-volume");
            this.ui.volLabel = body.querySelector("#cyber-radio-vol-label");
            this.ui.radar = body.querySelector("#cyber-radio-radar");
            this.ui.fEngine = body.querySelector("#cyber-radio-f-engine");
            this.ui.fStation = body.querySelector("#cyber-radio-f-station");
            this.ui.fMode = body.querySelector("#cyber-radio-f-mode");
            this.ui.fDot = body.querySelector("#cyber-radio-f-dot");
            this.ui.vizModeBtn = body.querySelector("#cyber-radio-viz-mode");
            this.ui.canvas = body.querySelector("#cyber-radio-canvas");

            this.ui.playBtn.addEventListener("click", () => this.togglePlay());
            this.ui.vol.addEventListener("input", (e) => this.setVolume(Number(e.target.value)));
            this.ui.vizModeBtn?.addEventListener("click", () => {
                this.vizMode = this.vizMode === "bars" ? "radial" : "bars";
                this.ui.vizModeBtn.textContent = this.vizMode === "radial" ? "RADIAL 3D" : "BARS";
                this.saveState();
            });

            body.querySelector("#cyber-radio-vol-up").addEventListener("click", () => {
                this.setVolume(Math.min(1, this.volume + 0.1));
            });
            body.querySelector("#cyber-radio-vol-down").addEventListener("click", () => {
                this.setVolume(Math.max(0, this.volume - 0.1));
            });
        }

        renderStationList() {
            if (!this.ui.list) return;
            this.ui.list.innerHTML = "";
            STATIONS.forEach((station) => {
                const wrap = document.createElement("div");
                wrap.className = "btn-bg btn-bg-full";

                const el = document.createElement("button");
                el.type = "button";
                el.className = "cyber-radio-station";
                if (station.id === this.currentStationId) el.classList.add("active");
                el.innerHTML = `
                    <div class="cyber-radio-thumb"><img src="${station.cover || DEFAULT_COVER}" alt=""></div>
                    <div>
                        <div class="cyber-radio-station-name">${station.name}</div>
                        <div class="cyber-radio-station-genre">${station.genre}</div>
                    </div>
                `;
                el.addEventListener("click", () => this.loadStation(station));
                wrap.appendChild(el);
                this.ui.list.appendChild(wrap);
            });
        }

        loadStation(station) {
            if (!station) return;

            if (this.currentStationId === station.id && !this.audio.paused) {
                this.audio.pause();
                return;
            }

            this.applyStationStream(station);
        }

        resumeAudioContext() {
            if (this.audioCtx?.state === "suspended") {
                this.audioCtx.resume().catch(() => { });
            }
        }

        updateNowPlaying(station) {
            const cover = station?.cover || DEFAULT_COVER;
            const name = station?.name || "CYBER RADIO";
            const genre = station?.genre || "Gotowy";

            if (this.ui.cover) this.ui.cover.src = cover;
            if (this.ui.title) this.ui.title.textContent = name;
            if (this.ui.genre) this.ui.genre.textContent = genre;

            if (this.ui.miniCover) this.ui.miniCover.src = cover;
            if (this.ui.miniTitle) this.ui.miniTitle.textContent = name;
            if (this.ui.miniGenre) this.ui.miniGenre.textContent = genre;
            if (this.ui.fStation) {
                const country = station?.country ? ` [${station.country}]` : "";
                this.ui.fStation.textContent = `${name.toUpperCase()}${country}`;
            }
        }

        showMiniBar() {
            this.mountMiniPlayer();
            this.miniBar?.classList.add("is-visible");
        }

        hideMiniBar() {
            this.miniBar?.classList.remove("is-visible");
        }

        updateVolumeIndicator() {
            const pct = Math.round(this.volume * 100);
            if (this.ui.miniVolLabel) {
                this.ui.miniVolLabel.textContent = `${pct}%`;
            }
            if (this.ui.volLabel) {
                this.ui.volLabel.textContent = `${pct}%`;
            }
            if (this.ui.vol) {
                this.ui.vol.style.setProperty("--vol-pct", `${pct}%`);
            }
            if (this.ui.miniVol) {
                this.ui.miniVol.style.setProperty("--vol-pct", `${pct}%`);
            }
            if (this.ui.fMode && this.isPlaying) {
                this.ui.fMode.textContent = this.volume <= 0 ? "MUTED - DEMO" : "ON AIR - LIVE";
            }
        }

        setVolume(value) {
            this.volume = Math.max(0, Math.min(1, value));
            if (this.gainNode) {
                this.gainNode.gain.value = this.volume;
                this.audio.volume = 1;
            } else {
                this.audio.volume = this.volume;
            }
            if (this.ui.vol) this.ui.vol.value = this.volume;
            if (this.ui.miniVol) this.ui.miniVol.value = this.volume;
            this.updateVolumeIndicator();
            this.saveState();
        }

        togglePlay() {
            const station = this.getCurrentStation() || STATIONS[0];

            if (!this.currentStationId || !this.hasAudioSource()) {
                return this.loadStation(station);
            }

            if (this.audio.paused) {
                if (this.currentStationId === station.id && this.hasAudioSource()) {
                    this._playToken = (this._playToken || 0) + 1;
                    this.playWhenReady(this._playToken);
                } else {
                    this.loadStation(station);
                }
            } else {
                this.audio.pause();
            }
        }

        syncModalUI() {
            const station = this.getCurrentStation();
            if (station) this.updateNowPlaying(station);
            if (this.ui.vol) this.ui.vol.value = this.volume;
            if (this.ui.miniVol) this.ui.miniVol.value = this.volume;
            this.updateVolumeIndicator();
            this.updatePlayButtons();
        }

        updatePlayButtons() {
            const icon = this.isPlaying ? "fa-pause" : "fa-play";
            if (this.ui.playIcon) this.ui.playIcon.className = `fa-solid ${icon}`;
            if (this.ui.playBtn) this.ui.playBtn.classList.toggle("active", this.isPlaying);
            if (this.ui.coverWrap) this.ui.coverWrap.classList.toggle("rotating", this.isPlaying);
            if (this.ui.radar) this.ui.radar.classList.toggle("is-playing", this.isPlaying);
            if (this.ui.fDot) this.ui.fDot.classList.toggle("is-live", this.isPlaying);
            if (this.ui.fMode) {
                this.ui.fMode.textContent = !this.isPlaying
                    ? "STANDBY"
                    : this.volume <= 0
                        ? "MUTED - DEMO"
                        : "ON AIR - LIVE";
            }
            if (this.ui.fEngine && this.audioCtx?.sampleRate) {
                this.ui.fEngine.textContent = `${Math.round(this.audioCtx.sampleRate / 1000)}kHz STEREO`;
            }

            const miniIcon = this.ui.miniPlay?.querySelector("i");
            if (miniIcon) miniIcon.className = `fas ${icon}`;
            if (this.ui.miniPlay) this.ui.miniPlay.classList.toggle("active", this.isPlaying);

            const navBtn = document.getElementById("cyberRadioNavBtn");
            if (navBtn) navBtn.classList.toggle("is-radio-playing", this.isPlaying);
        }

        onPlaying() {
            this.isPlaying = true;
            const station = this.getCurrentStation();
            if (station) this.updateNowPlaying(station);
            this.showMiniBar();
            this.updatePlayButtons();
            this.setupAudio();
            this.draw();
        }

        onPause() {
            this.isPlaying = false;
            this.hideMiniBar();
            this.updatePlayButtons();
            cancelAnimationFrame(this.animId);
        }

        resizeCanvas() {
            if (!this.ui.canvas) return;
            const parent = this.ui.canvas.parentElement;
            if (!parent) return;
            this.ui.canvas.width = parent.clientWidth;
            this.ui.canvas.height = parent.clientHeight;
        }

        setupAudio() {
            if (this._audioGraphReady || !this.audio) return;
            try {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                this.analyser = this.audioCtx.createAnalyser();
                this.analyser.fftSize = 1024;
                this.analyser.smoothingTimeConstant = 0.65;
                this.analyser.minDecibels = -74;
                this.analyser.maxDecibels = -28;
                this.gainNode = this.audioCtx.createGain();
                this.gainNode.gain.value = this.volume;
                this.source = this.audioCtx.createMediaElementSource(this.audio);
                this.source.connect(this.analyser);
                this.analyser.connect(this.gainNode);
                this.gainNode.connect(this.audioCtx.destination);
                this.audio.volume = 1;
                this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);
                this.timeArray = new Uint8Array(this.analyser.fftSize);
                this._audioGraphReady = true;
            } catch (_) {
                this.audioCtx = null;
                this.gainNode = null;
            }
        }

        draw() {
            if (!this.isPlaying || !this.ui.canvas) return;
            this.animId = requestAnimationFrame(() => this.draw());

            const ctx = this.ui.canvas.getContext("2d");
            if (!ctx) return;

            const isMutedDemo = this.volume <= 0;
            if (!isMutedDemo && this.analyser && this.dataArray) {
                this.analyser.getByteFrequencyData(this.dataArray);
            } else if (!isMutedDemo) {
                return;
            }

            const { width, height } = this.ui.canvas;
            ctx.clearRect(0, 0, width, height);

            if (this.vizMode === "radial") {
                this.drawRadial(ctx, width, height, isMutedDemo);
                return;
            }

            // Ramka dookoła (16px ze wszystkich stron): dB po lewej, Hz na dole
            const frame = 16;
            const plotX = frame;
            const plotY = frame;
            const plotW = width - frame * 2;
            const plotH = height - frame * 2;
            const hzLabels = ["60Hz", "150Hz", "400Hz", "1kHz", "2.5kHz", "6kHz", "12kHz", "16kHz"];
            const dbLabels = ["-6dB", "-12dB", "-24dB"];
            const labelColor = "rgba(200, 200, 200, 0.65)";
            const borderColor = "rgba(255, 255, 255, 0.14)";

            ctx.save();
            // Wewnętrzna ramka dookoła pola wykresu
            ctx.strokeStyle = borderColor;
            ctx.lineWidth = 1;
            ctx.strokeRect(plotX - 0.5, plotY - 0.5, plotW + 1, plotH + 1);

            ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
            ctx.fillStyle = labelColor;
            ctx.font = "9px 'JetBrains Mono', monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            for (let r = 1; r <= 3; r++) {
                const gy = Math.round(plotY + (plotH / 4) * r) + 0.5;
                ctx.beginPath();
                ctx.moveTo(plotX, gy);
                ctx.lineTo(plotX + plotW, gy);
                ctx.stroke();

                ctx.save();
                ctx.translate(frame / 2, gy);
                ctx.rotate(-Math.PI / 2);
                ctx.fillText(dbLabels[r - 1], 0, 0);
                ctx.restore();
            }

            const cols = hzLabels.length;
            for (let c = 0; c < cols; c++) {
                const gx = Math.round(plotX + ((c + 0.5) / cols) * plotW) + 0.5;
                ctx.fillText(hzLabels[c], gx, plotY + plotH + frame / 2);
            }
            ctx.restore();

            const plotBottom = plotY + plotH;
            const gradient = ctx.createLinearGradient(0, plotBottom, 0, plotY);
            gradient.addColorStop(0, "rgba(34, 197, 94, 0.55)");
            gradient.addColorStop(0.55, "rgba(34, 197, 94, 0.85)");
            gradient.addColorStop(0.75, "rgba(234, 179, 8, 0.9)");
            gradient.addColorStop(0.92, "rgba(239, 68, 68, 0.95)");
            gradient.addColorStop(1, "rgba(239, 68, 68, 1)");

            const binCount = this.dataArray?.length || 256;
            const innerPad = 3;
            const availW = plotW - innerPad * 2;
            const availH = plotH - innerPad * 2;
            const barGap = 2;
            const barsPerBand = 7;
            const barCount = hzLabels.length * barsPerBand;
            const stepX = availW / barCount;
            const segW = Math.max(1, stepX - barGap);
            const startX = plotX + innerPad + barGap / 2;
            const segHeight = 3;
            const segGap = 2;
            const stepY = segHeight + segGap;
            const topY = plotY + innerPad;
            const bottomY = plotBottom - innerPad;

            // Nieaktywne (wygaszone) segmenty LED w tle
            ctx.fillStyle = "rgba(128, 128, 128, 0.08)";
            for (let i = 0; i < barCount; i++) {
                const bx = startX + i * stepX;
                for (let y = bottomY - segHeight; y >= topY; y -= stepY) {
                    ctx.fillRect(bx, y, segW, segHeight);
                }
            }

            // Aktywne (podświetlone) segmenty LED
            ctx.fillStyle = gradient;
            const t = performance.now() * 0.0035;
            const maxBin = Math.floor(binCount * 0.65);

            for (let i = 0; i < barCount; i++) {
                const x = startX + i * stepX;
                const norm = i / Math.max(1, barCount - 1);
                let value;
                if (isMutedDemo) {
                    const wave =
                        Math.sin(t * 1.4 + norm * 6.5) * 0.35 +
                        Math.sin(t * 2.3 - norm * 11) * 0.25 +
                        Math.cos(t * 0.9 + norm * 3.2) * 0.2 +
                        0.28;
                    value = Math.max(0, Math.min(0.95, wave)) * 255;
                } else {
                    const pos = 1 + Math.pow(norm, 1.65) * (maxBin - 1);
                    const idx0 = Math.floor(pos);
                    const idx1 = Math.min(binCount - 1, idx0 + 1);
                    const frac = pos - idx0;
                    const raw = this.dataArray[idx0] * (1 - frac) + this.dataArray[idx1] * frac;
                    const tilt = 0.9 + norm * 0.3;
                    const normalized = Math.min(1, (raw * tilt) / 255);
                    value = Math.pow(normalized, 1.2) * 255;
                }
                const h = (value / 255) * availH;
                for (let y = bottomY - segHeight; y >= bottomY - h && y >= topY; y -= stepY) {
                    ctx.fillRect(x, y, segW, segHeight);
                }
            }
        }

        drawRadial(ctx, width, height, isMutedDemo) {
            const cx = width / 2;
            const cy = height * 0.56;
            const baseR = Math.min(width * 0.34, height * 0.72);
            const t = performance.now() * 0.0025;

            if (!isMutedDemo && this.analyser && this.timeArray) {
                this.analyser.getByteTimeDomainData(this.timeArray);
            }

            // Delikatna poświata pod dyskiem 3D
            const bgGlow = ctx.createRadialGradient(cx, cy + 12, baseR * 0.1, cx, cy + 12, baseR * 1.35);
            bgGlow.addColorStop(0, "rgba(255, 123, 0, 0.14)");
            bgGlow.addColorStop(0.6, "rgba(255, 77, 0, 0.05)");
            bgGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.fillStyle = bgGlow;
            ctx.fillRect(0, 0, width, height);

            const barCount = 96;
            const binCount = this.dataArray?.length || 512;
            const maxBin = Math.floor(binCount * 0.55);

            // Przygotuj wartości dla 96 promieni
            const vals = new Float32Array(barCount);
            for (let i = 0; i < barCount; i++) {
                const sym = i < barCount / 2 ? i / (barCount / 2) : (barCount - i) / (barCount / 2);
                if (isMutedDemo) {
                    const wave =
                        Math.sin(t * 1.8 + sym * 8) * 0.32 +
                        Math.cos(t * 2.6 - sym * 12) * 0.22 +
                        0.32;
                    vals[i] = Math.max(0.04, Math.min(1, wave));
                } else {
                    const pos = 1 + Math.pow(sym, 1.55) * (maxBin - 1);
                    const idx0 = Math.floor(pos);
                    const idx1 = Math.min(binCount - 1, idx0 + 1);
                    const frac = pos - idx0;
                    const raw = this.dataArray[idx0] * (1 - frac) + this.dataArray[idx1] * frac;
                    vals[i] = Math.pow(Math.min(1, (raw * (0.9 + sym * 0.3)) / 255), 1.2);
                }
            }

            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(1, 0.42);

            // 1. Odbicie promieni w dół (efekt lustra)
            ctx.save();
            ctx.translate(0, 26);
            for (let i = 0; i < barCount; i++) {
                const angle = (i / barCount) * Math.PI * 2 + t * 0.18;
                const len = 6 + vals[i] * (baseR * 0.48);
                const r0 = baseR;
                const r1 = baseR + len;
                const hue = 30 + Math.sin((i / barCount) * Math.PI * 2) * 12;
                ctx.strokeStyle = `hsla(${hue}, 100%, 55%, 0.14)`;
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
                ctx.lineTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
                ctx.stroke();
            }
            ctx.restore();

            // 2. Zewnętrzny pierścień promienistych słupków
            for (let i = 0; i < barCount; i++) {
                const angle = (i / barCount) * Math.PI * 2 + t * 0.18;
                const len = 4 + vals[i] * (baseR * 0.45);
                const r0 = baseR;
                const r1 = baseR + len;
                const hue = 30 + Math.sin((i / barCount) * Math.PI * 2) * 12;
                const light = 50 + vals[i] * 25;
                ctx.strokeStyle = `hsl(${hue}, 100%, ${light}%)`;
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
                ctx.lineTo(Math.cos(angle) * r1, Math.sin(angle) * r1);
                ctx.stroke();
            }

            // 3. Środkowy pierścień z drobnymi promieniami skierowanymi do środka
            const midR = baseR * 0.84;
            for (let i = 0; i < barCount; i++) {
                const angle = (i / barCount) * Math.PI * 2 - t * 0.04;
                const inLen = 3 + vals[i] * (baseR * 0.2);
                const hue = 30 + Math.sin((i / barCount) * Math.PI * 2) * 12;
                ctx.strokeStyle = `hsla(${hue}, 100%, 60%, ${0.22 + vals[i] * 0.5})`;
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(Math.cos(angle) * midR, Math.sin(angle) * midR);
                ctx.lineTo(Math.cos(angle) * (midR - inLen), Math.sin(angle) * (midR - inLen));
                ctx.stroke();
            }

            // Cienki obrys środkowego pierścienia
            ctx.strokeStyle = "rgba(255, 170, 90, 0.35)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, midR, 0, Math.PI * 2);
            ctx.stroke();

            // 4. Wewnętrzny cienki oscyloskop (wygładzony) wokół ciemnego rdzenia
            const waveR = baseR * 0.56;
            const wavePts = 120;
            if (!this._smoothWave || this._smoothWave.length !== wavePts + 1) {
                this._smoothWave = new Float32Array(wavePts + 1);
            }
            ctx.strokeStyle = "#ffd199";
            ctx.lineWidth = 1.3;
            ctx.shadowColor = "#ff7b00";
            ctx.shadowBlur = 8;
            ctx.beginPath();
            for (let i = 0; i <= wavePts; i++) {
                const a = (i / wavePts) * Math.PI * 2 + t * 0.08;
                const sym = i <= wavePts / 2 ? i / (wavePts / 2) : (wavePts - i) / (wavePts / 2);
                let targetAmp = 0;
                if (isMutedDemo) {
                    targetAmp = Math.sin(sym * Math.PI * 6 + t * 1.4) * 0.05 + Math.cos(sym * Math.PI * 4 - t * 0.9) * 0.03;
                } else if (this.timeArray) {
                    const idx = Math.floor(sym * (this.timeArray.length - 1));
                    const sample = this.timeArray[idx] || 128;
                    targetAmp = ((sample - 128) / 128) * 0.2;
                }
                this._smoothWave[i] = this._smoothWave[i] * 0.82 + targetAmp * 0.18;
                const r = waveR * (1 + this._smoothWave[i]);
                const px = Math.cos(a) * r;
                const py = Math.sin(a) * r;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }
    }

    const cyberRadio = new CyberRadio();

    document.addEventListener("DOMContentLoaded", () => cyberRadio.init());

    window.cyberRadio = cyberRadio;
    window.openCyberRadioModal = () => cyberRadio.openModal();
})();
