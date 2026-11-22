// ==UserScript==
// @name         Margonem Mobile FPS Boost (Firefox Android)
// @namespace    http://tampermonkey.net/
// @version      1.0.0
// @description  Optymalizacja FPS dla Margonem NI na Firefox Android: DPR 1.0 (6.25x mniej pikseli dla GPU/fTexSubImage2D), willReadFrequently dla GIF/ikon, throttling minimapy, odchudzenie CSS.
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

    // =========================================================================
    // KONFIGURACJA (mozesz latwo zmienic)
    // =========================================================================
    const CFG = {
        targetDpr: 1.0,            // Zamiast 2.5 -> 6.25x mniej pikseli na GAME_CANVAS (1.0 = ostro pixel-art, 1.25 = ciut wyzsza)
        minimapIntervalMs: 200,    // Odswiezanie minimapy co 200ms (5 FPS) zamiast co klatke
        showFpsBadge: true,        // Maly licznik FPS w lewym gornym rogu (zero narzutu, 1x na sekunde)
        disableHeavyCss: true      // Wylacza kosztowne filter: drop-shadow i cienie UI w mobilnym Gecko
    };

    // =========================================================================
    // 1. OBNIZENIE devicePixelRatio (najwiekszy zysk - odtyka CanvasRenderer/GPU)
    // =========================================================================
    try {
        const realDpr = window.devicePixelRatio || 1;
        if (realDpr > CFG.targetDpr) {
            Object.defineProperty(window, 'devicePixelRatio', {
                configurable: true,
                get: () => CFG.targetDpr
            });
        }
    } catch (_) {}

    // =========================================================================
    // 2. willReadFrequently: true dla malych/roboczych canvasow (GIF, ikony)
    //    Eliminuje kosztowne transfery GPU <-> CPU (fTexSubImage2D / getImageData)
    // =========================================================================
    try {
        const origGetContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, attrs) {
            if (type === '2d') {
                const isMainGame = this.id === 'GAME_CANVAS';
                if (!isMainGame) {
                    const nextAttrs = Object.assign({}, attrs || {}, { willReadFrequently: true });
                    return origGetContext.call(this, type, nextAttrs);
                }
            }
            return origGetContext.call(this, type, attrs);
        };
    } catch (_) {}

    // =========================================================================
    // 3. Odchudzenie CSS pod mobilnego Firefoksa (odciaza Paint / ViewManagerFlush)
    // =========================================================================
    if (CFG.disableHeavyCss) {
        const injectCss = () => {
            if (document.getElementById('margo-mobile-boost-css')) return;
            const style = document.createElement('style');
            style.id = 'margo-mobile-boost-css';
            style.textContent = `
                /* Ostre skalowanie pixel-artu przy DPR 1.0 */
                #GAME_CANVAS, canvas.handheld-mini-map-canvas {
                    image-rendering: pixelated !important;
                }
                /* Usuniecie drogich filtrow drop-shadow na dziesiatkach ikon UI */
                .ie-icon, .ie-icon-close, .ie-icon-menu, .clear-cross {
                    filter: none !important;
                }
                /* Odchudzenie ciezkich cieni i zbednych przejsc na mobile */
                .game-window-positioner *, .interface-layer * {
                    text-shadow: none !important;
                }
            `;
            (document.head || document.documentElement).appendChild(style);
        };
        injectCss();
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', injectCss, { once: true });
        }
    }

    // =========================================================================
    // 4. Throttling minimapy (zdejmuje ~9% CPU + duzo wywolan fTexSubImage2D)
    // =========================================================================
    function hookMinimap() {
        const E = window.Engine;
        const mm = E && E.miniMapController && E.miniMapController.handHeldMiniMapController;
        if (!mm || typeof mm.updateAndDraw !== 'function') return false;
        if (mm._margoBoostThrottled) return true;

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
        mm._margoBoostThrottled = true;
        return true;
    }

    // Podpinamy po zaladowaniu Engine i po ewentualnych hookach innych dodatkow
    let mmChecks = 0;
    const mmTimer = setInterval(() => {
        mmChecks++;
        if (mmChecks >= 4) { // daj 4s innym dodatkom na podpiecie sie przed naszym throttlem
            if (hookMinimap() && mmChecks >= 8) {
                clearInterval(mmTimer);
            }
        }
        if (mmChecks > 30) clearInterval(mmTimer);
    }, 1000);

    // =========================================================================
    // 5. Minimalny licznik FPS (1 aktualizacja na sekunde, zerowy narzut)
    // =========================================================================
    if (CFG.showFpsBadge) {
        let badge = null;
        let frames = 0;
        let lastTs = performance.now();

        function mountBadge() {
            const root = document.body || document.documentElement;
            if (!root || document.getElementById('margo-boost-fps')) return;
            badge = document.createElement('div');
            badge.id = 'margo-boost-fps';
            badge.textContent = '⚡ -- FPS';
            badge.style.cssText = [
                'all:initial',
                'position:fixed !important',
                'top:6px !important',
                'left:6px !important',
                'z-index:2147483647 !important',
                'background:rgba(15,23,42,0.75) !important',
                'color:#22c55e !important',
                'font-family:sans-serif !important',
                'font-size:11px !important',
                'font-weight:700 !important',
                'padding:2px 7px !important',
                'border-radius:10px !important',
                'pointer-events:none !important'
            ].join(';');
            root.appendChild(badge);
        }

        function tick(now) {
            frames++;
            const diff = now - lastTs;
            if (diff >= 1000) {
                const fps = Math.round((frames * 1000) / diff);
                frames = 0;
                lastTs = now;
                if (!badge) mountBadge();
                if (badge) {
                    badge.textContent = `⚡ ${fps} FPS`;
                    const col = fps >= 45 ? '#22c55e' : (fps >= 25 ? '#eab308' : '#ef4444');
                    badge.style.setProperty('color', col, 'important');
                }
            }
            requestAnimationFrame(tick);
        }

        requestAnimationFrame(tick);
    }
})();
