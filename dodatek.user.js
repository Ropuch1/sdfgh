// ==UserScript==
// @name         Margonem Mobile FPS Boost (Firefox Android)
// @namespace    http://tampermonkey.net/
// @version      2.1.0
// @description  Kompleksowy booster FPS dla Margonem NI na Firefox Android (pod zolte mapy): limit FPS (30/40/Max), DPR 1.0/0.75, brak Reflow z LagMeter, blokada CharacterBlur u zrodla (npcGroupColoring), tryby DataDrawer (Brak/Tylko NPC/Auto/Wszystkie), cache ctx.font i document.title, brak shadowBlur i animacji UI.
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
    const EMPTY_ARR = [];

    const DEFAULT_CFG = {
        fpsCap: 30,               // 30 | 40 | 0 (0 = bez limitu)
        dpr: 1.0,                 // 1.0 | 0.75
        nicksMode: 'players_off', // 'all_off' (Brak - max FPS) | 'players_off' (Tylko NPC) | 'auto' (>5 graczy ukrywa) | 'on' (Wszystkie)
        autoNicksThreshold: 5,
        hidePlayers: false,       // true = ukrywa innych graczy (tryb tlum)
        hideGlowAndPets: true,    // wylacza CharacterBlur u zrodla, WhoIsHereGlow2 i pety innych graczy
        disableEnvEffects: true,  // wylacza WarShadow, pogode, noc, efekty ekranowe i ColorInterfaceNotification
        staticGifs: false,        // true = zamraza animacje GIF (klatki chodzenia dalej dzialaja)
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
                    // Migracja ze starszej opcji 'off' z v2.0.0
                    if (cfg.nicksMode === 'off') cfg.nicksMode = 'players_off';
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
    // 2. Cache document.title (ogranicza zbedne IPC DOMTitleChanged na Androidzie)
    // =========================================================================
    try {
        const docProto = Document && Document.prototype;
        const titleDesc = docProto && Object.getOwnPropertyDescriptor(docProto, 'title');
        if (titleDesc && titleDesc.set && titleDesc.get) {
            let lastTitle = null;
            Object.defineProperty(document, 'title', {
                configurable: true,
                get: () => titleDesc.get.call(document),
                set: (val) => {
                    const s = String(val);
                    if (lastTitle === s) return;
                    lastTitle = s;
                    titleDesc.set.call(document, s);
                }
            });
        }
    } catch (_) {}

    // =========================================================================
    // 3. Poprawione willReadFrequently dla roboczych offscreen canvasow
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
    // 4. Cache ctx.font (eliminuje GetComputedStyle w Firefox) + blokada shadowBlur
    // =========================================================================
    try {
        const ctxProto = CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
        if (ctxProto) {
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
    // 5. CSS Boost (odciaza Paint / ViewManagerFlush / Reflow / touch-action)
    // =========================================================================
    function syncBoostCss() {
        const existing = document.getElementById('margo-mobile-boost-css');
        const pixelOnly = document.getElementById('margo-mobile-pixel-css');
        if (!CFG.noShadowsAndAnim) {
            if (existing) existing.remove();
            if (!pixelOnly) {
                const pStyle = document.createElement('style');
                pStyle.id = 'margo-mobile-pixel-css';
                pStyle.textContent = '#GAME_CANVAS { image-rendering: pixelated !important; touch-action: none !important; } canvas.handheld-mini-map-canvas { image-rendering: pixelated !important; touch-action: manipulation !important; }';
                (document.head || document.documentElement).appendChild(pStyle);
            }
            return;
        }
        if (pixelOnly) pixelOnly.remove();
        if (existing) return;
        const style = document.createElement('style');
        style.id = 'margo-mobile-boost-css';
        style.textContent = `
            #GAME_CANVAS {
                image-rendering: pixelated !important;
                touch-action: none !important;
            }
            canvas.handheld-mini-map-canvas {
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
            .gained-exp-indicator, .gained-exp-indicator-light-mode, .lag-meter-content {
                contain: layout style paint !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    syncBoostCss();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncBoostCss, { once: true });
    }

    // =========================================================================
    // 6. Plynny Limit FPS dla glownej petli gry (odtyka CanvasRenderer i dotyk)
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
    // 7. Wylaczenie jQuery.fx (koniec z mieleniem DOM przy expie/tooltipach)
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
    // 8. Hooki na Engine (zolte mapy)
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

        // 8a. WarShadow (-18% CPU)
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

        // 8b. Pogoda, Noc, Efekty ekranowe, Paski powiadomien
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

        // 8c. Blokada CharacterBlur u zrodla (Engine.npcGroupColoring.isTurnOn) -> zero alokacji 8x canvasow przy pojawieniu sie NPC!
        if (E.npcGroupColoring && typeof E.npcGroupColoring.isTurnOn === 'function' && !E.npcGroupColoring._mbHooked) {
            const origIsTurnOn = E.npcGroupColoring.isTurnOn;
            E.npcGroupColoring.isTurnOn = function () {
                if (CFG.hideGlowAndPets) return false;
                return origIsTurnOn.apply(this, arguments);
            };
            E.npcGroupColoring._mbHooked = true;
        }

        // 8d. OthersManager: filtruje DataDrawer, Pety, WhoIsHereGlow2 i opcjonalnie graczy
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

                if (CFG.nicksMode === 'all_off' || CFG.nicksMode === 'players_off') {
                    hideNicks = true;
                } else if (CFG.nicksMode === 'auto') {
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
                        if (typeof obj.createMaskColor === 'function' && typeof obj.setAlpha === 'function') continue;
                    }
                    otherDrawOut.push(obj);
                }
                return otherDrawOut;
            };
            E.others._mbHooked = true;
        }

        // 8e. NpcsManager: filtruje CharacterBlur, WhoIsHereGlow2 i opcjonalnie DataDrawer NPCow ('all_off')
        if (E.npcs && typeof E.npcs.getDrawableList === 'function' && !E.npcs._mbHooked) {
            const origGetNpcs = E.npcs.getDrawableList;
            E.npcs.getDrawableList = function () {
                const list = origGetNpcs.apply(this, arguments);
                const hideNicksNpc = (CFG.nicksMode === 'all_off');
                if (!CFG.hideGlowAndPets && !hideNicksNpc) return list;

                npcDrawOut.length = 0;
                for (let i = 0; i < list.length; i++) {
                    const obj = list[i];
                    if (!obj) continue;
                    if (hideNicksNpc && typeof obj.clearDataToDraw === 'function') continue;
                    if (CFG.hideGlowAndPets) {
                        if (typeof obj.resetDirCanvas === 'function') continue;
                        if (typeof obj.createMaskColor === 'function' && typeof obj.setAlpha === 'function') continue;
                    }
                    npcDrawOut.push(obj);
                }
                return npcDrawOut;
            };
            E.npcs._mbHooked = true;
        }

        // 8f. LagMeter: throttling do 3s BEZ sprawdzania offsetParent (zero wymuszonego Reflow!)
        if (E.canvasElementsManager && typeof E.canvasElementsManager.getById === 'function') {
            const lm = E.canvasElementsManager.getById('LAG_METER_LIGHT_MODE');
            if (lm && !lm._mbHooked && typeof lm.draw === 'function') {
                const origDraw = lm.draw;
                let lastLmTs = 0;
                lm.draw = function () {
                    const now = performance.now();
                    if (now - lastLmTs < 3000) return;
                    lastLmTs = now;
                    return origDraw.apply(this, arguments);
                };
                lm._mbHooked = true;
            }
        }

        // 8g. Throttling minimapy (zachowuje hooki rzabboarda, ogranicza do ~3.3 FPS)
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

        if (CFG.staticGifs) {
            applyStaticGifsIfNeeded();
        }

        return !!(E.warShadow?._mbHooked && E.npcGroupColoring?._mbHooked && E.others?._mbHooked && E.npcs?._mbHooked && mm?._mbThrottled);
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
    // 9. Minimalny licznik FPS + Szybkie menu pod palec na telefon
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
            'width:230px !important',
            'padding:8px !important',
            'background:rgba(15,23,42,0.95) !important',
            'border:1px solid #334155 !important',
            'border-radius:10px !important',
            'color:#f1f5f9 !important',
            'font-family:sans-serif !important',
            'font-size:12px !important',
            'pointer-events:auto !important',
            'touch-action:manipulation !important',
            'contain:layout style !important'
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

        const rNicks = mkRow('Nicki (DataDrawer):');
        const btnNicks = mkBtn('', () => {
            const order = ['players_off', 'all_off', 'auto', 'on'];
            const idx = order.indexOf(CFG.nicksMode);
            CFG.nicksMode = order[(idx + 1) % order.length];
            saveCfg();
            refreshMenuState();
        });
        rNicks.appendChild(btnNicks);

        const rPlayers = mkRow('Ukryj graczy:');
        const btnPlayers = mkBtn('', () => {
            CFG.hidePlayers = !CFG.hidePlayers;
            saveCfg();
            refreshMenuState();
        });
        rPlayers.appendChild(btnPlayers);

        const rGlow = mkRow('Ukryj pety/blur:');
        const btnGlow = mkBtn('', () => {
            CFG.hideGlowAndPets = !CFG.hideGlowAndPets;
            saveCfg();
            refreshMenuState();
        });
        rGlow.appendChild(btnGlow);

        const rEnv = mkRow('Bez mgly/pogody:');
        const btnEnv = mkBtn('', () => {
            CFG.disableEnvEffects = !CFG.disableEnvEffects;
            saveCfg();
            refreshMenuState();
        });
        rEnv.appendChild(btnEnv);

        const rGif = mkRow('Zamroz GIFy:');
        const btnGif = mkBtn('', () => {
            CFG.staticGifs = !CFG.staticGifs;
            saveCfg();
            applyStaticGifsIfNeeded();
            refreshMenuState();
        });
        rGif.appendChild(btnGif);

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
            const nickMap = {
                all_off: 'Brak (FPS++)',
                players_off: 'Tylko NPC',
                auto: 'Auto (>5)',
                on: 'Wszystkie'
            };
            paintToggle(btnNicks, CFG.nicksMode !== 'on', nickMap[CFG.nicksMode] || 'Tylko NPC', 'Wszystkie');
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
                'touch-action:manipulation !important',
                'contain:layout style paint !important'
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
