// ==UserScript==
// @name         Margonem Mobile FPS Boost (Firefox Android)
// @namespace    http://tampermonkey.net/
// @version      2.0.0
// @description  Kompleksowy booster FPS dla Margonem NI na Firefox Android (zwlaszcza pod zolte/tloczne mapy): limit FPS (30/40/Max), DPR 1.0/0.75, cache ctx.font, eliminacja shadowBlur/DataDrawer/CharacterBlur/WhoIsHereGlow2/WarShadow/pogody, wylaczenie animacji jQuery/CSS i throttling minimapy/LagMeter.
// @author       Antigravity
// @match        *://*.margonem.pl/*
// @match        *://margonem.pl/*
// @match        *://*.margonem.com/*
// @match        *://margonem.com/*
// @run-at       document-start
// @grant        none
// @noframes
// ==/UserScript==

(function () {
    'use strict';

    if (window.__MARGO_MOBILE_BOOST__) return;
    window.__MARGO_MOBILE_BOOST__ = true;

    const STORAGE_KEY = 'margo_mobile_boost_cfg_v2';
    const NOOP = function () {};
    const EMPTY_ARR = [];

    const DEFAULT_CFG = {
        fpsCap: 30,               // 30 | 40 | 0 (0 = bez limitu). Na 120Hz telefonach 30 FPS odtyka CanvasRenderer/GPU
        dpr: 1.0,                 // 1.0 | 0.75 (0.75 = jeszcze mniej pikseli dla GPU)
        nicksMode: 'auto',        // 'auto' (>12 graczy ukrywa nicki innych) | 'off' (zawsze ukryte) | 'on' (zawsze widoczne)
        autoNicksThreshold: 12,
        hidePlayers: false,       // true = calkowicie ukrywa innych graczy (tryb tlum/obstawy)
        hideGlowAndPets: true,    // wylacza CharacterBlur NPC (-417ms), WhoIsHereGlow2 i pety innych graczy
        disableEnvEffects: true,  // wylacza WarShadow (-18% CPU), pogode, noc, efekty ekranowe i ColorInterfaceNotification
        staticGifs: false,        // true = zamraza animacje GIF (Character/NPC/Other), klatki chodzenia dalej dzialaja
        noShadowsAndAnim: true,   // wylacza shadowBlur, shadowOffset, jQuery.fx, CSS transitions/cienie + cache ctx.font
        minimapIntervalMs: 300,   // odswiezanie minimapy max co 300ms (~3.3 FPS)
        showFpsBadge: true
    };

    function loadCfg() {
        const cfg = Object.assign({}, DEFAULT_CFG);
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    Object.assign(cfg, parsed);
                }
            }
        } catch (_) {}
        return cfg;
    }

    function saveCfg() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(CFG));
        } catch (_) {}
    }

    const CFG = loadCfg();

    // =========================================================================
    // 1. OBNIZENIE devicePixelRatio (6.25x mniej pikseli niz natywne 2.5)
    // =========================================================================
    try {
        const nativeDpr = window.devicePixelRatio || 1;
        Object.defineProperty(window, 'devicePixelRatio', {
            configurable: true,
            get: () => Math.min(nativeDpr, Number(CFG.dpr) || 1.0)
        });
    } catch (_) {}

    // =========================================================================
    // 2. Poprawione willReadFrequently dla offscreen canvasow (przed ustawieniem width!)
    //    Duze widoczne warstwy zostaja na GPU; robocze (GifReader, DataDrawer,
    //    WhoIsHereGlow2, CharacterBlur, CanvasFilter) dostaja software 2D.
    // =========================================================================
    try {
        const origGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, attrs) {
            if (type === '2d') {
                const id = this.id;
                const cl = this.classList;
                const isGpuLayer =
                    id === 'GAME_CANVAS' ||
                    id === 'color-interface-notification' ||
                    (cl && (
                        cl.contains('handheld-mini-map-canvas') ||
                        cl.contains('battle-effect-tint') ||
                        cl.contains('character-effects')
                    ));
                if (!isGpuLayer && !this.isConnected) {
                    if (!attrs || attrs.willReadFrequently === undefined) {
                        const nextAttrs = attrs ? Object.assign({}, attrs, { willReadFrequently: true }) : { willReadFrequently: true };
                        return origGetContext.call(this, type, nextAttrs);
                    }
                }
            }
            return origGetContext.call(this, type, attrs);
        };
    } catch (_) {}

    // =========================================================================
    // 3. Cache ctx.font (eliminuje GetComputedStyle w Firefox) + blokada shadowBlur
    // =========================================================================
    try {
        const ctxProto = CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
        if (ctxProto) {
            // 3a. Cache ctx.font
            const fontDesc = Object.getOwnPropertyDescriptor(ctxProto, 'font');
            if (fontDesc && fontDesc.set && fontDesc.get) {
                const lastFont = new WeakMap();
                const lastW = new WeakMap();
                const lastH = new WeakMap();
                const origRestore = ctxProto.restore;

                Object.defineProperty(ctxProto, 'font', {
                    configurable: true,
                    get: fontDesc.get,
                    set: function (val) {
                        if (CFG.noShadowsAndAnim) {
                            const c = this.canvas;
                            const cw = c ? c.width : -1;
                            const ch = c ? c.height : -1;
                            if (lastFont.get(this) === val && lastW.get(this) === cw && lastH.get(this) === ch) {
                                return;
                            }
                            fontDesc.set.call(this, val);
                            lastFont.set(this, val);
                            lastW.set(this, cw);
                            lastH.set(this, ch);
                            return;
                        }
                        return fontDesc.set.call(this, val);
                    }
                });

                if (typeof origRestore === 'function') {
                    ctxProto.restore = function () {
                        lastFont.delete(this);
                        return origRestore.apply(this, arguments);
                    };
                }
            }

            // 3b. Blokada shadowBlur (drawCrownAt, CharacterBlur, CanvasFocus, ColorInterfaceNotification)
            const shadowBlurDesc = Object.getOwnPropertyDescriptor(ctxProto, 'shadowBlur');
            if (shadowBlurDesc && shadowBlurDesc.set) {
                Object.defineProperty(ctxProto, 'shadowBlur', {
                    configurable: true,
                    get: shadowBlurDesc.get,
                    set: function (val) {
                        if (CFG.noShadowsAndAnim && val) {
                            return shadowBlurDesc.set.call(this, 0);
                        }
                        return shadowBlurDesc.set.call(this, val);
                    }
                });
            }

            // 3c. Blokada shadowOffsetX/Y na malym tekscie (TextObject i tak ma czarny strokeText!)
            for (const prop of ['shadowOffsetX', 'shadowOffsetY']) {
                const d = Object.getOwnPropertyDescriptor(ctxProto, prop);
                if (d && d.set) {
                    Object.defineProperty(ctxProto, prop, {
                        configurable: true,
                        get: d.get,
                        set: function (val) {
                            if (CFG.noShadowsAndAnim && val) {
                                return d.set.call(this, 0);
                            }
                            return d.set.call(this, val);
                        }
                    });
                }
            }
        }
    } catch (_) {}

    // =========================================================================
    // 4. CSS Boost (odciaza Paint / ViewManagerFlush / CSS transition / GPU layers)
    // =========================================================================
    function syncBoostCss() {
        const existing = document.getElementById('margo-mobile-boost-css');
        const pixelOnly = document.getElementById('margo-mobile-pixel-css');
        if (!CFG.noShadowsAndAnim) {
            if (existing) existing.remove();
            if (!pixelOnly) {
                const pStyle = document.createElement('style');
                pStyle.id = 'margo-mobile-pixel-css';
                pStyle.textContent = '#GAME_CANVAS, canvas.handheld-mini-map-canvas { image-rendering: pixelated !important; touch-action: manipulation !important; }';
                (document.head || document.documentElement).appendChild(pStyle);
            }
            return;
        }
        if (pixelOnly) pixelOnly.remove();
        if (existing) return;
        const style = document.createElement('style');
        style.id = 'margo-mobile-boost-css';
        style.textContent = `
            #GAME_CANVAS, canvas.handheld-mini-map-canvas {
                image-rendering: pixelated !important;
                touch-action: manipulation !important;
            }
            .ie-icon, .ie-icon-close, .ie-icon-menu, .clear-cross {
                filter: none !important;
            }
            .game-window-positioner *, .interface-layer *, .tip-wrapper, .tip-wrapper * {
                text-shadow: none !important;
                box-shadow: none !important;
                will-change: auto !important;
            }
            .tip-wrapper, .tip-wrapper *,
            .gained-exp-indicator, .gained-exp-indicator-light-mode,
            .diff-msg, .one-item-on-map, .widget-button {
                transition: none !important;
                animation: none !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    syncBoostCss();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncBoostCss, { once: true });
    }

    // =========================================================================
    // 5. Plynny Limit FPS dla glownej petli gry (odtyka CanvasRenderer i dotyk)
    // =========================================================================
    const origRAF = window.requestAnimationFrame.bind(window);
    const origCancelRAF = window.cancelAnimationFrame.bind(window);
    const gameLoopCache = new WeakMap();
    const synToReal = new Map();
    let rafSeq = 0;
    let lastGameFrameTs = 0;
    let gameFramesCount = 0;

    function isGameLoopCb(cb) {
        if (typeof cb !== 'function') return false;
        let cached = gameLoopCache.get(cb);
        if (cached !== undefined) return cached;
        let match = false;
        try {
            const src = Function.prototype.toString.call(cb);
            match = src.indexOf('requestAnimationFrameUpdateFinished') !== -1;
        } catch (_) {}
        gameLoopCache.set(cb, match);
        return match;
    }

    window.requestAnimationFrame = function patchedRAF(cb) {
        const cap = Number(CFG.fpsCap) || 0;
        if (cap > 0 && isGameLoopCb(cb)) {
            const synId = -(++rafSeq);
            const step = function (ts) {
                const curCap = Number(CFG.fpsCap) || 0;
                if (curCap > 0) {
                    const minMs = (1000 / curCap) - 6;
                    const now = performance.now();
                    if (now - lastGameFrameTs < minMs) {
                        const nextReal = origRAF(step);
                        synToReal.set(synId, nextReal);
                        return;
                    }
                    lastGameFrameTs = now;
                }
                synToReal.delete(synId);
                gameFramesCount++;
                cb.call(window, ts);
            };
            const firstReal = origRAF(step);
            synToReal.set(synId, firstReal);
            return synId;
        }
        return origRAF(cb);
    };

    window.cancelAnimationFrame = function patchedCancelRAF(id) {
        if (typeof id === 'number' && id < 0 && synToReal.has(id)) {
            const realId = synToReal.get(id);
            synToReal.delete(id);
            return origCancelRAF(realId);
        }
        return origCancelRAF(id);
    };

    // =========================================================================
    // 6. Wylaczenie jQuery.fx (koniec z mieleniem DOM przy expie/tooltipach)
    // =========================================================================
    function applyJqueryFxSetting() {
        const jq = window.jQuery || window.$;
        if (jq && jq.fx) {
            jq.fx.off = !!CFG.noShadowsAndAnim;
            return true;
        }
        return false;
    }

    // =========================================================================
    // 7. Hooki na Engine (zolte mapy: DataDrawer, CharacterBlur, Glow, Pety,
    //    WarShadow, Weather/Night, Minimapa, LagMeter, staticGifs)
    // =========================================================================
    const otherDrawOut = [];
    const npcDrawOut = [];

    function applyStaticGifsIfNeeded() {
        const E = window.Engine;
        if (!E) return;
        const targetStatic = !!CFG.staticGifs;
        if (E.hero && typeof E.hero.setStaticAnimation === 'function') {
            if (E._mbStaticApplied !== targetStatic) {
                E._mbStaticApplied = targetStatic;
                try {
                    if (typeof E.setAllObjectsAnimationState === 'function') {
                        E.setAllObjectsAnimationState(targetStatic);
                    }
                } catch (_) {}
            }
        }
    }

    function applyEngineOptimizations() {
        const E = window.Engine;
        if (!E) return false;

        // 7a. WarShadow (-18% CPU)
        if (E.warShadow && !E.warShadow._mbHooked) {
            const origDraw = E.warShadow.draw;
            const origGetWS = E.warShadow.getWarShadow;
            if (typeof origDraw === 'function') {
                E.warShadow.draw = function () {
                    if (CFG.disableEnvEffects) return;
                    return origDraw.apply(this, arguments);
                };
            }
            if (typeof origGetWS === 'function') {
                E.warShadow.getWarShadow = function () {
                    if (CFG.disableEnvEffects) return EMPTY_ARR;
                    return origGetWS.apply(this, arguments);
                };
            }
            E.warShadow._mbHooked = true;
        }

        // 7b. Pogoda, Noc, Efekty ekranowe, Paski powiadomien (ColorInterfaceNotification = 20 canvasow)
        if (E.weather && typeof E.weather.getDrawableList === 'function' && !E.weather._mbHooked) {
            const orig = E.weather.getDrawableList;
            E.weather.getDrawableList = function () {
                return CFG.disableEnvEffects ? EMPTY_ARR : orig.apply(this, arguments);
            };
            E.weather._mbHooked = true;
        }
        if (E.screenEffectsManager && typeof E.screenEffectsManager.getDrawableList === 'function' && !E.screenEffectsManager._mbHooked) {
            const orig = E.screenEffectsManager.getDrawableList;
            E.screenEffectsManager.getDrawableList = function () {
                return CFG.disableEnvEffects ? EMPTY_ARR : orig.apply(this, arguments);
            };
            E.screenEffectsManager._mbHooked = true;
        }
        if (E.nightController && typeof E.nightController.getNight === 'function' && !E.nightController._mbHooked) {
            const orig = E.nightController.getNight;
            E.nightController.getNight = function () {
                return CFG.disableEnvEffects ? EMPTY_ARR : orig.apply(this, arguments);
            };
            E.nightController._mbHooked = true;
        }
        if (E.floatForegroundManager && typeof E.floatForegroundManager.getDrawableList === 'function' && !E.floatForegroundManager._mbHooked) {
            const orig = E.floatForegroundManager.getDrawableList;
            E.floatForegroundManager.getDrawableList = function () {
                return CFG.disableEnvEffects ? EMPTY_ARR : orig.apply(this, arguments);
            };
            E.floatForegroundManager._mbHooked = true;
        }
        if (E.floatObjectManager && typeof E.floatObjectManager.getDrawableList === 'function' && !E.floatObjectManager._mbHooked) {
            const orig = E.floatObjectManager.getDrawableList;
            E.floatObjectManager.getDrawableList = function () {
                return CFG.disableEnvEffects ? EMPTY_ARR : orig.apply(this, arguments);
            };
            E.floatObjectManager._mbHooked = true;
        }
        if (E.colorInterfaceNotificationManager && typeof E.colorInterfaceNotificationManager.draw === 'function' && !E.colorInterfaceNotificationManager._mbHooked) {
            const orig = E.colorInterfaceNotificationManager.draw;
            E.colorInterfaceNotificationManager.draw = function () {
                if (CFG.disableEnvEffects) return;
                return orig.apply(this, arguments);
            };
            E.colorInterfaceNotificationManager._mbHooked = true;
        }

        // 7c. OthersManager: na zoltych/tlocznych mapach filtruje Pety, WhoIsHereGlow2, DataDrawer i opcjonalnie graczy
        if (E.others && typeof E.others.getDrawableList === 'function' && !E.others._mbHooked) {
            const origGetOthers = E.others.getDrawableList;
            E.others.getDrawableList = function () {
                if (CFG.staticGifs && E.hero && !E.hero.staticAnimation && typeof E.setAllObjectsAnimationState === 'function') {
                    try { E.setAllObjectsAnimationState(true); } catch (_) {}
                }
                if (CFG.hidePlayers) return EMPTY_ARR;

                const list = origGetOthers.apply(this, arguments);
                const hidePetsGlow = CFG.hideGlowAndPets;
                let hideNicks = false;

                if (CFG.nicksMode === 'off') {
                    hideNicks = true;
                } else if (CFG.nicksMode === 'auto') {
                    // Szybkie sprawdzenie liczby graczy (Other ma isPlayer === true)
                    let players = 0;
                    for (let i = 0; i < list.length; i++) {
                        if (list[i] && list[i].isPlayer) {
                            players++;
                            if (players > CFG.autoNicksThreshold) {
                                hideNicks = true;
                                break;
                            }
                        }
                    }
                }

                if (!hidePetsGlow && !hideNicks) return list;

                otherDrawOut.length = 0;
                for (let i = 0; i < list.length; i++) {
                    const obj = list[i];
                    if (!obj) continue;
                    if (hideNicks && typeof obj.clearDataToDraw === 'function') continue;
                    if (hidePetsGlow) {
                        if (obj.canvasObjectType === 'PET' || typeof obj.isPetMine === 'function') continue;
                        if (typeof obj.createMaskColor === 'function' && typeof obj.setAlpha === 'function') continue; // WhoIsHereGlow2 (zostawia FollowGlow!)
                    }
                    otherDrawOut.push(obj);
                }
                return otherDrawOut;
            };
            E.others._mbHooked = true;
        }

        // 7d. NpcsManager: wycina CharacterBlur (-417ms) i WhoIsHereGlow2 na NPC
        if (E.npcs && typeof E.npcs.getDrawableList === 'function' && !E.npcs._mbHooked) {
            const origGetNpcs = E.npcs.getDrawableList;
            E.npcs.getDrawableList = function () {
                const list = origGetNpcs.apply(this, arguments);
                if (!CFG.hideGlowAndPets) return list;

                npcDrawOut.length = 0;
                for (let i = 0; i < list.length; i++) {
                    const obj = list[i];
                    if (!obj) continue;
                    if (typeof obj.resetDirCanvas === 'function') {
                        // Zatrzymaj tez CharacterBlur.update() zeby nie tworzyl 8 canvasow w tle
                        if (!obj._mbBlurPatched && typeof obj.update === 'function') {
                            const origBlurUpd = obj.update;
                            obj.update = function () {
                                if (CFG.hideGlowAndPets) return;
                                return origBlurUpd.apply(this, arguments);
                            };
                            obj._mbBlurPatched = true;
                        }
                        continue;
                    }
                    if (typeof obj.createMaskColor === 'function' && typeof obj.setAlpha === 'function') continue; // WhoIsHereGlow2
                    npcDrawOut.push(obj);
                }
                return npcDrawOut;
            };
            E.npcs._mbHooked = true;
        }

        // 7e. LagMeter (60x32 canvas odswiezany co klatke nawet gdy okno zamkniete)
        if (E.canvasElementsManager && typeof E.canvasElementsManager.getById === 'function') {
            const lm = E.canvasElementsManager.getById('LAG_METER_LIGHT_MODE');
            if (lm && !lm._mbHooked && typeof lm.draw === 'function') {
                const origDraw = lm.draw;
                let lastLmTs = 0;
                lm.draw = function () {
                    const now = performance.now();
                    if (now - lastLmTs < 1000) return;
                    const cvs = lm.getCanvas && lm.getCanvas();
                    if (cvs && cvs.offsetParent === null) return; // okno pingu zamkniete -> nie rysuj!
                    lastLmTs = now;
                    return origDraw.apply(this, arguments);
                };
                lm._mbHooked = true;
            }
        }

        // 7f. Throttling minimapy (zostawia rzabboardowe hooki nienaruszone, tylko ogranicza do ~3.3 FPS)
        const mm = E.miniMapController && E.miniMapController.handHeldMiniMapController;
        if (mm && typeof mm.updateAndDraw === 'function' && !mm._mbThrottled) {
            if (mm._rzabSyncHooked || initChecks >= 6) {
                const origUpdateAndDraw = mm.updateAndDraw;
                let lastDrawTs = 0;
                let accDt = 0;
                mm.updateAndDraw = function (dt) {
                    const now = performance.now();
                    accDt += (typeof dt === 'number' ? dt : 0);
                    if (now - lastDrawTs < CFG.minimapIntervalMs) {
                        return;
                    }
                    const passDt = accDt;
                    accDt = 0;
                    lastDrawTs = now;
                    return origUpdateAndDraw.call(this, passDt);
                };
                mm._mbThrottled = true;
            }
        }

        // 7g. Opcjonalne zamrozenie animacji GIF
        if (CFG.staticGifs) {
            applyStaticGifsIfNeeded();
        }

        return !!(E.warShadow?._mbHooked && E.others?._mbHooked && E.npcs?._mbHooked && mm?._mbThrottled);
    }

    let initChecks = 0;
    const initTimer = setInterval(() => {
        initChecks++;
        applyJqueryFxSetting();
        const done = applyEngineOptimizations();
        if (done && initChecks >= 10) {
            clearInterval(initTimer);
        } else if (initChecks >= 40) {
            clearInterval(initTimer);
        }
    }, 500);

    // =========================================================================
    // 8. Minimalny licznik FPS + Szybkie menu pod palec na telefon
    // =========================================================================
    let badge = null;
    let panel = null;

    function applyDprLive(newDpr) {
        CFG.dpr = newDpr;
        saveCfg();
        const E = window.Engine;
        if (E && typeof E.onResize === 'function') {
            try { E.onResize(); } catch (_) {}
        }
    }

    function buildMenuPanel() {
        if (panel) return panel;
        panel = document.createElement('div');
        panel.id = 'margo-boost-panel';
        panel.style.cssText = [
            'all:initial',
            'position:fixed !important',
            'top:34px !important',
            'left:6px !important',
            'z-index:2147483647 !important',
            'display:none !important',
            'flex-direction:column !important',
            'gap:6px !important',
            'width:225px !important',
            'padding:8px !important',
            'background:rgba(15,23,42,0.95) !important',
            'border:1px solid #334155 !important',
            'border-radius:10px !important',
            'color:#f1f5f9 !important',
            'font-family:sans-serif !important',
            'font-size:12px !important',
            'pointer-events:auto !important',
            'touch-action:manipulation !important'
        ].join(';');

        const mkRow = (labelText) => {
            const row = document.createElement('div');
            row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';
            const lbl = document.createElement('span');
            lbl.textContent = labelText;
            lbl.style.cssText = 'color:#cbd5e1;font-size:11px;font-weight:600;';
            row.appendChild(lbl);
            panel.appendChild(row);
            return row;
        };

        const mkBtn = (txt, onClick) => {
            const b = document.createElement('div');
            b.setAttribute('role', 'button');
            b.textContent = txt;
            b.style.cssText = 'padding:4px 8px;border-radius:6px;font-size:11px;font-weight:700;cursor:pointer;border:1px solid #475569;text-align:center;user-select:none;';
            b.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                onClick();
            });
            return b;
        };

        // FPS Cap
        const rFps = mkRow('Limit FPS:');
        const grpFps = document.createElement('div');
        grpFps.style.cssText = 'display:flex;gap:4px;';
        const fpsOpts = [[30, '30'], [40, '40'], [0, 'Max']];
        const fpsBtns = {};
        for (const [val, lbl] of fpsOpts) {
            const b = mkBtn(lbl, () => {
                CFG.fpsCap = val;
                saveCfg();
                refreshMenuState();
            });
            fpsBtns[val] = b;
            grpFps.appendChild(b);
        }
        rFps.appendChild(grpFps);

        // DPR
        const rDpr = mkRow('Skala (DPR):');
        const grpDpr = document.createElement('div');
        grpDpr.style.cssText = 'display:flex;gap:4px;';
        const dprBtns = {};
        for (const [val, lbl] of [[1.0, '1.0x'], [0.75, '0.75x']]) {
            const b = mkBtn(lbl, () => {
                applyDprLive(val);
                refreshMenuState();
            });
            dprBtns[val] = b;
            grpDpr.appendChild(b);
        }
        rDpr.appendChild(grpDpr);

        // Nicki graczy
        const rNicks = mkRow('Nicki graczy:');
        const btnNicks = mkBtn('', () => {
            const order = ['auto', 'off', 'on'];
            CFG.nicksMode = order[(order.indexOf(CFG.nicksMode) + 1) % order.length];
            saveCfg();
            refreshMenuState();
        });
        rNicks.appendChild(btnNicks);

        // Ukryj tlum (innych graczy)
        const rPlayers = mkRow('Ukryj graczy:');
        const btnPlayers = mkBtn('', () => {
            CFG.hidePlayers = !CFG.hidePlayers;
            saveCfg();
            refreshMenuState();
        });
        rPlayers.appendChild(btnPlayers);

        // Pety + Glow + Blur
        const rGlow = mkRow('Ukryj pety/blur:');
        const btnGlow = mkBtn('', () => {
            CFG.hideGlowAndPets = !CFG.hideGlowAndPets;
            saveCfg();
            refreshMenuState();
        });
        rGlow.appendChild(btnGlow);

        // Pogoda/Noc/Mgla
        const rEnv = mkRow('Bez mgly/pogody:');
        const btnEnv = mkBtn('', () => {
            CFG.disableEnvEffects = !CFG.disableEnvEffects;
            saveCfg();
            refreshMenuState();
        });
        rEnv.appendChild(btnEnv);

        // Statyczne GIFy
        const rGif = mkRow('Zamroz GIFy:');
        const btnGif = mkBtn('', () => {
            CFG.staticGifs = !CFG.staticGifs;
            saveCfg();
            applyStaticGifsIfNeeded();
            refreshMenuState();
        });
        rGif.appendChild(btnGif);

        // Cienie / animacje UI
        const rUi = mkRow('Lekkie UI/cienie:');
        const btnUi = mkBtn('', () => {
            CFG.noShadowsAndAnim = !CFG.noShadowsAndAnim;
            saveCfg();
            syncBoostCss();
            applyJqueryFxSetting();
            refreshMenuState();
        });
        rUi.appendChild(btnUi);

        function paintToggle(btn, active, activeTxt, offTxt) {
            btn.textContent = active ? (activeTxt || 'WL') : (offTxt || 'WYL');
            btn.style.background = active ? '#15803d' : '#1e293b';
            btn.style.borderColor = active ? '#22c55e' : '#475569';
            btn.style.color = active ? '#ffffff' : '#94a3b8';
        }

        function refreshMenuState() {
            for (const [val] of fpsOpts) {
                const act = Number(CFG.fpsCap) === val;
                fpsBtns[val].style.background = act ? '#0369a1' : '#1e293b';
                fpsBtns[val].style.borderColor = act ? '#38bdf8' : '#475569';
                fpsBtns[val].style.color = act ? '#ffffff' : '#94a3b8';
            }
            for (const val of [1.0, 0.75]) {
                const act = Math.abs(Number(CFG.dpr) - val) < 0.05;
                dprBtns[val].style.background = act ? '#0369a1' : '#1e293b';
                dprBtns[val].style.borderColor = act ? '#38bdf8' : '#475569';
                dprBtns[val].style.color = act ? '#ffffff' : '#94a3b8';
            }
            const nickMap = { auto: 'Auto (>12)', off: 'Ukryte', on: 'Widoczne' };
            paintToggle(btnNicks, CFG.nicksMode !== 'on', nickMap[CFG.nicksMode] || 'Auto', 'Widoczne');
            paintToggle(btnPlayers, CFG.hidePlayers, 'UKRYCI', 'Widoczni');
            paintToggle(btnGlow, CFG.hideGlowAndPets);
            paintToggle(btnEnv, CFG.disableEnvEffects);
            paintToggle(btnGif, CFG.staticGifs);
            paintToggle(btnUi, CFG.noShadowsAndAnim);
        }

        refreshMenuState();
        return panel;
    }

    function mountUI() {
        const root = document.body || document.documentElement;
        if (!root) return;
        if (!document.getElementById('margo-boost-fps')) {
            badge = document.createElement('div');
            badge.id = 'margo-boost-fps';
            badge.setAttribute('role', 'button');
            badge.textContent = '⚡ -- FPS';
            badge.style.cssText = [
                'all:initial',
                'position:fixed !important',
                'top:6px !important',
                'left:6px !important',
                'z-index:2147483647 !important',
                'background:rgba(15,23,42,0.82) !important',
                'color:#22c55e !important',
                'border:1px solid #334155 !important',
                'font-family:sans-serif !important',
                'font-size:11px !important',
                'font-weight:700 !important',
                'padding:3px 8px !important',
                'border-radius:12px !important',
                'cursor:pointer !important',
                'user-select:none !important',
                'touch-action:manipulation !important'
            ].join(';');
            badge.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const p = buildMenuPanel();
                if (!p.isConnected) (document.body || document.documentElement).appendChild(p);
                const isOpen = p.style.getPropertyValue('display') === 'flex';
                p.style.setProperty('display', isOpen ? 'none' : 'flex', 'important');
            });
            root.appendChild(badge);
        }
    }

    if (CFG.showFpsBadge) {
        let vsyncFrames = 0;
        let lastFpsTs = performance.now();

        function fpsTick(now) {
            vsyncFrames++;
            const diff = now - lastFpsTs;
            if (diff >= 1000) {
                // Pokazuj realne FPS petli gry jesli juz ruszyla, w przeciwnym razie FPS przegladarki
                const counted = gameFramesCount > 0 ? gameFramesCount : vsyncFrames;
                const fps = Math.round((counted * 1000) / diff);
                gameFramesCount = 0;
                vsyncFrames = 0;
                lastFpsTs = now;
                if (!badge || !badge.isConnected) mountUI();
                if (badge) {
                    badge.textContent = `⚡ ${fps} FPS`;
                    const col = fps >= 27 ? '#22c55e' : (fps >= 18 ? '#eab308' : '#ef4444');
                    badge.style.setProperty('color', col, 'important');
                }
            }
            origRAF(fpsTick);
        }
        origRAF(fpsTick);
    }
})();
