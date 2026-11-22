// ==UserScript==
// @name         Margonem Mobile Performance Profiler (Firefox Android)
// @namespace    http://tampermonkey.net/
// @version      1.0.1
// @description  Lekki profiler wydajnosci dla Firefox Android + Tampermonkey. Auto-start, 1 klik eksportu do .json.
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

    if (window.__MARGO_PROFILER_ACTIVE__) return;
    window.__MARGO_PROFILER_ACTIVE__ = true;

    const initErrors = [];

    // =========================================================================
    // 1. Pomocnicze: czysty stack trace (wywolywany RAZ na funkcje/rejestracje)
    // =========================================================================
    const fnIdCache = new WeakMap();

    function cleanStack(rawStack, skipLines) {
        if (!rawStack) return 'unknown';
        const lines = String(rawStack).split('\n');
        const out = [];
        for (let i = skipLines; i < lines.length && out.length < 3; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            if (line.includes('margo_mobile_profiler') || line.includes('__MARGO_PROFILER')) continue;
            out.push(line.replace(/https?:\/\/[^/]+/g, '').slice(0, 140));
        }
        return out.join(' <- ') || 'unknown';
    }

    function captureOrigin(fn, labelPrefix) {
        if (typeof fn === 'function' && fnIdCache.has(fn)) {
            return fnIdCache.get(fn);
        }
        let name = '';
        if (typeof fn === 'function' && fn.name) {
            name = fn.name;
        } else if (typeof fn === 'string') {
            name = 'eval:' + fn.slice(0, 40);
        }
        let stack = '';
        try {
            stack = cleanStack(new Error().stack, 3);
        } catch (_) {
            stack = 'no-stack';
        }
        const id = `${labelPrefix}${name ? name + ' @ ' : ''}${stack}`;
        if (typeof fn === 'function') {
            fnIdCache.set(fn, id);
        }
        return id;
    }

    function getOrCreateStat(map, key, extra) {
        let s = map.get(key);
        if (!s) {
            s = Object.assign({
                key,
                calls: 0,
                totalMs: 0,
                maxMs: 0,
                over8ms: 0,
                over16ms: 0,
                over50ms: 0
            }, extra || {});
            map.set(key, s);
        }
        return s;
    }

    function recordDuration(stat, dt) {
        stat.calls++;
        stat.totalMs += dt;
        if (dt > stat.maxMs) stat.maxMs = dt;
        if (dt >= 8) stat.over8ms++;
        if (dt >= 16) stat.over16ms++;
        if (dt >= 50) stat.over50ms++;
    }

    // =========================================================================
    // 2. Stan profilera
    // =========================================================================
    function createFreshState() {
        return {
            startedAt: performance.now(),
            startedIso: new Date().toISOString(),
            frames: {
                total: 0,
                buckets: {
                    under17: 0,
                    ms17_33: 0,
                    ms33_50: 0,
                    ms50_100: 0,
                    ms100_250: 0,
                    over250: 0
                },
                maxFrameMs: 0,
                worstSpikes: []
            },
            timeline: [],
            rafStats: new Map(),
            intervalStats: new Map(),
            timeoutStats: new Map(),
            activeIntervals: new Map(),
            mutationStats: new Map(),
            networkStats: new Map(),
            jsonParseSlow: {
                calls: 0,
                totalMs: 0,
                maxMs: 0,
                samples: []
            },
            longTasks: [],
            canvas: {
                drawImage: 0,
                fillText: 0,
                strokeText: 0,
                fillRect: 0,
                strokeRect: 0,
                clearRect: 0,
                arc: 0,
                fill: 0,
                stroke: 0,
                save: 0,
                restore: 0,
                getImageData: 0,
                getImageDataMs: 0,
                putImageData: 0,
                putImageDataMs: 0,
                shadowBlurSets: 0,
                filterSets: 0
            },
            curSec: {
                frames: 0,
                frameSumMs: 0,
                maxFrameMs: 0,
                jank33: 0,
                jank50: 0,
                rafMs: 0,
                timerMs: 0,
                mutMs: 0,
                mutCount: 0,
                canvasOps: 0,
                netReqs: 0
            }
        };
    }

    let state = createFreshState();

    const origRAF = window.requestAnimationFrame.bind(window);
    const origSetInterval = window.setInterval.bind(window);
    const origClearInterval = window.clearInterval.bind(window);
    const origSetTimeout = window.setTimeout.bind(window);

    // =========================================================================
    // 3. Patch: requestAnimationFrame
    // =========================================================================
    try {
        window.requestAnimationFrame = function patchedRAF(cb) {
            if (typeof cb !== 'function') return origRAF(cb);
            const origin = captureOrigin(cb, 'rAF:');
            const wrapped = function (ts) {
                const t0 = performance.now();
                try {
                    return cb.call(this, ts);
                } finally {
                    const dt = performance.now() - t0;
                    const st = getOrCreateStat(state.rafStats, origin);
                    recordDuration(st, dt);
                    state.curSec.rafMs += dt;
                }
            };
            return origRAF(wrapped);
        };
    } catch (e) {
        initErrors.push('rAF:' + e);
    }

    // Wlasna petla mierzaca rzeczywiste FPS i jank
    let lastFrameTs = performance.now();
    let lastSecTs = lastFrameTs;
    let lastDisplayedFps = 0;

    function frameMonitor(now) {
        const dt = now - lastFrameTs;
        lastFrameTs = now;

        const f = state.frames;
        f.total++;
        if (dt > f.maxFrameMs) f.maxFrameMs = dt;

        if (dt < 17) f.buckets.under17++;
        else if (dt < 33.5) f.buckets.ms17_33++;
        else if (dt < 50) f.buckets.ms33_50++;
        else if (dt < 100) f.buckets.ms50_100++;
        else if (dt < 250) f.buckets.ms100_250++;
        else f.buckets.over250++;

        state.curSec.frames++;
        state.curSec.frameSumMs += dt;
        if (dt > state.curSec.maxFrameMs) state.curSec.maxFrameMs = dt;
        if (dt >= 33.5) state.curSec.jank33++;
        if (dt >= 50) state.curSec.jank50++;

        if (dt >= 60) {
            const spike = {
                tSec: +((now - state.startedAt) / 1000).toFixed(2),
                frameMs: +dt.toFixed(1),
                rafMsThisSec: +state.curSec.rafMs.toFixed(1),
                timerMsThisSec: +state.curSec.timerMs.toFixed(1),
                mutMsThisSec: +state.curSec.mutMs.toFixed(1)
            };
            if (f.worstSpikes.length < 40) {
                f.worstSpikes.push(spike);
            } else {
                let minIdx = 0;
                for (let i = 1; i < f.worstSpikes.length; i++) {
                    if (f.worstSpikes[i].frameMs < f.worstSpikes[minIdx].frameMs) minIdx = i;
                }
                if (spike.frameMs > f.worstSpikes[minIdx].frameMs) {
                    f.worstSpikes[minIdx] = spike;
                }
            }
        }

        if (now - lastSecTs >= 1000) {
            const elapsedSec = (now - lastSecTs) / 1000;
            const cs = state.curSec;
            const fps = Math.round(cs.frames / elapsedSec);
            lastDisplayedFps = fps;

            state.timeline.push({
                t: Math.round((now - state.startedAt) / 1000),
                fps,
                avgMs: cs.frames ? +(cs.frameSumMs / cs.frames).toFixed(1) : 0,
                maxMs: +cs.maxFrameMs.toFixed(1),
                j33: cs.jank33,
                j50: cs.jank50,
                rafMs: +cs.rafMs.toFixed(1),
                tmrMs: +cs.timerMs.toFixed(1),
                mutMs: +cs.mutMs.toFixed(1),
                mutN: cs.mutCount,
                cvs: cs.canvasOps,
                net: cs.netReqs
            });

            if (state.timeline.length > 600) {
                state.timeline.shift();
            }

            state.curSec = {
                frames: 0, frameSumMs: 0, maxFrameMs: 0,
                jank33: 0, jank50: 0, rafMs: 0, timerMs: 0,
                mutMs: 0, mutCount: 0, canvasOps: 0, netReqs: 0
            };
            lastSecTs = now;
            updateBadge(fps, Math.round((now - state.startedAt) / 1000));
        }

        origRAF(frameMonitor);
    }
    origRAF(frameMonitor);

    // =========================================================================
    // 4. Patch: setInterval / clearInterval / setTimeout
    // =========================================================================
    try {
        window.setInterval = function patchedSetInterval(fn, delay, ...args) {
            const origin = captureOrigin(fn, `int(${delay || 0}ms):`);
            const wrapped = function () {
                const t0 = performance.now();
                try {
                    if (typeof fn === 'function') return fn.apply(this, args);
                    return (0, eval)(fn);
                } finally {
                    const dt = performance.now() - t0;
                    const st = getOrCreateStat(state.intervalStats, origin, { delayMs: delay || 0 });
                    recordDuration(st, dt);
                    state.curSec.timerMs += dt;
                }
            };
            const id = origSetInterval(wrapped, delay);
            state.activeIntervals.set(id, {
                origin,
                delayMs: delay || 0,
                createdAtSec: +((performance.now() - state.startedAt) / 1000).toFixed(1)
            });
            return id;
        };

        window.clearInterval = function patchedClearInterval(id) {
            state.activeIntervals.delete(id);
            return origClearInterval(id);
        };

        window.setTimeout = function patchedSetTimeout(fn, delay, ...args) {
            const origin = captureOrigin(fn, `to(${delay || 0}ms):`);
            const wrapped = function () {
                const t0 = performance.now();
                try {
                    if (typeof fn === 'function') return fn.apply(this, args);
                    return (0, eval)(fn);
                } finally {
                    const dt = performance.now() - t0;
                    const st = getOrCreateStat(state.timeoutStats, origin, { delayMs: delay || 0 });
                    recordDuration(st, dt);
                    state.curSec.timerMs += dt;
                }
            };
            return origSetTimeout(wrapped, delay);
        };
    } catch (e) {
        initErrors.push('timers:' + e);
    }

    // =========================================================================
    // 5. Patch: MutationObserver
    // =========================================================================
    try {
        const OrigMutationObserver = window.MutationObserver;
        if (OrigMutationObserver) {
            window.MutationObserver = function PatchedMutationObserver(callback) {
                const origin = captureOrigin(callback, 'MO:');
                const wrappedCb = function (mutations, observer) {
                    const t0 = performance.now();
                    try {
                        return callback.call(this, mutations, observer);
                    } finally {
                        const dt = performance.now() - t0;
                        const st = getOrCreateStat(state.mutationStats, origin, { totalMutations: 0, targets: [] });
                        recordDuration(st, dt);
                        st.totalMutations += mutations.length;
                        state.curSec.mutMs += dt;
                        state.curSec.mutCount += mutations.length;
                    }
                };
                const obs = new OrigMutationObserver(wrappedCb);
                const origObserve = obs.observe.bind(obs);
                obs.observe = function (target, options) {
                    const st = getOrCreateStat(state.mutationStats, origin, { totalMutations: 0, targets: [] });
                    const desc = (target && target.tagName ? target.tagName + (target.id ? '#' + target.id : '') : String(target)) +
                        ' ' + JSON.stringify(options || {});
                    if (st.targets.length < 5 && !st.targets.includes(desc)) {
                        st.targets.push(desc);
                    }
                    return origObserve(target, options);
                };
                return obs;
            };
            window.MutationObserver.prototype = OrigMutationObserver.prototype;
        }
    } catch (e) {
        initErrors.push('MO:' + e);
    }

    // =========================================================================
    // 6. Patch: CanvasRenderingContext2D
    // =========================================================================
    try {
        const proto = CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
        if (proto) {
            const countedMethods = [
                'drawImage', 'fillText', 'strokeText', 'fillRect', 'strokeRect',
                'clearRect', 'arc', 'fill', 'stroke', 'save', 'restore'
            ];
            for (const m of countedMethods) {
                const orig = proto[m];
                if (typeof orig !== 'function') continue;
                proto[m] = function () {
                    state.canvas[m]++;
                    state.curSec.canvasOps++;
                    return orig.apply(this, arguments);
                };
            }

            for (const m of ['getImageData', 'putImageData']) {
                const orig = proto[m];
                if (typeof orig !== 'function') continue;
                proto[m] = function () {
                    const t0 = performance.now();
                    try {
                        return orig.apply(this, arguments);
                    } finally {
                        state.canvas[m]++;
                        state.canvas[m + 'Ms'] += (performance.now() - t0);
                        state.curSec.canvasOps++;
                    }
                };
            }

            const shadowDesc = Object.getOwnPropertyDescriptor(proto, 'shadowBlur');
            if (shadowDesc && shadowDesc.set) {
                Object.defineProperty(proto, 'shadowBlur', {
                    configurable: true,
                    get: shadowDesc.get,
                    set: function (val) {
                        if (val && val > 0) state.canvas.shadowBlurSets++;
                        return shadowDesc.set.call(this, val);
                    }
                });
            }

            const filterDesc = Object.getOwnPropertyDescriptor(proto, 'filter');
            if (filterDesc && filterDesc.set) {
                Object.defineProperty(proto, 'filter', {
                    configurable: true,
                    get: filterDesc.get,
                    set: function (val) {
                        if (val && val !== 'none') state.canvas.filterSets++;
                        return filterDesc.set.call(this, val);
                    }
                });
            }
        }
    } catch (e) {
        initErrors.push('canvas:' + e);
    }

    // =========================================================================
    // 7. Patch: fetch, XHR, powolny JSON.parse
    // =========================================================================
    function sanitizeUrl(url) {
        try {
            const u = new URL(String(url), location.href);
            return u.host + u.pathname;
        } catch (_) {
            return String(url || '').split('?')[0].slice(0, 100);
        }
    }

    try {
        if (typeof window.fetch === 'function') {
            const origFetch = window.fetch.bind(window);
            window.fetch = function patchedFetch(input, init) {
                const url = sanitizeUrl(typeof input === 'string' ? input : (input && input.url));
                const t0 = performance.now();
                state.curSec.netReqs++;
                return origFetch(input, init).then(
                    res => {
                        const st = getOrCreateStat(state.networkStats, 'fetch:' + url);
                        recordDuration(st, performance.now() - t0);
                        return res;
                    },
                    err => {
                        const st = getOrCreateStat(state.networkStats, 'fetch(ERR):' + url);
                        recordDuration(st, performance.now() - t0);
                        throw err;
                    }
                );
            };
        }
    } catch (e) {
        initErrors.push('fetch:' + e);
    }

    try {
        const origOpen = XMLHttpRequest.prototype.open;
        const origSend = XMLHttpRequest.prototype.send;
        XMLHttpRequest.prototype.open = function (method, url) {
            this.__mp_url = sanitizeUrl(url);
            return origOpen.apply(this, arguments);
        };
        XMLHttpRequest.prototype.send = function () {
            const url = this.__mp_url || 'unknown';
            const t0 = performance.now();
            state.curSec.netReqs++;
            this.addEventListener('loadend', () => {
                const st = getOrCreateStat(state.networkStats, 'xhr:' + url);
                recordDuration(st, performance.now() - t0);
            }, { once: true });
            return origSend.apply(this, arguments);
        };
    } catch (e) {
        initErrors.push('xhr:' + e);
    }

    try {
        const origParse = JSON.parse;
        JSON.parse = function patchedJsonParse(text) {
            if (typeof text === 'string' && text.length > 8192) {
                const t0 = performance.now();
                const res = origParse.apply(this, arguments);
                const dt = performance.now() - t0;
                if (dt >= 2) {
                    state.jsonParseSlow.calls++;
                    state.jsonParseSlow.totalMs += dt;
                    if (dt > state.jsonParseSlow.maxMs) state.jsonParseSlow.maxMs = dt;
                    if (state.jsonParseSlow.samples.length < 25) {
                        state.jsonParseSlow.samples.push({
                            tSec: +((t0 - state.startedAt) / 1000).toFixed(1),
                            lenKB: +(text.length / 1024).toFixed(1),
                            ms: +dt.toFixed(2)
                        });
                    }
                }
                return res;
            }
            return origParse.apply(this, arguments);
        };
    } catch (e) {
        initErrors.push('json:' + e);
    }

    // =========================================================================
    // 8. PerformanceObserver (longtask)
    // =========================================================================
    try {
        if (typeof PerformanceObserver === 'function') {
            const po = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (state.longTasks.length < 100) {
                        state.longTasks.push({
                            tSec: +(entry.startTime / 1000).toFixed(2),
                            ms: +entry.duration.toFixed(1),
                            name: entry.name
                        });
                    }
                }
            });
            po.observe({ entryTypes: ['longtask'] });
        }
    } catch (_) { /* Firefox Android moze nie wspierac longtask */ }

    // =========================================================================
    // 9. Skan DOM / Canvas / CSS (tylko raz w momencie eksportu)
    // =========================================================================
    function collectDomAndEnvSnapshot() {
        const canvases = Array.from(document.querySelectorAll('canvas')).map(c => {
            const r = c.getBoundingClientRect();
            return {
                id: c.id || '',
                cls: (typeof c.className === 'string' ? c.className : '').slice(0, 60),
                w: c.width,
                h: c.height,
                mpix: +((c.width * c.height) / 1e6).toFixed(2),
                cssW: Math.round(r.width),
                cssH: Math.round(r.height),
                visible: r.width > 0 && r.height > 0
            };
        });

        const allEls = document.querySelectorAll('*');
        let backdropFilterCount = 0;
        let filterCount = 0;
        let boxShadowCount = 0;
        let animatedCount = 0;
        let willChangeCount = 0;
        const heavyCssSamples = [];

        const step = allEls.length > 1500 ? Math.ceil(allEls.length / 1500) : 1;
        for (let i = 0; i < allEls.length; i += step) {
            const el = allEls[i];
            try {
                const cs = getComputedStyle(el);
                const bf = cs.backdropFilter || cs.webkitBackdropFilter;
                const flt = cs.filter;
                const bs = cs.boxShadow;
                const an = cs.animationName;
                const wc = cs.willChange;

                let heavy = false;
                if (bf && bf !== 'none') { backdropFilterCount++; heavy = true; }
                if (flt && flt !== 'none') { filterCount++; heavy = true; }
                if (bs && bs !== 'none') { boxShadowCount++; }
                if (an && an !== 'none') { animatedCount++; }
                if (wc && wc !== 'auto') { willChangeCount++; }

                if (heavy && heavyCssSamples.length < 20) {
                    heavyCssSamples.push({
                        tag: el.tagName,
                        id: el.id || '',
                        cls: (typeof el.className === 'string' ? el.className : '').slice(0, 50),
                        backdropFilter: bf !== 'none' ? bf : undefined,
                        filter: flt !== 'none' ? flt : undefined
                    });
                }
            } catch (_) { /* ignoruj */ }
        }

        const mem = performance.memory ? {
            usedMB: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1),
            totalMB: +(performance.memory.totalJSHeapSize / 1048576).toFixed(1),
            limitMB: +(performance.memory.jsHeapSizeLimit / 1048576).toFixed(1)
        } : null;

        return {
            userAgent: navigator.userAgent,
            url: location.origin + location.pathname,
            devicePixelRatio: window.devicePixelRatio,
            viewport: { w: window.innerWidth, h: window.innerHeight },
            screen: { w: screen.width, h: screen.height },
            hardwareConcurrency: navigator.hardwareConcurrency || null,
            deviceMemoryGB: navigator.deviceMemory || null,
            memory: mem,
            domNodeCount: allEls.length,
            styleTagCount: document.querySelectorAll('style, link[rel="stylesheet"]').length,
            scriptTagCount: document.querySelectorAll('script').length,
            canvases,
            cssAudit: {
                sampledStep: step,
                backdropFilterCount,
                filterCount,
                boxShadowCount,
                animatedCount,
                willChangeCount,
                heavyCssSamples
            }
        };
    }

    function topSorted(map, limit) {
        return Array.from(map.values())
            .sort((a, b) => b.totalMs - a.totalMs)
            .slice(0, limit)
            .map(s => Object.assign({}, s, {
                totalMs: +s.totalMs.toFixed(2),
                maxMs: +s.maxMs.toFixed(2),
                avgMs: s.calls ? +(s.totalMs / s.calls).toFixed(2) : 0
            }));
    }

    function buildReport() {
        const durationSec = +((performance.now() - state.startedAt) / 1000).toFixed(1);
        const totalFrames = state.frames.total;
        const avgFps = durationSec > 0 ? +(totalFrames / durationSec).toFixed(1) : 0;

        return {
            meta: {
                profilerVersion: '1.0.1',
                startedIso: state.startedIso,
                exportedIso: new Date().toISOString(),
                durationSec,
                avgFps,
                initErrors
            },
            env: collectDomAndEnvSnapshot(),
            frames: {
                total: totalFrames,
                maxFrameMs: +state.frames.maxFrameMs.toFixed(1),
                buckets: state.frames.buckets,
                worstSpikes: state.frames.worstSpikes.slice().sort((a, b) => b.frameMs - a.frameMs)
            },
            canvas: Object.assign({}, state.canvas, {
                getImageDataMs: +state.canvas.getImageDataMs.toFixed(1),
                putImageDataMs: +state.canvas.putImageDataMs.toFixed(1)
            }),
            topRafCallbacks: topSorted(state.rafStats, 30),
            topIntervals: topSorted(state.intervalStats, 30),
            activeIntervalsAtExport: Array.from(state.activeIntervals.values()),
            topTimeouts: topSorted(state.timeoutStats, 30),
            topMutationObservers: topSorted(state.mutationStats, 25),
            topNetwork: topSorted(state.networkStats, 30),
            jsonParseSlow: Object.assign({}, state.jsonParseSlow, {
                totalMs: +state.jsonParseSlow.totalMs.toFixed(2),
                maxMs: +state.jsonParseSlow.maxMs.toFixed(2)
            }),
            longTasks: state.longTasks,
            timelinePerSec: state.timeline
        };
    }

    // =========================================================================
    // 10. Minimalistyczny, odporny na CSS gry interfejs (lewy gorny rog)
    // =========================================================================
    let btnMain = null;

    function updateBadge(fps, sec) {
        if (!btnMain) return;
        const color = fps >= 45 ? '#22c55e' : (fps >= 25 ? '#eab308' : '#ef4444');
        btnMain.style.setProperty('border-color', color, 'important');
        btnMain.textContent = `📊 ${fps}fps | ${sec}s | ZAPISZ`;
    }

    function exportJson(ev) {
        if (ev) { ev.preventDefault(); ev.stopPropagation(); }
        if (!btnMain) return;
        const oldText = btnMain.textContent;
        btnMain.textContent = '⏳ Generuję...';

        origSetTimeout(() => {
            try {
                const report = buildReport();
                const jsonStr = JSON.stringify(report, null, 2);
                const blob = new Blob([jsonStr], { type: 'application/json' });
                const url = URL.createObjectURL(blob);

                const pad = n => String(n).padStart(2, '0');
                const d = new Date();
                const fname = `margo_profile_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.json`;

                const a = document.createElement('a');
                a.href = url;
                a.download = fname;
                a.style.display = 'none';
                (document.body || document.documentElement).appendChild(a);
                a.click();
                origSetTimeout(() => {
                    a.remove();
                    URL.revokeObjectURL(url);
                }, 5000);

                btnMain.textContent = '✅ ZAPISANO!';
                origSetTimeout(() => {
                    if (btnMain) btnMain.textContent = oldText;
                }, 2500);
            } catch (err) {
                btnMain.textContent = '❌ Błąd eksportu';
                console.error('[MargoProfiler]', err);
            }
        }, 20);
    }

    function mountUI() {
        const root = document.body || document.documentElement;
        if (!root) return;
        if (document.getElementById('margo-mobile-profiler-bar')) return;

        const bar = document.createElement('div');
        bar.id = 'margo-mobile-profiler-bar';
        bar.style.cssText = [
            'all:initial',
            'position:fixed !important',
            'top:60px !important',
            'left:12px !important',
            'z-index:2147483647 !important',
            'display:flex !important',
            'visibility:visible !important',
            'opacity:1 !important',
            'align-items:center !important',
            'gap:6px !important',
            'font-family:sans-serif !important',
            'pointer-events:auto !important',
            'user-select:none !important',
            'touch-action:manipulation !important'
        ].join(';');

        btnMain = document.createElement('div');
        btnMain.setAttribute('role', 'button');
        btnMain.textContent = '📊 --fps | 0s | ZAPISZ';
        btnMain.style.cssText = [
            'all:initial',
            'display:inline-block !important',
            'background:rgba(15,23,42,0.92) !important',
            'color:#ffffff !important',
            'border:2px solid #38bdf8 !important',
            'border-radius:18px !important',
            'padding:7px 12px !important',
            'font-family:sans-serif !important',
            'font-size:13px !important',
            'font-weight:700 !important',
            'cursor:pointer !important',
            'line-height:1.2 !important',
            'box-shadow:0 2px 8px rgba(0,0,0,0.6) !important'
        ].join(';');
        btnMain.addEventListener('click', exportJson);

        const btnReset = document.createElement('div');
        btnReset.setAttribute('role', 'button');
        btnReset.textContent = '↺';
        btnReset.title = 'Wyzeruj pomiar';
        btnReset.style.cssText = [
            'all:initial',
            'display:inline-flex !important',
            'align-items:center !important',
            'justify-content:center !important',
            'background:rgba(15,23,42,0.92) !important',
            'color:#e2e8f0 !important',
            'border:2px solid #64748b !important',
            'border-radius:50% !important',
            'width:30px !important',
            'height:30px !important',
            'font-family:sans-serif !important',
            'font-size:15px !important',
            'font-weight:700 !important',
            'cursor:pointer !important'
        ].join(';');
        btnReset.addEventListener('click', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            state = createFreshState();
            lastFrameTs = performance.now();
            lastSecTs = lastFrameTs;
            updateBadge(lastDisplayedFps, 0);
        });

        bar.appendChild(btnMain);
        bar.appendChild(btnReset);
        root.appendChild(bar);
    }

    mountUI();
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mountUI, { once: true });
    }
    origSetInterval(mountUI, 1500);
})();
