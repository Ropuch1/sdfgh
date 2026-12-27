// ==UserScript==
// @name         [Ropuch] Panel Dodatków
// @namespace    http://tampermonkey.net/
// @version      1.9.182
// @description  Zintegrowany pakiet dodatków w natywnych Ustawieniach gry (sekcja Dodatki) ze wspólnym stylem NI, w tym tracker kalendarza, dobrych uczynków, E2 + lvle na zmianie postaci, Block & Roll, Minigra Memo, Saper, Mastermind i Układanki 3×3 (deski, obrazy).
// @author       KMWTW
// @downloadURL  https://github.com/Ropuch1/sdfgh/raw/refs/heads/main/ropuch_panel.user.js
// @updateURL    https://github.com/Ropuch1/sdfgh/raw/refs/heads/main/ropuch_panel.user.js
// @match        http*://*.margonem.pl/*
// @match        http*://*.margonem.com/*
// @exclude      http*://forum.margonem.*/*
// @exclude      http*://commons.margonem.*/*
// @exclude      http*://dev-commons.margonem.*/*
// @exclude      http*://public-api.margonem.*/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        unsafeWindow
// @run-at       document-start
// ==/UserScript==

// =============================================================================
// WSPÓLNA SEKCJA "DODATKI" W NATYWNYM OKNIE USTAWIEŃ MARGONEM NI
// =============================================================================
(function () {
    'use strict';

    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
    if (W.__ROPUCH_SETTINGS_HOST_LOADED__) return;
    W.__ROPUCH_SETTINGS_HOST_LOADED__ = true;
    W.__ROPUCH_SETTINGS_HOST_VERSION__ = '1.9.182';
    W.__ROPUCH_PERF_OPT__ = true; // false = wyłącza optymalizacje observerów (rAF) i mousemove
    console.info('[RopuchAddons] Panel Dodatków v1.9.182 aktywny.');

    // Wspólny hub obserwacji DOM: 1 współdzielony MutationObserver na document.body zamiast wielu osobnych
    (function initDomHub() {
        const subscribers = new Map();
        let hubObserver = null;
        let rafScheduled = false;

        const isIgnoredHotTarget = (node) => {
            const el = node && node.nodeType === 1 ? node : node?.parentElement;
            if (!el || typeof el.closest !== 'function') return false;
            return Boolean(el.closest('.new-chat-window, .chat-layer, .tips-layer, .battle-window, .battle-controller, .loot-window, .bags-navigation, .bottom-panel, .top-panel, #ll-chat-box'));
        };

        const flush = () => {
            rafScheduled = false;
            subscribers.forEach(sub => {
                try {
                    if (sub.isActive()) sub.onTick();
                } catch (_) {}
            });
        };

        const sync = () => {
            if (W.__ROPUCH_ACCESS_BLOCKED__) {
                if (hubObserver) { hubObserver.disconnect(); hubObserver = null; }
                return;
            }
            let anyActive = false;
            subscribers.forEach(sub => {
                try {
                    if (sub.isActive()) anyActive = true;
                } catch (_) {}
            });
            const root = document.body || document.documentElement;
            if (!anyActive || !root || typeof MutationObserver !== 'function') {
                if (hubObserver) { hubObserver.disconnect(); hubObserver = null; }
                return;
            }
            if (!hubObserver) {
                hubObserver = new MutationObserver((mutations) => {
                    if (rafScheduled) return;
                    let relevant = false;
                    for (let i = 0; i < mutations.length; i++) {
                        const mut = mutations[i];
                        const added = mut.addedNodes;
                        if (!added || added.length === 0) continue;
                        let hasElem = false;
                        for (let j = 0; j < added.length; j++) {
                            if (added[j].nodeType === 1) { hasElem = true; break; }
                        }
                        if (!hasElem) continue;
                        if (isIgnoredHotTarget(mut.target)) continue;
                        relevant = true;
                        break;
                    }
                    if (!relevant) return;
                    rafScheduled = true;
                    requestAnimationFrame(flush);
                });
                hubObserver.observe(root, { childList: true, subtree: true });
            }
        };

        W.__ROPUCH_DOM_HUB__ = {
            register(id, sub) {
                subscribers.set(id, sub);
                sync();
            },
            sync
        };
    })();

    try {
        const __blkCached = JSON.parse(localStorage.getItem('rp_access_block_v1') || 'null');
        if (__blkCached && __blkCached.blocked) {
            W.__ROPUCH_ACCESS_BLOCKED__ = true;
        }
    } catch (_) {}

    (function migrateLegacyDefaultsToExplicitEnabled() {
        const MIGRATION_KEY = 'rp_defaults_off_migrated_v1';
        try {
            if (localStorage.getItem(MIGRATION_KEY) === '1') return;
        } catch (_) {}

        const EXISTING_USER_KEYS = [
            'll_in_game_chat_settings_v59',
            'margo_tp_boss_icons_cfg_v1',
            'margo_tp_boss_icons_rules_v1',
            'margo_npc_frame_cfg_v1',
            'margo_salvage_autofiller_cfg_v1',
            'rp-calendar-good-deeds-v1',
            'rp-calendar-activity-cfg-v1',
            'margo_fog_light_cfg_v1',
            'margo_bonus_guard_cfg_v1',
            'margo_reminder_cfg_v1',
            'hydraulik_cfg_v1',
            'rp-shop-hotkeys-v1',
            'rp_quest_navigation_cfg_v1',
            'rp_custom_css_cfg_v1',
            'rp_where_quests_cfg_v1',
            'rp-hidden-object-cfg-v1',
            'rp-memo-solver-cfg-v1',
            'rp-saper-solver-cfg-v1'
        ];
        const LEGACY_MODULES = [
            { key: 'll_in_game_chat_settings_v59', gm: false },
            { key: 'margo_tp_boss_icons_cfg_v1', gm: true },
            { key: 'margo_npc_frame_cfg_v1', gm: false },
            { key: 'margo_salvage_autofiller_cfg_v1', gm: false },
            { key: 'margo_fog_light_cfg_v1', gm: false },
            { key: 'margo_bonus_guard_cfg_v1', gm: false },
            { key: 'margo_reminder_cfg_v1', gm: false },
            { key: 'hydraulik_cfg_v1', gm: false },
            { key: 'rp-shop-hotkeys-v1', gm: false },
            { key: 'rp_quest_navigation_cfg_v1', gm: false },
            { key: 'rp_custom_css_cfg_v1', gm: false },
            { key: 'rp_where_quests_cfg_v1', gm: false },
            { key: 'rp-hidden-object-cfg-v1', gm: false },
            { key: 'rp-memo-solver-cfg-v1', gm: false },
            { key: 'rp-saper-solver-cfg-v1', gm: false }
        ];

        const hasKeyInStorage = (key) => {
            try {
                const lsVal = localStorage.getItem(key);
                if (lsVal !== null && lsVal !== undefined && lsVal !== '') return true;
            } catch (_) {}
            try {
                if (typeof GM_getValue === 'function') {
                    const gmVal = GM_getValue(key, null);
                    if (gmVal !== null && gmVal !== undefined && gmVal !== '') return true;
                }
            } catch (_) {}
            return false;
        };

        const isExistingUser = EXISTING_USER_KEYS.some(hasKeyInStorage);
        if (isExistingUser) {
            for (const mod of LEGACY_MODULES) {
                let parsed = null;
                try {
                    if (mod.gm && typeof GM_getValue === 'function') {
                        const gmRaw = GM_getValue(mod.key, null);
                        if (gmRaw !== null && gmRaw !== undefined && gmRaw !== '') {
                            parsed = typeof gmRaw === 'string' ? JSON.parse(gmRaw) : gmRaw;
                        }
                    }
                } catch (_) {}
                if (!parsed || typeof parsed !== 'object') {
                    try {
                        const lsRaw = localStorage.getItem(mod.key);
                        if (lsRaw) parsed = JSON.parse(lsRaw);
                    } catch (_) {}
                }
                if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                    parsed = {};
                }
                if (typeof parsed.enabled !== 'boolean') {
                    parsed.enabled = true;
                    const serialized = JSON.stringify(parsed);
                    try { localStorage.setItem(mod.key, serialized); } catch (_) {}
                    if (mod.gm) {
                        try { if (typeof GM_setValue === 'function') GM_setValue(mod.key, serialized); } catch (_) {}
                    }
                }
            }
        }

        try { localStorage.setItem(MIGRATION_KEY, '1'); } catch (_) {}
    })();

    const PANEL_CATEGORIES = [
        { id: 'chat', label: 'Czat i Lootlog', ids: ['ll-chat'] },
        { id: 'eq', label: 'Ekwipunek i walka', ids: ['relog-e2-timers', 'tp-boss-icons', 'nugget-value', 'npc-frame', 'salvage-autofiller', 'bonus-guard', 'shop-hotkeys'] },
        { id: 'map', label: 'Questy i mapy', ids: ['quest-navigation', 'where-quests', 'fog-light', 'map-ll-timer'] },
        { id: 'cal', label: 'Checklista', ids: ['calendar-good-deeds', 'reminder-widget'] },
        { id: 'ui', label: 'Wygląd', ids: ['custom-css'] },
        { id: 'minigames', label: 'Minigry', defaultCollapsed: true, ids: ['hydraulik', 'hidden-object', 'memo-solver', 'saper-solver', 'mastermind-solver', 'puzzle-swap-solver'] },
        { id: 'other', label: 'Inne', ids: [] }
    ];
    const PANEL_COLLAPSED_KEY = 'rp_panel_collapsed_cats_v1';

    let panelCollapsed = {};
    try {
        const raw = JSON.parse(localStorage.getItem(PANEL_COLLAPSED_KEY) || 'null');
        if (raw && typeof raw === 'object') panelCollapsed = raw;
        else PANEL_CATEGORIES.forEach(c => { if (c.defaultCollapsed) panelCollapsed[c.id] = true; });
    } catch (_) {
        PANEL_CATEGORIES.forEach(c => { if (c.defaultCollapsed) panelCollapsed[c.id] = true; });
    }

    function savePanelCollapsed() {
        try { localStorage.setItem(PANEL_COLLAPSED_KEY, JSON.stringify(panelCollapsed)); } catch (_) {}
    }

    function getCategoryForAddon(addonId) {
        for (let i = 0; i < PANEL_CATEGORIES.length; i++) {
            if (PANEL_CATEGORIES[i].ids.indexOf(addonId) !== -1) return PANEL_CATEGORIES[i];
        }
        return PANEL_CATEGORIES[PANEL_CATEGORIES.length - 1];
    }

    const addons = [];
    const entryById = new Map(); // id -> { addon, navBtn, paneEl, mounted, catId, catLabel }
    const catGroups = new Map(); // catId -> { groupEl, listEl, headEl, countEl }
    let injected = false;
    let activeAddonId = null;
    let refs = null; // { rootEl, navEl, addonsTab, addonsConfigEl, sidebarNav, contentEl, titleEl, catEl, searchEl }

    function injectUnifiedThemeStyles() {
        if (document.getElementById('rp-unified-settings-css')) return;
        const st = document.createElement('style');
        st.id = 'rp-unified-settings-css';
        st.textContent = `
            /* Zakładka "Dodatki Ropucha" w górnym pasku natywnego okna Ustawień (1:1 styl Margonem NI) */
            .settings-window .cards-header-wrapper {
                display: flex !important;
            }
            .settings-window .cards-header-wrapper .card {
                flex: 1 1 0 !important;
                min-width: 0 !important;
            }
            .settings-window .rp-addons-config {
                position: absolute !important;
                top: 37px !important;
                bottom: 0 !important;
                left: -2px !important;
                right: -2px !important;
                z-index: 5;
                display: none;
                background: transparent;
                overflow: visible;
                color: #bebebe;
                font-family: Arial, Tahoma, sans-serif;
                box-sizing: content-box;
            }
            .settings-window .rp-addons-config.active {
                display: block !important;
            }
            .settings-window .rp-addons-config .rp-pro-inner {
                position: static;
                width: 528px;
                height: 100%;
                box-sizing: content-box;
            }
            .settings-window .rp-addons-config .rp-pro-sidebar {
                position: absolute !important;
                top: 0 !important;
                bottom: 15px !important;
                left: -9px !important;
                right: 327px !important;
                width: auto !important;
                display: block !important;
                border: none !important;
                background: transparent !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-sidebar > .left-column-background {
                position: absolute !important;
                top: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                left: 0 !important;
                z-index: 0 !important;
                pointer-events: none !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-search-wrap {
                position: absolute !important;
                top: 0 !important;
                left: 10px !important;
                right: 10px !important;
                z-index: 1 !important;
                padding: 0 !important;
                border: none !important;
                background: transparent !important;
                box-sizing: content-box !important;
                display: block !important;
            }
            .settings-window .rp-addons-config .rp-pro-search-wrap .search-in-left-column {
                position: relative !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-list-frame {
                position: absolute !important;
                top: 30px !important;
                bottom: 2px !important;
                left: 10px !important;
                right: 10px !important;
                z-index: 1 !important;
                border: 1px solid rgb(128, 128, 128) !important;
                background: #2e2d2c !important;
                overflow-y: auto !important;
                overflow-x: hidden !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-cat.native-cat .group-header {
                position: relative !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-cat.native-cat .group-header .label {
                position: absolute !important;
                top: 6px !important;
                left: 9px !important;
                right: 44px !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                white-space: nowrap !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-cat.native-cat .group-header .amount {
                position: absolute !important;
                top: 6px !important;
                right: 27px !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-cat.native-cat .group-header .direction {
                position: absolute !important;
                top: 9px !important;
                right: 6px !important;
                box-sizing: content-box !important;
            }
            /* Checkboxy stanu przy każdym dodatku na lewej liście */
            .settings-window .rp-pro-nav .rp-nav-item {
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                gap: 6px !important;
                width: 100% !important;
                max-width: 100% !important;
                overflow: hidden !important;
                padding: 0 6px 0 8px !important;
                box-sizing: border-box !important;
                cursor: pointer !important;
            }
            .settings-window .rp-pro-nav .rp-nav-item .name-wrapper {
                display: block !important;
                flex: 1 1 auto !important;
                min-width: 0 !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                white-space: nowrap !important;
                padding: 4px 0 !important;
                margin: 0 !important;
                text-align: left !important;
            }
            .settings-window .rp-pro-nav .rp-nav-item .name,
            .settings-window .rp-pro-nav .rp-nav-item .rp-nav-label {
                display: block !important;
                flex: 1 1 auto !important;
                min-width: 0 !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                white-space: nowrap !important;
                position: static !important;
                padding: 0 !important;
                margin: 0 !important;
                text-align: left !important;
            }
            .settings-window .rp-pro-nav input.rp-nav-cb {
                -webkit-appearance: none !important;
                appearance: none !important;
                flex: 0 0 13px !important;
                width: 13px !important;
                height: 13px !important;
                min-width: 13px !important;
                margin: 0 !important;
                padding: 0 !important;
                background: #171717 !important;
                border: 1px solid #6e6e6e !important;
                border-radius: 2px !important;
                cursor: pointer !important;
                position: relative !important;
            }
            .settings-window .rp-pro-nav input.rp-nav-cb:hover {
                border-color: #9e9e9e !important;
            }
            .settings-window .rp-pro-nav input.rp-nav-cb:checked {
                background: #1d2a16 !important;
                border-color: #4e9a2e !important;
            }
            .settings-window .rp-pro-nav input.rp-nav-cb:checked::after {
                content: '' !important;
                position: absolute !important;
                left: 3px !important;
                top: 0px !important;
                width: 4px !important;
                height: 8px !important;
                border: solid #6ce82c !important;
                border-width: 0 2px 2px 0 !important;
                transform: rotate(42deg) !important;
            }
            .settings-window .rp-addons-config .rp-pro-bottom-bar {
                position: absolute !important;
                height: 42px !important;
                bottom: -25px !important;
                left: -9px !important;
                right: -10px !important;
                z-index: 2 !important;
                box-sizing: content-box !important;
                pointer-events: auto !important;
            }
            .settings-window .rp-addons-config .rp-pro-sidebar-ver {
                position: relative !important;
                z-index: 2 !important;
                height: 40px !important;
                padding: 0 12px !important;
                border: none !important;
                background: transparent !important;
                display: flex !important;
                align-items: center !important;
                justify-content: space-between !important;
                box-sizing: border-box !important;
                color: #cac094 !important;
            }
            .settings-window .rp-addons-config .rp-pro-main {
                position: absolute !important;
                top: 0 !important;
                bottom: 17px !important;
                left: 200px !important;
                right: -10px !important;
                border: none !important;
                background: transparent !important;
                display: block !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-main > .right-column-background {
                position: absolute !important;
                top: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                left: 0 !important;
                z-index: 0 !important;
                pointer-events: none !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-addons-config .rp-pro-content {
                position: absolute !important;
                top: 0 !important;
                right: 10px !important;
                bottom: 0 !important;
                left: 10px !important;
                z-index: 1 !important;
                margin: 0 !important;
                padding: 0 0 12px 0 !important;
                box-sizing: content-box !important;
            }
            .settings-window .rp-pro-list-frame {
                display: flex;
                flex-direction: column;
                flex: 1;
                min-height: 0;
                overflow-y: auto;
            }
            .settings-window .rp-pro-sidebar {
                width: 192px;
                flex-shrink: 0;
                display: flex;
                flex-direction: column;
                min-height: 0;
            }
            .settings-window .rp-pro-search-wrap {
                padding: 4px;
                flex-shrink: 0;
                display: flex;
                align-items: center;
                gap: 4px;
            }
            .settings-window .rp-pro-search {
                flex: 1;
                min-width: 0;
                background: #1f1e1d;
                border: 1px solid #6b6865;
                border-radius: 0;
                color: #f0ece6;
                font-family: inherit;
                font-size: 11.5px;
                padding: 3px 6px;
                outline: none;
                height: 22px;
            }
            .settings-window .rp-pro-search:focus {
                border-color: #9e9b97;
            }
            .settings-window .rp-pro-nav {
                flex: 1;
                min-height: 0;
                padding: 0;
                display: flex;
                flex-direction: column;
                gap: 0;
            }
            .settings-window .rp-pro-list-frame::-webkit-scrollbar,
            .settings-window .rp-pro-content::-webkit-scrollbar {
                width: 8px;
            }
            .settings-window .rp-pro-list-frame::-webkit-scrollbar-track,
            .settings-window .rp-pro-content::-webkit-scrollbar-track {
                background: #2b2522;
            }
            .settings-window .rp-pro-list-frame::-webkit-scrollbar-thumb,
            .settings-window .rp-pro-content::-webkit-scrollbar-thumb {
                background: #6c6966;
                border: 1px solid #3a3735;
            }
            .settings-window .rp-pro-cat-head {
                width: 100%;
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 5px 7px 5px 9px;
                background: linear-gradient(180deg, #6b6a68 0%, #52514f 100%);
                border: none;
                border-top: 1px solid #8a8885;
                border-bottom: 1px solid #2b2a29;
                color: #ffffff;
                font-family: inherit;
                font-size: 11.5px;
                font-weight: 400;
                letter-spacing: 0;
                text-transform: none;
                cursor: pointer;
                border-radius: 0;
                text-align: left;
                text-shadow: 0 1px 1px #000;
            }
            .settings-window .rp-pro-cat-head:hover {
                background: linear-gradient(180deg, #787775 0%, #5e5d5b 100%);
            }
            .settings-window .rp-pro-cat-right {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                flex-shrink: 0;
            }
            .settings-window .rp-pro-cat-arrow {
                display: inline-block;
                font-size: 10px;
                line-height: 1;
                opacity: 0.95;
                transition: transform 0.12s ease;
            }
            .settings-window .rp-pro-cat.collapsed .rp-pro-cat-arrow {
                transform: rotate(180deg);
            }
            .settings-window .rp-pro-cat-count {
                font-size: 11.5px;
                color: #ffffff;
                font-weight: 400;
            }
            .settings-window .rp-addons-config .rp-pro-cat.native-cat .group-list {
                display: none;
            }
            .settings-window .rp-addons-config .rp-pro-cat.native-cat:not(.collapsed) .group-list {
                display: block;
            }
            .settings-window .rp-pro-cat-list {
                display: flex;
                flex-direction: column;
                gap: 0;
                margin-top: 0;
            }
            .settings-window .rp-pro-cat.collapsed .rp-pro-cat-list {
                display: none;
            }
            .settings-window .rp-pro-nav-btn {
                width: 100%;
                text-align: left;
                padding: 5px 10px;
                border: none;
                border-bottom: 1px solid #4b4949;
                border-radius: 0;
                background: #363534;
                color: #a8a4a0;
                font-family: inherit;
                font-size: 11.5px;
                font-weight: 400;
                cursor: pointer;
                transition: background 0.08s ease, color 0.08s ease;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .settings-window .rp-pro-nav-btn:hover {
                background: #202020;
                color: #d4d4d4;
            }
            .settings-window .rp-pro-nav-btn.active {
                background: #000000;
                color: #ffffff;
                font-weight: 600;
            }
            .settings-window .rp-pro-sidebar-ver {
                padding: 5px 7px;
                border-top: 1px solid #5c5956;
                background: #2b2928;
                font-size: 10px;
                color: #b5b0aa;
                font-weight: 600;
                flex-shrink: 0;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
            }
            .settings-window .rp-pro-main {
                flex: 1;
                min-width: 0;
                min-height: 0;
                display: flex;
                flex-direction: column;
                border: 1px solid #808080;
                background: #241612;
            }
            .settings-window .rp-pro-main-head {
                display: none;
                padding: 7px 12px 6px 12px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
                background: rgba(0, 0, 0, 0.18);
                align-items: baseline;
                justify-content: space-between;
                gap: 8px;
                flex-shrink: 0;
            }
            .settings-window .rp-pro-main-title {
                font-size: 12.5px;
                font-weight: 700;
                color: #f3eadb;
            }
            .settings-window .rp-pro-main-cat {
                font-size: 10.5px;
                font-weight: 600;
                color: #b5a58d;
            }
            .settings-window .rp-pro-content {
                flex: 1;
                min-height: 0;
                padding: 2px 4px 12px 4px;
                overflow-y: auto;
            }

            /* Wspólny, natywny styl Margonem NI (1:1 z Game settings) */
            .rp-addon-pane {
                padding: 0;
                color: #bebebe;
                font-family: Arial, Tahoma, sans-serif;
                font-size: 12px;
                line-height: 1.4;
                box-sizing: border-box;
            }
            .rp-addon-pane * {
                box-sizing: border-box;
            }
            .rp-addon-pane .opt-header,
            .rp-addon-pane .interface-element-header-3 {
                font-size: 11px !important;
                font-weight: 700 !important;
                text-transform: none !important;
                letter-spacing: 0 !important;
                text-align: center !important;
                color: #ffffff !important;
                margin: 4px 0 2px 0 !important;
                padding: 2px 10px !important;
                border: 1px solid #8c8c8c !important;
                border-radius: 0 !important;
                background: #5a5a5a !important;
                text-shadow: 0 1px 1px #000 !important;
            }
            .rp-addon-pane .opt-header:first-child,
            .rp-addon-pane .interface-element-header-3:first-child {
                margin-top: 2px !important;
            }
            .rp-addon-pane .rp-card,
            .rp-addon-pane .tpbi-card {
                background: transparent !important;
                border: none !important;
                border-radius: 0 !important;
                padding: 3px 6px 6px 6px !important;
                margin: 0 0 4px 0 !important;
            }
            .rp-addon-pane .rp-sep {
                height: 1px;
                background: rgba(255, 255, 255, 0.09);
                margin: 6px 0;
            }
            .rp-addon-pane .rp-row {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                margin-bottom: 6px;
            }
            .rp-addon-pane .rp-row:last-child {
                margin-bottom: 0;
            }

            /* Natywne checkboxy Margonem NI (ciemny kwadrat + jasnozielony ptaszek) */
            .rp-addon-pane input[type="checkbox"] {
                -webkit-appearance: none !important;
                appearance: none !important;
                width: 15px !important;
                height: 15px !important;
                min-width: 15px !important;
                margin: 0 !important;
                padding: 0 !important;
                background: linear-gradient(180deg, #2d2621 0%, #1c1612 100%) !important;
                border: 1px solid #66584a !important;
                border-radius: 2px !important;
                box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.65) !important;
                cursor: pointer !important;
                position: relative !important;
                display: inline-flex !important;
                align-items: center !important;
                justify-content: center !important;
                flex-shrink: 0 !important;
                vertical-align: middle !important;
            }
            .rp-addon-pane input[type="checkbox"]:hover {
                border-color: #8f7e6c !important;
            }
            .rp-addon-pane input[type="checkbox"]:checked {
                border-color: #66584a !important;
                background: linear-gradient(180deg, #2d2621 0%, #1c1612 100%) !important;
            }
            .rp-addon-pane input[type="checkbox"]:checked::after {
                content: '' !important;
                position: absolute !important;
                left: 4px !important;
                top: 1px !important;
                width: 4px !important;
                height: 8px !important;
                border: solid #24f024 !important;
                border-width: 0 2.2px 2.2px 0 !important;
                transform: rotate(42deg) !important;
                filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.9)) !important;
            }

            /* Wspólne wiersze checkboxów */
            .rp-addon-pane .rp-check-row,
            .rp-addon-pane label.lls-row,
            .rp-addon-pane .tpbi-check-row {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 3px 0;
                cursor: pointer;
                user-select: none;
                color: #d8ccb8 !important;
            }
            .rp-addon-pane .rp-check-row:hover,
            .rp-addon-pane label.lls-row:hover,
            .rp-addon-pane .tpbi-check-row:hover {
                color: #ffffff !important;
            }

            /* Wspólne pola tekstowe, liczbowe, selecty, suwaki i kolory */
            .rp-addon-pane input[type="text"],
            .rp-addon-pane input[type="number"],
            .rp-addon-pane select,
            .rp-addon-pane .rp-input,
            .rp-addon-pane .rp-select {
                background: #14100d !important;
                border: 1px solid #524437 !important;
                color: #f0e6d6 !important;
                border-radius: 3px !important;
                padding: 4px 7px !important;
                font-family: Arial, Tahoma, sans-serif !important;
                font-size: 11.5px !important;
                outline: none !important;
            }
            .rp-addon-pane input[type="text"]:focus,
            .rp-addon-pane input[type="number"]:focus,
            .rp-addon-pane select:focus,
            .rp-addon-pane .rp-input:focus,
            .rp-addon-pane .rp-select:focus {
                border-color: #6abf59 !important;
            }
            .rp-addon-pane input[type="color"],
            .rp-addon-pane .rp-color {
                width: 28px !important;
                height: 24px !important;
                padding: 1px 2px !important;
                background: #14100d !important;
                border: 1px solid #524437 !important;
                border-radius: 3px !important;
                cursor: pointer !important;
            }
            .rp-addon-pane input[type="range"] {
                accent-color: #3ca832 !important;
                cursor: pointer !important;
                margin: 0 !important;
            }

            /* Wspólne przyciski (natywny styl Margonem NI) */
            .rp-addon-pane .rp-btn,
            .rp-addon-pane .tpbi-btn {
                cursor: pointer;
                background: linear-gradient(180deg, #2f5e27 0%, #1e3f19 100%) !important;
                border: 1px solid #4e8c42 !important;
                color: #e9f7e6 !important;
                border-radius: 3px !important;
                padding: 4px 9px !important;
                font-size: 11px !important;
                font-weight: 600 !important;
            }
            .rp-addon-pane .rp-btn:hover,
            .rp-addon-pane .tpbi-btn:hover {
                filter: brightness(1.15) !important;
            }
            .rp-addon-pane .rp-btn.secondary,
            .rp-addon-pane .tpbi-btn.secondary {
                background: linear-gradient(180deg, #3c342e 0%, #26201c 100%) !important;
                border-color: #66584a !important;
                color: #e5d8c5 !important;
            }
            .rp-addon-pane .rp-btn.danger,
            .rp-addon-pane .tpbi-btn.danger {
                background: linear-gradient(180deg, #6d2222 0%, #461414 100%) !important;
                border-color: #a33a3a !important;
                color: #ffdada !important;
            }

            /* Układ specyficzny dla zakładki LL na czacie */
            .rp-pane-ll .lls-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                column-gap: 8px;
            }
            .rp-pane-ll .lls-field {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding: 3px 0;
                color: #cbd5e1;
            }
            .rp-pane-ll input[type="text"] { width: 120px; }
            .rp-pane-ll input[type="number"] { width: 58px; }
            .rp-pane-ll select { max-width: 170px; }
            .rp-pane-ll .lls-rng {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .rp-pane-ll input[type="range"] { width: 115px; }
            .rp-pane-ll .lls-rng b {
                width: 34px;
                text-align: right;
                color: #d4d4d8;
                font-weight: 600;
                font-size: 11px;
            }
            .rp-pane-ll .lls-hint {
                color: #94a3b8;
                font-size: 10.5px;
                margin-top: 6px;
                line-height: 1.35;
            }

            /* Układ specyficzny dla zakładki Ramka NPC */
            .rp-pane-npc .rp-list {
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .rp-pane-npc .rp-rule-box {
                background: rgba(0, 0, 0, 0.45);
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 5px;
                padding: 7px 8px;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .rp-pane-npc .rp-rule-top {
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .rp-pane-npc .rp-rule-name {
                font-weight: 600;
                color: #f1f5f9;
                flex: 1;
                word-break: break-word;
            }
            .rp-pane-npc .rp-rule-controls {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                font-size: 11px;
                color: #cbd5e1;
            }
            .rp-pane-npc .rp-inline-lbl {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                color: #cbd5e1;
            }
            .rp-pane-npc .rp-num {
                width: 48px !important;
                text-align: center;
                padding: 3px 4px !important;
            }
        `;
        (document.head || document.documentElement).appendChild(st);
    }

    function notifyScroll() {
        try {
            const settingsContent = W.Engine?.settings?.getContent?.()?.[0] || document.querySelector('.settings-window');
            if (!settingsContent || !W.$) return;
            const rightScroll = settingsContent.querySelector('.hero-options-config .right-scroll');
            if (rightScroll) W.$(rightScroll).trigger('update');
            const leftScroll = settingsContent.querySelector('.hero-options-config .left-scroll');
            if (leftScroll) W.$(leftScroll).trigger('update');
        } catch (_) {}
    }

    function filterSidebar(query) {
        if (!refs) return;
        const q = String(query || '').trim().toLowerCase();
        const catCounts = new Map();
        for (const ent of entryById.values()) {
            const kw = ent.addon.keywords || [];
            const titleL = (ent.addon.titlePl + ' ' + (ent.addon.titleEn || '')).toLowerCase();
            const match = !q || titleL.includes(q) || kw.some(k => k.includes(q) || q.includes(k));
            ent.navBtn.style.display = match ? '' : 'none';
            if (match) catCounts.set(ent.catId, (catCounts.get(ent.catId) || 0) + 1);
        }
        catGroups.forEach((grp, catId) => {
            const count = catCounts.get(catId) || 0;
            grp.groupEl.style.display = count > 0 ? '' : 'none';
            if (grp.countEl) grp.countEl.textContent = String(count);
            if (q && count > 0) {
                grp.groupEl.classList.remove('collapsed');
                grp.groupEl.classList.add('active');
            } else {
                const isCol = Boolean(panelCollapsed[catId]);
                grp.groupEl.classList.toggle('collapsed', isCol);
                grp.groupEl.classList.toggle('active', !isCol);
            }
        });
    }

    function deactivateAddonsTopTab() {
        if (!refs) return;
        refs.addonsTab.classList.remove('active');
        refs.addonsConfigEl.classList.remove('active');
        refs.addonsConfigEl.style.display = 'none';
    }

    function activateAddonsTopTab(targetAddonId) {
        if (!refs) return;
        refs.navEl.querySelectorAll('.card').forEach(el => {
            el.classList.toggle('active', el === refs.addonsTab);
        });
        const heroOpts = refs.rootEl.querySelector('.hero-options-config');
        const hotKeys = refs.rootEl.querySelector('.hot-keys-config');
        if (heroOpts) { heroOpts.classList.remove('active'); heroOpts.style.display = 'none'; }
        if (hotKeys) { hotKeys.classList.remove('active'); hotKeys.style.display = 'none'; }

        refs.addonsConfigEl.classList.add('active');
        refs.addonsConfigEl.style.display = '';
        syncNavChecks();

        const id = targetAddonId || activeAddonId || (addons[0] && addons[0].id);
        if (id && entryById.has(id)) activateCustomTab(id);
    }

    function syncNavChecks() {
        for (const item of entryById.values()) {
            if (item.navCb && typeof item.addon.getEnabled === 'function') {
                try {
                    const next = Boolean(item.addon.getEnabled());
                    if (item.navCb.checked !== next) item.navCb.checked = next;
                } catch (_) {}
            }
        }
    }

    function activateCustomTab(id) {
        if (!refs) return;
        const ent = entryById.get(id);
        if (!ent) return;

        for (const item of entryById.values()) {
            item.navBtn.classList.toggle('active', item === ent);
            if (item !== ent && item.paneEl.isConnected) item.paneEl.style.display = 'none';
        }
        const grp = catGroups.get(ent.catId);
        if (grp && grp.groupEl.classList.contains('collapsed')) {
            grp.groupEl.classList.remove('collapsed');
            grp.groupEl.classList.add('active');
            panelCollapsed[ent.catId] = false;
            savePanelCollapsed();
        }

        if (!ent.paneEl.isConnected) refs.contentEl.appendChild(ent.paneEl);
        ent.paneEl.style.display = 'block';
        if (refs.titleEl) refs.titleEl.textContent = ent.addon.titlePl;
        if (refs.catEl) refs.catEl.textContent = ent.catLabel;
        activeAddonId = id;
        refs.contentEl.scrollTop = 0;

        if (!ent.mounted && typeof ent.addon.mount === 'function') {
            ent.mounted = true;
            try { ent.addon.mount(ent.paneEl); } catch (e) { console.error('[RopuchAddons] mount error:', id, e); }
        } else if (typeof ent.addon.onOpen === 'function') {
            try { ent.addon.onOpen(ent.paneEl); } catch (e) { console.error('[RopuchAddons] onOpen error:', id, e); }
        }
    }

    function appendAddonItem(addon) {
        if (!refs || entryById.has(addon.id)) return;
        const cat = getCategoryForAddon(addon.id);
        const grp = catGroups.get(cat.id);
        if (!grp) return;

        let navBtn;
        if (refs.sampleItem) {
            navBtn = refs.sampleItem.cloneNode(true);
            navBtn.classList.remove('active', 'hide');
            const nameEl = navBtn.querySelector('.name');
            if (nameEl) nameEl.textContent = addon.titlePl;
            else {
                const span = document.createElement('span');
                span.className = 'rp-nav-label';
                span.textContent = addon.titlePl;
                navBtn.textContent = '';
                navBtn.appendChild(span);
            }
        } else {
            navBtn = document.createElement('button');
            navBtn.type = 'button';
            navBtn.className = 'rp-pro-nav-btn';
            const span = document.createElement('span');
            span.className = 'rp-nav-label';
            span.textContent = addon.titlePl;
            navBtn.appendChild(span);
        }
        navBtn.classList.add('rp-nav-item');
        navBtn.dataset.tabId = addon.id;
        navBtn.title = addon.titlePl;

        let navCb = null;
        if (typeof addon.getEnabled === 'function') {
            navCb = document.createElement('input');
            navCb.type = 'checkbox';
            navCb.className = 'rp-nav-cb';
            navCb.title = `Włącz / wyłącz: ${addon.titlePl}`;
            try { navCb.checked = Boolean(addon.getEnabled()); } catch (_) {}
            navCb.addEventListener('click', (e) => {
                e.stopPropagation();
            });
            navCb.addEventListener('change', (e) => {
                e.stopPropagation();
                if (typeof addon.setEnabled === 'function') {
                    try { addon.setEnabled(navCb.checked); } catch (err) { console.error('[RopuchAddons] setEnabled error:', addon.id, err); }
                }
                const cur = entryById.get(addon.id);
                if (cur && cur.addon.id === activeAddonId && cur.mounted && typeof cur.addon.onOpen === 'function') {
                    try { cur.addon.onOpen(cur.paneEl); } catch (_) {}
                }
                syncNavChecks();
            });
            navBtn.appendChild(navCb);
        }

        const paneEl = document.createElement('div');
        paneEl.className = `subgroup-content subgroup-${addon.id} rp-addon-pane ${addon.paneClass || ''}`.trim();
        paneEl.style.display = 'none';
        paneEl.addEventListener('change', () => {
            if (navCb && typeof addon.getEnabled === 'function') {
                setTimeout(() => {
                    try { navCb.checked = Boolean(addon.getEnabled()); } catch (_) {}
                }, 0);
            }
        });

        entryById.set(addon.id, { addon, navBtn, navCb, paneEl, mounted: false, catId: cat.id, catLabel: cat.label });
        const catIdx = cat.ids.indexOf(addon.id);
        let inserted = false;
        if (catIdx !== -1) {
            const siblings = grp.listEl.querySelectorAll(':scope > .rp-nav-item');
            for (let i = 0; i < siblings.length; i++) {
                const sibIdx = cat.ids.indexOf(siblings[i].dataset.tabId);
                if (sibIdx !== -1 && sibIdx > catIdx) {
                    grp.listEl.insertBefore(navBtn, siblings[i]);
                    inserted = true;
                    break;
                }
            }
        }
        if (!inserted) grp.listEl.appendChild(navBtn);

        navBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            activateCustomTab(addon.id);
        });
        filterSidebar(refs.searchEl ? refs.searchEl.value : '');
    }

    function tryInjectIntoSettingsWindow() {
        if (injected) return true;
        const eng = W.Engine;
        if (!eng || !eng.settings || typeof eng.settings.getContent !== 'function') return false;

        const $content = eng.settings.getContent();
        const rootEl = $content && $content[0] ? $content[0] : null;
        if (!rootEl) return false;

        const navEl = rootEl.querySelector('.cards-header-wrapper');
        const sampleCard = navEl ? navEl.querySelector('.card') : null;
        const heroOpts = rootEl.querySelector('.hero-options-config');
        if (!navEl || !sampleCard || !heroOpts || !heroOpts.parentElement) return false;

        const sampleGroup = heroOpts.querySelector('.left-column .divide-list-group');
        const sampleItem = heroOpts.querySelector('.left-column .one-item-on-divide-list');
        const sampleSearch = heroOpts.querySelector('.left-column .search-in-left-column');

        injectUnifiedThemeStyles();

        // 1. Trzecia zakładka w górnym pasku okna Ustawień (Game settings | Controls | Dodatki Ropucha)
        const addonsTab = sampleCard.cloneNode(true);
        addonsTab.classList.remove('active', 'general-tab', 'controls-tab', 'GENERAL-tab', 'CONTROLS-tab', 'disabled');
        addonsTab.classList.add('rp-addons-tab');
        const tabLabel = addonsTab.querySelector('.label');
        if (tabLabel) tabLabel.textContent = 'Dodatki Ropucha';
        else addonsTab.textContent = 'Dodatki Ropucha';
        navEl.appendChild(addonsTab);

        // 2. Kontener zbudowany 1:1 na natywnych klasach Margonem NI (bez beżowych przerw)
        const addonsConfigEl = document.createElement('div');
        addonsConfigEl.className = 'rp-addons-config section tabs-content-option';
        addonsConfigEl.innerHTML = `
            <div class="rp-pro-inner left-grouped-list-and-right-description-window hide-right-header hide-left-header">
                <div class="rp-pro-sidebar left-column">
                    <div class="left-column-background interface-element-middle-1-background-stretch"></div>
                    <div class="rp-pro-search-wrap"></div>
                    <div class="rp-pro-list-frame">
                        <div class="rp-pro-nav"></div>
                    </div>
                </div>
                <div class="rp-pro-main left-grouped-list-right-column right-column">
                    <div class="right-column-background interface-element-middle-1-background-stretch"></div>
                    <div class="rp-pro-main-head">
                        <span class="rp-pro-main-title">Dodatki Ropucha</span>
                        <span class="rp-pro-main-cat"></span>
                    </div>
                    <div class="rp-pro-content"></div>
                </div>
                <div class="rp-pro-bottom-bar left-grouped-list-right-column-bottom-row-panel bottom-row-panel">
                    <div class="interface-element-bottom-bar-background-stretch"></div>
                    <div class="rp-pro-sidebar-ver">
                        <span>Ropuch Panel v${W.__ROPUCH_SETTINGS_HOST_VERSION__ || ''}</span>
                    </div>
                </div>
            </div>
        `;
        rootEl.appendChild(addonsConfigEl);

        // Klonujemy prawdziwy pasek wyszukiwania z gry (z natywną lupką i stylami NI)
        const searchWrap = addonsConfigEl.querySelector('.rp-pro-search-wrap');
        let nativeSearchInput = null;
        if (sampleSearch && searchWrap) {
            const clonedSearch = sampleSearch.cloneNode(true);
            nativeSearchInput = clonedSearch.querySelector('input');
            if (nativeSearchInput) {
                nativeSearchInput.value = '';
                nativeSearchInput.placeholder = 'Search';
                nativeSearchInput.addEventListener('input', (e) => {
                    filterSidebar(e.currentTarget.value);
                });
            }
            const clearBtn = clonedSearch.querySelector('.clear-btn, .x-btn');
            if (clearBtn) {
                clearBtn.addEventListener('click', () => {
                    setTimeout(() => {
                        if (nativeSearchInput) nativeSearchInput.value = '';
                        filterSidebar('');
                    }, 10);
                });
            }
            searchWrap.appendChild(clonedSearch);
        } else if (searchWrap) {
            nativeSearchInput = document.createElement('input');
            nativeSearchInput.type = 'text';
            nativeSearchInput.className = 'rp-pro-search';
            nativeSearchInput.placeholder = 'Search';
            nativeSearchInput.autocomplete = 'off';
            nativeSearchInput.addEventListener('input', (e) => {
                filterSidebar(e.currentTarget.value);
            });
            searchWrap.appendChild(nativeSearchInput);
        }

        const sidebarNav = addonsConfigEl.querySelector('.rp-pro-nav');
        const contentEl = addonsConfigEl.querySelector('.rp-pro-content');
        const titleEl = addonsConfigEl.querySelector('.rp-pro-main-title');
        const catEl = addonsConfigEl.querySelector('.rp-pro-main-cat');
        const searchEl = nativeSearchInput;

        catGroups.clear();
        PANEL_CATEGORIES.forEach(cat => {
            let groupEl, headEl, listEl, countEl;
            if (sampleGroup) {
                groupEl = sampleGroup.cloneNode(false);
                groupEl.className = 'divide-list-group rp-pro-cat native-cat' + (panelCollapsed[cat.id] ? ' collapsed' : ' active');
                headEl = sampleGroup.querySelector('.group-header').cloneNode(true);
                const lblEl = headEl.querySelector('.label');
                if (lblEl) lblEl.textContent = cat.label;
                countEl = headEl.querySelector('.amount');
                if (countEl) countEl.textContent = '0';
                listEl = document.createElement('div');
                listEl.className = 'group-list';
            } else {
                groupEl = document.createElement('div');
                groupEl.className = 'rp-pro-cat' + (panelCollapsed[cat.id] ? ' collapsed' : '');
                headEl = document.createElement('button');
                headEl.type = 'button';
                headEl.className = 'rp-pro-cat-head';
                headEl.innerHTML = `<span>${cat.label}</span><span class="rp-pro-cat-right"><span class="rp-pro-cat-count">0</span><span class="rp-pro-cat-arrow">&#9650;</span></span>`;
                countEl = headEl.querySelector('.rp-pro-cat-count');
                listEl = document.createElement('div');
                listEl.className = 'rp-pro-cat-list';
            }
            groupEl.style.display = 'none';

            headEl.addEventListener('click', () => {
                const nowCollapsed = !groupEl.classList.contains('collapsed');
                groupEl.classList.toggle('collapsed', nowCollapsed);
                groupEl.classList.toggle('active', !nowCollapsed);
                panelCollapsed[cat.id] = nowCollapsed;
                savePanelCollapsed();
            });

            groupEl.appendChild(headEl);
            groupEl.appendChild(listEl);
            sidebarNav.appendChild(groupEl);
            catGroups.set(cat.id, { groupEl, listEl, headEl, countEl });
        });

        refs = { rootEl, navEl, addonsTab, addonsConfigEl, sidebarNav, contentEl, titleEl, catEl, searchEl, sampleItem };
        addons.forEach(appendAddonItem);

        addonsTab.addEventListener('click', (e) => {
            e.stopPropagation();
            activateAddonsTopTab();
        });

        navEl.addEventListener('click', (e) => {
            const clickedCard = e.target.closest('.card');
            if (!clickedCard || clickedCard === addonsTab) return;
            deactivateAddonsTopTab();
            const cls = (clickedCard.className || '').toLowerCase();
            const heroEl = rootEl.querySelector('.hero-options-config');
            const hotEl = rootEl.querySelector('.hot-keys-config');
            const isGeneral = cls.includes('general-tab');
            const isControls = cls.includes('controls-tab');
            navEl.querySelectorAll('.card').forEach(c => {
                if (c !== addonsTab) c.classList.toggle('active', c === clickedCard);
            });
            if (heroEl) {
                heroEl.style.display = isGeneral ? '' : 'none';
                heroEl.classList.toggle('active', isGeneral);
            }
            if (hotEl) {
                hotEl.style.display = isControls ? '' : 'none';
                hotEl.classList.toggle('active', isControls);
            }
            setTimeout(notifyScroll, 0);
        }, true);

        if (typeof eng.settings.open === 'function' && !eng.settings.open.__rpWrapped) {
            const origOpen = eng.settings.open.bind(eng.settings);
            const wrappedOpen = function (...args) {
                const res = origOpen(...args);
                setTimeout(notifyScroll, 40);
                if (addonsTab.classList.contains('active') && activeAddonId) {
                    const ent = entryById.get(activeAddonId);
                    if (ent && typeof ent.addon.onOpen === 'function') {
                        try { ent.addon.onOpen(ent.paneEl); } catch (_) {}
                    }
                }
                return res;
            };
            wrappedOpen.__rpWrapped = true;
            eng.settings.open = wrappedOpen;
        }

        injected = true;
        return true;
    }

    function openTab(id) {
        if (W.__ROPUCH_ACCESS_BLOCKED__) return;
        const eng = W.Engine;
        if (!eng || !eng.settings) return;
        try {
            const isOpen = typeof eng.settings.isShow === 'function'
                ? eng.settings.isShow()
                : Boolean(document.querySelector('.settings-window')?.offsetParent);
            if (!isOpen && typeof eng.settings.open === 'function') {
                eng.settings.open();
            }
        } catch (_) {
            try { eng.settings.open?.(); } catch (__) {}
        }
        if (tryInjectIntoSettingsWindow()) {
            activateAddonsTopTab(id);
        } else {
            setTimeout(() => {
                if (tryInjectIntoSettingsWindow()) activateAddonsTopTab(id);
            }, 100);
        }
    }

    W.__ROPUCH_SETTINGS_HOST__ = {
        registerAddon(addon) {
            if (W.__ROPUCH_ACCESS_BLOCKED__) return;
            addons.push(addon);
            if (injected) appendAddonItem(addon);
        },
        openTab,
        notifyScroll,
        syncNavChecks
    };

    const ACCESS_API_URL = 'https://rzabboard.cytr.us/klany/api/ropuch_access.php';
    const ACCESS_CACHE_KEY = 'rp_access_block_v1';

    function applyAccessBlock(reason) {
        W.__ROPUCH_ACCESS_BLOCKED__ = true;
        addons.length = 0;
        document.querySelectorAll('.rp-addons-group, .rp-addons-tab, .rp-addons-config, .rp-addon-pane, #rp-reminder-root, .rp-reminder-floating').forEach(el => el.remove());
        console.warn('[RopuchAddons] Dostęp zablokowany dla tego konta.', reason || '');
    }

    (function initAccountAccessCheckin() {
        let tries = 0;
        const timer = setInterval(async () => {
            tries++;
            const eng = W.Engine;
            const acc = eng?.hero?.d?.account;
            if (acc === undefined || acc === null) {
                if (tries >= 60) clearInterval(timer);
                return;
            }
            clearInterval(timer);
            const accountId = String(acc).replace(/[^0-9]/g, '');
            if (!accountId) return;

            try {
                const cached = JSON.parse(localStorage.getItem(ACCESS_CACHE_KEY) || 'null');
                if (cached && cached.accountId === accountId && cached.blocked) {
                    applyAccessBlock(cached.reason || '');
                }
            } catch (_) {}

            try {
                const nick = String(eng?.hero?.d?.nick || eng?.hero?.nick || '');
                const world = String(eng?.worldConfig?.getWorldName?.() || location.hostname.split('.')[0] || '');
                const res = await fetch(ACCESS_API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        action: 'checkin',
                        account_id: accountId,
                        nick,
                        world,
                        version: W.__ROPUCH_SETTINGS_HOST_VERSION__ || ''
                    })
                });
                const data = await res.json();
                if (data && data.ok) {
                    const blocked = !!data.blocked;
                    const reason = String(data.reason || '');
                    try {
                        localStorage.setItem(ACCESS_CACHE_KEY, JSON.stringify({ accountId, blocked, reason, ts: Date.now() }));
                    } catch (_) {}
                    const wasBlocked = !!W.__ROPUCH_ACCESS_BLOCKED__;
                    if (blocked) {
                        applyAccessBlock(reason);
                    } else {
                        W.__ROPUCH_ACCESS_BLOCKED__ = false;
                        if (wasBlocked) {
                            location.reload();
                        }
                    }
                }
            } catch (_) {}
        }, 500);
    })();

    const hostBootTimer = setInterval(() => {
        if (W.__ROPUCH_ACCESS_BLOCKED__) { clearInterval(hostBootTimer); return; }
        const eng = W.Engine;
        if (!eng || !eng.settings || !eng.allInit) return;
        clearInterval(hostBootTimer);
        if (!tryInjectIntoSettingsWindow() && typeof eng.settings.open === 'function' && !eng.settings.open.__rpLazyInit) {
            const origOpen = eng.settings.open.bind(eng.settings);
            const lazyOpen = function (...args) {
                const r = origOpen(...args);
                tryInjectIntoSettingsWindow();
                return r;
            };
            lazyOpen.__rpLazyInit = true;
            eng.settings.open = lazyOpen;
        }
    }, 350);
})();

// =============================================================================
// MODUŁ 1: [Ropuch] LL na czacie (v7.5.2)
// =============================================================================
(function () {
    'use strict';
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;

    // Natychmiastowe ukrycie pływającego okna Lootloga (brak mignięcia na starcie i po relogu)
    try {
        const earlyStyle = document.createElement('style');
        earlyStyle.id = 'll-early-dock-protection';
        earlyStyle.textContent = `
            html:not(.ll-undocked) #ll-chat:not(.ll-docked-active),
            html:not(.ll-undocked) [data-ll-draggable-window="chat"]:not(.ll-docked-active),
            html:not(.ll-undocked) .ll-docked-offscreen {
                position: fixed !important;
                left: -9999px !important;
                top: -9999px !important;
                opacity: 0 !important;
                visibility: hidden !important;
                pointer-events: none !important;
                z-index: -100 !important;
            }
        `;
        (document.head || document.documentElement).appendChild(earlyStyle);
    } catch (e) {}

    // =========================================================================
    // 0. STAŁE I USTAWIENIA
    // =========================================================================
    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;

    const STORAGE_KEY = 'll_in_game_chat_settings_v59';
    const STORAGE_CHAT_KEY = 'll_chat_history_cache_v701';
    const CHANNEL_LL = 'LOOTLOG';
    const MAX_ENTRIES = 150;            // Limit wpisów w pamięci / na czacie gry
    const PERSIST_ENTRIES = 100;        // Ile wpisów zapisujemy na relog
    const PERSIST_MAX_AGE_MS = 2 * 3600 * 1000;
    const SCAN_DELAY_MS = 250;          // Debounce skanowania okna Lootloga
    const NPC_GROUP_WINDOW_MS = 60000;  // Jak w Lootlogu (fallback DOM)
    const NPC_CDN = 'https://micc.garmory-cdn.cloud/obrazki/npc/';

    // 1:1 z @lootlog/schema/npc-appearance (DEFAULT_NPC_TYPE_COLORS)
    const DEFAULT_NPC_COLORS = {
        ELITE: '#84CC16',
        ELITE2: '#DB5ABA',
        ELITE3: '#A855F7',
        HERO: '#F98948',
        EVENT_HERO: '#EAB308',
        COLOSSUS: '#218380',
        TITAN: '#194894',
        HERO_TRACKER: '#10B981'
    };
    const ELITE_TYPES = new Set(['ELITE', 'ELITE2', 'ELITE3', 'COMMON', 'NPC']);
    const TYPE_LABELS = [
        ['TITAN', 'Tytan'], ['COLOSSUS', 'Kolos'], ['HERO', 'Heros'], ['EVENT_HERO', 'Heros eventowy'],
        ['ELITE3', 'Elita III'], ['ELITE2', 'Elita II'], ['ELITE', 'Elita'], ['HERO_TRACKER', 'Tropiciel herosów']
    ];
    const HIGHLIGHT_MINUTES_OPTIONS = [1, 2, 3, 5, 10, 15, 30];
    const HL_STYLES = [['pulse', 'Pulsująca poświata'], ['frame', 'Stała ramka'], ['fill', 'Wypełnienie + ramka']];
    const HL_COLORS = [['type', 'kolor typu potwora'], ['#EF4444', 'czerwony'], ['#FACC15', 'żółty'], ['#22C55E', 'zielony'], ['#38BDF8', 'niebieski'], ['#FFFFFF', 'biały']];
    const HL_SPEEDS = [['slow', 'wolne', '2.4s'], ['normal', 'normalne', '1.4s'], ['fast', 'szybkie', '0.8s']];
    const HL_SCOPES = [['card', 'tylko karta potwora'], ['message', 'cała wiadomość']];

    const defaultSettings = {
        enabled: false,              // Główny przełącznik modułu LL na czacie
        dockWindowInTab: true,       // Okno czatu Lootloga w zakładce [LL]
        mirrorToClan: true,          // Pokazuj na czacie Klanowym
        mirrorToGeneral: true,       // Pokazuj na czacie Ogólnym
        mirrorToLocal: true,         // Pokazuj na czacie Lokalnym
        defaultChannel: 'LAST',      // Domyślny kanał przy powrocie z [LL] (LAST = ostatni)
        redirectSlashFromLootlog: true, // Przekieruj komendy /... z okna Lootloga na czat gry
        filterCurrentWorld: true,    // Filtruj wiadomości po aktualnym świecie gry
        hiddenGuilds: [],            // Ukryte gildie / serwery Lootloga
        mirrorHeroes: true,          // Herosi, tytani, kolosi, tropiciele
        mirrorE2: true,              // Elity / E2 / E3
        mirrorLocations: true,       // Udostępnione lokacje
        mirrorConversations: true,   // Zwykłe wiadomości
        showCharacter: true,         // Pokazuj postać autora (nick + lvl/prof)
        highlightMentions: true,     // Wyróżniaj wiadomości z moją wzmianką (@nick / @rola)
        quickGoButton: true,         // Przycisk „idę” przy potworach
        quickGoText: 'ide',          // Treść szybkiej odpowiedzi
        highlightTypes: ['TITAN', 'COLOSSUS', 'HERO', 'EVENT_HERO'], // Podświetlane typy potworów
        highlightMinutes: 3,         // Jak długo podświetlać od zgłoszenia
        hlStyle: 'pulse',            // pulse | frame | fill
        hlColor: 'type',             // 'type' = kolor typu potwora albo #RRGGBB
        hlSpeed: 'normal',           // slow | normal | fast
        hlScope: 'card',             // card = tylko karta | message = cała wiadomość
        hlBlur: 10,                  // Rozmycie poświaty (px)
        hlSpread: 1,                 // Rozlanie poświaty (px)
        hlOpacity: 100,              // Siła poświaty / wypełnienia (%)
        hlBorder: 1,                 // Grubość ramki (px)
        hlGlowOut: false             // Poświata na zewnątrz karty
    };

    let settings = loadSettings();
    if (!settings.enabled || !settings.dockWindowInTab) {
        try { document.documentElement.classList.add('ll-undocked'); } catch (e) {}
    }

    function loadSettings() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return Object.assign({}, defaultSettings, JSON.parse(raw));
        } catch (e) {}
        return Object.assign({}, defaultSettings);
    }

    function saveSettings() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) {}
    }

    function getEng() {
        return W.Engine || (typeof W.getEngine === 'function' ? W.getEngine() : null);
    }

    function gameMessage(txt) {
        try { if (typeof W.message === 'function') W.message(txt); } catch (e) {}
    }

    function escapeHtml(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function pad2(n) { return n < 10 ? '0' + n : String(n); }

    function hexToRgba(hex, alpha) {
        let c = String(hex || '').replace('#', '').trim();
        if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
        if (!/^[0-9a-f]{6}$/i.test(c)) return `rgba(255,255,255,${alpha})`;
        return `rgba(${parseInt(c.slice(0, 2), 16)},${parseInt(c.slice(2, 4), 16)},${parseInt(c.slice(4, 6), 16)},${alpha})`;
    }

    function normKey(s) {
        return String(s || '').toLowerCase().normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/[^a-z0-9]/g, '');
    }

    // =========================================================================
    // 1. STYLE
    // =========================================================================
    function injectStyles() {
        if (document.getElementById('ll-chat-integrator-styles')) return;
        const style = document.createElement('style');
        style.id = 'll-chat-integrator-styles';
        style.textContent = `
            .ll-options-popup { z-index: 99999 !important; }
            .new-chat-window { max-width: 100% !important; overflow: hidden !important; box-sizing: border-box !important; }
            .new-chat-window > .chat-message-wrapper { max-width: 100% !important; min-width: 0 !important; }
            .new-chat-window > .border { pointer-events: none !important; }

            .new-chat-window .chat-channel-card-wrapper.tabs-nav {
                display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important;
                align-items: center !important; justify-content: space-between !important;
                width: 100% !important; max-width: 100% !important; height: 26px !important; min-height: 26px !important;
                box-sizing: border-box !important; overflow: visible !important; padding: 1px 2px !important; gap: 1px !important;
                background: #18181b !important; border-bottom: 1px solid #27272a !important;
                position: relative !important; z-index: 10000 !important;
            }
            .new-chat-window .chat-channel-card-wrapper.tabs-nav > .chat-channel-card.card {
                flex: 1 1 0px !important; width: auto !important; min-width: 0px !important;
                max-width: calc((100% - 8px) / 9) !important; height: 24px !important; margin: 0 !important; padding: 0 !important;
                box-sizing: border-box !important; display: flex !important; align-items: center !important; justify-content: center !important;
                position: relative !important; cursor: pointer !important; z-index: 10001 !important; pointer-events: auto !important;
            }
            .new-chat-window .chat-channel-card-wrapper.tabs-nav > .chat-channel-card.card > .chat-channel-card-icon {
                transform: scale(0.85) !important; transform-origin: center center !important; flex-shrink: 0 !important; pointer-events: none !important;
            }
            .chat-channel-card-wrapper .chat-channel-card.LOOTLOG-channel {
                cursor: pointer !important; user-select: none; background: #27272a !important; border: 1px solid #3f3f46 !important;
                border-radius: 2px !important; transition: background 0.15s ease, border-color 0.15s ease;
                position: relative !important; z-index: 10002 !important; pointer-events: auto !important;
            }
            .chat-channel-card.LOOTLOG-channel * { pointer-events: none !important; }
            .chat-channel-card.LOOTLOG-channel .chat-channel-not-read-counter { display: none !important; }
            .chat-channel-card-wrapper .chat-channel-card.LOOTLOG-channel:hover { background: #3f3f46 !important; border-color: #52525b !important; }
            .chat-channel-card-wrapper .chat-channel-card.LOOTLOG-channel.active { background: #52525b !important; border-color: #71717a !important; }
            .chat-channel-card.LOOTLOG-channel .ll-tab-label {
                font-family: inherit; font-size: 10px; font-weight: 700; color: #d4d4d8; text-shadow: 0 1px 1px #000; line-height: 1;
            }
            .chat-channel-card.LOOTLOG-channel.active .ll-tab-label { color: #fff; }

            .new-chat-window.ll-tab-mode-active > .chat-message-wrapper,
            .new-chat-window.ll-tab-mode-active > .chat-input-wrapper { visibility: hidden !important; pointer-events: none !important; }

            .ll-box-docked-style {
                border-radius: 0 !important; border: none !important; background: rgba(14,14,16,0.98) !important; box-shadow: none !important;
                width: 100% !important; height: 100% !important; max-height: 100% !important; box-sizing: border-box !important;
            }

            html:not(.ll-undocked) #ll-chat:not(.ll-docked-active),
            html:not(.ll-undocked) [data-ll-draggable-window="chat"]:not(.ll-docked-active),
            .ll-docked-offscreen {
                position: fixed !important; left: -9999px !important; top: -9999px !important; opacity: 0 !important;
                visibility: hidden !important; pointer-events: none !important; z-index: -100 !important;
            }
            .ll-root-passthru {
                z-index: auto !important;
            }
            .ll-root-passthru > [data-ll-draggable-window]:not([data-ll-draggable-window="chat"]):not(.ll-docked-offscreen) {
                z-index: 400 !important;
            }
            .ll-root-passthru > *:not(#ll-chat):not([data-ll-draggable-window]):not(.ll-docked-offscreen) {
                z-index: 500 !important;
            }
            .ll-docked-active {
                position: fixed !important; display: block !important; visibility: visible !important; opacity: 1 !important; pointer-events: auto !important;
                transform: none !important;
                left: var(--ll-dock-left, 0px) !important;
                top: var(--ll-dock-top, 0px) !important;
                width: var(--ll-dock-w, 260px) !important;
                height: var(--ll-dock-h, 300px) !important;
                min-width: 0px !important;
                max-width: var(--ll-dock-w, 260px) !important;
                max-height: var(--ll-dock-h, 300px) !important;
                z-index: var(--ll-dock-z, 1) !important;
            }

            .new-chat-message.ll-mirrored-message {
                display: block !important; margin-top: 2px !important; margin-bottom: 2px !important; margin-right: 4px !important; background: transparent !important;
                border: none !important; box-sizing: border-box !important; width: auto !important; max-width: calc(100% - 4px) !important; min-width: 0 !important;
                padding-right: 0 !important; color: #e4e4e7 !important; line-height: 1.3 !important;
                position: relative !important; font-family: inherit !important;
                contain: content;
            }
            .ll-msg-header-line { font-size: inherit; line-height: 1.25; margin-bottom: 2px; word-break: break-word; }
            .ll-msg-time { color: #d4d4d8 !important; font-weight: 600; margin-right: 3px; }
            .ll-msg-subtle-badge { color: #a1a1aa !important; font-size: inherit; font-weight: 700; margin-right: 4px; cursor: pointer; }
            .ll-msg-subtle-badge:hover { color: #e4e4e7 !important; }
            .ll-msg-author { font-weight: 700 !important; cursor: pointer; }
            .ll-msg-author:hover { text-decoration: underline; }
            .ll-msg-char { color: #a1a1aa !important; font-size: 10px; font-weight: 400; }
            .ll-msg-char b { color: #d4d4d8 !important; font-weight: 600; }
            .ll-msg-colon { margin-right: 4px; font-weight: 700; }
            .ll-msg-body-text { color: #f4f4f5 !important; font-size: inherit; word-break: break-word; }
            .ll-msg-notif { color: #f472b6 !important; font-weight: 700; }
            .ll-msg-mention { font-weight: 700; background: rgba(255,255,255,0.10); border-radius: 2px; padding: 0 2px; }
            .ll-msg-mention.ll-me { background: rgba(255,255,255,0.16); box-shadow: 0 0 0 1px rgba(255,255,255,0.25); }
            .new-chat-message.ll-mirrored-message.ll-mention-me { background: rgba(250,204,21,0.10) !important; box-shadow: inset 2px 0 0 #facc15 !important; }
            .ll-msg-guild { color: #a1a1aa !important; font-weight: 700; margin-right: 3px; }

            .ll-event-npc-strip {
                display: flex !important; align-items: center !important; gap: 6px !important;
                margin: 2px 0 3px 0 !important; padding: 5px 6px !important; border-radius: 6px !important; box-sizing: border-box !important;
                width: 100% !important; max-width: 100% !important; min-width: 0 !important; overflow: hidden !important;
                border: 1px solid transparent;
            }
            .ll-event-npc-strip img { width: 28px !important; height: 28px !important; border-radius: 4px !important; object-fit: contain !important; flex-shrink: 0 !important; }
            .ll-event-npc-details { flex: 1 !important; min-width: 0 !important; overflow: hidden !important; display: flex !important; flex-direction: column !important; gap: 1px !important; }
            .ll-event-npc-title-row { display: block !important; line-height: 1.25 !important; min-width: 0 !important; }
            .ll-nw { white-space: nowrap !important; }
            .ll-event-npc-title-row, .ll-event-npc-location { overflow-wrap: anywhere !important; }
            .ll-event-npc-strip.ll-hl {
                position: relative !important; outline: var(--ll-hl-bw, 1px) solid var(--ll-hl) !important;
                outline-offset: calc(-1 * var(--ll-hl-bw, 1px)) !important;
            }
            .ll-event-npc-strip.ll-hl::after {
                content: ''; position: absolute; inset: 0; border-radius: 6px; pointer-events: none;
                box-shadow: inset 0 0 var(--ll-hl-blur, 10px) var(--ll-hl-spread, 1px) var(--ll-hl);
                opacity: var(--ll-hl-op, 1);
            }
            .ll-event-npc-strip.ll-hl-pulse::after { will-change: opacity; animation: ll-hl-pulse var(--ll-hl-dur, 1.4s) ease-in-out infinite; }
            .ll-event-npc-strip.ll-hl-fill::after { background: var(--ll-hl-fillbg); }
            .ll-event-npc-strip.ll-hl-out::after { box-shadow: 0 0 var(--ll-hl-blur, 10px) var(--ll-hl-spread, 1px) var(--ll-hl); }
            .ll-event-npc-strip.ll-hl-out { overflow: visible !important; }
            .new-chat-message.ll-mirrored-message.ll-hl-outmsg { contain: none !important; }
            .new-chat-message.ll-mirrored-message.ll-hl-msg { background: var(--ll-hl-bg) !important; border-radius: 4px !important; }
            @keyframes ll-hl-pulse { 0%, 100% { opacity: calc(var(--ll-hl-op, 1) * 0.15); } 50% { opacity: var(--ll-hl-op, 1); } }
            .ll-event-npc-name { font-weight: 700 !important; font-size: 11.5px !important; word-break: normal !important; overflow-wrap: break-word !important; }
            .ll-event-npc-side { display: flex !important; flex-direction: column !important; align-items: flex-end !important; gap: 3px !important; flex-shrink: 0 !important; max-width: 56px !important; }
            .ll-event-npc-lvl { color: #9ca3af !important; font-size: 10.5px !important; white-space: nowrap !important; flex-shrink: 0 !important; }
            .ll-event-npc-location { color: #9ca3af !important; font-size: 10px !important; line-height: 1.25 !important; }
            .ll-event-npc-pill {
                background: #ef4444 !important; color: #fff !important; font-family: inherit !important; font-size: 9.5px !important;
                font-weight: 700 !important; padding: 1px 6px !important; border-radius: 9999px !important; line-height: 1.2 !important; flex-shrink: 0 !important;
            }
            .ll-go-btn {
                flex-shrink: 0 !important; cursor: pointer !important; font-family: inherit !important; font-size: 10px !important;
                font-weight: 700 !important; line-height: 1 !important; padding: 4px 6px !important; border-radius: 4px !important;
                color: #e4e4e7 !important; background: rgba(39,39,42,0.9) !important; border: 1px solid #52525b !important;
                user-select: none !important; pointer-events: auto !important;
                max-width: 56px !important; overflow: hidden !important; text-overflow: ellipsis !important; white-space: nowrap !important;
                box-sizing: border-box !important;
            }
            .ll-go-btn:hover { background: #3f3f46 !important; color: #fff !important; border-color: #71717a !important; }
            .ll-go-btn.ll-go-busy { opacity: 0.6 !important; cursor: wait !important; }
            .ll-go-btn.ll-go-ok { background: rgba(22,101,52,0.9) !important; border-color: #22c55e !important; color: #fff !important; }
            .ll-go-btn.ll-go-err { background: rgba(127,29,29,0.9) !important; border-color: #ef4444 !important; color: #fff !important; }
            #ll-char-tooltip {
                position: fixed; z-index: 99999; pointer-events: none; display: none; align-items: center; gap: 6px;
                background: #09090b; border: 1px solid #3f3f46; border-radius: 6px; padding: 4px 8px;
                box-shadow: 0 6px 18px rgba(0,0,0,0.75); color: #f4f4f5; font-family: inherit; font-size: 11px; font-weight: 700;
                white-space: nowrap; line-height: 1.2;
            }
            #ll-char-tooltip .ll-char-sprite {
                width: 20px; height: 20px; flex-shrink: 0; border-radius: 3px;
                background-size: 600% auto; background-position: -5px -2px; background-repeat: no-repeat;
                image-rendering: pixelated;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    // =========================================================================
    // 2. MOST DO REACTA LOOTLOGA (dane wiadomości bez zgadywania z DOM)
    // =========================================================================
    let reactPropsKey = null;

    function getReactProps(el) {
        if (!el) return null;
        if (reactPropsKey && el[reactPropsKey]) return el[reactPropsKey];
        for (const k in el) {
            if (k.startsWith('__reactProps$')) {
                reactPropsKey = k;
                return el[k];
            }
        }
        return null;
    }

    function findElementInChildren(children, test, depth) {
        if (!children || depth > 6) return null;
        if (Array.isArray(children)) {
            for (let i = 0; i < children.length; i++) {
                const r = findElementInChildren(children[i], test, depth + 1);
                if (r) return r;
            }
            return null;
        }
        if (typeof children !== 'object' || !children.props) return null;
        if (test(children.props)) return children.props;
        return findElementInChildren(children.props.children, test, depth + 1);
    }

    const isMessageProps = p => p && p.message && typeof p.message === 'object' && typeof p.message.id === 'string' && p.message.timestamp;

    function readRowProps(row) {
        const props = getReactProps(row);
        if (!props) return null;
        return findElementInChildren(props.children, isMessageProps, 0);
    }

    // --- Klasyfikacja NPC: 1:1 z @lootlog/domain/npc-type (getNpcType) ---
    function normalizeNpcIcon(icon) {
        const rel = String(icon || '').replace(/^(?:(?:(?:[a-z][a-z\d+.-]*:)?\/\/[^/?#]*)?\/obrazki\/npc\/)+/i, '');
        return rel.startsWith('/') ? rel.slice(1) : rel;
    }

    function npcIconUrl(icon) {
        if (!icon) return '';
        if (/^(?:https?:)?\/\//i.test(icon)) return icon;
        return NPC_CDN + normalizeNpcIcon(icon);
    }

    function getNpcType(npc) {
        const wt = +npc.wt || 0;
        const type = npc.type;
        if (npc.name && /(?:^|\s)(?:Tropiciel Herosów|Hero Hunter)$/u.test(String(npc.name).trim())) return 'HERO_TRACKER';
        if (type === 0 && wt > 29 && wt < 80) return 'ELITE3';
        if ((type === 5 || type === 0) && !npc.prof) return 'NPC';
        if (wt > 99) return 'TITAN';
        if (wt > 89) return 'COLOSSUS';
        if (wt > 79 && wt < 90) {
            const ev = npc.isHeroFromEvent === true || (npc.icon && normalizeNpcIcon(npc.icon).startsWith('hev/'));
            return ev ? 'EVENT_HERO' : 'HERO';
        }
        if (wt > 29) return 'ELITE3';
        if (wt >= 20) return 'ELITE2';
        if (wt > 9) return 'ELITE';
        return 'COMMON';
    }

    let npcColors = Object.assign({}, DEFAULT_NPC_COLORS);
    let npcColorsSig = '';

    function absorbNpcColors(c) {
        if (!c || typeof c !== 'object') return false;
        const sig = Object.keys(DEFAULT_NPC_COLORS).map(k => c[k] || '').join('|');
        if (sig === npcColorsSig) return false;
        npcColorsSig = sig;
        const next = Object.assign({}, DEFAULT_NPC_COLORS);
        for (const k of Object.keys(DEFAULT_NPC_COLORS)) {
            if (typeof c[k] === 'string' && /^#[0-9a-f]{6}$/i.test(c[k])) next[k] = c[k].toUpperCase();
        }
        npcColors = next;
        return true;
    }

    function colorForType(t) {
        return npcColors[t] || DEFAULT_NPC_COLORS[t] || '#DB5ABA';
    }

    // =========================================================================
    // 3. MODEL WPISU
    // =========================================================================
    function timeFromEpoch(ms) {
        const d = new Date(ms);
        const h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
        return { timeStr: pad2(h) + ':' + pad2(m) + ':' + pad2(s), timeSec: h * 3600 + m * 60 + s };
    }

    const LOCATION_RE = /\(\s*\d+\s*,\s*\d+\s*\)/;

    const knownGuilds = new Map(); // guildName -> Set(worlds)

    function scanLootlogServers() {
        const ll = findLL();
        if (!ll || !ll.box) return;
        const imgs = ll.box.querySelectorAll('button img[alt], [role="tab"] img[alt], [role="button"] img[alt]');
        for (let i = 0; i < imgs.length; i++) {
            const alt = (imgs[i].getAttribute('alt') || '').trim();
            if (alt && !/^(wszystkie|all|\*)$/i.test(alt) && !knownGuilds.has(alt)) {
                knownGuilds.set(alt, new Set());
            }
        }
        const btns = ll.box.querySelectorAll('button, [role="tab"]');
        for (let i = 0; i < btns.length; i++) {
            const p = getReactProps(btns[i]);
            if (p) {
                const gName = (p.guild && p.guild.name) || p.guildName || '';
                if (gName && !knownGuilds.has(gName)) knownGuilds.set(gName, new Set());
            }
            const lbl = (btns[i].getAttribute('aria-label') || btns[i].getAttribute('title') || '').trim();
            if (lbl && btns[i].querySelector('img') && !/^(wszystkie|all|\*|czat|chat)$/i.test(lbl) && !knownGuilds.has(lbl)) {
                knownGuilds.set(lbl, new Set());
            }
        }
    }

    function getCurrentWorld() {
        try {
            const eng = getEng();
            const w = eng && eng.worldConfig && typeof eng.worldConfig.getWorldName === 'function'
                ? eng.worldConfig.getWorldName() : '';
            return String(w || '').trim().toLowerCase();
        } catch (e) { return ''; }
    }

    function entryFromReact(p) {
        const msg = p.message;
        const epochMs = Date.parse(msg.timestamp) || Date.now();
        const t = timeFromEpoch(epochMs);
        const cd = msg.characterData || null;
        const member = p.member || null;
        const author = (member && member.name) || (cd && cd.nick) || '?';
        const authorColor = member && member.color ? '#' + Number(member.color).toString(16).padStart(6, '0') : '#FFFFFF';
        const guildName = p.guildName || '';
        const world = String((cd && cd.world) || msg.world || p.world || '').trim().toLowerCase();

        if (guildName) {
            let ws = knownGuilds.get(guildName);
            if (!ws) { ws = new Set(); knownGuilds.set(guildName, ws); }
            if (world) ws.add(world);
        }

        if (p.npcTypeColors) absorbNpcColors(p.npcTypeColors);

        const e = {
            id: msg.id,
            epochMs,
            timeSec: t.timeSec,
            timeStr: t.timeStr,
            author,
            authorColor,
            guild: p.all ? guildName : '',
            guildName,
            guildId: msg.guildId || p.guildId || '',
            world,
            char: cd ? {
                nick: cd.nick,
                lvl: cd.lvl,
                prof: cd.prof,
                icon: cd.icon ? (/^(?:https?:)?\/\//i.test(cd.icon) ? cd.icon : 'https://micc.garmory-cdn.cloud/obrazki/postacie/' + String(cd.icon).replace(/^\/+/, '').replace(/^obrazki\/postacie\//i, '')) : ''
            } : null,
            text: '',
            notif: false,
            npc: null,
            count: 1,
            kind: 'text',
            src: 'react'
        };

        if (msg.type === 'NPC' && msg.npc) {
            const n = msg.npc;
            e.kind = 'npc';
            e.count = +p.count || 1;
            const coords = (n.x !== undefined && n.y !== undefined) ? `(${n.x}, ${n.y})` : '';
            e.npc = {
                name: n.name,
                lvl: n.lvl,
                prof: n.prof || '',
                loc: [String(n.location || '').trim(), coords].filter(Boolean).join(' '),
                type: getNpcType(n),
                icon: n.icon ? npcIconUrl(n.icon) : ''
            };
        } else {
            e.text = String(msg.message || '');
            e.notif = msg.type === 'NOTIFICATION';
            e.mentions = findMentions(e.text, p.mentionContext);
            e.mentionsMe = e.mentions.some(m => m.me);
            if (!e.notif && LOCATION_RE.test(e.text)) e.kind = 'location';
        }
        return e;
    }

    function computeEpochFromClock(hh, mm, ss) {
        const now = new Date();
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, ss || 0, 0);
        if (d.getTime() > now.getTime() + 120000) d.setDate(d.getDate() - 1);
        return d.getTime();
    }

    function guessTypeFromImg(src) {
        const s = String(src || '').toLowerCase();
        if (s.includes('/tyt/')) return 'TITAN';
        if (s.includes('/kol/')) return 'COLOSSUS';
        if (s.includes('/hev/')) return 'EVENT_HERO';
        if (s.includes('/her/')) return 'HERO';
        if (s.includes('/e3/')) return 'ELITE3';
        return 'ELITE2';
    }

    function entryFromDom(row) {
        const raw = (row.textContent || '').replace(/\s+/g, ' ').trim();
        const hm = raw.match(/^\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]\s*(?:\[[^\]]+\]\s*)?([^:]{1,40}?):\s*([\s\S]*)$/);
        if (!hm) return null;
        const epochMs = computeEpochFromClock(+hm[1], +hm[2], hm[3] ? +hm[3] : 0);
        const t = timeFromEpoch(epochMs);
        const author = hm[4].trim();
        let rest = hm[5].trim();
        const img = row.querySelector('img');
        const e = {
            id: '', epochMs, timeSec: t.timeSec, timeStr: t.timeStr, author, authorColor: '#FFFFFF',
            guild: '', char: null, text: '', notif: false, npc: null, count: 1, kind: 'text', src: 'dom'
        };
        const colored = row.querySelector('[style*="color"]');
        if (colored && colored.style && colored.style.color) e.authorColor = colored.style.color;

        const badge = rest.match(/\bx(\d+)\b/i);
        if (badge) { e.count = +badge[1]; rest = rest.replace(badge[0], ' ').replace(/\s+/g, ' ').trim(); }

        const lvl = rest.match(/\(\s*(\d+)\s*([a-z]*)\s*\)/i);
        if (img && lvl) {
            e.kind = 'npc';
            e.npc = {
                name: rest.slice(0, lvl.index).trim(),
                lvl: +lvl[1],
                prof: lvl[2] || '',
                loc: rest.slice(lvl.index + lvl[0].length).trim(),
                type: guessTypeFromImg(img.src),
                icon: img.src
            };
        } else {
            e.text = rest;
            if (/^\[P\]/.test(rest)) { e.notif = true; e.text = rest.replace(/^\[P\]\s*/, ''); }
            else if (LOCATION_RE.test(rest)) e.kind = 'location';
        }
        e.id = 'dom:' + normKey(author) + ':' + Math.floor(epochMs / 60000) + ':' +
            (e.npc ? normKey(e.npc.name) + ':' + normKey(e.npc.loc) : normKey(e.text.slice(0, 40)));
        return e;
    }

    // =========================================================================
    // 4. RENDEROWANIE WPISÓW W CZACIE GRY
    // =========================================================================
    function formatCharacter(e) {
        if (!settings.showCharacter || !e.char || !e.char.nick) return '';
        const c = e.char;
        const lvlProf = (c.lvl ? String(c.lvl) : '') + (c.prof || '');
        const same = normKey(c.nick) === normKey(e.author);
        const title = `Postać: ${c.nick}${lvlProf ? ' (' + lvlProf + ')' : ''}`;
        const inner = same
            ? (lvlProf ? `(${escapeHtml(lvlProf)})` : '')
            : `(<b>${escapeHtml(c.nick)}</b>${lvlProf ? ' ' + escapeHtml(lvlProf) : ''})`;
        if (!inner) return '';
        return ` <span class="ll-msg-char" title="${escapeHtml(title)}">${inner}</span>`;
    }

    const MENTION_BOUNDARY = /[\s.,!?;:()[\]{}"'`<>/\\|]/;
    const isBoundary = c => c === undefined || MENTION_BOUNDARY.test(c);
    const normMention = v => String(v || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
    const mentionEntityCache = new WeakMap();

    function mentionEntities(ctx) {
        if (!ctx || typeof ctx !== 'object') return [];
        const cached = mentionEntityCache.get(ctx);
        if (cached) return cached;
        const map = new Map();
        const add = (names, me, colors) => (Array.isArray(names) ? names : []).forEach(name => {
            const n = normMention(name);
            if (!n) return;
            const color = colors && colors[n] ? '#' + colors[n] : null;
            const ex = map.get(n);
            if (ex) { ex.me = ex.me || me; ex.color = ex.color || color; return; }
            map.set(n, { name: String(name), norm: n, me, color });
        });
        add(ctx.memberNames, false, ctx.memberColorsByName);
        add(ctx.roleNames, false, ctx.roleColorsByName);
        add(ctx.currentUserNames, true, ctx.memberColorsByName);
        add(ctx.currentUserRoleNames, true, ctx.roleColorsByName);
        const list = Array.from(map.values()).sort((a, b) => b.name.length - a.name.length);
        mentionEntityCache.set(ctx, list);
        return list;
    }

    function findMentions(text, ctx) {
        if (!text || text.indexOf('@') === -1) return [];
        const ents = mentionEntities(ctx);
        if (!ents.length) return [];
        const lower = text.toLocaleLowerCase();
        const out = [];
        let i = text.indexOf('@');
        while (i !== -1) {
            let next = i + 1;
            if (i === 0 || isBoundary(text[i - 1])) {
                for (const en of ents) {
                    const end = i + 1 + en.name.length;
                    if (lower.slice(i + 1, end) !== en.norm || !isBoundary(text[end])) continue;
                    out.push({ s: i, e: end, c: en.color, me: en.me });
                    next = end;
                    break;
                }
            }
            i = text.indexOf('@', next);
        }
        return out;
    }

    function formatText(txt, mentions) {
        if (!mentions || !mentions.length) return escapeHtml(txt);
        let html = '', cur = 0;
        for (const m of mentions) {
            if (m.s < cur) continue;
            html += escapeHtml(txt.slice(cur, m.s));
            const style = m.c ? ` style="color:${escapeHtml(m.c)} !important;"` : '';
            html += `<span class="ll-msg-mention${m.me ? ' ll-me' : ''}"${style}>${escapeHtml(txt.slice(m.s, m.e))}</span>`;
            cur = m.e;
        }
        return html + escapeHtml(txt.slice(cur));
    }

    function buildHtml(e) {
        const charTip = (e.char && e.char.nick)
            ? `${e.char.nick}${(e.char.lvl || e.char.prof) ? ' (' + (e.char.lvl || '') + (e.char.prof || '') + ')' : ''}`
            : '';
        const charIcon = (e.char && e.char.icon) ? e.char.icon : '';
        const head =
            `<span class="ll-msg-time">[${escapeHtml(e.timeStr)}]</span>` +
            `<span class="ll-msg-subtle-badge" data-ll-act="open" title="Otwórz czat Lootloga">[LL]</span>` +
            (e.guild ? `<span class="ll-msg-guild">[${escapeHtml(e.guild)}]</span>` : '') +
            `<span class="ll-msg-author" data-ll-act="open"${charTip ? ` data-ll-char="${escapeHtml(charTip)}"` : ''}${charIcon ? ` data-ll-char-icon="${escapeHtml(charIcon)}"` : ''} style="color:${escapeHtml(e.authorColor)} !important;">${escapeHtml(e.author)}</span>` +
            formatCharacter(e) +
            `<span class="ll-msg-colon" style="color:${escapeHtml(e.authorColor)} !important;">:</span>`;

        if (e.kind === 'npc' && e.npc) {
            const n = e.npc;
            const color = colorForType(n.type);
            const lvl = (n.lvl ? `(${escapeHtml(String(n.lvl) + (n.prof || ''))})` : '');
            const go = settings.quickGoButton
                ? `<span class="ll-go-btn" data-ll-act="go" title="Wyślij „${escapeHtml(settings.quickGoText)}” na czat Lootloga">${escapeHtml(settings.quickGoText)}</span>`
                : '';
            return `<div class="ll-msg-header-line">${head}</div>` +
                `<div class="ll-event-npc-strip" style="background:${hexToRgba(color, 0.14)} !important;border-color:${hexToRgba(color, 0.4)} !important;">` +
                (n.icon ? `<img src="${escapeHtml(n.icon)}" alt="" loading="lazy" decoding="async">` : '') +
                `<div class="ll-event-npc-details"><div class="ll-event-npc-title-row">` +
                nameWithLevel(n.name, lvl, color) +
                `</div>` +
                (n.loc ? `<span class="ll-event-npc-location">${escapeHtml(n.loc)}</span>` : '') +
                `</div>` +
                ((e.count > 1 || go) ? `<div class="ll-event-npc-side">` +
                    (e.count > 1 ? `<span class="ll-event-npc-pill">x${e.count}</span>` : '') + go + `</div>` : '') +
                `</div>`;
        }

        const body = (e.notif ? '<span class="ll-msg-notif">[P]</span> ' : '') + formatText(e.text, e.mentions);
        return `<div class="ll-msg-header-line">${head}<span class="ll-msg-body-text">${body}</span></div>`;
    }

    function nameWithLevel(name, lvlHtml, color) {
        const str = String(name || '');
        const i = str.lastIndexOf(' ');
        const head = i >= 0 ? str.slice(0, i + 1) : '';
        const last = i >= 0 ? str.slice(i + 1) : str;
        const style = `style="color:${color} !important;"`;
        return (head ? `<span class="ll-event-npc-name" ${style}>${escapeHtml(head)}</span>` : '') +
            `<span class="ll-nw"><span class="ll-event-npc-name" ${style}>${escapeHtml(last)}</span>` +
            (lvlHtml ? ` <span class="ll-event-npc-lvl">${lvlHtml}</span>` : '') + `</span>`;
    }

    const hlActive = new Map();
    let hlTimer = null;

    function highlightUntil(e) {
        if (!e || e.kind !== 'npc' || !e.npc) return 0;
        const types = Array.isArray(settings.highlightTypes) ? settings.highlightTypes : [];
        if (!types.includes(e.npc.type)) return 0;
        const until = e.epochMs + (+settings.highlightMinutes || 3) * 60000;
        return until > Date.now() ? until : 0;
    }

    function clearHighlight(el) {
        const strip = el.querySelector('.ll-event-npc-strip');
        if (strip) strip.classList.remove('ll-hl', 'll-hl-pulse', 'll-hl-frame', 'll-hl-fill', 'll-hl-out');
        el.classList.remove('ll-hl-msg', 'll-hl-outmsg');
        hlActive.delete(el);
    }

    function applyHighlight(el, e, forceUntil) {
        const strip = el.querySelector('.ll-event-npc-strip');
        if (!strip) return;
        const until = forceUntil || highlightUntil(e);
        clearHighlight(el);
        if (!until) return;

        const color = (settings.hlColor && settings.hlColor !== 'type') ? settings.hlColor : colorForType(e.npc.type);
        const style = HL_STYLES.some(x => x[0] === settings.hlStyle) ? settings.hlStyle : 'pulse';
        const speed = (HL_SPEEDS.find(x => x[0] === settings.hlSpeed) || HL_SPEEDS[1])[2];
        strip.classList.add('ll-hl', 'll-hl-' + style);
        const num = (v, d, lo, hi) => Math.max(lo, Math.min(hi, isFinite(+v) ? +v : d));
        const op = num(settings.hlOpacity, 100, 0, 100) / 100;
        strip.style.setProperty('--ll-hl', color);
        strip.style.setProperty('--ll-hl-dur', speed);
        strip.style.setProperty('--ll-hl-blur', num(settings.hlBlur, 10, 0, 40) + 'px');
        strip.style.setProperty('--ll-hl-spread', num(settings.hlSpread, 1, 0, 10) + 'px');
        strip.style.setProperty('--ll-hl-bw', num(settings.hlBorder, 1, 0, 4) + 'px');
        strip.style.setProperty('--ll-hl-op', String(op));
        strip.style.setProperty('--ll-hl-fillbg', hexToRgba(color, 0.3));
        if (settings.hlGlowOut) { strip.classList.add('ll-hl-out'); el.classList.add('ll-hl-outmsg'); }
        if (settings.hlScope === 'message') {
            el.classList.add('ll-hl-msg');
            el.style.setProperty('--ll-hl-bg', hexToRgba(color, 0.16));
        }
        hlActive.set(el, until);
        if (!hlTimer) hlTimer = setInterval(expireHighlights, 1000);
    }

    function expireHighlights() {
        const now = Date.now();
        for (const [el, until] of hlActive) {
            if (now >= until) clearHighlight(el);
        }
        if (!hlActive.size) { clearInterval(hlTimer); hlTimer = null; }
    }

    let previewUntil = 0;
    function previewActive() {
        if (Date.now() >= previewUntil) return false;
        previewHighlight(previewUntil);
        return true;
    }

    function previewHighlight(keepUntil) {
        const items = sortedItems().filter(i => i.e.kind === 'npc' && Object.keys(i.els).length);
        const item = items[items.length - 1];
        if (!item) { gameMessage('[LL] Brak potwora na czacie do podglądu.'); return; }
        const until = (typeof keepUntil === 'number' && keepUntil) || (Date.now() + 10000);
        previewUntil = until;
        for (const ch in item.els) applyHighlight(item.els[ch], item.e, until);
        refreshGameScroll();
    }

    function refreshHighlights() {
        for (const item of entries.values()) {
            for (const ch in item.els) applyHighlight(item.els[ch], item.e);
        }
    }

    function createMirrorEl(e) {
        const el = document.createElement('div');
        el.className = 'new-chat-message ll-mirrored-message' + (e.kind === 'npc' ? ' ll-mirrored-event' : '');
        el.dataset.llTimeSec = String(e.timeSec);
        el.dataset.llId = e.id;
        el._llHtml = buildHtml(e);
        el.innerHTML = el._llHtml;
        if (e.kind === 'npc') applyHighlight(el, e);
        el.classList.toggle('ll-mention-me', !!(e.mentionsMe && settings.highlightMentions));
        return el;
    }

    function updateMirrorEl(el, e) {
        const html = buildHtml(e);
        if (el._llHtml === html) return false;
        el._llHtml = html;
        el.innerHTML = html;
        el.dataset.llTimeSec = String(e.timeSec);
        if (e.kind === 'npc') applyHighlight(el, e);
        el.classList.toggle('ll-mention-me', !!(e.mentionsMe && settings.highlightMentions));
        return true;
    }

    let charTooltipEl = null;
    function getCharTooltip() {
        if (charTooltipEl && charTooltipEl.isConnected) return charTooltipEl;
        charTooltipEl = document.createElement('div');
        charTooltipEl.id = 'll-char-tooltip';
        document.body.appendChild(charTooltipEl);
        return charTooltipEl;
    }

    function onMirrorOver(ev) {
        const t = ev.target;
        const auth = t && t.closest ? t.closest('.ll-msg-author[data-ll-char]') : null;
        if (!auth) return;
        const tip = getCharTooltip();
        const txt = auth.getAttribute('data-ll-char') || '';
        const icon = auth.getAttribute('data-ll-char-icon') || '';
        tip.innerHTML = (icon ? `<span class="ll-char-sprite" style="background-image:url('${escapeHtml(icon)}')"></span>` : '') + `<span>${escapeHtml(txt)}</span>`;
        tip.style.display = 'flex';
        const r = auth.getBoundingClientRect();
        const top = Math.max(4, r.top - tip.offsetHeight - 6);
        const left = Math.max(4, Math.min(window.innerWidth - tip.offsetWidth - 8, r.left));
        tip.style.top = top + 'px';
        tip.style.left = left + 'px';
    }

    function onMirrorOut(ev) {
        const t = ev.target;
        const auth = t && t.closest ? t.closest('.ll-msg-author[data-ll-char]') : null;
        if (!auth) return;
        if (charTooltipEl) charTooltipEl.style.display = 'none';
    }

    function onMirrorClick(ev) {
        const t = ev.target;
        if (!t || !t.closest) return;
        const actEl = t.closest('[data-ll-act]');
        if (!actEl || !actEl.closest('.ll-mirrored-message')) return;
        const act = actEl.getAttribute('data-ll-act');
        ev.preventDefault();
        ev.stopPropagation();
        if (act === 'open') {
            activateLootlogTab();
        } else if (act === 'go') {
            quickGo(actEl);
        }
    }

    // =========================================================================
    // 5. WYSYŁANIE NA CZAT LOOTLOGA (/x tekst, przycisk „idę”)
    // =========================================================================
    const sendQueue = [];
    let sendBusy = false;

    const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function getLootlogEditor() {
        const ll = findLL();
        const root = (ll && ll.floatingRoot) || document;
        return root.querySelector('[data-slot="chat-input"][contenteditable="true"]') ||
            document.querySelector('[data-ll-draggable-window="chat"] [data-slot="chat-input"]');
    }

    const isEditorProps = p => p && typeof p.onChange === 'function' && typeof p.onKeyDown === 'function' && typeof p.message === 'string';

    function getEditorProps(editorEl) {
        let el = editorEl;
        for (let i = 0; el && i < 10; i++, el = el.parentElement) {
            const props = getReactProps(el);
            if (!props) continue;
            if (isEditorProps(props)) return props;
            const found = findElementInChildren(props.children, isEditorProps, 0);
            if (found) return found;
        }
        return null;
    }

    function fakeEnter() {
        return {
            key: 'Enter', code: 'Enter', keyCode: 13, which: 13,
            shiftKey: false, ctrlKey: false, altKey: false, metaKey: false,
            nativeEvent: { isComposing: false },
            preventDefault() {}, stopPropagation() {}, isDefaultPrevented() { return true; }
        };
    }

    async function waitFor(fn, timeoutMs) {
        const end = Date.now() + timeoutMs;
        while (Date.now() < end) {
            const v = fn();
            if (v) return v;
            await sleep(30);
        }
        return fn();
    }

    async function ensureLootlogChatMounted() {
        if (getLootlogEditor()) return true;
        if (!findLL()) tryAutoOpenLootlogChat();
        return !!(await waitFor(() => getLootlogEditor(), 2500));
    }

    async function sendViaReact(text) {
        const editor = getLootlogEditor();
        if (!editor) return { ok: false, reason: 'Nie znaleziono okna czatu Lootloga (włącz Czat w Lootlogu).' };

        let props = getEditorProps(editor);
        if (!props) return null;

        if (props.disabled) {
            const ok = await waitFor(() => { const p = getEditorProps(editor); return p && !p.disabled; }, 3000);
            if (!ok) return { ok: false, reason: 'Czat Lootloga jest zajęty lub nie wybrano gildii.' };
            props = getEditorProps(editor);
        }

        const prevDraft = props.message || '';
        props.onChange(text, 0);

        const ready = await waitFor(() => {
            const p = getEditorProps(editor);
            return p && p.message === text ? p : null;
        }, 1500);
        if (!ready) return { ok: false, reason: 'Lootlog nie przyjął treści wiadomości.' };

        await nextFrame();
        const fresh = getEditorProps(editor) || ready;
        fresh.onKeyDown(fakeEnter());

        const sent = await waitFor(() => {
            const p = getEditorProps(editor);
            return p && p.message !== text && !p.disabled;
        }, 6000);

        if (sent && prevDraft && prevDraft !== text) {
            const p = getEditorProps(editor);
            if (p && !p.message) p.onChange(prevDraft, prevDraft.length);
        }
        return sent ? { ok: true } : { ok: false, reason: 'Lootlog nie potwierdził wysłania (sprawdź połączenie).' };
    }

    async function sendViaDom(text) {
        const editor = getLootlogEditor();
        if (!editor) return { ok: false, reason: 'Nie znaleziono pola czatu Lootloga.' };
        const active = document.activeElement;
        try {
            editor.focus();
            document.execCommand('selectAll', false, null);
            document.execCommand('insertText', false, text);
            await sleep(60);
            editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
            await sleep(400);
            const left = (editor.textContent || '').trim();
            return left ? { ok: false, reason: 'Nie udało się wysłać (fallback).' } : { ok: true };
        } finally {
            if (!isLLTabActive && active && active !== editor && typeof active.focus === 'function') {
                try { active.focus(); } catch (e) {}
            }
        }
    }

    function sendToLootlog(text) {
        text = String(text || '').trim();
        if (!text) return Promise.resolve({ ok: false, reason: 'Pusta wiadomość.' });
        return new Promise(resolve => {
            sendQueue.push({ text, resolve });
            pumpSendQueue();
        });
    }

    async function pumpSendQueue() {
        if (sendBusy) return;
        sendBusy = true;
        try {
            while (sendQueue.length) {
                const job = sendQueue.shift();
                let res;
                try {
                    if (!(await ensureLootlogChatMounted())) {
                        res = { ok: false, reason: 'Okno czatu Lootloga jest wyłączone — włącz je w Lootlogu.' };
                    } else {
                        res = (await sendViaReact(job.text)) || (await sendViaDom(job.text));
                    }
                } catch (err) {
                    res = { ok: false, reason: String(err && err.message || err) };
                }
                if (!res.ok) gameMessage('[LL] Nie wysłano: ' + res.reason);
                job.resolve(res);
                scheduleScan();
            }
        } finally {
            sendBusy = false;
        }
    }

    const goCooldown = new WeakMap();
    function quickGo(btn) {
        const now = Date.now();
        if (btn.classList.contains('ll-go-busy') || (goCooldown.get(btn) || 0) > now) return;
        goCooldown.set(btn, now + 3000);
        btn.classList.remove('ll-go-ok', 'll-go-err');
        btn.classList.add('ll-go-busy');
        sendToLootlog(settings.quickGoText).then(res => {
            btn.classList.remove('ll-go-busy');
            btn.classList.add(res.ok ? 'll-go-ok' : 'll-go-err');
            setTimeout(() => btn.classList.remove('ll-go-ok', 'll-go-err'), 2500);
        });
    }

    // =========================================================================
    // 6. WYSZUKIWANIE OKNA CZATU LOOTLOGA
    // =========================================================================
    let cachedLL = null;
    let isLLTabActive = false;
    let lastGameChannel = null;

    function findLL() {
        if (cachedLL && cachedLL.floatingRoot.isConnected && cachedLL.box.isConnected) return cachedLL;
        cachedLL = null;

        const floatingRoot = document.getElementById('ll-chat') || document.querySelector('[data-ll-draggable-window="chat"]');
        if (!floatingRoot) return null;
        const box = floatingRoot.firstElementChild || floatingRoot;
        const titleEl = document.getElementById('ll-chat-title') || floatingRoot.querySelector('[id$="-title"], h2') || box;

        if (settings.enabled && settings.dockWindowInTab && !isLLTabActive && !floatingRoot.classList.contains('ll-docked-offscreen')) {
            floatingRoot.classList.add('ll-docked-offscreen');
            floatingRoot.classList.remove('ll-docked-active');
        }
        cachedLL = { titleEl, box, floatingRoot };
        return cachedLL;
    }

    function focusLootlogInput() {
        const ed = getLootlogEditor();
        if (ed) { try { ed.focus(); } catch (e) {} }
    }

    let storageInitDone = false;
    function ensureLootlogChatEnabledInStorage() {
        if (storageInitDone) return;
        storageInitDone = true;
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (!key || !/lootlog|ll[-_:]|windows/i.test(key)) continue;
                const val = localStorage.getItem(key);
                if (!val || val.length > 200000 || val.indexOf('chat') === -1) continue;
                try {
                    const parsed = JSON.parse(val);
                    let changed = false;
                    const walk = obj => {
                        if (!obj || typeof obj !== 'object') return;
                        if (obj.chat && typeof obj.chat === 'object') {
                            ['open', 'isOpen', 'visible'].forEach(k => {
                                if (obj.chat[k] === false) { obj.chat[k] = true; changed = true; }
                            });
                        }
                        if (obj.state) walk(obj.state);
                        if (obj.windows) walk(obj.windows);
                    };
                    walk(parsed);
                    if (changed) localStorage.setItem(key, JSON.stringify(parsed));
                } catch (e) {}
            }
        } catch (e) {}
    }

    function tryAutoOpenLootlogChat() {
        if (document.getElementById('ll-chat')) return true;
        ensureLootlogChatEnabledInStorage();
        const buttons = document.querySelectorAll('button, [role="button"]');
        for (let i = 0; i < buttons.length; i++) {
            const btn = buttons[i];
            if (btn.closest('.new-chat-window')) continue;
            const label = (btn.getAttribute('title') || btn.getAttribute('aria-label') || btn.textContent || '').trim();
            if (/^(czat|chat)$/i.test(label)) { btn.click(); return true; }
        }
        return false;
    }

    function interceptLootlogCloseButton(titleEl) {
        const header = titleEl && titleEl.parentElement;
        if (!header || header.dataset.llCloseHooked === '1') return;
        header.dataset.llCloseHooked = '1';
        const right = header.lastElementChild;
        if (!right) return;
        right.addEventListener('click', function (e) {
            if (!settings.dockWindowInTab) return;
            const btns = right.querySelectorAll('button, [role="button"]');
            const last = btns[btns.length - 1];
            if (last && last.contains(e.target)) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
                switchToLastGameChannel();
            }
        }, true);
    }

    // =========================================================================
    // 7. DOKOWANIE OKNA W ZAKŁADCE [LL]
    // =========================================================================
    function setImp(el, prop, val) { if (el && el.style) el.style.setProperty(prop, val, 'important'); }

    function bringRootToPeak(root) {
        let targetZ = 35;
        try {
            const eng = getEng();
            if (eng && typeof eng.windowMaxZIndex === 'number') {
                eng.windowMaxZIndex = Math.max(eng.windowMaxZIndex + 1, 35);
                targetZ = eng.windowMaxZIndex;
            }
        } catch (e) {}
        setImp(root, 'z-index', String(targetZ));
    }

    function protectLootlogEvents(root) {
        if (!root || root.dataset.llProtected === '1') return;
        root.dataset.llProtected = '1';
        root.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
        root.addEventListener('mousedown', () => {
            if (!settings.dockWindowInTab) bringRootToPeak(root);
        }, true);
    }

    function getCssZ(el) {
        if (!el) return null;
        const z = getComputedStyle(el).zIndex;
        if (!z || z === 'auto') return null;
        const n = parseInt(z, 10);
        return isFinite(n) ? n : null;
    }

    function getDockedZIndex(chatWin) {
        const ifLayer = (chatWin && chatWin.closest('.interface-layer, .layer')) || document.querySelector('.interface-layer');
        const alertsLayer = document.querySelector('.alerts-layer');
        const ifZ = getCssZ(ifLayer);
        const alZ = getCssZ(alertsLayer);
        const chatZ = getCssZ(chatWin);
        let z = ifZ !== null ? ifZ : (chatZ !== null ? chatZ : 1);
        if (alZ !== null && z >= alZ) z = alZ - 1;
        return Math.max(0, z);
    }

    const lastLayout = { show: null, left: -1, top: -1, width: -1, height: -1, z: -1, docked: null };

    function updateLayout(force) {
        const chatWin = document.querySelector('.new-chat-window');
        const ll = findLL();
        if (!ll) return;
        const root = ll.floatingRoot;

        interceptLootlogCloseButton(ll.titleEl);
        protectLootlogEvents(root);

        if (!settings.enabled || !settings.dockWindowInTab) {
            if (lastLayout.docked === false && !force) return;
            lastLayout.docked = false;
            lastLayout.show = null;
            isLLTabActive = false;
            document.documentElement.classList.add('ll-undocked');
            ['--ll-dock-left', '--ll-dock-top', '--ll-dock-w', '--ll-dock-h', '--ll-dock-z'].forEach(p =>
                document.documentElement.style.removeProperty(p)
            );
            ll.box.classList.remove('ll-box-docked-style');
            root.classList.remove('ll-docked-offscreen', 'll-docked-active');
            if (root.parentElement) root.parentElement.classList.remove('ll-root-passthru');
            if (chatWin) chatWin.classList.remove('ll-tab-mode-active');
            return;
        }

        if (lastLayout.docked !== true) {
            lastLayout.docked = true;
            document.documentElement.classList.remove('ll-undocked');
        }
        if (!ll.box.classList.contains('ll-box-docked-style')) ll.box.classList.add('ll-box-docked-style');

        const eng = getEng();
        const chatVisible = chatWin && chatWin.offsetParent !== null &&
            !(eng && eng.interface && typeof eng.interface.isShowLeftColumn === 'function' && !eng.interface.isShowLeftColumn());
        const show = isLLTabActive && chatVisible;

        if (!show) {
            if (lastLayout.show === false && root.classList.contains('ll-docked-offscreen') && !force) return;
            lastLayout.show = false;
            if (chatWin) chatWin.classList.remove('ll-tab-mode-active');
            root.classList.remove('ll-docked-active');
            root.classList.add('ll-docked-offscreen');
            if (root.parentElement) root.parentElement.classList.remove('ll-root-passthru');
            return;
        }

        if (root.parentElement) root.parentElement.classList.add('ll-root-passthru');
        chatWin.classList.add('ll-tab-mode-active');
        root.classList.remove('ll-docked-offscreen');
        root.classList.add('ll-docked-active');

        const winRect = chatWin.getBoundingClientRect();
        const tabs = chatWin.querySelector('.chat-channel-card-wrapper');
        const boxRect = (tabs || chatWin.parentElement || chatWin).getBoundingClientRect();
        const tabsBottom = tabs ? tabs.getBoundingClientRect().bottom : winRect.top + 26;
        const left = Math.round(boxRect.left);
        const top = Math.ceil(tabsBottom) + 1;
        const width = Math.max(160, Math.round(boxRect.width));
        const height = Math.max(100, Math.round(winRect.bottom - top));
        const z = getDockedZIndex(chatWin);

        if (!force && lastLayout.show === true && lastLayout.left === left && lastLayout.top === top &&
            lastLayout.width === width && lastLayout.height === height && lastLayout.z === z) return;

        Object.assign(lastLayout, { show: true, left, top, width, height, z });
        const docStyle = document.documentElement.style;
        docStyle.setProperty('--ll-dock-left', left + 'px');
        docStyle.setProperty('--ll-dock-top', top + 'px');
        docStyle.setProperty('--ll-dock-w', width + 'px');
        docStyle.setProperty('--ll-dock-h', height + 'px');
        docStyle.setProperty('--ll-dock-z', String(z));
    }

    let layoutRafPending = false;
    function scheduleLayout() {
        if (layoutRafPending) return;
        layoutRafPending = true;
        requestAnimationFrame(() => {
            layoutRafPending = false;
            try { updateLayout(); } catch (e) {}
        });
    }

    let scrollRaf = null;
    let scrollForceBottom = false;
    function refreshGameScroll(forceBottom) {
        if (forceBottom) scrollForceBottom = true;
        if (scrollRaf) return;
        scrollRaf = requestAnimationFrame(() => {
            scrollRaf = null;
            const fb = scrollForceBottom;
            scrollForceBottom = false;
            try {
                const w = getEng().chatController.getChatMessageWrapper();
                if (w && typeof w.updateScroll === 'function') {
                    w.updateScroll();
                    if (fb && typeof w.setScrollOnBottom === 'function') w.setScrollOnBottom();
                }
            } catch (e) {}
        });
    }

    // =========================================================================
    // 8. KOMENDY CZATU GRY
    // =========================================================================
    let swallowNextEnterKeyup = false;

    function clearGameInput() {
        try {
            const cw = getEng().chatController.getChatInputWrapper();
            if (cw) {
                if (typeof cw.setBlockNearOnEnterUp === 'function') cw.setBlockNearOnEnterUp();
                if (typeof cw.clearInput === 'function') cw.clearInput();
            }
        } catch (e) {}
    }

    function consumeGameEnter(e) {
        swallowNextEnterKeyup = true;
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        clearGameInput();
        try { getEng().interface.closePopupMenu(); } catch (err) {}
    }

    function isLootlogSlashCommand(cmd) {
        const lower = String(cmd || '').toLowerCase();
        if (!lower || lower === 'grp') return true;
        const esc = lower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp('(?:^|\\s)/' + esc + '(?:\\s|$)');
        const popups = document.querySelectorAll('[data-radix-popper-content-wrapper], [role="listbox"], [role="menu"]');
        for (let i = 0; i < popups.length; i++) {
            const txt = (popups[i].textContent || '').toLowerCase();
            if (re.test(txt)) return true;
        }
        return false;
    }

    function redirectLootlogInputToGameChat(editor, rawText) {
        const props = getEditorProps(editor);
        if (props && typeof props.onChange === 'function') {
            props.onChange('', 0);
        } else {
            editor.textContent = '';
        }
        switchToLastGameChannel();
        try {
            const iw = getEng().chatController.getChatInputWrapper();
            if (iw) {
                iw.focus();
                iw.setInput('');
                const mi = document.querySelector('.new-chat-window .magic-input');
                if (mi) {
                    // Ustawiamy innerHTML bezpośrednio (bez iw.addToInput), żeby MagicInput3.isSameValue()
                    // było false i parser CHANNEL_INPUT_DATA na pewno zadziałał przy keyup.
                    mi.innerHTML = escapeHtml(rawText).replace(/ $/, '&nbsp;');
                    const sel = window.getSelection();
                    if (sel) {
                        const range = document.createRange();
                        range.selectNodeContents(mi);
                        range.collapse(false);
                        sel.removeAllRanges();
                        sel.addRange(range);
                    }
                    mi.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', code: 'Space', keyCode: 32, which: 32, bubbles: true }));
                }
            }
        } catch (e) {}
    }

    function setupSlashCommands() {
        const checkLootlogSpaceRedirect = () => {
            const ae = document.activeElement;
            if (!ae) return;

            if (!isLLTabActive && ae.classList && ae.classList.contains('magic-input')) {
                const raw = (ae.textContent || '').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\u00a0/g, ' ').replace(/\r?\n/g, '');
                if (/^\/(?:x|xx|loot)\s$/i.test(raw)) {
                    clearGameInput();
                    try { getEng().interface.closePopupMenu(); } catch (err) {}
                    activateLootlogTab();
                }
                return;
            }

            if (!isLLTabActive || !settings.redirectSlashFromLootlog) return;
            const el = ae.closest ? ae.closest('[data-slot="chat-input"]') : null;
            if (!el) return;
            const raw = (el.textContent || '').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\u00a0/g, ' ').replace(/\r?\n/g, '');
            const m = raw.match(/^\/([a-z0-9_-]+)\s$/i);
            if (m && !isLootlogSlashCommand(m[1])) {
                redirectLootlogInputToGameChat(el, raw);
            }
        };

        window.addEventListener('input', checkLootlogSpaceRedirect, true);
        window.addEventListener('keyup', function (e) {
            if (e.key === ' ' || e.code === 'Space') checkLootlogSpaceRedirect();
        }, true);

        window.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' || e.shiftKey) return;
            const ae = document.activeElement;
            if (!ae) return;

            const llEl = ae.closest ? ae.closest('[data-slot="chat-input"]') : null;
            if (isLLTabActive && settings.redirectSlashFromLootlog && llEl) {
                const raw = (llEl.textContent || '').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\u00a0/g, ' ').trim();
                const m = raw.match(/^\/([a-z0-9_-]+)(?:\s|$)/i);
                if (m && !isLootlogSlashCommand(m[1])) {
                    swallowNextEnterKeyup = true;
                    e.preventDefault();
                    e.stopPropagation();
                    e.stopImmediatePropagation();
                    redirectLootlogInputToGameChat(llEl, raw.includes(' ') ? raw : raw + ' ');
                }
                return;
            }

            if (!ae.classList || !ae.classList.contains('magic-input')) return;
            const el = ae;

            const raw = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
            if (raw.charCodeAt(0) !== 47) return;

            let m;
            if ((m = raw.match(/^\/(?:x|xx|loot)(?:\s+([\s\S]+))?$/i))) {
                consumeGameEnter(e);
                const text = (m[1] || '').trim();
                if (text) {
                    sendToLootlog(text);
                } else {
                    activateLootlogTab();
                }
                return;
            }

            if ((m = raw.match(/^\/lootlog\s+(?:ide|idę)(?:\s+([\s\S]+))?$/i))) {
                consumeGameEnter(e);
                const t = (m[1] || '').trim();
                if (t) {
                    settings.quickGoText = t.slice(0, 40);
                    saveSettings();
                    rebuildAllMirrors();
                }
                gameMessage('[LL] Tekst szybkiego przycisku: „' + settings.quickGoText + '” (zmień: /lootlog ide <tekst>)');
                return;
            }

            if ((m = raw.match(/^\/lootlog\s+(?:podswietl|podświetl|hl)(?:\s+(\d{1,3}))?$/i))) {
                consumeGameEnter(e);
                if (m[1]) {
                    settings.highlightMinutes = Math.max(1, Math.min(240, +m[1]));
                    saveSettings();
                    refreshHighlights();
                }
                const names = TYPE_LABELS.filter(([t]) => (settings.highlightTypes || []).includes(t)).map(x => x[1]).join(', ') || 'brak';
                gameMessage('[LL] Podświetlanie: ' + names + ' przez ' + settings.highlightMinutes + ' min (zmień: /lootlog podswietl <min>, typy: PPM na LL)');
                return;
            }

            if (/^\/lootlog\s+(czysc|clear|clean)$/i.test(raw)) {
                consumeGameEnter(e);
                clearHistory();
                return;
            }

            if (/^\/lootlog\s+(kolory|colors|kolory\s+reset|reset)$/i.test(raw)) {
                consumeGameEnter(e);
                npcColorsSig = '';
                scanLootlog(true);
                rebuildAllMirrors();
                gameMessage('[LL] Kolory potworów są pobierane automatycznie z ustawień Lootloga — odświeżono.');
                return;
            }

            if (/^\/lootlog\s+(debug|status)$/i.test(raw)) {
                consumeGameEnter(e);
                const reactRows = Array.from(entries.values()).filter(x => x.e.src === 'react').length;
                gameMessage(`[LL Debug] Wpisów: ${entries.size} (z danych Lootloga: ${reactRows}), most React: ${reactPropsKey ? 'OK' : 'brak'}`);
                console.log('[LL Debug]', { entries: Array.from(entries.values()).map(x => x.e), npcColors, settings });
                return;
            }

            if (/^\/lootlog$/i.test(raw) || /^\/lootlog\s+(ustawienia|opcje|settings)$/i.test(raw)) {
                consumeGameEnter(e);
                toggleSettingsWindow();
                return;
            }

            if (/^\/lootlog\b/i.test(raw)) {
                consumeGameEnter(e);
                gameMessage('[LL] Komendy: /x <tekst> — wyślij na Lootloga | /x — otwórz zakładkę | /lootlog ide <tekst> | /lootlog podswietl <min> | /lootlog czysc | /lootlog kolory | /lootlog debug');
            }
        }, true);

        window.addEventListener('keyup', function (e) {
            if (e.key === 'Enter' && swallowNextEnterKeyup) {
                swallowNextEnterKeyup = false;
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
            }
        }, true);
    }

    // =========================================================================
    // 9. ZAKŁADKA [LL]
    // =========================================================================
    function switchToLastGameChannel() {
        const eng = getEng();
        deactivateLootlogTab();
        try {
            const avail = eng.chatController.getChatChannelsAvailable();
            const pref = settings.defaultChannel && settings.defaultChannel !== 'LAST' ? settings.defaultChannel : null;
            let target = pref || lastGameChannel;
            if (!target || target === CHANNEL_LL || (avail && typeof avail.checkAvailable === 'function' && !avail.checkAvailable(target))) {
                target = (avail && typeof avail.checkAvailable === 'function' && avail.checkAvailable('CLAN')) ? 'CLAN' : 'GENERAL';
            }
            eng.chatController.getChatWindow().setChannel(target);
        } catch (e) {}
    }

    function activateLootlogTab() {
        const eng = getEng();
        if (!eng || !eng.chatController) return;

        if (!settings.enabled || !settings.dockWindowInTab) {
            if (!findLL()) tryAutoOpenLootlogChat();
            const ll = findLL();
            if (ll) {
                bringRootToPeak(ll.floatingRoot);
                focusLootlogInput();
            } else {
                gameMessage('[LL] Włącz okno Czatu w Lootlogu.');
            }
            return;
        }

        try {
            const cw = eng.chatController.getChatWindow();
            if (!cw.getChatSize()) cw.chatToggle();
        } catch (e) {}

        if (!findLL()) tryAutoOpenLootlogChat();
        isLLTabActive = true;

        try {
            const $cw = eng.chatController.getChatWindow().get$chatWindow();
            $cw.find('.chat-channel-card').removeClass('active');
            $cw.find('.LOOTLOG-channel').addClass('active');
        } catch (e) {}
        try {
            const cardWrap = eng.chatController.getChatChannelCardWrapper();
            if (cardWrap && typeof cardWrap.setChannelCard === 'function') cardWrap.setChannelCard(CHANNEL_LL);
        } catch (e) {}

        updateLayout(true);
        setTimeout(() => {
            updateLayout(true);
            if (!findLL()) gameMessage('[LL] Włącz okno Czatu w Lootlogu.');
            else focusLootlogInput();
        }, 40);
    }

    function deactivateLootlogTab() {
        if (!isLLTabActive) return;
        isLLTabActive = false;
        const card = document.querySelector('.new-chat-window .LOOTLOG-channel');
        if (card) card.classList.remove('active');
        updateLayout(true);
        try { reinsertAllMirrors(); } catch (e) {}
    }

    function openContextMenu(e) {
        e.preventDefault();
        e.stopPropagation();
        toggleSettingsWindow();
    }

    // =========================================================================
    // 9b. OKNO USTAWIEŃ
    // =========================================================================
    let settingsWin = null;

    function injectSettingsStyles() {}

    function settingsHtml() {
        const cb = (key, label) => `<label class="lls-row"><input type="checkbox" data-key="${key}"${settings[key] ? ' checked' : ''}>${label}</label>`;
        const sel = (key, list) => `<select data-key="${key}">` +
            list.map(([v, l]) => `<option value="${escapeHtml(v)}"${settings[key] === v ? ' selected' : ''}>${escapeHtml(l)}</option>`).join('') + `</select>`;
        const types = Array.isArray(settings.highlightTypes) ? settings.highlightTypes : [];
        const rng = (key, label, min, max, unit) =>
            `<div class="lls-field"><span>${label}</span><span class="lls-rng"><input type="range" data-key="${key}" min="${min}" max="${max}" step="1" value="${+settings[key]}">` +
            `<b data-val-for="${key}">${+settings[key]}${unit}</b></span></div>`;
        const customColor = settings.hlColor && settings.hlColor !== 'type';
        const hiddenGuilds = Array.isArray(settings.hiddenGuilds) ? settings.hiddenGuilds : [];
        const curWorld = getCurrentWorld();
        const guildRows = Array.from(knownGuilds.entries()).map(([gName, worlds]) => {
            const wList = Array.from(worlds).join(', ');
            const label = escapeHtml(gName) + (wList ? ` <span style="color:#71717a;font-size:10px;">(${escapeHtml(wList)})</span>` : '');
            return `<label class="lls-row"><input type="checkbox" data-guildname="${escapeHtml(gName)}"${hiddenGuilds.includes(gName) ? '' : ' checked'}>${label}</label>`;
        }).join('');
        const DEFAULT_CHANS = [
            ['LAST', 'Ostatnio używany'], ['CLAN', 'Klanowy'], ['GENERAL', 'Ogólny'],
            ['LOCAL', 'Lokalny'], ['GLOBAL', 'Globalny'], ['GROUP', 'Grupowy'], ['PRIVATE', 'Prywatny']
        ];
        return `
            <div class="opt-header interface-element-header-3">Czat Lootloga [LL] — okno i kanały</div>
            <div class="rp-card">
                ${cb('enabled', '<b>Włącz dodatek LL na czacie</b>')}
                <div class="rp-sep"></div>
                ${cb('dockWindowInTab', 'Okno Lootloga w zakładce [LL]')}
                ${cb('mirrorToClan', 'Pokazuj na czacie klanowym')}
                ${cb('mirrorToGeneral', 'Pokazuj na czacie ogólnym')}
                ${cb('mirrorToLocal', 'Pokazuj na czacie lokalnym')}
                ${cb('redirectSlashFromLootlog', 'Przekieruj komendy /... z [LL] na czat gry')}
                <div class="lls-field" style="margin-top:4px;"><span>Domyślny czat (powrót z [LL])</span>${sel('defaultChannel', DEFAULT_CHANS)}</div>
            </div>

            <div class="opt-header interface-element-header-3">Filtr światów i gildii</div>
            <div class="rp-card">
                ${cb('filterCurrentWorld', 'Tylko z aktualnego świata' + (curWorld ? ' (' + escapeHtml(curWorld) + ')' : ''))}
                ${guildRows || '<div class="lls-hint" style="margin-top:4px;">Brak wykrytych gildii (otwórz czat Lootloga).</div>'}
            </div>

            <div class="opt-header interface-element-header-3">Co pokazywać</div>
            <div class="rp-card">
                ${cb('mirrorHeroes', 'Herosi, tytani, kolosi')}
                ${cb('mirrorE2', 'Elity (E1 / E2 / E3)')}
                ${cb('mirrorConversations', 'Rozmowy')}
                ${cb('mirrorLocations', 'Udostępnione lokacje')}
                ${cb('showCharacter', 'Postać autora (nick + poziom)')}
                ${cb('highlightMentions', 'Wyróżniaj wzmianki o mnie (@nick / @rola)')}
            </div>

            <div class="opt-header interface-element-header-3">Szybki przycisk</div>
            <div class="rp-card">
                ${cb('quickGoButton', 'Przycisk przy potworach')}
                <div class="lls-field" style="margin-top:4px;"><span>Tekst przycisku</span><input type="text" data-key="quickGoText" maxlength="40" value="${escapeHtml(settings.quickGoText)}"></div>
            </div>

            <div class="opt-header interface-element-header-3">Podświetlanie potworów</div>
            <div class="rp-card">
                <div class="lls-grid">
                    ${TYPE_LABELS.map(([t, l]) => `<label class="lls-row"><input type="checkbox" data-hltype="${t}"${types.includes(t) ? ' checked' : ''}><span style="color:${colorForType(t)}">${l}</span></label>`).join('')}
                </div>
                <div class="rp-sep"></div>
                <div class="lls-field"><span>Czas od zgłoszenia (min)</span><input type="number" data-key="highlightMinutes" min="1" max="240" value="${+settings.highlightMinutes || 3}"></div>
                <div class="lls-field"><span>Styl</span>${sel('hlStyle', HL_STYLES)}</div>
                <div class="lls-field"><span>Pulsowanie</span>${sel('hlSpeed', HL_SPEEDS.map(x => [x[0], x[1]]))}</div>
                ${rng('hlBlur', 'Rozmycie', 0, 40, 'px')}
                ${rng('hlSpread', 'Rozlanie', 0, 10, 'px')}
                ${rng('hlOpacity', 'Siła', 0, 100, '%')}
                ${rng('hlBorder', 'Ramka', 0, 4, 'px')}
                ${cb('hlGlowOut', 'Poświata na zewnątrz karty')}
                <div class="lls-field"><span>Zakres</span>${sel('hlScope', HL_SCOPES)}</div>
                <div class="lls-field"><span>Kolor</span><span style="display:flex;align-items:center;gap:6px;">
                    <select data-act="colormode"><option value="type"${customColor ? '' : ' selected'}>kolor typu</option><option value="custom"${customColor ? ' selected' : ''}>własny</option></select>
                    <input type="color" data-act="color" value="${customColor ? escapeHtml(settings.hlColor) : '#EF4444'}"${customColor ? '' : ' style="display:none"'}>
                </span></div>
                <button type="button" class="rp-btn secondary" data-act="preview" style="margin-top:6px;">Podgląd (10 s)</button>
                <div class="lls-hint">/x tekst — wyślij na czat Lootloga · /x — otwórz zakładkę · /lootlog — to okno · /lootlog czysc — wyczyść historię</div>
            </div>`;
    }
    const SETTING_EFFECTS = {
        enabled: () => { if (!settings.enabled) deactivateLootlogTab(); updateLayout(true); const c = document.querySelector('.new-chat-window .LOOTLOG-channel'); if (c) c.style.display = settings.enabled ? '' : 'none'; rebuildAllMirrors(); },
        dockWindowInTab: () => updateLayout(true),
        highlightMinutes: () => { refreshHighlights(); },
        hlStyle: () => { refreshHighlights(); previewHighlight(); },
        hlSpeed: () => { refreshHighlights(); previewHighlight(); },
        hlScope: () => { refreshHighlights(); previewHighlight(); },
        hlColor: () => { refreshHighlights(); previewHighlight(); },
        hlGlowOut: () => { refreshHighlights(); previewHighlight(); }
    };
    ['hlBlur', 'hlSpread', 'hlOpacity', 'hlBorder'].forEach(k => {
        SETTING_EFFECTS[k] = () => { refreshHighlights(); if (!previewActive()) previewHighlight(); };
    });

    function applySetting(key, value) {
        settings[key] = value;
        saveSettings();
        (SETTING_EFFECTS[key] || rebuildAllMirrors)();
        if ((key === 'enabled' || key === 'dockWindowInTab') && value && typeof scheduleMainTick === 'function') {
            scheduleMainTick(50);
        }
    }

    function onSettingsChange(ev) {
        const t = ev.target;
        if (t.dataset.guildname) {
            const set = new Set(settings.hiddenGuilds || []);
            if (t.checked) set.delete(t.dataset.guildname); else set.add(t.dataset.guildname);
            settings.hiddenGuilds = Array.from(set);
            saveSettings();
            rebuildAllMirrors();
            return;
        }
        if (t.dataset.hltype) {
            const set = new Set(settings.highlightTypes || []);
            if (t.checked) set.add(t.dataset.hltype); else set.delete(t.dataset.hltype);
            settings.highlightTypes = Array.from(set);
            saveSettings();
            refreshHighlights();
            return;
        }
        const act = t.dataset.act;
        if (act === 'colormode') {
            const picker = settingsWin.querySelector('input[data-act="color"]');
            picker.style.display = t.value === 'custom' ? '' : 'none';
            applySetting('hlColor', t.value === 'custom' ? picker.value.toUpperCase() : 'type');
            return;
        }
        if (act === 'color') { applySetting('hlColor', t.value.toUpperCase()); return; }

        const key = t.dataset.key;
        if (!key) return;
        if (t.type === 'checkbox') applySetting(key, t.checked);
        else if (t.type === 'range') {
            const v = parseInt(t.value, 10) || 0;
            const lbl = settingsWin.querySelector(`[data-val-for="${key}"]`);
            if (lbl) lbl.textContent = v + (key === 'hlOpacity' ? '%' : 'px');
            applySetting(key, v);
        }
        else if (t.type === 'number') {
            const v = Math.max(1, Math.min(240, parseInt(t.value, 10) || 3));
            t.value = v;
            applySetting(key, v);
        } else if (key === 'quickGoText') {
            const v = t.value.trim().slice(0, 40) || 'ide';
            t.value = v;
            applySetting(key, v);
        } else applySetting(key, t.value);
    }

    function makeDraggable(win, handle) {
        handle.addEventListener('mousedown', ev => {
            if (ev.button !== 0 || ev.target.closest('[data-act]')) return;
            ev.preventDefault();
            const r = win.getBoundingClientRect();
            const dx = ev.clientX - r.left, dy = ev.clientY - r.top;
            const move = m => {
                const x = Math.max(0, Math.min(window.innerWidth - 60, m.clientX - dx));
                const y = Math.max(0, Math.min(window.innerHeight - 30, m.clientY - dy));
                win.style.left = x + 'px';
                win.style.top = y + 'px';
            };
            const up = () => {
                document.removeEventListener('mousemove', move, true);
                document.removeEventListener('mouseup', up, true);
                settings.settingsPos = { x: parseInt(win.style.left, 10), y: parseInt(win.style.top, 10) };
                saveSettings();
            };
            document.addEventListener('mousemove', move, true);
            document.addEventListener('mouseup', up, true);
        });
    }

    function closeSettingsWindow() {
        if (settingsWin) { settingsWin.remove(); settingsWin = null; }
    }

    function renderIntoSettingsPane(container) {
        if (!container) return;
        scanLootlogServers();
        settingsWin = container;
        container.innerHTML = settingsHtml();
        if (!container._llBound) {
            container._llBound = true;
            container.addEventListener('change', onSettingsChange);
            container.addEventListener('input', ev => { if (ev.target.type === 'range') onSettingsChange(ev); });
            container.addEventListener('click', ev => {
                const a = ev.target.closest('[data-act]');
                if (!a) return;
                if (a.dataset.act === 'preview') previewHighlight();
            });
            ['keydown', 'keyup', 'keypress'].forEach(type => container.addEventListener(type, ev => {
                if (type === 'keydown' && ev.key === 'Enter' && ev.target.tagName === 'INPUT') ev.target.blur();
                ev.stopPropagation();
            }));
        }
        if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
    }

    function toggleSettingsWindow() {
        if (W.__ROPUCH_SETTINGS_HOST__) {
            W.__ROPUCH_SETTINGS_HOST__.openTab('ll-chat');
        }
    }

    if (W.__ROPUCH_SETTINGS_HOST__) {
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'll-chat',
            titlePl: 'LL na czacie',
            titleEn: 'Lootlog Chat',
            paneClass: 'rp-pane-ll',
            keywords: ['ll', 'lootlog', 'czat', 'chat', 'klan', 'heros', 'podswietl', 'ide', 'dodatki', 'addons'],
            getEnabled: () => Boolean(settings.enabled),
            setEnabled: (v) => applySetting('enabled', Boolean(v)),
            mount: (container) => renderIntoSettingsPane(container),
            onOpen: (container) => renderIntoSettingsPane(container)
        });
    }
    function onChannelCardClick(e) {
        const card = e.target.closest && e.target.closest('.chat-channel-card');
        if (!card) return;

        if (card.classList.contains('LOOTLOG-channel')) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            if (isLLTabActive) switchToLastGameChannel(); else activateLootlogTab();
            return;
        }

        const m = (card.className || '').match(/([A-Z_]+)-channel/);
        if (m && m[1]) lastGameChannel = m[1];

        if (isLLTabActive) {
            deactivateLootlogTab();
            if (m && m[1]) {
                try {
                    const eng = getEng();
                    const cardWrap = eng.chatController.getChatChannelCardWrapper();
                    if (cardWrap) cardWrap.setChannelCard('RESET');
                    eng.chatController.getChatWindow().setChannel(m[1]);
                } catch (err) {}
            }
        }
    }

    let resizeObserver = null;

    function setupGameChat() {
        const eng = getEng();
        if (!eng || !eng.chatController) return false;
        const chatWindow = eng.chatController.getChatWindow && eng.chatController.getChatWindow();
        if (!chatWindow) return false;
        const $cw = chatWindow.get$chatWindow();
        if (!$cw || !$cw.length) return false;

        if (!lastGameChannel) {
            const activeCard = $cw[0].querySelector('.chat-channel-card.active:not(.LOOTLOG-channel)');
            const m = activeCard && (activeCard.className || '').match(/([A-Z_]+)-channel/);
            if (m && m[1]) lastGameChannel = m[1];
        }

        if (!chatWindow._llHooked) {
            const orig = chatWindow.setChannel;
            chatWindow.setChannel = function (channelName) {
                if (channelName === CHANNEL_LL) { activateLootlogTab(); return; }
                if (channelName) lastGameChannel = channelName;
                deactivateLootlogTab();
                return orig.apply(this, arguments);
            };
            chatWindow._llHooked = true;
        }

        if (!chatWindow._llHookedEnter && typeof chatWindow.manageChatWindowAfterEnter === 'function') {
            const origEnter = chatWindow.manageChatWindowAfterEnter;
            chatWindow.manageChatWindowAfterEnter = function () {
                if (isLLTabActive) {
                    const ae = document.activeElement;
                    if (ae && ae.closest && ae.closest('#ll-chat, [data-ll-draggable-window="chat"]')) return;
                    switchToLastGameChannel();
                }
                return origEnter.apply(this, arguments);
            };
            chatWindow._llHookedEnter = true;
        }

        const iw = eng.chatController.getChatInputWrapper && eng.chatController.getChatInputWrapper();
        if (iw && !iw._llHooked) {
            iw._llHooked = true;
            if (typeof iw.setPrivateMessageProcedure === 'function') {
                const origPm = iw.setPrivateMessageProcedure;
                iw.setPrivateMessageProcedure = function () {
                    if (isLLTabActive) switchToLastGameChannel();
                    return origPm.apply(this, arguments);
                };
            }
            if (typeof iw.addToInput === 'function') {
                const origAdd = iw.addToInput;
                iw.addToInput = function (val, pleaseFocus) {
                    if (isLLTabActive && pleaseFocus) switchToLastGameChannel();
                    return origAdd.apply(this, arguments);
                };
            }
        }

        if (!eng.chatController._llHookedRebuilt && typeof eng.chatController.rebuiltMessage === 'function') {
            const orig = eng.chatController.rebuiltMessage;
            eng.chatController.rebuiltMessage = function () {
                const r = orig.apply(this, arguments);
                try { reinsertAllMirrors(); } catch (e) {}
                return r;
            };
            eng.chatController._llHookedRebuilt = true;
        }

        const mw = eng.chatController.getChatMessageWrapper && eng.chatController.getChatMessageWrapper();
        if (mw && !mw._llHookedAppend && typeof mw.appendMessageToMessageWrapper === 'function') {
            const orig = mw.appendMessageToMessageWrapper;
            mw.appendMessageToMessageWrapper = function () {
                const r = orig.apply(this, arguments);
                try {
                    const targets = getTargetWrappers();
                    for (const ch in targets) fixTailOrder(targets[ch]);
                } catch (e) {}
                return r;
            };
            mw._llHookedAppend = true;
        }

        const tabsEl = $cw[0].querySelector('.chat-channel-card-wrapper');
        if (tabsEl) { const exCard = tabsEl.querySelector('.LOOTLOG-channel'); if (exCard) exCard.style.display = settings.enabled ? '' : 'none'; }
        if (tabsEl && !tabsEl.querySelector('.LOOTLOG-channel')) {
            const card = document.createElement('div');
            card.className = 'chat-channel-card card LOOTLOG-channel';
            card.innerHTML = '<span class="ll-tab-label">LL</span>';
            card.setAttribute('title', 'Czat Lootloga [LL]\n• LPM: otwórz czat / wróć na ostatni kanał\n• PPM: ustawienia\n• /x tekst — wyślij na czat Lootloga\n• /lootlog ide <tekst> — zmień tekst szybkiego przycisku\n• /lootlog czysc | debug');
            card.addEventListener('contextmenu', openContextMenu, true);
            const clanEl = tabsEl.querySelector('.CLAN-channel');
            if (clanEl && clanEl.nextSibling) tabsEl.insertBefore(card, clanEl.nextSibling);
            else tabsEl.appendChild(card);
        }

        if (!$cw[0]._llClickBound) {
            $cw[0]._llClickBound = true;
            $cw[0].addEventListener('click', onMirrorClick, true);
            $cw[0].addEventListener('mouseover', onMirrorOver, true);
            $cw[0].addEventListener('mouseout', onMirrorOut, true);
        }

        if (!resizeObserver && W.ResizeObserver) {
            resizeObserver = new ResizeObserver(scheduleLayout);
            resizeObserver.observe($cw[0]);
            window.addEventListener('resize', scheduleLayout, { passive: true });
        } else if (resizeObserver && resizeObserver._llTarget !== $cw[0]) {
            try { resizeObserver.disconnect(); resizeObserver.observe($cw[0]); } catch (e) {}
        }
        if (resizeObserver) resizeObserver._llTarget = $cw[0];
        return true;
    }

    // =========================================================================
    // 10. CHRONOLOGIA W CZACIE GRY
    // =========================================================================
    function parseTimeToSeconds(str) {
        const m = String(str || '').match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        if (!m) return null;
        return (+m[1]) * 3600 + (+m[2]) * 60 + (m[3] !== undefined ? +m[3] : 0);
    }

    function elTime(el) {
        if (!el || el.nodeType !== 1) return null;
        const c = el.dataset.llTimeSec;
        if (c !== undefined) return c === '' ? null : +c;
        const ts = el.querySelector('.ts-section');
        const sec = ts ? parseTimeToSeconds(ts.textContent) : null;
        el.dataset.llTimeSec = sec === null ? '' : String(sec);
        return sec;
    }

    function isLater(a, b) {
        const d = a - b;
        if (d < -43200) return true;
        if (d > 43200) return false;
        return d > 0;
    }

    function insertChronologically(wrapper, el, sec) {
        const last = wrapper.lastElementChild;
        if (!last || last === el) { if (!last) wrapper.appendChild(el); return; }
        const lastSec = elTime(last);
        if (lastSec === null || !isLater(lastSec, sec)) { wrapper.appendChild(el); return; }

        let before = null;
        let steps = 0;
        for (let n = last; n && steps < 60; n = n.previousElementSibling, steps++) {
            if (n === el) continue;
            const t = elTime(n);
            if (t === null) continue;
            if (isLater(t, sec)) before = n; else break;
        }
        if (before) { if (el.nextElementSibling !== before) wrapper.insertBefore(el, before); }
        else if (wrapper.lastElementChild !== el) wrapper.appendChild(el);
    }

    function fixTailOrder(wrapper) {
        if (!wrapper) return;
        const last = wrapper.lastElementChild;
        if (!last || last.classList.contains('ll-mirrored-message')) return;
        const t = elTime(last);
        if (t === null) return;
        let before = null;
        let steps = 0;
        for (let n = last.previousElementSibling; n && steps < 60; n = n.previousElementSibling, steps++) {
            if (!n.classList.contains('ll-mirrored-message')) break;
            const nt = elTime(n);
            if (nt !== null && isLater(nt, t)) before = n; else break;
        }
        if (before) wrapper.insertBefore(last, before);
    }

    // =========================================================================
    // 11. MAGAZYN WPISÓW I LUSTRA
    // =========================================================================
    const entries = new Map();

    function entrySig(e) {
        return e.timeStr + '|' + e.author + '|' + e.authorColor + '|' + e.count + '|' + e.guild + '|' +
            (e.char ? e.char.nick + e.char.lvl + e.char.prof : '') + '|' +
            (e.npc ? e.npc.name + e.npc.loc + e.npc.type + e.npc.icon : e.text + e.notif + JSON.stringify(e.mentions || []));
    }

    let targetsCache = null;
    let targetsCacheAt = 0;

    function getTargetWrappers() {
        const now = Date.now();
        if (targetsCache && now - targetsCacheAt < 500) {
            let ok = true;
            for (const k in targetsCache) if (!targetsCache[k].isConnected) { ok = false; break; }
            if (ok) return targetsCache;
        }
        const res = {};
        try {
            const win = document.querySelector('.new-chat-window');
            if (win) {
                if (settings.mirrorToClan) {
                    const clan = win.querySelector('.CLAN-message-wrapper');
                    if (clan) res.CLAN = clan;
                }
                if (settings.mirrorToGeneral) {
                    const gen = win.querySelector('.GENERAL-message-wrapper');
                    if (gen) res.GENERAL = gen;
                }
                if (settings.mirrorToLocal) {
                    const local = win.querySelector('.LOCAL-message-wrapper');
                    if (local && local !== res.GENERAL) res.LOCAL = local;
                }
            }
        } catch (e) {}
        targetsCache = res;
        targetsCacheAt = now;
        return res;
    }

    function invalidateTargets() { targetsCache = null; }

    function shouldShow(e) {
        if (!settings.enabled) return false;
        if (settings.filterCurrentWorld && e.world) {
            const curWorld = getCurrentWorld();
            if (curWorld && e.world !== curWorld) return false;
        }
        if (e.guildName && Array.isArray(settings.hiddenGuilds) && settings.hiddenGuilds.includes(e.guildName)) {
            return false;
        }
        if (e.kind === 'location') return !!settings.mirrorLocations;
        if (e.kind === 'text') return !!settings.mirrorConversations;
        if (e.npc && ELITE_TYPES.has(e.npc.type)) return !!settings.mirrorE2;
        return !!settings.mirrorHeroes;
    }

    function removeEls(item) {
        for (const ch in item.els) {
            const el = item.els[ch];
            if (el && el.parentNode) el.parentNode.removeChild(el);
        }
        item.els = {};
    }

    function placeItem(item, targets) {
        if (!shouldShow(item.e)) { removeEls(item); return false; }
        let changed = false;
        for (const ch in targets) {
            let el = item.els[ch];
            if (!el) { el = createMirrorEl(item.e); item.els[ch] = el; }
            if (el.parentNode !== targets[ch]) {
                insertChronologically(targets[ch], el, item.e.timeSec);
                changed = true;
            }
        }
        return changed;
    }

    function sortedItems() {
        return Array.from(entries.values()).sort((a, b) => a.e.epochMs - b.e.epochMs);
    }

    function reinsertAllMirrors() {
        invalidateTargets();
        const targets = getTargetWrappers();
        const chans = Object.keys(targets);
        if (!chans.length || !entries.size) return;
        const items = sortedItems();
        let changed = false;
        for (const ch of chans) {
            const wrapper = targets[ch];
            for (const item of items) {
                if (!shouldShow(item.e)) { removeEls(item); continue; }
                let el = item.els[ch];
                if (!el) { el = createMirrorEl(item.e); item.els[ch] = el; }
                if (el.parentNode !== wrapper) { insertChronologically(wrapper, el, item.e.timeSec); changed = true; }
            }
        }
        if (changed) refreshGameScroll();
    }

    function rebuildAllMirrors() {
        for (const item of entries.values()) removeEls(item);
        document.querySelectorAll('.ll-mirrored-message').forEach(el => el.remove());
        reinsertAllMirrors();
        refreshGameScroll(true);
    }

    let pruneFloor = 0;
    function pruneEntries() {
        if (entries.size <= MAX_ENTRIES) return false;
        const items = sortedItems();
        const drop = items.length - MAX_ENTRIES;
        for (let i = 0; i < drop; i++) {
            removeEls(items[i]);
            entries.delete(items[i].e.id);
        }
        pruneFloor = items[drop].e.epochMs;
        return true;
    }

    function findDomDuplicate(e) {
        if (e.src !== 'dom' || e.kind !== 'npc') return null;
        const nk = normKey(e.npc.name), lk = normKey(e.npc.loc);
        for (const item of entries.values()) {
            const o = item.e;
            if (o.kind !== 'npc' || Math.abs(o.epochMs - e.epochMs) > NPC_GROUP_WINDOW_MS) continue;
            if (normKey(o.npc.name) === nk && normKey(o.npc.loc) === lk) return item;
        }
        return null;
    }

    function clearHistory() {
        for (const item of entries.values()) removeEls(item);
        entries.clear();
        pruneFloor = 0;
        rowCache = new WeakMap();
        try { localStorage.removeItem(STORAGE_CHAT_KEY); } catch (e) {}
        gameMessage('[LL] Pamięć podręczna czatu została wyczyszczona!');
    }

    let saveTimer = null;
    function scheduleSave() {
        if (saveTimer) return;
        saveTimer = setTimeout(() => {
            saveTimer = null;
            try {
                const list = sortedItems().slice(-PERSIST_ENTRIES).map(i => i.e);
                localStorage.setItem(STORAGE_CHAT_KEY, JSON.stringify(list));
            } catch (e) {}
        }, 1500);
    }

    function loadPersisted() {
        try {
            ['ll_chat_history_cache_v700', 'll_chat_history_cache_v639', 'll_chat_history_cache_v636', 'll_chat_history_cache_v635', 'll_chat_history_cache_v634',
             'll_custom_npc_palette_cache_v635', 'll_author_colors_cache_v636'].forEach(k => localStorage.removeItem(k));
        } catch (e) {}
        try {
            const list = JSON.parse(localStorage.getItem(STORAGE_CHAT_KEY) || '[]');
            if (!Array.isArray(list)) return;
            const now = Date.now();
            for (const e of list) {
                if (!e || !e.id || !e.epochMs) continue;
                if (now - e.epochMs > PERSIST_MAX_AGE_MS || e.epochMs - now > 300000) continue;
                const t = timeFromEpoch(e.epochMs);
                e.timeStr = t.timeStr;
                e.timeSec = t.timeSec;
                if (!entries.has(e.id)) entries.set(e.id, { e, els: {}, sig: entrySig(e) });
            }
        } catch (e) {}
    }

    // =========================================================================
    // 12. SKANOWANIE OKNA LOOTLOGA
    // =========================================================================
    let rowCache = new WeakMap();

    function readRow(row) {
        const p = readRowProps(row);
        if (p) {
            const c = rowCache.get(row);
            if (c && c.msg === p.message && c.count === p.count && c.member === p.member &&
                c.all === p.all && c.colors === p.npcTypeColors && c.guild === p.guildName && c.mctx === p.mentionContext) {
                return c.entry;
            }
            if (!p.message.characterData) return null;
            const entry = entryFromReact(p);
            if (entry.npc) {
                const img = row.querySelector('img[src]');
                if (img && img.src && !img.src.startsWith('data:')) entry.npc.icon = img.src;
            }
            rowCache.set(row, { msg: p.message, count: p.count, member: p.member, all: p.all, colors: p.npcTypeColors, guild: p.guildName, mctx: p.mentionContext, entry });
            return entry;
        }
        const txt = row.textContent || '';
        const c = rowCache.get(row);
        if (c && c.txt === txt) return c.entry;
        const entry = entryFromDom(row);
        rowCache.set(row, { txt, entry });
        return entry;
    }

    function scanLootlog(force) {
        const ll = findLL();
        if (!ll) return;
        if (force || knownGuilds.size === 0) scanLootlogServers();
        const rows = ll.box.querySelectorAll('[role="listitem"]');
        if (!rows.length) return;

        const colorsBefore = npcColorsSig;
        const targets = getTargetWrappers();
        let changed = false;

        for (let i = Math.max(0, rows.length - MAX_ENTRIES); i < rows.length; i++) {
            const e = readRow(rows[i]);
            if (!e) continue;
            if (e.epochMs < pruneFloor && !entries.has(e.id)) continue;

            let item = entries.get(e.id);
            if (!item && e.src === 'dom') {
                const dup = findDomDuplicate(e);
                if (dup) item = dup;
            }

            if (item) {
                if (item.e === e && !force) continue;
                const sig = entrySig(e);
                if (item.sig === sig && !force) { item.e = Object.assign(e, { id: item.e.id }); continue; }
                item.e = Object.assign(e, { id: item.e.id });
                item.sig = sig;
                if (!shouldShow(e)) { removeEls(item); continue; }
                for (const ch in item.els) if (updateMirrorEl(item.els[ch], e)) changed = true;
                if (placeItem(item, targets)) changed = true;
                continue;
            }

            item = { e, els: {}, sig: entrySig(e) };
            entries.set(e.id, item);
            if (placeItem(item, targets)) changed = true;
        }

        if (pruneEntries()) changed = true;

        if (npcColorsSig !== colorsBefore) {
            for (const item of entries.values()) {
                if (item.e.kind !== 'npc') continue;
                for (const ch in item.els) if (updateMirrorEl(item.els[ch], item.e)) changed = true;
            }
        }

        if (changed) {
            refreshGameScroll();
            scheduleSave();
        }
    }

    let scanTimer = null;
    function scheduleScan() {
        if (scanTimer) return;
        scanTimer = setTimeout(() => {
            scanTimer = null;
            try { scanLootlog(false); } catch (e) {}
        }, SCAN_DELAY_MS);
    }

    let llObserver = null;
    let observedEl = null;

    function setupLootlogObserver() {
        const ll = findLL();
        if (!ll) return false;
        if (llObserver && observedEl === ll.box && ll.box.isConnected) return true;

        if (llObserver) llObserver.disconnect();
        observedEl = ll.box;
        llObserver = new MutationObserver(muts => {
            for (let i = 0; i < muts.length; i++) {
                const t = muts[i].target;
                const el = t.nodeType === 1 ? t : t.parentElement;
                if (el && el.closest && el.closest('[data-slot="chat-input"], form')) continue;
                scheduleScan();
                return;
            }
        });
        llObserver.observe(ll.box, { childList: true, subtree: true, characterData: true });
        scanLootlog(true);
        updateLayout(true);
        return true;
    }

    // =========================================================================
    // 13. PĘTLA I RELOG
    // =========================================================================
    let currentHeroId = null;
    let lastAutoOpenAttempt = 0;
    let tickCount = 0;
    let fastPollTimer = null;
    let mainTickTimer = null;

    function scheduleMainTick(delayMs) {
        if (mainTickTimer) {
            clearTimeout(mainTickTimer);
            mainTickTimer = null;
        }
        if (!settings.enabled && !settings.dockWindowInTab) return;
        mainTickTimer = setTimeout(() => {
            mainTickTimer = null;
            tick();
        }, delayMs);
    }

    function onHeroRelog() {
        cachedLL = null;
        isLLTabActive = false;
        lastAutoOpenAttempt = 0;
        rowCache = new WeakMap();
        invalidateTargets();
        for (const item of entries.values()) item.els = {};
        setupGameChat();
        reinsertAllMirrors();
        startFastPolling();
    }

    function checkHeroRelog() {
        const eng = getEng();
        const hid = eng && eng.hero && eng.hero.d && eng.hero.d.id ? eng.hero.d.id : null;
        if (hid && hid !== currentHeroId) {
            const first = currentHeroId === null;
            currentHeroId = hid;
            if (!first) onHeroRelog();
        }
    }

    function startFastPolling() {
        if (fastPollTimer) clearInterval(fastPollTimer);
        let n = 0;
        fastPollTimer = setInterval(() => {
            tick();
            if (++n >= 15) { clearInterval(fastPollTimer); fastPollTimer = null; }
        }, 300);
    }

    function tick() {
        if (!settings.enabled && !settings.dockWindowInTab) {
            if (llObserver) { llObserver.disconnect(); llObserver = null; observedEl = null; }
            if (mainTickTimer) { clearTimeout(mainTickTimer); mainTickTimer = null; }
            return;
        }
        if (document.hidden) {
            scheduleMainTick(10000);
            return;
        }
        tickCount++;
        try { checkHeroRelog(); } catch (e) {}
        let chatReady = false;
        try { chatReady = setupGameChat(); } catch (e) {}
        let llReady = false;
        try { llReady = setupLootlogObserver(); } catch (e) {}

        if (chatReady && entries.size && tickCount % 5 === 0) {
            const targets = getTargetWrappers();
            const t = targets.CLAN || targets.GENERAL;
            if (t && !t.querySelector('.ll-mirrored-message')) {
                for (const item of entries.values()) item.els = {};
                reinsertAllMirrors();
            }
        }

        const now = Date.now();
        if (chatReady && !llReady && now - lastAutoOpenAttempt > 3000) {
            lastAutoOpenAttempt = now;
            try {
                if (settings.enabled && settings.dockWindowInTab) tryAutoOpenLootlogChat();
                llReady = setupLootlogObserver();
            } catch (e) {}
        }

        if (chatReady && llReady && tickCount % 15 === 0) scheduleScan();
        scheduleMainTick(chatReady && llReady ? 10000 : 1500);
    }

    function init() {
        try { loadPersisted(); } catch (e) {}
        try { injectStyles(); } catch (e) {}
        try { setupSlashCommands(); } catch (e) {}
        document.addEventListener('click', onChannelCardClick, true);
        document.addEventListener('click', e => {
            const t = e.target;
            if (t && t.closest && (t.closest('[class*="relog"]') || t.closest('.character-box') || t.closest('[data-character-id]'))) {
                startFastPolling();
            }
        }, { passive: true, capture: true });
        try { tick(); } catch (e) {}
        startFastPolling();
    }

    // =========================================================================
    // 14. NARZĘDZIA KONSOLI (F12): llChat.help()
    // =========================================================================
    const debugApi = {
        help: () => {
            console.log('[LL Chat] llChat.getMessages(), llChat.getColors(), llChat.rebuild(), llChat.send("tekst"), llChat.clear()');
            return 'OK';
        },
        getMessages: () => { const l = sortedItems().map(i => i.e); console.table(l.map(e => ({ czas: e.timeStr, autor: e.author, postac: e.char && e.char.nick, typ: e.npc ? e.npc.type : e.kind, tresc: e.npc ? e.npc.name : e.text, x: e.count, zrodlo: e.src }))); return l; },
        getColors: () => Object.assign({}, npcColors),
        rebuild: () => { rebuildAllMirrors(); return true; },
        send: text => sendToLootlog(text),
        clear: clearHistory,
        layers: () => {
            const info = el => el ? { tag: el.tagName, id: el.id, cls: el.className, pos: getComputedStyle(el).position, z: getComputedStyle(el).zIndex } : null;
            const ll = findLL();
            const chain = [];
            for (let el = ll && ll.floatingRoot; el && el !== document.documentElement; el = el.parentElement) chain.push(info(el));
            const out = {
                gwp: info(document.querySelector('.game-window-positioner')),
                ifLayer: info(document.querySelector('.interface-layer')),
                alertsLayer: info(document.querySelector('.alerts-layer')),
                chatWin: info(document.querySelector('.new-chat-window')),
                llChain: chain
            };
            console.log('[LL Layers]\n' + JSON.stringify(out, null, 2));
            return out;
        }
    };
    try { W.llChat = debugApi; W.llDebug = debugApi; } catch (e) {}

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();


// =============================================================================
// MODUŁ 2: [Ropuch] Grafiki/podpisy kamyków TP (v2.1.0)
// =============================================================================
(function () {
    'use strict';

    const uw = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
    if (uw.__TP_BOSS_ICONS_LOADED__) return;
    uw.__TP_BOSS_ICONS_LOADED__ = true;

    const STORAGE_KEY_CFG = 'margo_tp_boss_icons_cfg_v1';
    const STORAGE_KEY_RULES = 'margo_tp_boss_icons_rules_v1';
    const NPC_CDN_BASE = 'https://micc.garmory-cdn.cloud/obrazki/npc/';

    const DEFAULT_CFG = {
        enabled: false,       // Włącz podpisy / ikony na kamykach
        visualStyle: 'vivid', // 'vivid' | 'pixel' | 'normal' | 'dimmed' | 'silhouette'
        iconScale: 31,        // Powiększenie w px wewnątrz slotu 32x32 (24..44)
        cooldownPos: 'br',    // 'br' | 'tr' | 'tl' | 'bl' | 'hide' | 'default'
        cooldownAllTps: false, // Mały cooldown w rogu też na pozostałych kamykach
        clickEqToEdit: true,   // Klik w kamyk w EQ (gdy ta zakładka jest otwarta) = wczytaj do edytora
        tooltipBossIcon: false, // Podgląd grafiki bossa/potwora z reguły wewnątrz dymku kamyka TP
        lootlogTimers: false,    // Timer respawnu z Lootloga (window.lootlogGameClientApi) po grafice
        lootlogTimerAuthor: false, // Pokaż w dymku nick z Lootloga (ostatnio zbity przez: nick | timer)
        lootlogTimerModeE2: 'min', // 'min' | 'max' — tryb odliczania wyłącznie dla Elit II (E2)
        dimCooldownTps: false,     // Lekko wyszarz KCS-y, gdy są na cooldownie (nie da się użyć)
        readyFrameTps: false,          // Delikatna ramka dla KCS-ów gotowych do użycia
        readyFrameOnlyCooldown: true,  // Tylko kamyki z cooldownem (timelimit), bez zwykłych zwojów
        readyFrameColor: '#4ade80',    // Kolor ramki gotowego KCS-a (domyślnie delikatna zieleń)
        outlineEnabled: false,         // Własny kontur (1-2 px) wokół sylwetki grafiki mobka
        outlineColor: '#000000',       // Kolor własnego konturu
        outlineSize: 1                 // Grubość własnego konturu w px (0.5..2)
    };

    // Pełna oficjalna baza 151 bossów (11 Tytanów, 10 Kolosów, 108 Elit II z forum Margonem + 22 Herosów)
    const BUILTIN_PRESETS = [
        // === TYTANI (11) ===
        { name: 'Dziewicza Orlica', lvl: 51, cat: 'Tytan', icon: 'tyt/dziewicza_orlica.gif' },
        { name: 'Zabójczy Królik', lvl: 70, cat: 'Tytan', icon: 'tyt/zabojczy_krolik.gif' },
        { name: 'Renegat Baulus', lvl: 101, cat: 'Tytan', icon: 'tyt/renegat_baulus.gif' },
        { name: 'Piekielny Arcymag', lvl: 131, cat: 'Tytan', icon: 'tyt/archdemon.gif' },
        { name: 'Versus Zoons', lvl: 154, cat: 'Tytan', icon: 'tyt/versus-zoons.gif' },
        { name: 'Łowczyni Wspomnień', lvl: 177, cat: 'Tytan', icon: 'tyt/lowcz-wspo-driady.gif' },
        { name: 'Przyzywacz Demonów', lvl: 204, cat: 'Tytan', icon: 'tyt/przyz_demon_sekta.gif' },
        { name: 'Maddok Magua', lvl: 231, cat: 'Tytan', icon: 'tyt/maddok_magua-1a.gif' },
        { name: 'Tezcatlipoca', lvl: 258, cat: 'Tytan', icon: 'tyt/tezcatlipoca.gif' },
        { name: 'Barbatos Smoczy Strażnik', lvl: 285, cat: 'Tytan', icon: 'tyt/hebrehoth_smokoludzie.gif' },
        { name: 'Tanroth', lvl: 300, cat: 'Tytan', icon: 'tyt/ice_king.gif' },

        // === KOLOSY (10) ===
        { name: 'Mamlambo', lvl: 36, cat: 'Kolos', icon: 'kol/mamlambo_final2.gif' },
        { name: 'Regulus Mętnooki', lvl: 63, cat: 'Kolos', icon: 'kol/bazyliszek.gif' },
        { name: 'Amaimon Soploręki', lvl: 83, cat: 'Kolos', icon: 'kol/soploreki.gif' },
        { name: 'Umibozu', lvl: 114, cat: 'Kolos', icon: 'kol/kolos-wodnik.gif' },
        { name: 'Vashkar', lvl: 144, cat: 'Kolos', icon: 'kol/kolos-wazka.gif' },
        { name: 'Hydrokora Chimeryczna', lvl: 167, cat: 'Kolos', icon: 'kol/hydrokora.gif' },
        { name: 'Lulukav', lvl: 190, cat: 'Kolos', icon: 'kol/kolkrucz.gif' },
        { name: 'Arachin Podstępny', lvl: 213, cat: 'Kolos', icon: 'kol/kolos-pajak.gif' },
        { name: 'Reuzen', lvl: 244, cat: 'Kolos', icon: 'kol/kolos-dendro.gif' },
        { name: 'Wernoradzki Drakolisz', lvl: 279, cat: 'Kolos', icon: 'kol/kolos-drakolisz.gif' },

        // === ELITY II (108) ===
        { name: 'Mushita', lvl: 23, cat: 'E2', icon: 'e2/st-puma.gif' },
        { name: 'Kotołak Tropiciel', lvl: 27, cat: 'E2', icon: 'e1/kotolak_lowca.gif' },
        { name: 'Shae Phu', lvl: 30, cat: 'E2', icon: 'e2/demonszef.gif' },
        { name: 'Zorg Jednooki Baron', lvl: 33, cat: 'E2', icon: 'e2/zbir-e2-zorg.gif' },
        { name: 'Władca rzek', lvl: 37, cat: 'E2', icon: 'e2/gobmag2.gif' },
        { name: 'Gobbos', lvl: 40, cat: 'E2', icon: 'e2/gobsamurai.gif' },
        { name: 'Tyrtajos', lvl: 42, cat: 'E2', icon: 'e2/dzik.gif' },
        { name: 'Szczęt alias Gładki', lvl: 47, cat: 'E2', icon: 'e2/zbir-szczet.gif' },
        { name: 'Tollok Shimger', lvl: 47, cat: 'E2', icon: 'e2/tollok_shimger.gif' },
        { name: 'Razuglag Oklash', lvl: 51, cat: 'E2', icon: 'e2/razuglag.gif' },
        { name: 'Agar', lvl: 51, cat: 'E2', icon: 'e2/glut_agar.gif' },
        { name: 'Foverk Turrim', lvl: 57, cat: 'E2', icon: 'e2/kobold07.gif' },
        { name: 'Owadzia Matka', lvl: 58, cat: 'E2', icon: 'e2/zadlak-e2-owadzia-matka.gif' },
        { name: 'Vari Kruger', lvl: 66, cat: 'E2', icon: 'e2/gnoll11.gif' },
        { name: 'Furruk Kozug', lvl: 66, cat: 'E2', icon: 'e2/gnoll12.gif' },
        { name: 'Jotun', lvl: 70, cat: 'E2', icon: 'e2/kam_olbrzym-b.gif' },
        { name: 'Tollok Atamatu', lvl: 73, cat: 'E2', icon: 'e2/tollok_jask_atamatu.gif' },
        { name: 'Tollok Utumutu', lvl: 73, cat: 'E2', icon: 'e2/tollok_jask_utumatu.gif' },
        { name: 'Lisz', lvl: 75, cat: 'E2', icon: 'e2/lisz_demilisze.gif' },
        { name: 'Grabarz świątynny', lvl: 80, cat: 'E2', icon: 'e2/nieu_mnich_grabarz.gif' },
        { name: 'Podły zbrojmistrz', lvl: 82, cat: 'E2', icon: 'e2/magaz_zbrojmistrz.gif' },
        { name: 'Wielka Stopa', lvl: 82, cat: 'E2', icon: 'e2/wlochacze_wielka_stopa.gif' },
        { name: 'Choukker', lvl: 84, cat: 'E2', icon: 'e2/dlawiciel5.gif' },
        { name: 'Nadzorczyni krasnoludów', lvl: 88, cat: 'E2', icon: 'e2/nadzorczyni_krasnoludow.gif' },
        { name: 'Morthen', lvl: 89, cat: 'E2', icon: 'e2/krasnolud_boss.gif' },
        { name: 'Żelazoręki Ohydziarz', lvl: 92, cat: 'E2', icon: 'e2/ugrape2.gif' },
        { name: 'Leśne Widmo', lvl: 92, cat: 'E2', icon: 'e2/lesne_widmo.gif' },
        { name: 'Goplana', lvl: 93, cat: 'E2', icon: 'e2/goplana.gif' },
        { name: 'Gnom Figlid', lvl: 96, cat: 'E2', icon: 'e2/gnom_figlid.gif' },
        { name: 'Centaur Zyfryd', lvl: 99, cat: 'E2', icon: 'e2/cent-zyfryd.gif' },
        { name: 'Kambion', lvl: 101, cat: 'E2', icon: 'e2/kambion.gif' },
        { name: 'Jertek Moxos', lvl: 105, cat: 'E2', icon: 'e2/moloch-jertek.gif' },
        { name: 'Miłośnik łowców', lvl: 108, cat: 'E2', icon: 'e2/blotniaki_milosnik_lowcow.gif' },
        { name: 'Miłośnik rycerzy', lvl: 108, cat: 'E2', icon: 'e2/blotniaki_milosnik_rycerzy.gif' },
        { name: 'Miłośnik magii', lvl: 108, cat: 'E2', icon: 'e2/blotniaki_milosnik_magii.gif' },
        { name: 'Łowca Czaszek', lvl: 112, cat: 'E2', icon: 'e2/alghul-czaszka-1a.gif' },
        { name: 'Ozirus Władca Hieroglifów', lvl: 115, cat: 'E2', icon: 'e2/mumia-ozirus.gif' },
        { name: 'Morski potwór', lvl: 118, cat: 'E2', icon: 'e2/osmiornica-1b.gif' },
        { name: 'Krab pustelnik', lvl: 124, cat: 'E2', icon: 'e2/krab_big3.gif' },
        { name: 'Borgoros Garamir III', lvl: 124, cat: 'E2', icon: 'e2/ingotia_minotaur-7a.gif' },
        { name: 'Stworzyciel', lvl: 125, cat: 'E2', icon: 'e2/stworzyciel.gif' },
        { name: 'Ifryt', lvl: 128, cat: 'E2', icon: 'e2/magradit_ifryt.gif' },
        { name: 'Henry Kaprawe Oko', lvl: 131, cat: 'E2', icon: 'e1/pirat5b.gif' },
        { name: 'Helga Opiekunka Rumu', lvl: 131, cat: 'E2', icon: 'e2/pirat-2b.gif' },
        { name: 'Młody Jack Truciciel', lvl: 131, cat: 'E2', icon: 'e2/pirat01.gif' },
        { name: 'Eol', lvl: 135, cat: 'E2', icon: 'e2/piaskowy_potwor-6a.gif' },
        { name: 'Grubber Ochlaj', lvl: 136, cat: 'E2', icon: 'e2/grubber-ochlaj.gif' },
        { name: 'Mistrz Worundriel', lvl: 139, cat: 'E2', icon: 'e2/worundriel02.gif' },
        { name: 'Wójt Fistuła', lvl: 144, cat: 'E2', icon: 'e2/goral-e2-wojt-fistula.gif' },
        { name: 'Teściowa Rumcajsa', lvl: 145, cat: 'E2', icon: 'e2/goral-e2-tesciowa-rumcajsa.gif' },
        { name: 'Berserker Amuno', lvl: 148, cat: 'E2', icon: 'e2/amuno.gif' },
        { name: 'Fodug Zolash', lvl: 150, cat: 'E2', icon: 'e2/fodug_zolash.gif' },
        { name: 'Goons Asterus', lvl: 154, cat: 'E2', icon: 'e2/goons_asterus-1a.gif' },
        { name: 'Adariel', lvl: 155, cat: 'E2', icon: 'e2/tri_adariel.gif' },
        { name: 'Sheba Orcza Szamanka', lvl: 160, cat: 'E2', icon: 'e2/r_orc_sheba.gif' },
        { name: 'Shakkru', lvl: 160, cat: 'E2', icon: 'e2/r_orc_shakkru.gif' },
        { name: 'Burkog Lorulk', lvl: 160, cat: 'E2', icon: 'e2/orkczd.gif' },
        { name: 'Duch Władcy Klanów', lvl: 165, cat: 'E2', icon: 'e2/duch_wladcy_kl.gif' },
        { name: 'Bragarth Myśliwy Dusz', lvl: 170, cat: 'E2', icon: 'e2/praork_low_elita.gif' },
        { name: 'Fursharag Pożeracz Umysłów', lvl: 170, cat: 'E2', icon: 'e2/praork_mag_elita.gif' },
        { name: 'Ziuggrael Strażnik Królowej', lvl: 170, cat: 'E2', icon: 'e2/praork_woj_elita.gif' },
        { name: 'Królowa Śniegu', lvl: 175, cat: 'E2', icon: 'e2/krolowa-sniegu.gif' },
        { name: 'Lusgrathera Królowa Pramatka', lvl: 175, cat: 'E2', icon: 'e2/prakrolowa.gif' },
        { name: 'Wrzosera', lvl: 177, cat: 'E2', icon: 'e2/wrzosera-1b.gif' },
        { name: 'Chryzoprenia', lvl: 177, cat: 'E2', icon: 'e2/chryzoprenia-1a.gif' },
        { name: 'Cantedewia', lvl: 177, cat: 'E2', icon: 'e2/cantedewia-1a.gif' },
        { name: 'Ogr Stalowy Pazur', lvl: 183, cat: 'E2', icon: 'e2/ogr_stalowy_pazur-1a.gif' },
        { name: 'Torunia Ankelwald', lvl: 186, cat: 'E2', icon: 'e2/thuz-patr1.gif' },
        { name: 'Pięknotka Mięsożerna', lvl: 189, cat: 'E2', icon: 'e2/zmutowana-roslinka.gif' },
        { name: 'Breheret Żelazny Łeb', lvl: 192, cat: 'E2', icon: 'e2/draki-breheret-1b.gif' },
        { name: 'Cerasus', lvl: 193, cat: 'E2', icon: 'e2/cerasus-1a.gif' },
        { name: 'Mysiur Myświórowy Król', lvl: 197, cat: 'E2', icon: 'e2/mysiur_myswiorowy_krol-1a.gif' },
        { name: 'Sadolia Nadzorczyni Hurys', lvl: 200, cat: 'E2', icon: 'e2/sekta-sadolia.gif' },
        { name: 'Bergermona Krwawa Hrabina', lvl: 204, cat: 'E2', icon: 'e2/sekta-bergermona.gif' },
        { name: 'Sataniel Skrytobójca', lvl: 204, cat: 'E2', icon: 'e2/sekta-sataniel.gif' },
        { name: 'Annaniel Wysysacz Marzeń', lvl: 204, cat: 'E2', icon: 'e2/sekta-annaniel.gif' },
        { name: 'Gothardus Kolekcjoner Głów', lvl: 204, cat: 'E2', icon: 'e2/sekta-gothardus.gif' },
        { name: 'Zufulus Smakosz Serc', lvl: 205, cat: 'E2', icon: 'e2/sekta-zufulus.gif' },
        { name: 'Czempion Furboli', lvl: 210, cat: 'E2', icon: 'e2/forbol03.gif' },
        { name: 'Arachniregina Colosseus', lvl: 214, cat: 'E2', icon: 'e2/regina-e2.gif' },
        { name: 'Rycerz z za małym mieczem', lvl: 214, cat: 'E2', icon: 'e2/pajeczy16.gif' },
        { name: "Al'diphrin Ilythirahel", lvl: 218, cat: 'E2', icon: 'e2/drow-aldiphrin-wladca.gif' },
        { name: 'Marlloth Malignitas', lvl: 220, cat: 'E2', icon: 'e2/drider-marlloth.gif' },
        { name: 'Arytodam olbrzymi', lvl: 226, cat: 'E2', icon: 'e2/arytodam_olbrzymi-1b.gif' },
        { name: 'Mocny Maddoks', lvl: 231, cat: 'E2', icon: 'e2/mocny_maddoks-1a.gif' },
        { name: 'Fangaj', lvl: 235, cat: 'E2', icon: 'e2/grzyb-humanoid-1b.gif' },
        { name: 'Luna', lvl: 237, cat: 'E2', icon: 'e2/elgary_luna-1b.gif' },
        { name: 'Noumenia', lvl: 237, cat: 'E2', icon: 'e2/elgary_noumenia-1a.gif' },
        { name: 'Dendroculus', lvl: 240, cat: 'E2', icon: 'e2/dendroculus.gif' },
        { name: 'Silvanasus', lvl: 241, cat: 'E2', icon: 'e2/silvanasus.gif' },
        { name: 'Tolypeutes', lvl: 245, cat: 'E2', icon: 'e2/bolita.gif' },
        { name: 'Cuaitl Citlalin', lvl: 250, cat: 'E2', icon: 'e2/maho-cuaitl.gif' },
        { name: 'Yaotl', lvl: 258, cat: 'E2', icon: 'e2/mahoplowca.gif' },
        { name: 'Quetzalcoatl', lvl: 258, cat: 'E2', icon: 'e2/quetzalcoatl-1a.gif' },
        { name: 'Wabicielka', lvl: 260, cat: 'E2', icon: 'e2/trist2_wabicielka-1a.gif' },
        { name: 'Pogardliwa Sybilla', lvl: 263, cat: 'E2', icon: 'e2/tri2_witch_e2.gif' },
        { name: 'Wysłannik Tellarów', lvl: 267, cat: 'E2', icon: 'e2/wyslannik_tellarow-1a.gif' },
        { name: 'Fovos', lvl: 270, cat: 'E2', icon: 'e2/fovos-1.gif' },
        { name: 'Chopesz', lvl: 272, cat: 'E2', icon: 'e2/chopesh2.gif' },
        { name: 'Neferkar Set', lvl: 274, cat: 'E2', icon: 'e2/neferkar_set-1a.gif' },
        { name: 'Chaegd Agnrakh', lvl: 280, cat: 'E2', icon: 'e2/bar_smokoszef.gif' },
        { name: 'Vaenra Charkhaam', lvl: 280, cat: 'E2', icon: 'e2/bar_smoczyca.gif' },
        { name: 'Terrozaur', lvl: 280, cat: 'E2', icon: 'e2/terrorzaur_pus.gif' },
        { name: 'Mazurnik Przybrzeżny', lvl: 284, cat: 'E2', icon: 'e2/mazurnik_przybrzezny-1a.gif' },
        { name: 'Nymphemonia', lvl: 287, cat: 'E2', icon: 'e2/nymphemonia.gif' },
        { name: 'Zorin', lvl: 300, cat: 'E2', icon: 'e2/wl-mrozu01.gif' },
        { name: 'Furion', lvl: 300, cat: 'E2', icon: 'e2/wl-mrozu02.gif' },
        { name: 'Artenius', lvl: 300, cat: 'E2', icon: 'e2/wl-mrozu03.gif' },

        // === HEROSI (22) ===
        { name: 'Zły Przewodnik / Spiteful Guide', lvl: 63, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/63.gif' },
        { name: 'Opętany Paladyn / Possessed Paladin', lvl: 74, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/74.gif' },
        { name: 'Piekielny Kościej / Hellish Skeletor', lvl: 85, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/85.gif' },
        { name: 'Strażnik Kniei / Grove Sentinel', lvl: 94, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/94.gif' },
        { name: "Kochanka Nocy / Night's Mistress", lvl: 102, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/102.gif' },
        { name: 'Książę Kasim / Prince Kasim', lvl: 116, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/116.gif' },
        { name: 'Świątobliwy Braciszek / Pious Friar', lvl: 123, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/123.gif' },
        { name: 'Złoty Roger / Golden Roger', lvl: 135, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/135.gif' },
        { name: 'Baca bez Łowiec / Sheepless Shepherd', lvl: 144, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/144.gif' },
        { name: 'Czarująca Atalia / Spellcaster Atalia', lvl: 157, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/157.gif' },
        { name: 'Obłąkany Łowca Orków / Insane Orc Hunter', lvl: 165, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/165.gif' },
        { name: 'Lichwiarz Grauhaz / Usurer Grauhaz', lvl: 177, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/177.gif' },
        { name: 'Viviana Nandin', lvl: 185, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/185.gif' },
        { name: 'Przerażacz / Frightener', lvl: 194, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/194.gif' },
        { name: 'Demonis', lvl: 205, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/205.gif' },
        { name: 'Mulher Ma', lvl: 214, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/214.gif' },
        { name: 'Vapor Veneno', lvl: 231, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/231.gif' },
        { name: 'Dęborożec / Oakhornus', lvl: 244, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/244.gif' },
        { name: 'Tepeyollotl', lvl: 258, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/258.gif' },
        { name: 'Widmo Triady / Triad Specter', lvl: 265, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/265.gif' },
        { name: 'Negthotep', lvl: 271, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/271.gif' },
        { name: 'Młody Smok / Young Dragon', lvl: 282, cat: 'Heros', icon: 'https://raw.githubusercontent.com/Ropuch1/sdfgh/refs/heads/obrazki/282.gif' }
    ];

    // =========================================================================
    // PAMIĘĆ (Tampermonkey GM_* + fallback localStorage) + INDEKS O(1)
    // =========================================================================
    function storageGet(key, fallback) {
        try {
            if (typeof GM_getValue === 'function') {
                const raw = GM_getValue(key, null);
                if (raw !== null && raw !== undefined) {
                    return typeof raw === 'string' ? JSON.parse(raw) : raw;
                }
            }
        } catch (_) {}
        try {
            const raw = localStorage.getItem(key);
            if (raw) return JSON.parse(raw);
        } catch (_) {}
        return fallback;
    }

    function storageSet(key, value) {
        const serialized = JSON.stringify(value);
        try {
            if (typeof GM_setValue === 'function') GM_setValue(key, serialized);
        } catch (_) {}
        try {
            localStorage.setItem(key, serialized);
        } catch (_) {}
    }

    let cfg = Object.assign({}, DEFAULT_CFG, storageGet(STORAGE_KEY_CFG, {}) || {});
    let rules = Array.isArray(storageGet(STORAGE_KEY_RULES, null)) ? storageGet(STORAGE_KEY_RULES, []) : [];
    const rulesByMapId = new Map();

    function rebuildRulesIndex() {
        rulesByMapId.clear();
        for (let i = 0; i < rules.length; i++) {
            const r = rules[i];
            if (!r || r.enabled === false || !r.mapId) continue;
            if (!r.icon && !r.bossName && !r.mapName) continue;
            const idKey = String(r.mapId).trim();
            if (idKey && !rulesByMapId.has(idKey)) {
                rulesByMapId.set(idKey, r);
            }
        }
    }
    rebuildRulesIndex();

    function saveCfg() {
        storageSet(STORAGE_KEY_CFG, cfg);
    }

    function saveRules() {
        rebuildRulesIndex();
        storageSet(STORAGE_KEY_RULES, rules);
    }

    // =========================================================================
    // SZYBKIE FUNKCJE POMOCNICZE (Z CACHE NA OBIEKCIE PRZEDMIOTU)
    // =========================================================================
    function resolveIconUrl(rawIcon) {
        const s = String(rawIcon || '').trim();
        if (!s) return '';
        if (/^(?:https?:)?\/\//i.test(s) || /^data:image\//i.test(s)) return s;
        const cleaned = s.replace(/^(?:\/?obrazki\/npc\/)+/i, '').replace(/^\/+/, '');
        if (uw.CFG && uw.CFG.r_npath) {
            const base = String(uw.CFG.r_npath);
            if (/^https?:\/\//i.test(base)) return base + cleaned;
        }
        return NPC_CDN_BASE + cleaned;
    }

    function escHtml(val) {
        return String(val == null ? '' : val).replace(/[&<>"']/g, (c) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    /**
     * Błyskawiczny odczyt mapy docelowej z kamyka / zwoju (z cache po item.stat).
     * 99% zwykłych przedmiotów odpada w jednej instrukcji includes('teleport').
     */
    function extractTeleportInfo(item) {
        if (!item) return null;
        const statStr = typeof item.stat === 'string' ? item.stat : '';

        if (item.__tpbiCache && item.__tpbiCache.stat === statStr) {
            return item.__tpbiCache.info;
        }

        if (statStr && !statStr.includes('teleport')) {
            item.__tpbiCache = { stat: statStr, info: null };
            return null;
        }

        let raw = null;
        let kind = 'teleport';

        if (statStr) {
            const mCustom = statStr.match(/(?:^|;)custom_teleport=([^;]+)/);
            if (mCustom) {
                raw = mCustom[1];
                kind = 'custom_teleport';
            } else {
                const mNorm = statStr.match(/(?:^|;)teleport=([^;]+)/);
                if (mNorm) raw = mNorm[1];
            }
        } else {
            try {
                const c = item.getCustom_teleportStat?.();
                if (c) { raw = c; kind = 'custom_teleport'; }
                else raw = item.getTeleportStat?.();
            } catch (_) {}
        }

        let info = null;
        if (raw != null && raw !== true && raw !== false) {
            const m = String(raw).trim().match(/^(\d+),(-?\d+),(-?\d+)(?:,(.*))?$/);
            if (m) {
                let hasCooldown = false;
                if (statStr) {
                    hasCooldown = /(?:^|;)timelimit=([1-9]\d*)/.test(statStr);
                } else {
                    try {
                        const tl = item.getTimelimitStat?.() || item._cachedStats?.timelimit;
                        hasCooldown = Boolean(tl && /^([1-9]\d*)/.test(String(tl)));
                    } catch (_) {}
                }
                info = {
                    kind,
                    mapId: m[1],
                    mapName: (m[4] || '').trim(),
                    hasCooldown
                };
            }
        }

        item.__tpbiCache = { stat: statStr, info };
        return info;
    }

    function getEffectiveMode(rule) {
        if (!rule) return 'icon';
        const hasIcon = Boolean(rule.icon && String(rule.icon).trim());
        const m = rule.displayMode || (hasIcon ? 'icon' : 'text');
        if ((m === 'icon' || m === 'both') && !hasIcon) return 'text';
        return m;
    }

    function getRuleLabelText(rule) {
        if (!rule) return '';
        return String(rule.bossName || rule.mapName || (rule.mapId ? '#' + rule.mapId : '')).trim();
    }

    function computeLabelFontSize(text, isOverlayBoth) {
        const len = String(text || '').trim().length;
        if (isOverlayBoth) return len <= 5 ? '7.2px' : '6.5px';
        if (len <= 3) return '10px';
        if (len <= 5) return '8px';
        if (len <= 8) return '7.2px';
        return '6.8px';
    }

    function findMatchingRule(tpInfo) {
        if (!tpInfo || !cfg.enabled || !tpInfo.mapId) return null;
        return rulesByMapId.get(String(tpInfo.mapId)) || null;
    }

    // =========================================================================
    // STYLE CSS
    // =========================================================================
    let styleEl = null;
    function injectStyles() {
        if (styleEl && styleEl.isConnected) {
            updateDynamicCssVars();
            return;
        }
        styleEl = document.createElement('style');
        styleEl.id = 'tp-boss-icons-styles';
        styleEl.textContent = `
            :root {
                --tp-boss-icon-size: 31px;
                --tp-boss-icon-offset: 0px;
            }

            .item.tp-boss-replaced {
                overflow: hidden !important;
            }

            .item.tp-boss-replaced > canvas.canvas-icon {
                opacity: 0 !important;
            }

            .item.tp-boss-replaced > img.tp-boss-icon {
                position: absolute !important;
                width: var(--tp-boss-icon-size) !important;
                height: var(--tp-boss-icon-size) !important;
                top: var(--tp-boss-icon-offset) !important;
                left: var(--tp-boss-icon-offset) !important;
                object-fit: contain !important;
                object-position: center top !important;
                pointer-events: none !important;
                user-select: none !important;
                z-index: 1 !important;
                image-rendering: auto;
            }

            .item.tp-boss-replaced > span.tp-boss-label,
            .tpbi-slot-preview > span.tp-boss-label {
                position: absolute !important;
                left: 1px !important;
                right: 1px !important;
                top: 1px !important;
                bottom: 5px !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                text-align: center !important;
                font-family: Arial, Tahoma, sans-serif !important;
                font-weight: 800 !important;
                line-height: 1.05 !important;
                letter-spacing: -0.2px !important;
                color: #ffffff;
                text-shadow: -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000, 0 1px 2px #000 !important;
                pointer-events: none !important;
                user-select: none !important;
                overflow: hidden !important;
                word-break: break-word !important;
                z-index: 2 !important;
                padding: 0 1px !important;
            }

            .item.tp-boss-replaced.tp-mode-both > span.tp-boss-label,
            .tpbi-slot-preview.tp-mode-both > span.tp-boss-label {
                bottom: auto !important;
                top: 1px !important;
                max-height: 15px !important;
                align-items: flex-start !important;
                background: rgba(0, 0, 0, 0.48) !important;
                border-radius: 2px !important;
            }
            /* Gdy aktywny jest timer z Lootloga u góry slotu, przenieś podpis trybu „Oba” na dół, żeby się nie nachodziły */
            html body .item.tp-boss-replaced.tp-mode-both:has(> span.tpbi-ll-badge) > span.tp-boss-label {
                top: auto !important;
                bottom: 1px !important;
                left: 1px !important;
                right: 1px !important;
                max-height: 12px !important;
                align-items: flex-end !important;
                justify-content: flex-start !important;
                text-align: left !important;
                padding: 0 2px !important;
                background: rgba(0, 0, 0, 0.52) !important;
                border-radius: 2px !important;
            }

            .item.tp-boss-replaced > .amount,
            .item.tp-boss-replaced > .cooldown,
            .item.tp-boss-replaced > canvas.canvas-notice {
                z-index: 3 !important;
            }

            /* Podgląd grafiki bossa/potwora z reguły wewnątrz dymku kamyka TP */
            .tip-wrapper.tpbi-has-tip-boss {
                min-width: 300px !important;
                max-width: 340px !important;
            }
            .tip-wrapper.tpbi-has-tip-boss > .content {
                position: relative !important;
                box-sizing: border-box !important;
                width: 100% !important;
            }
            .tip-wrapper.tpbi-has-tip-boss > .content > .item-tip-section:not(.s-9) {
                padding-right: 72px !important;
                box-sizing: border-box !important;
            }
            .tip-wrapper.tpbi-has-tip-boss .tpbi-tip-boss {
                position: absolute !important;
                right: 10px !important;
                top: 56% !important;
                transform: translateY(-50%) !important;
                max-width: 58px !important;
                max-height: 60px !important;
                width: auto !important;
                height: auto !important;
                object-fit: contain !important;
                pointer-events: none !important;
                user-select: none !important;
                z-index: 2 !important;
                filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.85)) !important;
                image-rendering: auto !important;
            }
            /* Nie nakładaj małego timera ani ramki gotowości na miniaturkę w środku dymku */
            html body .tip-wrapper .item > span.tpbi-ll-badge {
                display: none !important;
            }
            html body .tip-wrapper .item.tpbi-ready-frame::after {
                content: none !important;
            }

            /* Timer respawnu z Lootloga u góry slotu KCS-a i w dymku */
            html body .item.tp-boss-replaced {
                overflow: hidden !important;
            }
            html body .item > span.tpbi-ll-badge {
                position: absolute !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                z-index: 20 !important;
                padding: 0 !important;
                font-family: Arial, Tahoma, sans-serif !important;
                font-size: 9px !important;
                font-weight: 800 !important;
                line-height: 9px !important;
                letter-spacing: -0.3px !important;
                text-align: center !important;
                background: transparent !important;
                border: none !important;
                border-radius: 0 !important;
                text-shadow:
                    -1px -1px 0 #000,
                     1px -1px 0 #000,
                    -1px  1px 0 #000,
                     1px  1px 0 #000,
                     0   -1px 0 #000,
                     0    1px 0 #000,
                    -1px  0   0 #000,
                     1px  0   0 #000,
                     0    1px 3px rgba(0, 0, 0, 0.95) !important;
                pointer-events: none !important;
                user-select: none !important;
                white-space: nowrap !important;
                overflow: hidden !important;
            }
            .tpbi-ll-badge.tpbi-ll-wait,
            .tpbi-ll-tip-row.tpbi-ll-wait {
                color: #ffffff !important;
            }
            .tpbi-ll-badge.tpbi-ll-window,
            .tpbi-ll-tip-row.tpbi-ll-window {
                color: #f5a623 !important;
            }
            .tpbi-ll-badge.tpbi-ll-expired,
            .tpbi-ll-tip-row.tpbi-ll-expired {
                color: #ff5b5b !important;
            }
            .tip-wrapper .tpbi-ll-tip-row {
                display: block !important;
                margin: 2px 0 3px 0 !important;
                padding: 2px 6px 3px 6px !important;
                border-bottom: 1px solid rgba(255, 255, 255, 0.12) !important;
                font-size: 10px !important;
                font-weight: 700 !important;
                line-height: 13px !important;
                text-align: center !important;
                text-shadow: 0 1px 2px #000 !important;
            }

            /* Mały cooldown w rogu slotu */
            html body .item.tp-cd-hide > .cooldown {
                display: none !important;
            }
            html body .item.tp-cd-corner > .cooldown:empty {
                display: none !important;
            }
            html body .item.tp-cd-corner > .cooldown:not(:empty) {
                position: absolute !important;
                inset: auto !important;
                width: auto !important;
                height: auto !important;
                min-width: 0 !important;
                min-height: 0 !important;
                margin: 0 !important;
                padding: 0 2px !important;
                transform: none !important;
                display: inline-block !important;
                font-family: Arial, Tahoma, sans-serif !important;
                font-size: 9px !important;
                font-weight: 700 !important;
                line-height: 11px !important;
                text-align: center !important;
                color: #ffffff !important;
                background: rgba(0, 0, 0, 0.72) !important;
                border: 1px solid rgba(255, 255, 255, 0.3) !important;
                border-radius: 3px !important;
                text-shadow: -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000, 1px 1px 0 #000 !important;
                pointer-events: none !important;
                z-index: 4 !important;
            }
            html body .item.tp-cd-corner.tp-cd-br > .cooldown:not(:empty) {
                top: auto !important; left: auto !important; bottom: 1px !important; right: 1px !important;
            }
            html body .item.tp-cd-corner.tp-cd-tr > .cooldown:not(:empty) {
                bottom: auto !important; left: auto !important; top: 1px !important; right: 1px !important;
            }
            html body .item.tp-cd-corner.tp-cd-tl > .cooldown:not(:empty) {
                bottom: auto !important; right: auto !important; top: 1px !important; left: 1px !important;
            }
            html body .item.tp-cd-corner.tp-cd-bl > .cooldown:not(:empty) {
                top: auto !important; right: auto !important; bottom: 1px !important; left: 1px !important;
            }

            /* Warianty wyrazistości grafiki */
            .item.tp-boss-replaced.tp-style-vivid > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-vivid > img {
                filter: contrast(1.18) brightness(1.12) saturate(1.18) drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000);
                opacity: 1;
            }
            .item.tp-boss-replaced.tp-style-pixel > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-pixel > img {
                image-rendering: pixelated !important;
                filter: contrast(1.14) brightness(1.08) saturate(1.12) drop-shadow(0 0 1px #000) drop-shadow(0 0 1px #000);
                opacity: 1;
            }
            .item.tp-boss-replaced.tp-style-normal > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-normal > img {
                filter: drop-shadow(0 0 1px rgba(0, 0, 0, 0.95));
                opacity: 1;
            }
            .item.tp-boss-replaced.tp-style-dimmed > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-dimmed > img {
                filter: brightness(0.84) contrast(1.06) saturate(0.85) drop-shadow(0 0 1px rgba(0, 0, 0, 0.95));
                opacity: 0.95;
            }
            .item.tp-boss-replaced.tp-style-silhouette > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-silhouette > img {
                filter: grayscale(0.75) brightness(0.68) contrast(1.18) drop-shadow(0 0 1px rgba(0, 0, 0, 0.95));
                opacity: 0.92;
            }

            /* Własny kontur po sylwetce grafiki mobka (czysty CSS — 0% CPU) */
            .item.tp-boss-replaced.tp-style-vivid.tp-has-outline > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-vivid.tp-has-outline > img {
                filter: contrast(1.18) brightness(1.12) saturate(1.18) var(--tpbi-outline-filter, none);
            }
            .item.tp-boss-replaced.tp-style-pixel.tp-has-outline > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-pixel.tp-has-outline > img {
                image-rendering: pixelated !important;
                filter: contrast(1.14) brightness(1.08) saturate(1.12) var(--tpbi-outline-filter, none);
            }
            .item.tp-boss-replaced.tp-style-normal.tp-has-outline > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-normal.tp-has-outline > img {
                filter: var(--tpbi-outline-filter, none);
            }
            .item.tp-boss-replaced.tp-style-dimmed.tp-has-outline > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-dimmed.tp-has-outline > img {
                filter: brightness(0.84) contrast(1.06) saturate(0.85) var(--tpbi-outline-filter, none);
            }
            .item.tp-boss-replaced.tp-style-silhouette.tp-has-outline > img.tp-boss-icon,
            .tpbi-slot-preview.tp-style-silhouette.tp-has-outline > img {
                filter: grayscale(0.75) brightness(0.68) contrast(1.18) var(--tpbi-outline-filter, none);
            }

            /* Wyszarzenie KCS-a na cooldownie oraz delikatna ramka gotowego KCS-a (czysty CSS — 0% CPU) */
            html body .item.tpbi-cd-dim:has(> .cooldown:not(:empty)) > canvas.canvas-icon,
            html body .item.tpbi-cd-dim.tp-boss-replaced:has(> .cooldown:not(:empty)) > img.tp-boss-icon,
            html body .item.tpbi-cd-dim.tp-boss-replaced.tp-style-vivid:has(> .cooldown:not(:empty)) > img.tp-boss-icon,
            html body .item.tpbi-cd-dim.tp-boss-replaced.tp-style-pixel:has(> .cooldown:not(:empty)) > img.tp-boss-icon,
            html body .item.tpbi-cd-dim.tp-boss-replaced.tp-style-normal:has(> .cooldown:not(:empty)) > img.tp-boss-icon,
            html body .item.tpbi-cd-dim.tp-boss-replaced.tp-style-dimmed:has(> .cooldown:not(:empty)) > img.tp-boss-icon,
            html body .item.tpbi-cd-dim.tp-boss-replaced.tp-style-silhouette:has(> .cooldown:not(:empty)) > img.tp-boss-icon {
                filter: grayscale(100%) brightness(0.6) !important;
                opacity: 0.68 !important;
            }
            html body .item.tpbi-ready-frame:not(:has(> .cooldown:not(:empty)))::after {
                content: '' !important;
                position: absolute !important;
                inset: 0 !important;
                pointer-events: none !important;
                z-index: 4 !important;
                border-radius: 1px !important;
                box-shadow:
                    inset 0 0 0 1px color-mix(in srgb, var(--tpbi-ready-color, #4ade80) 82%, transparent),
                    inset 0 0 5px color-mix(in srgb, var(--tpbi-ready-color, #4ade80) 32%, transparent) !important;
            }

            /* Panel w Settings */
            .tpbi-pane {
                padding: 6px 10px 18px 10px;
                color: #dcdcdc;
                font-size: 12px;
                line-height: 1.4;
                box-sizing: border-box;
            }
            .tpbi-pane * { box-sizing: border-box; }
            .tpbi-card {
                background: rgba(0, 0, 0, 0.28);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 4px;
                padding: 8px 10px;
                margin: 6px 0 12px 0;
            }
            .tpbi-row {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                margin-bottom: 6px;
            }
            .tpbi-row:last-child { margin-bottom: 0; }
            .tpbi-badge {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                background: rgba(40, 167, 69, 0.18);
                border: 1px solid rgba(40, 167, 69, 0.45);
                color: #8ff0a4;
                font-family: monospace;
                font-size: 11.5px;
                font-weight: 700;
                padding: 1px 6px;
                border-radius: 3px;
            }
            .tpbi-badge.muted {
                background: rgba(255, 255, 255, 0.07);
                border-color: rgba(255, 255, 255, 0.16);
                color: #ccc;
                font-family: inherit;
                font-weight: 600;
            }
            .tpbi-btn {
                cursor: pointer;
                background: linear-gradient(180deg, #2f5e27 0%, #1e3f19 100%);
                border: 1px solid #4e8c42;
                color: #e9f7e6;
                border-radius: 3px;
                padding: 4px 9px;
                font-size: 11px;
                font-weight: 600;
            }
            .tpbi-btn:hover { filter: brightness(1.15); }
            .tpbi-btn.secondary {
                background: linear-gradient(180deg, #3a3a3a 0%, #242424 100%);
                border-color: #666;
                color: #ddd;
            }
            .tpbi-btn.danger {
                background: linear-gradient(180deg, #6d2222 0%, #461414 100%);
                border-color: #a33a3a;
                color: #ffdada;
            }
            .tpbi-input, .tpbi-select {
                background: #141414;
                border: 1px solid #525252;
                color: #f0f0f0;
                border-radius: 3px;
                padding: 4px 7px;
                font-size: 12px;
                outline: none;
            }
            .tpbi-input:focus, .tpbi-select:focus { border-color: #6abf59; }
            .tpbi-label {
                display: flex;
                flex-direction: column;
                gap: 3px;
                font-size: 11px;
                color: #b8b8b8;
            }
            .tpbi-check-row {
                display: flex;
                align-items: center;
                gap: 7px;
                padding: 3px 0;
                cursor: pointer;
                user-select: none;
                color: #ddd;
            }
            .tpbi-check-row input[type="checkbox"] {
                accent-color: #3ca832;
                width: 14px;
                height: 14px;
                cursor: pointer;
                margin: 0;
            }
            .tpbi-slot-preview {
                width: 34px;
                height: 34px;
                background: #1c1026;
                border: 1px solid #9d4edd;
                box-shadow: inset 0 0 6px rgba(157, 78, 221, 0.45);
                border-radius: 3px;
                display: flex;
                align-items: center;
                justify-content: center;
                flex-shrink: 0;
                position: relative;
                overflow: hidden;
            }
            .tpbi-slot-preview img {
                width: 30px;
                height: 30px;
                object-fit: contain;
            }
            .tpbi-rules-list::-webkit-scrollbar,
            .tpbi-eq-list::-webkit-scrollbar,
            .tpbi-picker-grid::-webkit-scrollbar { width: 6px; }
            .tpbi-rules-list::-webkit-scrollbar-track,
            .tpbi-eq-list::-webkit-scrollbar-track,
            .tpbi-picker-grid::-webkit-scrollbar-track { background: rgba(0, 0, 0, 0.35); border-radius: 3px; }
            .tpbi-rules-list::-webkit-scrollbar-thumb,
            .tpbi-eq-list::-webkit-scrollbar-thumb,
            .tpbi-picker-grid::-webkit-scrollbar-thumb { background: #555; border-radius: 3px; }

            .tpbi-picker-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
                gap: 5px;
                max-height: 185px;
                overflow-y: auto;
                scrollbar-width: thin;
                scrollbar-color: #555 rgba(0,0,0,0.35);
                padding: 4px;
                background: rgba(0, 0, 0, 0.25);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 3px;
                margin-top: 6px;
            }
            .tpbi-picker-item {
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 3px 6px;
                background: rgba(255, 255, 255, 0.04);
                border: 1px solid rgba(255, 255, 255, 0.09);
                border-radius: 3px;
                cursor: pointer;
                overflow: hidden;
            }
            .tpbi-picker-item:hover {
                background: rgba(60, 168, 50, 0.2);
                border-color: rgba(90, 200, 80, 0.5);
            }
            .tpbi-picker-item img {
                width: 26px;
                height: 26px;
                object-fit: contain;
                flex-shrink: 0;
            }
            .tpbi-picker-item .tpbi-pi-meta {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                font-size: 11px;
                color: #e2e2e2;
            }
            .tpbi-picker-item .tpbi-pi-sub {
                font-size: 9.5px;
                color: #999;
            }
            .tpbi-rules-list, .tpbi-eq-list {
                display: flex;
                flex-direction: column;
                gap: 5px;
                max-height: 250px;
                overflow-y: auto;
                scrollbar-width: thin;
                scrollbar-color: #555 rgba(0,0,0,0.35);
                padding-right: 3px;
            }
            .tpbi-rule-item {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 6px 8px;
                background: rgba(255, 255, 255, 0.04);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 3px;
            }
            .tpbi-rule-info { flex: 1; min-width: 0; }
            .tpbi-rule-title {
                font-weight: 600;
                color: #f1f1f1;
                white-space: normal;
                word-break: break-word;
                line-height: 1.25;
            }
            .tpbi-rule-sub {
                font-size: 10.5px;
                color: #a8a8a8;
                white-space: normal;
                word-break: break-word;
                line-height: 1.25;
                margin-top: 2px;
            }
            .tpbi-tabs-bar {
                display: flex;
                gap: 4px;
                margin-top: 6px;
                flex-wrap: wrap;
            }
            .tpbi-tab-btn {
                cursor: pointer;
                padding: 3px 8px;
                font-size: 11px;
                border-radius: 3px;
                background: #222;
                border: 1px solid #484848;
                color: #bbb;
            }
            .tpbi-tab-btn.active {
                background: #284f22;
                border-color: #5ca350;
                color: #fff;
                font-weight: 600;
            }
            .tpbi-toast {
                font-size: 11px;
                color: #8ff0a4;
                margin-left: 4px;
            }
            .item.tpbi-eq-picked {
                outline: 2px solid #5ce65c !important;
                outline-offset: -1px;
                box-shadow: 0 0 8px 2px rgba(92,230,92,0.75) !important;
                z-index: 5;
            }
            .tpbi-hint {
                font-size: 11px;
                color: #b8c4b8;
                line-height: 1.35;
                margin: 2px 0 6px 0;
                padding: 5px 8px;
                background: rgba(60, 168, 50, 0.1);
                border-left: 2px solid #4e8c42;
                border-radius: 2px;
            }
            .tpbi-editor-status {
                font-size: 11px;
                color: #cfc8a8;
                margin: 0 0 7px 0;
                min-height: 15px;
            }
            .tpbi-editor-grid {
                display: flex;
                gap: 10px;
                align-items: flex-start;
            }
            .tpbi-slot-preview.is-editor {
                width: 48px;
                height: 48px;
                overflow: hidden;
            }
            .tpbi-slot-preview.is-editor img {
                width: 38px;
                height: 38px;
            }
            .tpbi-editor-fields {
                flex: 1;
                min-width: 0;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .tpbi-mode-pills {
                display: inline-flex;
                border: 1px solid #484848;
                border-radius: 3px;
                overflow: hidden;
                background: #1b1b1b;
            }
            .tpbi-mode-pill {
                cursor: pointer;
                padding: 3px 9px;
                font-size: 11px;
                color: #bbb;
                background: transparent;
                border: none;
                border-right: 1px solid #3a3a3a;
            }
            .tpbi-mode-pill:last-child { border-right: none; }
            .tpbi-mode-pill:hover { background: rgba(255, 255, 255, 0.06); color: #eee; }
            .tpbi-mode-pill.active {
                background: #284f22;
                color: #fff;
                font-weight: 600;
            }
            .tpbi-appearance-bar {
                margin-top: 8px;
                padding: 7px 8px 6px 8px;
                background: rgba(255, 255, 255, 0.03);
                border: 1px solid rgba(255, 255, 255, 0.08);
                border-radius: 3px;
                display: flex;
                flex-direction: column;
                gap: 6px;
            }
            .tpbi-outline-row {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
                padding-top: 5px;
                border-top: 1px dashed rgba(255, 255, 255, 0.08);
            }
            .tpbi-val-badge {
                font-family: monospace;
                font-size: 10.5px;
                color: #9fe0a6;
                min-width: 34px;
                text-align: right;
            }
            .tpbi-details {
                margin-top: 6px;
                border: 1px solid rgba(255, 255, 255, 0.09);
                border-radius: 3px;
                background: rgba(0, 0, 0, 0.18);
                overflow: hidden;
            }
            .tpbi-details > summary {
                cursor: pointer;
                padding: 5px 8px;
                font-size: 11px;
                font-weight: 600;
                color: #cfc8b2;
                user-select: none;
                list-style: none;
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            .tpbi-details > summary::-webkit-details-marker { display: none; }
            .tpbi-details > summary::after {
                content: '▸';
                font-size: 10px;
                color: #888;
                transition: transform 0.12s ease;
            }
            .tpbi-details[open] > summary::after {
                transform: rotate(90deg);
            }
            .tpbi-details[open] > summary {
                border-bottom: 1px solid rgba(255, 255, 255, 0.07);
                background: rgba(255, 255, 255, 0.03);
            }
            .tpbi-details-body {
                padding: 7px 8px;
            }
        `;
        document.head.appendChild(styleEl);
        updateDynamicCssVars();
    }

    function updateDynamicCssVars() {
        const size = Math.max(24, Math.min(44, Number(cfg.iconScale) || 31));
        const offset = Math.round((32 - size) / 2);
        const oSize = Math.max(0.5, Math.min(2, Number(cfg.outlineSize) || 1));
        const oColor = cfg.outlineColor || '#000000';
        const oFilter = cfg.outlineEnabled
            ? `drop-shadow(${oSize}px 0 0 ${oColor}) drop-shadow(-${oSize}px 0 0 ${oColor}) drop-shadow(0 ${oSize}px 0 ${oColor}) drop-shadow(0 -${oSize}px 0 ${oColor})`
            : 'none';
        document.documentElement.style.setProperty('--tp-boss-icon-size', size + 'px');
        document.documentElement.style.setProperty('--tp-boss-icon-offset', (size > 32 ? Math.max(-2, offset) : offset) + 'px');
        document.documentElement.style.setProperty('--tpbi-ready-color', cfg.readyFrameColor || '#4ade80');
        document.documentElement.style.setProperty('--tpbi-outline-filter', oFilter);
    }

    function applyStateOverlayClasses(el, isTeleport, hasCooldown) {
        if (!el) return;
        const wantDim = Boolean(isTeleport && cfg.dimCooldownTps && hasCooldown);
        const wantReady = Boolean(isTeleport && cfg.readyFrameTps && (!cfg.readyFrameOnlyCooldown || hasCooldown));
        if (el.classList.contains('tpbi-cd-dim') !== wantDim) el.classList.toggle('tpbi-cd-dim', wantDim);
        if (el.classList.contains('tpbi-ready-frame') !== wantReady) el.classList.toggle('tpbi-ready-frame', wantReady);
    }

    // =========================================================================
    // NAKŁADANIE GRAFIK / PODPISÓW NA PRZEDMIOTY (Z SYGNATURĄ DOM — ZERO ZBĘDNYCH MUTACJI)
    // =========================================================================
    function applyCooldownClasses(el, shouldApply) {
        const pos = (shouldApply && cfg.enabled) ? (cfg.cooldownPos || 'br') : 'default';
        if (el.__tpbiCdSig === pos) return;
        el.__tpbiCdSig = pos;
        el.classList.remove('tp-cd-corner', 'tp-cd-br', 'tp-cd-tr', 'tp-cd-tl', 'tp-cd-bl', 'tp-cd-hide');
        if (pos === 'default') return;
        if (pos === 'hide') el.classList.add('tp-cd-hide');
        else el.classList.add('tp-cd-corner', 'tp-cd-' + pos);
    }

    function decorateDomItemElement(el, iconUrl, rule) {
        if (!el || !rule) return;
        const mode = getEffectiveMode(rule);
        const showImg = (mode === 'icon' || mode === 'both') && Boolean(iconUrl);
        const showText = mode === 'text' || mode === 'both';
        const text = showText ? getRuleLabelText(rule) : '';
        const color = rule.textColor || '#ffffff';
        const st = cfg.visualStyle || 'vivid';
        const hasOut = Boolean(cfg.outlineEnabled);
        const ox = Math.max(-16, Math.min(16, Number(rule.offsetX) || 0));
        const oy = Math.max(-16, Math.min(16, Number(rule.offsetY) || 0));
        const sig = `${mode}|${showImg ? iconUrl : ''}|${text}|${color}|${st}|${hasOut ? 1 : 0}|${ox}|${oy}`;

        applyCooldownClasses(el, true);
        if (el.__tpbiSig === sig) return;
        el.__tpbiSig = sig;

        el.classList.add('tp-boss-replaced');
        el.classList.toggle('tp-mode-both', mode === 'both' && showImg);
        el.classList.toggle('tp-has-outline', hasOut);
        el.classList.remove('tp-style-vivid', 'tp-style-pixel', 'tp-style-normal', 'tp-style-dimmed', 'tp-style-silhouette');
        el.classList.add('tp-style-' + st);

        let img = el.querySelector(':scope > img.tp-boss-icon');
        if (showImg) {
            if (!img) {
                img = document.createElement('img');
                img.className = 'tp-boss-icon';
                img.draggable = false;
                img.alt = '';
                const canvasIcon = el.querySelector(':scope > canvas.canvas-icon');
                if (canvasIcon && canvasIcon.nextSibling) el.insertBefore(img, canvasIcon.nextSibling);
                else el.appendChild(img);
            }
            if (img.getAttribute('src') !== iconUrl) img.setAttribute('src', iconUrl);
            img.style.transform = (ox || oy) ? `translate(${ox}px, ${oy}px)` : '';
        } else if (img) {
            img.remove();
        }

        let lbl = el.querySelector(':scope > span.tp-boss-label');
        if (showText) {
            if (!lbl) {
                lbl = document.createElement('span');
                lbl.className = 'tp-boss-label';
                el.appendChild(lbl);
            }
            lbl.textContent = text;
            lbl.style.color = color;
            lbl.style.fontSize = computeLabelFontSize(text, mode === 'both' && showImg);
        } else if (lbl) {
            lbl.remove();
        }
    }

    function cleanDomItemElement(el, keepCornerCd) {
        if (!el) return;
        applyCooldownClasses(el, Boolean(keepCornerCd));
        if (!el.__tpbiSig) return;
        el.__tpbiSig = null;

        el.classList.remove(
            'tp-boss-replaced',
            'tp-mode-both',
            'tp-has-outline',
            'tp-style-vivid',
            'tp-style-pixel',
            'tp-style-normal',
            'tp-style-dimmed',
            'tp-style-silhouette'
        );
        const img = el.querySelector(':scope > img.tp-boss-icon');
        if (img) img.remove();
        const lbl = el.querySelector(':scope > span.tp-boss-label');
        if (lbl) lbl.remove();
    }

    function processSingleItem(item) {
        if (!item || item.id == null) return;
        const tpInfo = extractTeleportInfo(item);
        // Szybkie wyjście dla przedmiotów niebędących teleportami (zero operacji DOM!)
        if (!tpInfo) {
            if (item.$ && item.$[0]) {
                if (item.$[0].__tpbiSig) cleanDomItemElement(item.$[0], false);
                applyStateOverlayClasses(item.$[0], false, false);
            }
            return;
        }

        const rule = findMatchingRule(tpInfo);
        const ruleAny = rulesByMapId.get(String(tpInfo.mapId)) || null;
        const fullUrl = rule ? resolveIconUrl(rule.icon) : '';
        const keepCd = Boolean(cfg.cooldownAllTps);
        const hasCd = Boolean(tpInfo.hasCooldown);

        if (item.$ && item.$[0]) {
            if (rule) decorateDomItemElement(item.$[0], fullUrl, rule);
            else cleanDomItemElement(item.$[0], keepCd);
            applyStateOverlayClasses(item.$[0], true, hasCd);
            updateLlBadgeOnElement(item.$[0], ruleAny, tpInfo.mapName);
        }

        try {
            const cachedViews = uw.Engine?.items?.getAllViewsById?.(item.id);
            if (Array.isArray(cachedViews)) {
                for (let i = 0; i < cachedViews.length; i++) {
                    const el = cachedViews[i] && cachedViews[i][0];
                    if (!el) continue;
                    if (rule) decorateDomItemElement(el, fullUrl, rule);
                    else cleanDomItemElement(el, keepCd);
                    applyStateOverlayClasses(el, true, hasCd);
                    updateLlBadgeOnElement(el, ruleAny, tpInfo.mapName);
                }
            }
        } catch (_) {}
    }

    function getAllTeleportCapableItems() {
        const out = new Map();
        const eng = uw.Engine;
        if (!eng || !eng.items) return [];

        try {
            const hItems = eng.heroEquipment?.getHItems?.();
            if (hItems && typeof hItems === 'object') {
                for (const k in hItems) {
                    const it = hItems[k];
                    if (it && it.id != null) out.set(String(it.id), it);
                }
            }
        } catch (_) {}

        const locs = ['g', 'd', 'c'];
        for (let i = 0; i < locs.length; i++) {
            try {
                const list = eng.items.fetchLocationItems?.(locs[i]);
                if (Array.isArray(list)) {
                    for (let j = 0; j < list.length; j++) {
                        const it = list[j];
                        if (it && it.id != null) out.set(String(it.id), it);
                    }
                }
            } catch (_) {}
        }

        return Array.from(out.values());
    }

    function refreshAllItems() {
        updateDynamicCssVars();
        const items = getAllTeleportCapableItems();
        for (let i = 0; i < items.length; i++) {
            processSingleItem(items[i]);
        }
    }

    // =========================================================================
    // POBIERANIE MOBKÓW Z AKTUALNEJ MAPY (TYLKO NA ŻĄDANIE W USTAWIENIACH)
    // =========================================================================
    function getNpcWtLabel(wt) {
        const n = Number(wt);
        if (isNaN(n)) return 'NPC';
        if (n > 99) return 'Tytan';
        if (n >= 90) return 'Kolos';
        if (n >= 80) return 'Heros';
        if (n >= 20) return 'E2';
        if (n >= 10) return 'Elita';
        return 'NPC';
    }

    function getCurrentMapNpcs() {
        const result = [];
        const eng = uw.Engine;
        if (!eng || !eng.npcs || typeof eng.npcs.check !== 'function') return result;

        try {
            const npcsObj = eng.npcs.check();
            if (!npcsObj) return result;
            const seenKeys = new Set();

            Object.values(npcsObj).forEach(npc => {
                const d = npc && npc.d ? npc.d : npc;
                if (!d || !d.nick || d.type === 4) return;

                let iconPath = '';
                if (typeof d.icon === 'string' && d.icon) iconPath = d.icon;
                else if (d.icon != null && eng.npcIconManager?.getNpcIcon) {
                    iconPath = eng.npcIconManager.getNpcIcon(d.icon) || '';
                }
                if (!iconPath || iconPath.includes('nic32x32')) return;

                const fullIcon = resolveIconUrl(iconPath);
                const key = `${d.nick}|${fullIcon}`;
                if (seenKeys.has(key)) return;
                seenKeys.add(key);

                const wt = Number(d.wt ?? 0);
                result.push({
                    name: d.nick,
                    lvl: d.lvl || '',
                    wt: isNaN(wt) ? 0 : wt,
                    cat: getNpcWtLabel(wt),
                    icon: fullIcon
                });
            });
        } catch (_) {}

        result.sort((a, b) => (b.wt - a.wt) || (Number(b.lvl || 0) - Number(a.lvl || 0)));
        return result;
    }

    // =========================================================================
    // OKNO USTAWIEŃ W SETTINGS
    // =========================================================================
    let settingsInjected = false;
    let paneEl = null;
    let activePickerSource = 'Tytan'; // 'Tytan' | 'Kolos' | 'E2' | 'Heros' | 'map'
    let editingRuleId = null;
    let editingOriginalSnapshot = null;

    function getCurrentMapData() {
        const d = uw.Engine?.map?.d;
        if (!d || d.id == null) return null;
        return {
            id: String(d.id),
            name: String(d.name || '')
        };
    }

    function getDetectedPlayerTeleports() {
        const items = getAllTeleportCapableItems();
        const grouped = new Map();

        for (let i = 0; i < items.length; i++) {
            const it = items[i];
            const tp = extractTeleportInfo(it);
            if (!tp) continue;
            const key = `${tp.kind}|${tp.mapId}`;
            if (!grouped.has(key)) {
                grouped.set(key, {
                    itemName: it.name || 'Teleport',
                    kind: tp.kind,
                    mapId: tp.mapId,
                    mapName: tp.mapName || `Mapa #${tp.mapId}`
                });
            }
        }

        return Array.from(grouped.values()).sort((a, b) => {
            if (a.kind !== b.kind) return a.kind === 'custom_teleport' ? -1 : 1;
            return a.mapName.localeCompare(b.mapName);
        });
    }

    function notifyRightScrollUpdate() {
        try {
            const settingsContent = uw.Engine?.settings?.getContent?.()?.[0] || document.querySelector('.settings-window');
            if (!settingsContent || !uw.$) return;
            const rightScroll = settingsContent.querySelector('.hero-options-config .right-scroll');
            if (rightScroll) uw.$(rightScroll).trigger('update');
            const leftScroll = settingsContent.querySelector('.hero-options-config .left-scroll');
            if (leftScroll) uw.$(leftScroll).trigger('update');
        } catch (_) {}
    }

    function buildSettingsPaneHtml() {
        const curScale = Math.max(24, Math.min(44, Number(cfg.iconScale) || 31));
        const curOutSize = Math.max(0.5, Math.min(2, Number(cfg.outlineSize) || 1));
        return `
            <div class="tpbi-card" style="margin-top:4px;margin-bottom:10px;">
                <label class="tpbi-check-row" style="font-weight:600;color:#f0f0f0;">
                    <input type="checkbox" id="tpbi-chk-enabled" ${cfg.enabled ? 'checked' : ''}>
                    <span>Włącz podpisy i grafiki na kamykach</span>
                </label>
                <div class="tpbi-hint">
                    Otwórz EQ i kliknij kamyk (albo wybierz go z listy poniżej), ustaw grafikę lub tekst i kliknij <b>Zapisz</b>.
                </div>
                <label class="tpbi-check-row" title="Działa tylko gdy ta zakładka Ustawień jest otwarta — kliknięty kamyk nie użyje się.">
                    <input type="checkbox" id="tpbi-chk-click-eq" ${cfg.clickEqToEdit ? 'checked' : ''}>
                    <span>Kliknięcie kamyka w EQ otwiera go w edytorze</span>
                </label>
            </div>

            <div class="opt-header interface-element-header-3" id="tpbi-form-header">Edytor kamyka</div>
            <div class="tpbi-card">
                <div class="tpbi-row" style="justify-content:space-between;padding-bottom:6px;margin-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.08);">
                    <span style="font-size:11px;">
                        Obecna mapa: <span class="tpbi-badge muted" id="tpbi-cur-map-name">—</span>
                        <span class="tpbi-badge" id="tpbi-cur-map-id" style="margin-left:3px;">—</span>
                    </span>
                    <div style="display:flex;gap:5px;align-items:center;">
                        <button type="button" class="tpbi-btn" id="tpbi-btn-use-current">Wstaw obecną mapę</button>
                        <button type="button" class="tpbi-btn secondary" id="tpbi-btn-copy-id">Kopiuj ID</button>
                    </div>
                </div>
                <div class="tpbi-toast" id="tpbi-eq-pick-toast" style="margin:-2px 0 5px 0;min-height:0;"></div>
                <div class="tpbi-editor-status" id="tpbi-editor-status">Kliknij kamyk w EQ lub z listy poniżej, aby go skonfigurować.</div>

                <div class="tpbi-editor-grid">
                    <div class="tpbi-slot-preview is-editor tp-style-${escHtml(cfg.visualStyle || 'vivid')}${cfg.outlineEnabled ? ' tp-has-outline' : ''}" id="tpbi-slot-preview-box" title="Podgląd kamyka">
                        <img id="tpbi-img-preview" src="" alt="" style="display:none;">
                        <span class="tp-boss-label" id="tpbi-lbl-preview" style="display:none;"></span>
                    </div>
                    <div class="tpbi-editor-fields">
                        <div class="tpbi-row" style="margin-bottom:0;justify-content:space-between;">
                            <div class="tpbi-mode-pills" role="group" aria-label="Tryb wyświetlania">
                                <button type="button" class="tpbi-mode-pill active" data-mode="icon">Grafika</button>
                                <button type="button" class="tpbi-mode-pill" data-mode="text">Tekst</button>
                                <button type="button" class="tpbi-mode-pill" data-mode="both">Oba</button>
                            </div>
                            <select id="tpbi-sel-rule-mode" style="display:none;">
                                <option value="icon">Grafika</option>
                                <option value="text">Tekst</option>
                                <option value="both">Grafika + tekst</option>
                            </select>
                            <div style="display:flex;gap:5px;align-items:center;">
                                <button type="button" class="tpbi-btn" id="tpbi-btn-save-rule">Zapisz</button>
                                <button type="button" class="tpbi-btn secondary" id="tpbi-btn-new-rule" style="display:none;">+ Nowy</button>
                                <button type="button" class="tpbi-btn danger" id="tpbi-btn-cancel-edit" style="display:none;">Cofnij</button>
                            </div>
                        </div>

                        <div class="tpbi-row" style="margin-bottom:0;flex-wrap:nowrap;">
                            <input type="text" class="tpbi-input" id="tpbi-inp-bossname" placeholder="Tekst / nazwa (np. BERG, Magua)" style="flex:1;min-width:0;">
                            <input type="color" class="tpbi-input" id="tpbi-inp-textcolor" value="#ffffff" title="Kolor tekstu na kamyku" style="padding:1px 3px;width:36px;height:26px;cursor:pointer;flex:0 0 auto;">
                        </div>

                        <div class="tpbi-row" style="margin-bottom:0;gap:6px;align-items:center;font-size:11px;color:#bbb;">
                            <label style="display:flex;align-items:center;gap:4px;flex:1;min-width:0;">
                                <span>X:</span>
                                <input type="range" min="-16" max="16" step="1" id="tpbi-rng-ox" value="0" style="width:100%;max-width:74px;cursor:pointer;accent-color:#4e8c42;">
                                <span class="tpbi-val-badge" id="tpbi-ox-val" style="min-width:26px;">0</span>
                            </label>
                            <label style="display:flex;align-items:center;gap:4px;flex:1;min-width:0;">
                                <span>Y:</span>
                                <input type="range" min="-16" max="16" step="1" id="tpbi-rng-oy" value="0" style="width:100%;max-width:74px;cursor:pointer;accent-color:#4e8c42;">
                                <span class="tpbi-val-badge" id="tpbi-oy-val" style="min-width:26px;">0</span>
                            </label>
                            <button type="button" class="tpbi-btn secondary" id="tpbi-btn-reset-pos" title="Wyzeruj pozycję grafiki tego kamyka" style="padding:2px 6px;font-size:10.5px;">Reset</button>
                        </div>
                    </div>
                </div>

                <div class="tpbi-row" style="margin-top:4px;margin-bottom:0;min-height:14px;">
                    <span class="tpbi-toast" id="tpbi-save-toast" style="margin-left:0;"></span>
                </div>

                <div class="tpbi-appearance-bar">
                    <div class="tpbi-row" style="margin-bottom:0;justify-content:space-between;">
                        <label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#ccc;">
                            <span>Styl:</span>
                            <select class="tpbi-select" id="tpbi-sel-style" style="padding:2px 6px;font-size:11px;">
                                <option value="vivid" ${cfg.visualStyle === 'vivid' ? 'selected' : ''}>Wyraźna z obrysem</option>
                                <option value="pixel" ${cfg.visualStyle === 'pixel' ? 'selected' : ''}>Ostra (piksele)</option>
                                <option value="normal" ${cfg.visualStyle === 'normal' ? 'selected' : ''}>Zwykła</option>
                                <option value="dimmed" ${cfg.visualStyle === 'dimmed' ? 'selected' : ''}>Przyciemniona</option>
                                <option value="silhouette" ${cfg.visualStyle === 'silhouette' ? 'selected' : ''}>Sylwetka</option>
                            </select>
                        </label>
                        <label style="display:flex;align-items:center;gap:6px;font-size:11px;color:#ccc;">
                            <span>Rozmiar:</span>
                            <input type="range" min="24" max="44" step="1" id="tpbi-rng-scale-quick" value="${curScale}" style="width:92px;cursor:pointer;accent-color:#4e8c42;">
                            <span class="tpbi-val-badge" id="tpbi-scale-val">${curScale} px</span>
                        </label>
                    </div>
                    <div class="tpbi-outline-row">
                        <label class="tpbi-check-row" style="padding:0;font-size:11px;gap:5px;">
                            <input type="checkbox" id="tpbi-chk-outline" ${cfg.outlineEnabled ? 'checked' : ''}>
                            <span>Własny kontur</span>
                        </label>
                        <input type="color" id="tpbi-inp-outline-color" class="rp-color" value="${cfg.outlineColor || '#000000'}" title="Kolor konturu wokół grafiki mobka" style="flex:0 0 auto;">
                        <label style="display:flex;align-items:center;gap:5px;font-size:11px;color:#bbb;">
                            <span>Grubość:</span>
                            <input type="range" min="0.5" max="2" step="0.5" id="tpbi-rng-outline-size" value="${curOutSize}" style="width:68px;cursor:pointer;accent-color:#4e8c42;">
                            <span class="tpbi-val-badge" id="tpbi-outline-size-val">${curOutSize} px</span>
                        </label>
                    </div>
                </div>

                <details class="tpbi-details" id="tpbi-manual-details">
                    <summary>Ręczne ID mapy / własny link grafiki</summary>
                    <div class="tpbi-details-body">
                        <div class="tpbi-row">
                            <label class="tpbi-label" style="width:90px;">
                                <span>ID mapy:</span>
                                <input type="text" class="tpbi-input" id="tpbi-inp-mapid" placeholder="np. 3765">
                            </label>
                            <label class="tpbi-label" style="flex:1;min-width:140px;">
                                <span>Nazwa mapy (pomocniczo):</span>
                                <input type="text" class="tpbi-input" id="tpbi-inp-mapname" placeholder="np. Centaur Valley">
                            </label>
                        </div>
                        <div class="tpbi-row" style="margin-bottom:0;">
                            <label class="tpbi-label" style="flex:1;min-width:180px;">
                                <span>Link lub ścieżka grafiki:</span>
                                <input type="text" class="tpbi-input" id="tpbi-inp-icon" placeholder="https://... lub e2/nazwa.gif">
                            </label>
                        </div>
                    </div>
                </details>

                <div style="margin-top:8px;border-top:1px solid rgba(255,255,255,0.08);padding-top:8px;">
                    <div class="tpbi-row" style="justify-content:space-between;">
                        <span style="font-size:11px;color:#bbb;font-weight:600;">Wybierz grafikę mobka:</span>
                        <input type="text" class="tpbi-input" id="tpbi-inp-picker-search" placeholder="Lvl (np. 204, 190-210) lub nazwa..." style="flex:1;min-width:160px;max-width:225px;padding:3px 6px;font-size:11px;">
                    </div>
                    <div class="tpbi-tabs-bar">
                        <button type="button" class="tpbi-tab-btn active" data-src="Tytan">Tytani (11)</button>
                        <button type="button" class="tpbi-tab-btn" data-src="Kolos">Kolosy (10)</button>
                        <button type="button" class="tpbi-tab-btn" data-src="E2">Elity II (108)</button>
                        <button type="button" class="tpbi-tab-btn" data-src="Heros">Herosi (22)</button>
                        <button type="button" class="tpbi-tab-btn" data-src="map">Na mapie</button>
                    </div>
                    <div class="tpbi-picker-grid" id="tpbi-picker-grid"></div>
                </div>
            </div>

            <div class="opt-header interface-element-header-3">Twoje kamyki i zwoje w EQ / depozycie</div>
            <div class="tpbi-card">
                <div class="tpbi-row" style="justify-content:space-between;margin-bottom:6px;">
                    <span style="font-size:11px;color:#aaa;">Kliknij „Wybierz” albo kliknij kamyk bezpośrednio w EQ:</span>
                    <input type="text" class="tpbi-input" id="tpbi-inp-eq-search" placeholder="Szukaj mapy / ID..." style="width:145px;padding:3px 6px;font-size:11px;">
                </div>
                <div class="tpbi-eq-list" id="tpbi-eq-tp-list"></div>
            </div>

            <div class="opt-header interface-element-header-3">Dodatkowe opcje</div>
            <div class="tpbi-card">
                <details class="tpbi-details" style="margin-top:0;">
                    <summary>Cooldown i ramki KCS</summary>
                    <div class="tpbi-details-body">
                        <div class="tpbi-row">
                            <label class="tpbi-label" style="flex:1;">
                                <span>Liczba czasu odnowienia (cooldown):</span>
                                <select class="tpbi-select" id="tpbi-sel-cd-pos">
                                    <option value="br" ${cfg.cooldownPos === 'br' ? 'selected' : ''}>Mała — prawy dolny róg</option>
                                    <option value="tr" ${cfg.cooldownPos === 'tr' ? 'selected' : ''}>Mała — prawy górny róg</option>
                                    <option value="tl" ${cfg.cooldownPos === 'tl' ? 'selected' : ''}>Mała — lewy górny róg</option>
                                    <option value="bl" ${cfg.cooldownPos === 'bl' ? 'selected' : ''}>Mała — lewy dolny róg</option>
                                    <option value="hide" ${cfg.cooldownPos === 'hide' ? 'selected' : ''}>Ukryta na ikonie (widoczna w dymku)</option>
                                    <option value="default" ${cfg.cooldownPos === 'default' ? 'selected' : ''}>Domyślna (duża na środku)</option>
                                </select>
                            </label>
                        </div>
                        <label class="tpbi-check-row">
                            <input type="checkbox" id="tpbi-chk-cd-all" ${cfg.cooldownAllTps ? 'checked' : ''}>
                            <span>Zmniejsz cooldown do rogu też na pozostałych kamykach</span>
                        </label>
                        <label class="tpbi-check-row">
                            <input type="checkbox" id="tpbi-chk-cd-dim" ${cfg.dimCooldownTps ? 'checked' : ''}>
                            <span>Lekko wyszarz KCS-y na cooldownie</span>
                        </label>
                        <div class="tpbi-row" style="margin-top:2px;gap:8px;flex-wrap:nowrap;align-items:center;">
                            <label class="tpbi-check-row" style="margin:0;flex:1;min-width:0;">
                                <input type="checkbox" id="tpbi-chk-ready-frame" ${cfg.readyFrameTps ? 'checked' : ''}>
                                <span>Delikatna ramka dla KCS-ów gotowych do użycia</span>
                            </label>
                            <input type="color" id="tpbi-inp-ready-color" class="rp-color" value="${cfg.readyFrameColor || '#4ade80'}" title="Kolor ramki gotowego KCS-a" style="flex:0 0 auto;">
                        </div>
                        <label class="tpbi-check-row" style="margin:2px 0 0 22px;">
                            <input type="checkbox" id="tpbi-chk-ready-cd-only" ${cfg.readyFrameOnlyCooldown !== false ? 'checked' : ''}>
                            <span>Tylko dla kamyków z czasem cooldownu (bez zwykłych zwojów)</span>
                        </label>
                    </div>
                </details>

                <details class="tpbi-details">
                    <summary>Dymek i Lootlog</summary>
                    <div class="tpbi-details-body">
                        <label class="tpbi-check-row">
                            <input type="checkbox" id="tpbi-chk-tooltip-boss" ${cfg.tooltipBossIcon ? 'checked' : ''}>
                            <span>Pokaż grafikę mobka wewnątrz dymku kamienia</span>
                        </label>
                        <label class="tpbi-check-row">
                            <input type="checkbox" id="tpbi-chk-ll-timers" ${cfg.lootlogTimers ? 'checked' : ''}>
                            <span>Pokaż timer z Lootloga na kamykach TP i w dymku</span>
                        </label>
                        <label class="tpbi-check-row">
                            <input type="checkbox" id="tpbi-chk-ll-author" ${cfg.lootlogTimerAuthor ? 'checked' : ''}>
                            <span>Pokaż w dymku „ostatnio zbity przez: nick | timer”</span>
                        </label>
                        <div class="tpbi-row" style="margin-top:4px;margin-bottom:0;">
                            <span style="font-size:11px;color:#ccc;">Licz do (E2):</span>
                            <select class="tpbi-select" id="tpbi-sel-ll-e2-mode">
                                <option value="min" ${cfg.lootlogTimerModeE2 !== 'max' ? 'selected' : ''}>Min</option>
                                <option value="max" ${cfg.lootlogTimerModeE2 === 'max' ? 'selected' : ''}>Max</option>
                            </select>
                        </div>
                    </div>
                </details>
            </div>

            <div class="opt-header interface-element-header-3">Zapisane kamyki (<span id="tpbi-rules-count">0</span>)</div>
            <div class="tpbi-card">
                <div class="tpbi-rules-list" id="tpbi-rules-list"></div>
                <div class="tpbi-row" style="margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,255,255,0.08);">
                    <span style="font-size:11px;color:#bbb;">Ustaw wszędzie:</span>
                    <button type="button" class="tpbi-btn secondary tpbi-bulk-mode" data-mode="icon">Grafika</button>
                    <button type="button" class="tpbi-btn secondary tpbi-bulk-mode" data-mode="text">Tekst</button>
                    <button type="button" class="tpbi-btn secondary tpbi-bulk-mode" data-mode="both">Grafika + tekst</button>
                    <span class="tpbi-toast" id="tpbi-bulk-toast"></span>
                </div>
                <div class="tpbi-row" style="margin-top:6px;padding-top:7px;border-top:1px solid rgba(255,255,255,0.08);">
                    <button type="button" class="tpbi-btn secondary" id="tpbi-btn-export">Eksportuj JSON</button>
                    <button type="button" class="tpbi-btn secondary" id="tpbi-btn-import">Importuj JSON</button>
                    <span class="tpbi-toast" id="tpbi-io-toast"></span>
                </div>
            </div>
        `;
    }

    function renderMiniSlotHtml(rule, fallbackBadge) {
        if (!rule) return `<span style="font-size:9px;color:#888;">${escHtml(fallbackBadge || 'TP')}</span>`;
        const mode = getEffectiveMode(rule);
        const url = rule.icon ? resolveIconUrl(rule.icon) : '';
        const showImg = (mode === 'icon' || mode === 'both') && Boolean(url);
        const showText = mode === 'text' || mode === 'both';
        const text = getRuleLabelText(rule);
        const fSize = computeLabelFontSize(text, mode === 'both' && showImg);
        const color = rule.textColor || '#ffffff';
        const ox = Math.max(-16, Math.min(16, Number(rule.offsetX) || 0));
        const oy = Math.max(-16, Math.min(16, Number(rule.offsetY) || 0));
        const imgTf = (ox || oy) ? ` style="transform:translate(${ox}px,${oy}px);"` : '';

        return `
            ${showImg ? `<img src="${escHtml(url)}" loading="lazy" decoding="async" alt=""${imgTf}>` : ''}
            ${showText ? `<span class="tp-boss-label" style="color:${escHtml(color)};font-size:${fSize};${mode === 'both' && showImg ? 'bottom:auto;max-height:14px;background:rgba(0,0,0,0.48);' : ''}">${escHtml(text)}</span>` : ''}
        `;
    }

    function showToast(elId, msg) {
        if (!paneEl) return;
        const el = paneEl.querySelector('#' + elId);
        if (!el) return;
        el.textContent = msg;
        clearTimeout(el._timer);
        el._timer = setTimeout(() => { el.textContent = ''; }, 2600);
    }

    function refreshCurrentMapBar() {
        if (!paneEl) return;
        const m = getCurrentMapData();
        const idEl = paneEl.querySelector('#tpbi-cur-map-id');
        const nameEl = paneEl.querySelector('#tpbi-cur-map-name');
        if (!idEl || !nameEl) return;

        if (m) {
            idEl.textContent = 'ID: ' + m.id;
            nameEl.textContent = m.name || ('Mapa #' + m.id);
        } else {
            idEl.textContent = '—';
            nameEl.textContent = '—';
        }
    }

    function refreshEqTeleportsList() {
        if (!paneEl) return;
        const listEl = paneEl.querySelector('#tpbi-eq-tp-list');
        if (!listEl) return;

        const q = (paneEl.querySelector('#tpbi-inp-eq-search')?.value || '').trim().toLowerCase();
        const allTps = getDetectedPlayerTeleports();
        const tps = q
            ? allTps.filter(tp =>
                String(tp.mapName).toLowerCase().includes(q) ||
                String(tp.mapId).toLowerCase().includes(q) ||
                String(tp.itemName).toLowerCase().includes(q)
            )
            : allTps;

        if (!tps.length) {
            listEl.innerHTML = `<div style="color:#888;font-size:11px;padding:4px 0;">${q ? 'Brak kamyków pasujących do filtra.' : 'Brak kamyków/zwojów z wpisaną mapą w otwartych torbach.'}</div>`;
            return;
        }

        listEl.innerHTML = tps.map((tp, idx) => {
            const matched = findMatchingRule(tp);
            const badgeKind = tp.kind === 'custom_teleport' ? 'KCS' : 'TP';
            return `
                <div class="tpbi-rule-item" title="${escHtml(tp.mapName)} (ID: ${escHtml(tp.mapId)})">
                    <div class="tpbi-slot-preview" style="width:30px;height:30px;">
                        ${renderMiniSlotHtml(matched, badgeKind)}
                    </div>
                    <div class="tpbi-rule-info">
                        <div class="tpbi-rule-title">
                            <span class="tpbi-badge" style="font-size:10.5px;padding:1px 5px;margin-right:4px;">ID: ${escHtml(tp.mapId)}</span>
                            ${escHtml(tp.mapName)}
                        </div>
                        <div class="tpbi-rule-sub">${escHtml(tp.itemName)}${matched ? ` • <b>${escHtml(getRuleLabelText(matched) || 'Przypisano')}</b>` : ''}</div>
                    </div>
                    <button type="button" class="tpbi-btn secondary tpbi-pick-eq-tp" data-idx="${idx}">Wybierz</button>
                </div>
            `;
        }).join('');

        listEl.querySelectorAll('.tpbi-pick-eq-tp').forEach(btn => {
            btn.addEventListener('click', () => {
                const tp = tps[Number(btn.dataset.idx)];
                if (tp) fillFormWithMap(tp.mapId, tp.mapName);
            });
        });
    }

    function scrollToEditor() {
        try {
            if (!paneEl) return;
            const formHeader = paneEl.querySelector('#tpbi-form-header');
            const settingsContent = uw.Engine?.settings?.getContent?.()?.[0] || document.querySelector('.settings-window');
            const rightScroll = settingsContent?.querySelector('.hero-options-config .right-scroll');
            if (rightScroll && formHeader && uw.$) {
                uw.$(rightScroll).trigger('scrollToElement', [formHeader]);
            }
        } catch (_) {}
    }

    function applyLiveDraftWhileEditing() {
        if (!paneEl || !editingRuleId) return;
        const idx = rules.findIndex(r => r.id === editingRuleId);
        if (idx === -1) return;

        const mapId = paneEl.querySelector('#tpbi-inp-mapid').value.trim();
        const mapName = paneEl.querySelector('#tpbi-inp-mapname').value.trim();
        const bossName = paneEl.querySelector('#tpbi-inp-bossname').value.trim();
        const icon = paneEl.querySelector('#tpbi-inp-icon').value.trim();
        const rawMode = paneEl.querySelector('#tpbi-sel-rule-mode').value || 'icon';
        const textColor = paneEl.querySelector('#tpbi-inp-textcolor').value || '#ffffff';
        const offsetX = Math.max(-16, Math.min(16, Number(paneEl.querySelector('#tpbi-rng-ox')?.value) || 0));
        const offsetY = Math.max(-16, Math.min(16, Number(paneEl.querySelector('#tpbi-rng-oy')?.value) || 0));
        const displayMode = (!icon && rawMode !== 'text') ? 'text' : rawMode;
        const finalBossName = bossName || mapName || ('Mapa #' + mapId);

        rules[idx] = Object.assign({}, rules[idx], {
            mapId,
            mapName,
            bossName: finalBossName,
            icon,
            displayMode,
            textColor,
            offsetX,
            offsetY
        });
        rebuildRulesIndex();
        refreshAllItems();
    }

    function updateFormPreview() {
        if (!paneEl) return;
        const box = paneEl.querySelector('#tpbi-slot-preview-box');
        const inpIcon = paneEl.querySelector('#tpbi-inp-icon');
        const inpBoss = paneEl.querySelector('#tpbi-inp-bossname');
        const inpMapName = paneEl.querySelector('#tpbi-inp-mapname');
        const inpMapId = paneEl.querySelector('#tpbi-inp-mapid');
        const selMode = paneEl.querySelector('#tpbi-sel-rule-mode');
        const inpColor = paneEl.querySelector('#tpbi-inp-textcolor');
        const img = paneEl.querySelector('#tpbi-img-preview');
        const lbl = paneEl.querySelector('#tpbi-lbl-preview');
        if (!box || !inpIcon || !img || !lbl) return;

        const url = resolveIconUrl(inpIcon.value);
        const modeVal = selMode ? selMode.value : 'icon';
        const effective = (modeVal === 'icon' && !url) ? 'text' : modeVal;
        const showImg = (effective === 'icon' || effective === 'both') && Boolean(url);
        const showText = effective === 'text' || effective === 'both';
        const text = (inpBoss?.value || inpMapName?.value || (inpMapId?.value ? '#' + inpMapId.value : '') || '').trim();
        const st = cfg.visualStyle || 'vivid';

        box.classList.toggle('tp-mode-both', effective === 'both' && showImg);
        box.classList.toggle('tp-has-outline', Boolean(cfg.outlineEnabled));
        box.classList.remove('tp-style-vivid', 'tp-style-pixel', 'tp-style-normal', 'tp-style-dimmed', 'tp-style-silhouette');
        box.classList.add('tp-style-' + st);

        paneEl.querySelectorAll('.tpbi-mode-pill').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === modeVal);
        });

        const statusEl = paneEl.querySelector('#tpbi-editor-status');
        if (statusEl) {
            const mId = (inpMapId?.value || '').trim();
            const mName = (inpMapName?.value || '').trim();
            if (mId) {
                statusEl.textContent = mName ? `Wybrano: ${mName} (ID: ${mId})` : `Wybrano mapę: ID ${mId}`;
            } else {
                statusEl.textContent = 'Kliknij kamyk w EQ lub z listy poniżej, aby go skonfigurować.';
            }
        }

        const ox = Math.max(-16, Math.min(16, Number(paneEl.querySelector('#tpbi-rng-ox')?.value) || 0));
        const oy = Math.max(-16, Math.min(16, Number(paneEl.querySelector('#tpbi-rng-oy')?.value) || 0));
        const oxVal = paneEl.querySelector('#tpbi-ox-val');
        const oyVal = paneEl.querySelector('#tpbi-oy-val');
        if (oxVal) oxVal.textContent = String(ox);
        if (oyVal) oyVal.textContent = String(oy);

        if (showImg) {
            img.src = url;
            img.style.display = 'block';
            img.style.transform = (ox || oy) ? `translate(${ox}px, ${oy}px)` : '';
        } else {
            img.removeAttribute('src');
            img.style.display = 'none';
            img.style.transform = '';
        }

        if (showText && text) {
            lbl.textContent = text;
            lbl.style.color = inpColor?.value || '#ffffff';
            lbl.style.fontSize = computeLabelFontSize(text, effective === 'both' && showImg);
            lbl.style.display = 'flex';
        } else {
            lbl.textContent = '';
            lbl.style.display = 'none';
        }

        applyLiveDraftWhileEditing();
    }

    function fillFormWithMap(mapId, mapName) {
        if (!paneEl) return;
        const existing = mapId ? rules.find(r => String(r.mapId) === String(mapId)) : null;
        if (existing) {
            startEditRule(existing, true);
        } else {
            resetForm(false);
            const idInp = paneEl.querySelector('#tpbi-inp-mapid');
            const nameInp = paneEl.querySelector('#tpbi-inp-mapname');
            if (idInp) idInp.value = mapId || '';
            if (nameInp) nameInp.value = mapName || '';
            updateFormPreview();
            scrollToEditor();
            idInp?.focus();
        }
        notifyRightScrollUpdate();
    }

    function startEditRule(rule, doScroll = false) {
        if (!paneEl || !rule) return;
        if (editingRuleId && editingRuleId !== rule.id && editingOriginalSnapshot) {
            const prevIdx = rules.findIndex(r => r.id === editingRuleId);
            if (prevIdx !== -1) rules[prevIdx] = Object.assign({}, editingOriginalSnapshot);
            rebuildRulesIndex();
        }
        editingRuleId = rule.id;
        editingOriginalSnapshot = Object.assign({}, rule);

        paneEl.querySelector('#tpbi-inp-mapid').value = rule.mapId || '';
        paneEl.querySelector('#tpbi-inp-mapname').value = rule.mapName || '';
        paneEl.querySelector('#tpbi-inp-bossname').value = rule.bossName || '';
        paneEl.querySelector('#tpbi-inp-icon').value = rule.icon || '';
        paneEl.querySelector('#tpbi-sel-rule-mode').value = rule.displayMode || (rule.icon ? 'icon' : 'text');
        paneEl.querySelector('#tpbi-inp-textcolor').value = rule.textColor || '#ffffff';
        const oxInp = paneEl.querySelector('#tpbi-rng-ox');
        const oyInp = paneEl.querySelector('#tpbi-rng-oy');
        if (oxInp) oxInp.value = String(Math.max(-16, Math.min(16, Number(rule.offsetX) || 0)));
        if (oyInp) oyInp.value = String(Math.max(-16, Math.min(16, Number(rule.offsetY) || 0)));
        paneEl.querySelector('#tpbi-form-header').textContent = `Edytor kamyka — ${getRuleLabelText(rule) || ('ID ' + rule.mapId)}`;
        paneEl.querySelector('#tpbi-btn-save-rule').textContent = 'Zapisz zmiany';
        paneEl.querySelector('#tpbi-btn-new-rule').style.display = '';
        paneEl.querySelector('#tpbi-btn-cancel-edit').style.display = '';
        updateFormPreview();
        refreshRulesList();
        if (doScroll) scrollToEditor();
    }

    function resetForm(revertUnsaved = false) {
        if (!paneEl) return;
        if (revertUnsaved && editingRuleId && editingOriginalSnapshot) {
            const idx = rules.findIndex(r => r.id === editingRuleId);
            if (idx !== -1) {
                rules[idx] = Object.assign({}, editingOriginalSnapshot);
                rebuildRulesIndex();
                refreshAllItems();
                refreshEqTeleportsList();
            }
        }
        editingRuleId = null;
        editingOriginalSnapshot = null;
        paneEl.querySelector('#tpbi-inp-mapid').value = '';
        paneEl.querySelector('#tpbi-inp-mapname').value = '';
        paneEl.querySelector('#tpbi-inp-bossname').value = '';
        paneEl.querySelector('#tpbi-inp-icon').value = '';
        paneEl.querySelector('#tpbi-sel-rule-mode').value = 'icon';
        paneEl.querySelector('#tpbi-inp-textcolor').value = '#ffffff';
        const oxInp = paneEl.querySelector('#tpbi-rng-ox');
        const oyInp = paneEl.querySelector('#tpbi-rng-oy');
        if (oxInp) oxInp.value = '0';
        if (oyInp) oyInp.value = '0';
        paneEl.querySelector('#tpbi-form-header').textContent = 'Edytor kamyka';
        paneEl.querySelector('#tpbi-btn-save-rule').textContent = 'Zapisz';
        paneEl.querySelector('#tpbi-btn-new-rule').style.display = 'none';
        paneEl.querySelector('#tpbi-btn-cancel-edit').style.display = 'none';
        updateFormPreview();
        refreshRulesList();
    }

    function refreshPickerGrid() {
        if (!paneEl) return;
        const grid = paneEl.querySelector('#tpbi-picker-grid');
        const searchVal = (paneEl.querySelector('#tpbi-inp-picker-search')?.value || '').trim().toLowerCase();
        if (!grid) return;

        const buildPresetList = (catFilter) => BUILTIN_PRESETS
            .filter(p => !catFilter || p.cat === catFilter)
            .map(p => ({
                name: p.name,
                lvl: p.lvl || '',
                cat: p.cat,
                icon: resolveIconUrl(p.icon)
            }));

        // Obsługa wyszukiwania przedziału poziomów np. "190-210"
        const rangeMatch = searchVal.match(/^(\d{1,3})\s*-\s*(\d{1,3})$/);

        let items = [];
        if (searchVal) {
            const allCombined = [...buildPresetList(null), ...getCurrentMapNpcs()];
            const seenKeys = new Set();
            items = allCombined.filter(it => {
                const k = `${it.name}|${it.icon}`;
                if (seenKeys.has(k)) return false;
                let matches = false;
                if (rangeMatch) {
                    const minL = Math.min(Number(rangeMatch[1]), Number(rangeMatch[2]));
                    const maxL = Math.max(Number(rangeMatch[1]), Number(rangeMatch[2]));
                    const lv = Number(it.lvl);
                    matches = !isNaN(lv) && lv >= minL && lv <= maxL;
                } else {
                    matches =
                        String(it.name).toLowerCase().includes(searchVal) ||
                        String(it.lvl || '').toLowerCase().includes(searchVal) ||
                        String(it.cat || '').toLowerCase().includes(searchVal);
                }
                if (matches) seenKeys.add(k);
                return matches;
            });
        } else if (activePickerSource === 'map') {
            items = getCurrentMapNpcs();
        } else {
            items = buildPresetList(activePickerSource);
        }

        if (!items.length) {
            const emptyMsg = searchVal
                ? 'Brak bossów pasujących do szukanego poziomu / nazwy.'
                : activePickerSource === 'map'
                    ? 'Brak wykrytych mobków na obecnej mapie.'
                    : 'Brak wyników.';
            grid.innerHTML = `<div style="grid-column:1/-1;color:#888;font-size:11px;padding:6px;">${emptyMsg}</div>`;
            return;
        }

        grid.innerHTML = items.map((it, idx) => `
            <div class="tpbi-picker-item" data-idx="${idx}" title="${escHtml(it.name)}${it.lvl ? ` (${escHtml(it.lvl)} lvl)` : ''}">
                <img src="${escHtml(it.icon)}" loading="lazy" decoding="async" alt="">
                <div style="min-width:0;">
                    <div class="tpbi-pi-meta">${escHtml(it.name)}</div>
                    <div class="tpbi-pi-sub">${escHtml(it.cat || '')}${it.lvl ? ` • ${escHtml(it.lvl)} lvl` : ''}</div>
                </div>
            </div>
        `).join('');

        grid.querySelectorAll('.tpbi-picker-item').forEach(card => {
            card.addEventListener('click', () => {
                const picked = items[Number(card.dataset.idx)];
                if (!picked) return;
                const iconInp = paneEl.querySelector('#tpbi-inp-icon');
                const bossInp = paneEl.querySelector('#tpbi-inp-bossname');
                if (iconInp) iconInp.value = picked.icon;
                if (bossInp && (!bossInp.value.trim() || !editingRuleId)) {
                    bossInp.value = picked.name;
                }
                updateFormPreview();
            });
        });
    }

    function refreshRulesList() {
        if (!paneEl) return;
        const listEl = paneEl.querySelector('#tpbi-rules-list');
        const countEl = paneEl.querySelector('#tpbi-rules-count');
        if (countEl) countEl.textContent = String(rules.length);
        if (!listEl) return;

        if (!rules.length) {
            listEl.innerHTML = `<div style="color:#888;font-size:11px;padding:6px 0;">Brak zapisanych kamyków. Wybierz kamyk z listy wyżej lub wstaw obecną mapę w edytorze.</div>`;
            return;
        }

        const modeLabels = { icon: 'Grafika', text: 'Tekst', both: 'Grafika + tekst' };

        listEl.innerHTML = rules.map(r => {
            const mLabel = modeLabels[r.displayMode || (r.icon ? 'icon' : 'text')] || 'Grafika';
            const isEditingThis = editingRuleId === r.id;
            return `
                <div class="tpbi-rule-item" style="${isEditingThis ? 'border-color:#5ca350;background:rgba(60,168,50,0.14);' : ''}">
                    <div class="tpbi-slot-preview">
                        ${renderMiniSlotHtml(r, 'TP')}
                    </div>
                    <div class="tpbi-rule-info">
                        <div class="tpbi-rule-title">
                            <span class="tpbi-badge" style="font-size:10.5px;padding:1px 5px;margin-right:5px;">ID: ${escHtml(r.mapId)}</span>
                            ${escHtml(getRuleLabelText(r) || 'Boss')}
                            <span class="tpbi-badge muted" style="font-size:9.5px;padding:1px 5px;margin-left:4px;">${escHtml(mLabel)}</span>
                        </div>
                        ${r.mapName ? `<div class="tpbi-rule-sub">${escHtml(r.mapName)}</div>` : ''}
                    </div>
                    <button type="button" class="tpbi-btn secondary tpbi-edit-rule" data-id="${escHtml(r.id)}">${isEditingThis ? 'W edytorze' : 'Edytuj'}</button>
                    <button type="button" class="tpbi-btn danger tpbi-del-rule" data-id="${escHtml(r.id)}">Usuń</button>
                </div>
            `;
        }).join('');

        listEl.querySelectorAll('.tpbi-edit-rule').forEach(btn => {
            btn.addEventListener('click', () => {
                const rule = rules.find(x => x.id === btn.dataset.id);
                if (rule) startEditRule(rule, true);
            });
        });

        listEl.querySelectorAll('.tpbi-del-rule').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.dataset.id;
                rules = rules.filter(x => x.id !== id);
                if (editingRuleId === id) resetForm(false);
                saveRules();
                refreshRulesList();
                refreshEqTeleportsList();
                refreshAllItems();
                notifyRightScrollUpdate();
            });
        });
    }

    function refreshWholeSettingsPane() {
        if (!paneEl) return;
        refreshCurrentMapBar();
        refreshEqTeleportsList();
        refreshPickerGrid();
        refreshRulesList();
        notifyRightScrollUpdate();
    }

    function bindPaneEvents() {
        if (!paneEl) return;

        // Obecna mapa przy edytorze
        paneEl.querySelector('#tpbi-btn-use-current').addEventListener('click', () => {
            const m = getCurrentMapData();
            if (!m) return;
            fillFormWithMap(m.id, m.name);
            showToast('tpbi-save-toast', `Wstawiono mapę: ${m.name} (ID ${m.id})`);
        });

        paneEl.querySelector('#tpbi-btn-copy-id').addEventListener('click', () => {
            const m = getCurrentMapData();
            if (!m) return;
            navigator.clipboard?.writeText(m.id).catch(() => {});
            showToast('tpbi-save-toast', `Skopiowano ID: ${m.id}`);
        });

        // Checkboxy
        const bindCheck = (sel, key) => {
            const el = paneEl.querySelector(sel);
            el.addEventListener('change', () => {
                cfg[key] = el.checked;
                saveCfg();
                refreshAllItems();
                refreshEqTeleportsList();
            });
        };
        bindCheck('#tpbi-chk-enabled', 'enabled');
        bindCheck('#tpbi-chk-cd-all', 'cooldownAllTps');
        bindCheck('#tpbi-chk-click-eq', 'clickEqToEdit');
        bindCheck('#tpbi-chk-tooltip-boss', 'tooltipBossIcon');
        paneEl.querySelector('#tpbi-chk-tooltip-boss')?.addEventListener('change', (ev) => {
            if (!ev.currentTarget.checked) clearTooltipBossPreview(true);
        });
        bindCheck('#tpbi-chk-ll-timers', 'lootlogTimers');
        bindCheck('#tpbi-chk-ll-author', 'lootlogTimerAuthor');
        paneEl.querySelector('#tpbi-chk-ll-timers')?.addEventListener('change', (ev) => {
            if (ev.currentTarget.checked) {
                initLootlogTimerBridge();
                refreshAllItems();
            } else {
                disableLootlogTimerUi();
            }
        });
        paneEl.querySelector('#tpbi-chk-ll-author')?.addEventListener('change', () => {
            tickLlTimers();
        });
        paneEl.querySelector('#tpbi-sel-ll-e2-mode')?.addEventListener('change', (ev) => {
            cfg.lootlogTimerModeE2 = ev.currentTarget.value === 'max' ? 'max' : 'min';
            saveCfg();
            tickLlTimers();
        });
        bindCheck('#tpbi-chk-cd-dim', 'dimCooldownTps');
        bindCheck('#tpbi-chk-ready-frame', 'readyFrameTps');
        bindCheck('#tpbi-chk-ready-cd-only', 'readyFrameOnlyCooldown');
        paneEl.querySelector('#tpbi-inp-ready-color')?.addEventListener('input', (ev) => {
            cfg.readyFrameColor = ev.currentTarget.value || '#4ade80';
            saveCfg();
            updateDynamicCssVars();
        });

        // Szybkie masowe ustawienie trybu na wszystkich zapisanych kamykach
        paneEl.querySelectorAll('.tpbi-bulk-mode').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetMode = btn.dataset.mode;
                if (!rules.length) {
                    showToast('tpbi-bulk-toast', 'Brak zapisanych kamyków.');
                    return;
                }
                rules.forEach(r => { r.displayMode = targetMode; });
                if (editingRuleId) {
                    paneEl.querySelector('#tpbi-sel-rule-mode').value = targetMode;
                    if (editingOriginalSnapshot) editingOriginalSnapshot.displayMode = targetMode;
                }
                saveRules();
                updateFormPreview();
                refreshRulesList();
                refreshEqTeleportsList();
                refreshAllItems();
                const names = { icon: 'Grafika', text: 'Tekst', both: 'Grafika + tekst' };
                showToast('tpbi-bulk-toast', `✓ Ustawiono wszędzie: ${names[targetMode]}`);
            });
        });

        // Synchronizacja wyglądu, powiększenia i własnego konturu
        const syncStyle = (val) => {
            cfg.visualStyle = val;
            const s1 = paneEl.querySelector('#tpbi-sel-style');
            if (s1) s1.value = val;
            saveCfg();
            updateFormPreview();
            refreshAllItems();
        };
        paneEl.querySelector('#tpbi-sel-style')?.addEventListener('change', (e) => syncStyle(e.target.value));

        const syncScale = (rawVal) => {
            const val = Math.max(24, Math.min(44, Number(rawVal) || 31));
            const r2 = paneEl.querySelector('#tpbi-rng-scale-quick');
            const badge = paneEl.querySelector('#tpbi-scale-val');
            if (r2) r2.value = String(val);
            if (badge) badge.textContent = val + ' px';
            cfg.iconScale = val;
            saveCfg();
            refreshAllItems();
        };
        paneEl.querySelector('#tpbi-rng-scale-quick')?.addEventListener('input', (e) => syncScale(e.target.value));

        paneEl.querySelector('#tpbi-chk-outline')?.addEventListener('change', (e) => {
            cfg.outlineEnabled = e.currentTarget.checked;
            saveCfg();
            updateDynamicCssVars();
            updateFormPreview();
            refreshAllItems();
        });
        paneEl.querySelector('#tpbi-inp-outline-color')?.addEventListener('input', (e) => {
            cfg.outlineColor = e.currentTarget.value || '#000000';
            saveCfg();
            updateDynamicCssVars();
        });
        paneEl.querySelector('#tpbi-rng-outline-size')?.addEventListener('input', (e) => {
            const val = Math.max(0.5, Math.min(2, Number(e.currentTarget.value) || 1));
            cfg.outlineSize = val;
            const badge = paneEl.querySelector('#tpbi-outline-size-val');
            if (badge) badge.textContent = val + ' px';
            saveCfg();
            updateDynamicCssVars();
        });

        // Przyciski trybu wyświetlania w edytorze (Grafika / Tekst / Oba)
        paneEl.querySelectorAll('.tpbi-mode-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode || 'icon';
                const sel = paneEl.querySelector('#tpbi-sel-rule-mode');
                if (sel) sel.value = mode;
                updateFormPreview();
            });
        });

        // Aktualizacja scrollbara Margonem po rozwinięciu/zwinięciu sekcji <details>
        paneEl.querySelectorAll('details.tpbi-details').forEach(det => {
            det.addEventListener('toggle', () => notifyRightScrollUpdate());
        });

        paneEl.querySelector('#tpbi-sel-cd-pos').addEventListener('change', (e) => {
            cfg.cooldownPos = e.target.value;
            saveCfg();
            refreshAllItems();
        });

        paneEl.querySelector('#tpbi-inp-eq-search')?.addEventListener('input', refreshEqTeleportsList);

        // Podgląd na żywo w formularzu i w EQ
        ['#tpbi-inp-icon', '#tpbi-inp-bossname', '#tpbi-inp-mapname', '#tpbi-inp-mapid', '#tpbi-inp-textcolor', '#tpbi-rng-ox', '#tpbi-rng-oy'].forEach(sel => {
            paneEl.querySelector(sel)?.addEventListener('input', updateFormPreview);
        });
        paneEl.querySelector('#tpbi-btn-reset-pos')?.addEventListener('click', () => {
            const oxInp = paneEl.querySelector('#tpbi-rng-ox');
            const oyInp = paneEl.querySelector('#tpbi-rng-oy');
            if (oxInp) oxInp.value = '0';
            if (oyInp) oyInp.value = '0';
            updateFormPreview();
        });
        paneEl.querySelector('#tpbi-sel-rule-mode')?.addEventListener('change', updateFormPreview);

        // Zakładki kategorii bossów
        paneEl.querySelectorAll('.tpbi-tab-btn').forEach(tabBtn => {
            tabBtn.addEventListener('click', () => {
                paneEl.querySelectorAll('.tpbi-tab-btn').forEach(b => b.classList.remove('active'));
                tabBtn.classList.add('active');
                activePickerSource = tabBtn.dataset.src || 'Tytan';
                refreshPickerGrid();
                notifyRightScrollUpdate();
            });
        });

        paneEl.querySelector('#tpbi-inp-picker-search').addEventListener('input', refreshPickerGrid);

        // Zapis przypisania (pozostaje w edytorze do porównywania!)
        paneEl.querySelector('#tpbi-btn-save-rule').addEventListener('click', () => {
            const mapId = paneEl.querySelector('#tpbi-inp-mapid').value.trim();
            const mapName = paneEl.querySelector('#tpbi-inp-mapname').value.trim();
            const bossName = paneEl.querySelector('#tpbi-inp-bossname').value.trim();
            const icon = paneEl.querySelector('#tpbi-inp-icon').value.trim();
            const rawMode = paneEl.querySelector('#tpbi-sel-rule-mode').value || 'icon';
            const textColor = paneEl.querySelector('#tpbi-inp-textcolor').value || '#ffffff';
            const offsetX = Math.max(-16, Math.min(16, Number(paneEl.querySelector('#tpbi-rng-ox')?.value) || 0));
            const offsetY = Math.max(-16, Math.min(16, Number(paneEl.querySelector('#tpbi-rng-oy')?.value) || 0));

            if (!mapId) {
                if (uw.message) uw.message('Podaj ID mapy (lub kliknij Wybierz przy kamyku / Wstaw obecną mapę)!');
                return;
            }

            const displayMode = (!icon && rawMode !== 'text') ? 'text' : rawMode;
            if (displayMode === 'icon' && !icon) {
                if (uw.message) uw.message('Wybierz grafikę bossa lub zmień tryb na Tekst!');
                return;
            }
            if (displayMode === 'text' && !bossName && !mapName) {
                if (uw.message) uw.message('Wpisz tekst, który ma być widoczny na kamyku!');
                return;
            }

            const finalBossName = bossName || mapName || ('#' + mapId);
            const rulePayload = { mapId, mapName, bossName: finalBossName, icon, displayMode, textColor, offsetX, offsetY };

            let savedRule = null;
            if (editingRuleId) {
                const idx = rules.findIndex(r => r.id === editingRuleId);
                if (idx !== -1) {
                    rules[idx] = Object.assign({}, rules[idx], rulePayload);
                    savedRule = rules[idx];
                }
            } else {
                const existingIdx = rules.findIndex(r => String(r.mapId) === mapId);
                if (existingIdx !== -1) {
                    rules[existingIdx] = Object.assign({}, rules[existingIdx], rulePayload);
                    savedRule = rules[existingIdx];
                } else {
                    savedRule = Object.assign({
                        id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                        enabled: true
                    }, rulePayload);
                    rules.unshift(savedRule);
                }
            }

            saveRules();
            if (savedRule) {
                editingRuleId = savedRule.id;
                editingOriginalSnapshot = Object.assign({}, savedRule);
                paneEl.querySelector('#tpbi-sel-rule-mode').value = savedRule.displayMode;
                paneEl.querySelector('#tpbi-form-header').textContent = `Edytor kamyka — ${getRuleLabelText(savedRule) || ('ID ' + savedRule.mapId)}`;
                paneEl.querySelector('#tpbi-btn-save-rule').textContent = 'Zapisz zmiany';
                paneEl.querySelector('#tpbi-btn-new-rule').style.display = '';
                paneEl.querySelector('#tpbi-btn-cancel-edit').style.display = '';
                updateFormPreview();
            }
            refreshRulesList();
            refreshEqTeleportsList();
            refreshAllItems();
            notifyRightScrollUpdate();
            showToast('tpbi-save-toast', '✓ Zapisano! Możesz dalej porównywać lub kliknąć „+ Nowy”.');
        });

        paneEl.querySelector('#tpbi-btn-new-rule').addEventListener('click', () => resetForm(false));
        paneEl.querySelector('#tpbi-btn-cancel-edit').addEventListener('click', () => {
            resetForm(true);
            showToast('tpbi-save-toast', 'Cofnięto zmiany.');
        });

        // Eksport / Import JSON
        paneEl.querySelector('#tpbi-btn-export').addEventListener('click', () => {
            const payload = JSON.stringify(rules, null, 2);
            if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(payload)
                    .then(() => showToast('tpbi-io-toast', 'Skopiowano JSON do schowka!'))
                    .catch(() => prompt('Skopiuj JSON:', payload));
            } else {
                prompt('Skopiuj JSON:', payload);
            }
        });

        paneEl.querySelector('#tpbi-btn-import').addEventListener('click', () => {
            const raw = prompt('Wklej wyeksportowany JSON:');
            if (!raw) return;
            try {
                const parsed = JSON.parse(raw);
                if (!Array.isArray(parsed)) throw new Error('Nieprawidłowy format tablicy');
                let added = 0;
                parsed.forEach(item => {
                    if (!item || !item.mapId) return;
                    const mId = String(item.mapId).trim();
                    const mName = String(item.mapName || '').trim();
                    const bName = String(item.bossName || mName || ('#' + mId)).trim();
                    const ic = String(item.icon || '').trim();
                    if (!ic && !bName) return;
                    const dMode = item.displayMode || (ic ? 'icon' : 'text');
                    const tColor = String(item.textColor || '#ffffff').trim();
                    const oX = Math.max(-16, Math.min(16, Number(item.offsetX) || 0));
                    const oY = Math.max(-16, Math.min(16, Number(item.offsetY) || 0));
                    const payload = { mapId: mId, mapName: mName, bossName: bName, icon: ic, displayMode: dMode, textColor: tColor, offsetX: oX, offsetY: oY };

                    const existingIdx = rules.findIndex(r => String(r.mapId) === mId);
                    if (existingIdx !== -1) {
                        rules[existingIdx] = Object.assign({}, rules[existingIdx], payload);
                    } else {
                        rules.push(Object.assign({
                            id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6) + '_' + added,
                            enabled: true
                        }, payload));
                    }
                    added++;
                });
                saveRules();
                refreshRulesList();
                refreshEqTeleportsList();
                refreshAllItems();
                showToast('tpbi-io-toast', `Zaimportowano: ${added}`);
            } catch (err) {
                alert('Błąd importu JSON: ' + err.message);
            }
        });
    }

    function tryInjectIntoSettingsWindow() {
        if (settingsInjected) return true;
        const eng = uw.Engine;
        if (!eng || !eng.settings || typeof eng.settings.getContent !== 'function') return false;

        const $content = eng.settings.getContent();
        const rootEl = $content && $content[0] ? $content[0] : null;
        if (!rootEl) return false;

        const heroOpts = rootEl.querySelector('.hero-options-config');
        if (!heroOpts) return false;

        const itemsList = heroOpts.querySelector('.left-column .items-list');
        const rightScrollPane = heroOpts.querySelector('.right-column .right-scroll .scroll-pane');
        const sampleGroup = itemsList ? itemsList.querySelector('.divide-list-group') : null;
        const sampleItem = itemsList ? itemsList.querySelector('.one-item-on-divide-list') : null;

        if (!itemsList || !rightScrollPane || !sampleGroup || !sampleItem) return false;

        const isEnglish = /margonem\.com$/i.test(location.hostname);
        const groupTitle = isEnglish ? 'Addons' : 'Dodatki';
        const tabTitle = isEnglish ? 'Teleport Icons' : 'Kamyki TP';

        const customGroup = sampleGroup.cloneNode(false);
        customGroup.className = 'divide-list-group group-id-TPBI_ADDONS active';
        customGroup.setAttribute('group-id', 'TPBI_ADDONS');

        const customHeader = sampleGroup.querySelector('.group-header').cloneNode(true);
        const lbl = customHeader.querySelector('.label');
        if (lbl) lbl.textContent = groupTitle;
        const amt = customHeader.querySelector('.amount');
        if (amt) amt.textContent = '1';

        const customList = document.createElement('div');
        customList.className = 'group-list';

        const customMenuItem = sampleItem.cloneNode(true);
        customMenuItem.classList.remove('active', 'hide');
        customMenuItem.dataset.tabId = 'tp-boss-icons';
        customMenuItem.setAttribute('subgroup-id', 'tp-boss-icons');
        const itemNameEl = customMenuItem.querySelector('.name');
        if (itemNameEl) itemNameEl.textContent = tabTitle;

        customList.appendChild(customMenuItem);
        customGroup.appendChild(customHeader);
        customGroup.appendChild(customList);
        itemsList.appendChild(customGroup);

        customHeader.addEventListener('click', () => {
            customGroup.classList.toggle('active');
            notifyRightScrollUpdate();
        });

        paneEl = document.createElement('div');
        paneEl.className = 'subgroup-content subgroup-tp-boss-icons tpbi-pane';
        paneEl.style.display = 'none';
        paneEl.innerHTML = buildSettingsPaneHtml();
        bindPaneEvents();

        const deactivateOurTab = () => {
            customMenuItem.classList.remove('active');
            if (paneEl.isConnected) paneEl.style.display = 'none';
            rightScrollPane.querySelectorAll(':scope > .subgroup-content:not(.tpbi-pane)').forEach(el => {
                el.style.display = '';
            });
        };

        const activateOurTab = () => {
            itemsList.querySelectorAll('.one-item-on-divide-list').forEach(el => el.classList.remove('active'));
            customMenuItem.classList.add('active');
            rightScrollPane.querySelectorAll(':scope > .subgroup-content:not(.tpbi-pane)').forEach(el => {
                el.style.display = 'none';
            });
            if (!paneEl.isConnected) rightScrollPane.appendChild(paneEl);
            paneEl.style.display = 'block';
            refreshWholeSettingsPane();

            try {
                const rightScroll = heroOpts.querySelector('.right-scroll');
                if (rightScroll && uw.$) {
                    uw.$(rightScroll).trigger('update');
                    uw.$(rightScroll).trigger('scrollTop');
                }
            } catch (_) {}
        };

        customMenuItem.addEventListener('click', (e) => {
            e.stopPropagation();
            activateOurTab();
        });

        itemsList.addEventListener('click', (e) => {
            const clickedItem = e.target.closest('.one-item-on-divide-list');
            if (clickedItem && clickedItem !== customMenuItem) {
                deactivateOurTab();
                setTimeout(notifyRightScrollUpdate, 0);
            }
        }, true);

        const searchInput = heroOpts.querySelector('.search-in-left-column input');
        if (searchInput) {
            const filterOurMenu = () => {
                const q = (searchInput.value || '').trim().toLowerCase();
                const keywords = ['teleport', 'tp', 'kcs', 'kamyki', 'ikony', 'icons', 'boss', 'tytan', 'kolos', 'e2', 'heros', 'mapa', 'id', 'dodatki', 'addons'];
                const match = !q || keywords.some(k => k.includes(q) || q.includes(k));
                customMenuItem.classList.toggle('hide', !match);
                customGroup.classList.toggle('hide', !match);
                if (amt) amt.textContent = match ? '1' : '0';
            };
            searchInput.addEventListener('keyup', filterOurMenu);
            const clearBtn = heroOpts.querySelector('.search-in-left-column .clear-btn, .search-in-left-column .x-btn');
            if (clearBtn) clearBtn.addEventListener('click', () => setTimeout(filterOurMenu, 20));
        }

        if (typeof eng.settings.open === 'function' && !eng.settings.open.__tpbiWrapped) {
            const origOpen = eng.settings.open.bind(eng.settings);
            const wrappedOpen = function (...args) {
                const res = origOpen(...args);
                if (customMenuItem.classList.contains('active')) refreshWholeSettingsPane();
                return res;
            };
            wrappedOpen.__tpbiWrapped = true;
            eng.settings.open = wrappedOpen;
        }

        settingsInjected = true;
        return true;
    }

    // =========================================================================
    // HOOKI SILNIKA NI (ZERO PĘTLI setInterval W TLE!)
    // =========================================================================
    let hooksInstalled = false;

    // Czy zakładka "Kamyki TP" jest faktycznie otwarta i widoczna na ekranie?
    function isConfigPaneOpenAndVisible() {
        return Boolean(
            paneEl &&
            paneEl.isConnected &&
            paneEl.style.display !== 'none' &&
            paneEl.offsetParent !== null
        );
    }

    // Klik w kamyk w EQ/depozycie (gdy zakładka ustawień jest otwarta) => wczytaj do edytora.
    // Gdy ustawienia są zamknięte: 1 sprawdzenie boolean i wyjście — zero wpływu na grę.
    let lastPickedEl = null;
    function getTeleportFromEvent(e) {
        if (!cfg.clickEqToEdit || !isConfigPaneOpenAndVisible()) return null;
        const t = e.target;
        if (!t || typeof t.closest !== 'function') return null;
        if (t.closest('.tpbi-pane, .tip-wrapper, .tip')) return null;
        const itemEl = t.closest('.item[class*="item-id-"]');
        if (!itemEl) return null;
        const m = itemEl.className.match(/\bitem-id-(\d+)\b/);
        if (!m) return null;
        const item = uw.Engine?.items?.getItemById?.(m[1]);
        const tpInfo = item ? extractTeleportInfo(item) : null;
        return tpInfo ? { itemEl, tpInfo } : null;
    }

    function onEqPickEvent(e) {
        const hit = getTeleportFromEvent(e);
        if (!hit) return;
        // Blokujemy natywną obsługę (zaznaczenie / użycie / teleport), dopóki konfigurujemy
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (e.type === 'dblclick') return;

        const { itemEl, tpInfo } = hit;
        fillFormWithMap(tpInfo.mapId, tpInfo.mapName);

        if (lastPickedEl && lastPickedEl !== itemEl) lastPickedEl.classList.remove('tpbi-eq-picked');
        itemEl.classList.add('tpbi-eq-picked');
        lastPickedEl = itemEl;
        clearTimeout(onEqPickEvent._t);
        onEqPickEvent._t = setTimeout(() => itemEl.classList.remove('tpbi-eq-picked'), 1800);

        showToast('tpbi-eq-pick-toast', `Wczytano z EQ: ${tpInfo.mapName || 'mapa'} (ID ${tpInfo.mapId})`);
    }

    function installEqPickInterceptor() {
        if (uw.__tpbiEqPickInstalled) return;
        uw.__tpbiEqPickInstalled = true;
        // Faza capture na window => odpalamy przed handlerami jQuery na .item
        ['click', 'dblclick', 'touchend'].forEach(type => {
            window.addEventListener(type, onEqPickEvent, true);
        });
    }

    // Podgląd grafiki bossa/potwora z reguły + timer z Lootloga wewnątrz natywnego dymku kamyka TP
    let activeTipBossUrl = '';
    let activeTipRule = null;
    let activeTipMapName = '';
    let tipBossTimer = null;
    let tipBossRaf = 0;

    // =========================================================================
    // LOOTLOG GAME CLIENT API v2 (ZERO HTTP, ZERO WS, ZERO POLLINGU W TLE)
    // =========================================================================
    const llTimersByGuild = new Map();
    const llBySubpath = new Map();
    const llByBase = new Map();
    const llByStem = new Map();
    const llByName = new Map();
    const llByLocation = new Map();
    const llBadgeEls = new Set();
    const llTipRowEls = new Set();
    let llSubscribed = false;
    let llUnsubscribe = null;
    let llWaitTimer = null;
    let llTickTimer = null;
    let llWorldCached = '';

    function getLlWorld() {
        if (llWorldCached) return llWorldCached;
        try {
            const w = uw.Engine?.worldConfig?.getWorldName?.();
            if (w) {
                llWorldCached = String(w).trim().toLowerCase();
                return llWorldCached;
            }
        } catch (_) {}
        try {
            const host = String(location.hostname || '').split('.')[0];
            if (host && host !== 'www') return host.toLowerCase();
        } catch (_) {}
        return '';
    }

    function llNormText(raw) {
        return String(raw || '')
            .replace(/[’‘‛ʼ`´]/g, "'")
            .trim()
            .toLowerCase()
            .replace(/\s+/g, ' ');
    }

    function llIconKeys(rawIcon) {
        const s = String(rawIcon || '').trim().split(/[?#]/)[0].toLowerCase().replace(/\\/g, '/');
        if (!s) return { subpath: '', base: '', stem: '' };
        let subpath = '';
        const npcIdx = s.indexOf('/obrazki/npc/');
        if (npcIdx !== -1) {
            subpath = s.slice(npcIdx + '/obrazki/npc/'.length).replace(/^\/+/, '');
        } else {
            subpath = s.replace(/^\/+/, '');
        }
        const parts = subpath.split('/');
        const base = parts[parts.length - 1] || '';
        let stem = base.replace(/\.[^.]+$/, '').replace(/-\d+[a-z]?$/, '');
        if (stem.length < 4 || /^\d+$/.test(stem)) stem = '';
        return { subpath, base, stem };
    }

    function rebuildLlTimerIndex() {
        llBySubpath.clear();
        llByBase.clear();
        llByStem.clear();
        llByName.clear();
        llByLocation.clear();
        llTimersByGuild.forEach(list => {
            if (!Array.isArray(list)) return;
            for (let i = 0; i < list.length; i++) {
                const t = list[i];
                if (!t || !t.npc) continue;
                const minMs = Date.parse(t.minSpawnTime);
                const maxMs = Date.parse(t.maxSpawnTime);
                if (!Number.isFinite(minMs) || !Number.isFinite(maxMs)) continue;
                const { subpath, base, stem } = t.npc.icon ? llIconKeys(t.npc.icon) : { subpath: '', base: '', stem: '' };
                const memberName = (t.member && t.member.name)
                    || (Array.isArray(t.members) && t.members[0] && t.members[0].name)
                    || '';
                const locationStr = t.npc.location ? String(t.npc.location).trim() : '';
                const entry = { minMs, maxMs, name: t.npc.name || '', location: locationStr, type: String(t.npc.type || '').toUpperCase(), guildId: t.guildId || '', memberName: String(memberName || '').trim() };
                if (subpath) {
                    if (!llBySubpath.has(subpath)) llBySubpath.set(subpath, []);
                    llBySubpath.get(subpath).push(entry);
                }
                if (base) {
                    if (!llByBase.has(base)) llByBase.set(base, []);
                    llByBase.get(base).push(entry);
                }
                if (stem) {
                    if (!llByStem.has(stem)) llByStem.set(stem, []);
                    llByStem.get(stem).push(entry);
                }
                const nameKey = llNormText(t.npc.name);
                if (nameKey) {
                    if (!llByName.has(nameKey)) llByName.set(nameKey, []);
                    llByName.get(nameKey).push(entry);
                }
                const locKey = llNormText(locationStr);
                if (locKey) {
                    if (!llByLocation.has(locKey)) llByLocation.set(locKey, []);
                    llByLocation.get(locKey).push(entry);
                }
            }
        });
    }

    function findBestLlTimer(rule, now, tpMapName) {
        if (!rule && !tpMapName) return null;
        let list = null;

        if (rule && rule.icon) {
            const { subpath, base, stem } = llIconKeys(rule.icon);
            list = (subpath && llBySubpath.get(subpath))
                || (base && llByBase.get(base))
                || (stem && llByStem.get(stem))
                || null;
        }

        if ((!list || !list.length) && rule && rule.bossName) {
            const parts = String(rule.bossName).split('/');
            for (let i = 0; i < parts.length; i++) {
                const nameKey = llNormText(parts[i]);
                if (!nameKey) continue;
                const byName = llByName.get(nameKey);
                if (byName && byName.length) {
                    list = byName;
                    break;
                }
            }
        }

        if (!list || !list.length) {
            const locKey = llNormText(tpMapName || (rule && rule.mapName) || '');
            if (locKey) {
                const byLoc = llByLocation.get(locKey);
                if (byLoc && byLoc.length) {
                    const iconLower = String((rule && rule.icon) || '').toLowerCase();
                    const preferHero = iconLower.includes('raw.githubusercontent.com/ropuch1/sdfgh/') || iconLower.includes('/hev/');
                    const staticEntries = [];
                    const heroEntries = [];
                    for (let i = 0; i < byLoc.length; i++) {
                        const e = byLoc[i];
                        if (e.type === 'HERO' || e.type === 'EVENT_HERO') heroEntries.push(e);
                        else if (e.type === 'ELITE2' || e.type === 'E2' || e.type === 'TITAN' || e.type === 'COLOSSUS') staticEntries.push(e);
                    }
                    if (preferHero && heroEntries.length) list = heroEntries;
                    else if (!preferHero && staticEntries.length) list = staticEntries;
                    else list = byLoc;
                }
            }
        }

        if (!list || !list.length) return null;

        let bestWindow = null;
        let bestUpcoming = null;
        let bestExpired = null;

        for (let i = 0; i < list.length; i++) {
            const t = list[i];
            if (now >= t.minMs && now <= t.maxMs) {
                if (!bestWindow || t.maxMs < bestWindow.maxMs) bestWindow = t;
            } else if (now < t.minMs) {
                if (!bestUpcoming || t.minMs < bestUpcoming.minMs) bestUpcoming = t;
            } else {
                if (!bestExpired || t.maxMs > bestExpired.maxMs) bestExpired = t;
            }
        }
        return bestWindow || bestUpcoming || bestExpired || null;
    }

    function formatLlShort(diffSec) {
        const abs = Math.max(0, Math.floor(Math.abs(diffSec)));
        const h = Math.floor(abs / 3600);
        const m = Math.floor((abs % 3600) / 60);
        const s = abs % 60;
        if (h > 0) return `${h}h${String(m).padStart(2, '0')}`;
        return `${m}:${String(s).padStart(2, '0')}`;
    }

    function formatLlLong(diffSec) {
        const abs = Math.max(0, Math.floor(Math.abs(diffSec)));
        const h = Math.floor(abs / 3600);
        const m = Math.floor((abs % 3600) / 60);
        const s = abs % 60;
        if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
        return `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    }

    function describeLlTimer(timer, now) {
        if (!timer) return null;
        let state, short, timeLong;
        if (now < timer.minMs) {
            const isE2 = timer.type === 'ELITE2' || timer.type === 'E2';
            const targetMs = (isE2 && cfg.lootlogTimerModeE2 === 'max') ? timer.maxMs : timer.minMs;
            const sec = (targetMs - now) / 1000;
            state = 'wait';
            short = formatLlShort(sec);
            timeLong = formatLlLong(sec);
        } else if (now <= timer.maxMs) {
            const sec = (timer.maxMs - now) / 1000;
            state = 'window';
            short = formatLlShort(sec);
            timeLong = formatLlLong(sec);
        } else {
            const sec = (now - timer.maxMs) / 1000;
            state = 'expired';
            short = `-${formatLlShort(sec)}`;
            timeLong = `-${formatLlLong(sec)}`;
        }
        const tip = (cfg.lootlogTimerAuthor && timer.memberName)
            ? `ostatnio zbity przez: ${timer.memberName} | ${timeLong}`
            : timeLong;
        return { state, short, tip };
    }

    function applyLlStateClass(el, state) {
        el.classList.remove('tpbi-ll-wait', 'tpbi-ll-window', 'tpbi-ll-expired');
        if (state) el.classList.add('tpbi-ll-' + state);
    }

    function updateLlBadgeOnElement(el, rule, tpMapName) {
        if (!el) return;
        const existing = el.querySelector(':scope > span.tpbi-ll-badge');
        if (!cfg.lootlogTimers || !rule) {
            if (existing) {
                llBadgeEls.delete(existing);
                existing.remove();
            }
            return;
        }
        const info = describeLlTimer(findBestLlTimer(rule, Date.now(), tpMapName), Date.now());
        if (!info) {
            if (existing) {
                llBadgeEls.delete(existing);
                existing.remove();
            }
            return;
        }
        let badge = existing;
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'tpbi-ll-badge';
            el.appendChild(badge);
        }
        badge.__tpbiRule = rule;
        badge.__tpbiMapName = tpMapName || '';
        if (badge.textContent !== info.short) badge.textContent = info.short;
        applyLlStateClass(badge, info.state);
        llBadgeEls.add(badge);
        ensureLlTickRunning();
    }

    function updateLlTipRowInWrap(wrap, rule, tpMapName) {
        if (!wrap) return;
        const contentEl = wrap.querySelector(':scope > .content');
        if (!contentEl) return;
        const existing = contentEl.querySelector('.tpbi-ll-tip-row');
        if (!cfg.lootlogTimers || !rule) {
            if (existing) {
                llTipRowEls.delete(existing);
                existing.remove();
            }
            return;
        }
        const info = describeLlTimer(findBestLlTimer(rule, Date.now(), tpMapName), Date.now());
        if (!info) {
            if (existing) {
                llTipRowEls.delete(existing);
                existing.remove();
            }
            return;
        }
        let row = existing;
        if (!row) {
            row = document.createElement('div');
            row.className = 'tpbi-ll-tip-row';
            const itemHead = contentEl.querySelector('.item-head');
            if (itemHead && itemHead.nextSibling) contentEl.insertBefore(row, itemHead.nextSibling);
            else if (itemHead) itemHead.after(row);
            else contentEl.prepend(row);
        }
        row.__tpbiRule = rule;
        row.__tpbiMapName = tpMapName || '';
        if (row.textContent !== info.tip) row.textContent = info.tip;
        applyLlStateClass(row, info.state);
        llTipRowEls.add(row);
        ensureLlTickRunning();
    }

    function tickLlTimers() {
        if (!cfg.lootlogTimers) {
            disableLootlogTimerUi();
            return;
        }
        const now = Date.now();
        let activeCount = 0;

        llBadgeEls.forEach(badge => {
            if (!badge.isConnected || !badge.__tpbiRule) {
                llBadgeEls.delete(badge);
                return;
            }
            const info = describeLlTimer(findBestLlTimer(badge.__tpbiRule, now, badge.__tpbiMapName), now);
            if (!info) {
                llBadgeEls.delete(badge);
                badge.remove();
                return;
            }
            activeCount++;
            if (badge.textContent !== info.short) badge.textContent = info.short;
            applyLlStateClass(badge, info.state);
        });

        llTipRowEls.forEach(row => {
            if (!row.isConnected || !row.__tpbiRule) {
                llTipRowEls.delete(row);
                return;
            }
            const info = describeLlTimer(findBestLlTimer(row.__tpbiRule, now, row.__tpbiMapName), now);
            if (!info) {
                llTipRowEls.delete(row);
                row.remove();
                return;
            }
            activeCount++;
            if (row.textContent !== info.tip) row.textContent = info.tip;
            applyLlStateClass(row, info.state);
        });

        if (activeCount === 0) stopLlTick();
    }

    function ensureLlTickRunning() {
        if (llTickTimer || !cfg.lootlogTimers) return;
        llTickTimer = setInterval(tickLlTimers, 1000);
    }

    function stopLlTick() {
        if (llTickTimer) {
            clearInterval(llTickTimer);
            llTickTimer = null;
        }
    }

    function disableLootlogTimerUi() {
        stopLlTick();
        llBadgeEls.forEach(badge => {
            if (badge.isConnected) badge.remove();
        });
        llBadgeEls.clear();
        llTipRowEls.forEach(row => {
            if (row.isConnected) row.remove();
        });
        llTipRowEls.clear();
    }

    function attachLootlogApi(api) {
        if (llSubscribed || !api || api.apiVersion !== 2) return;
        llSubscribed = true;

        const world = getLlWorld();
        if (world && typeof api.getTimers === 'function') {
            try {
                const initial = api.getTimers({ world });
                llTimersByGuild.clear();
                if (Array.isArray(initial)) {
                    for (let i = 0; i < initial.length; i++) {
                        const t = initial[i];
                        const gid = t && t.guildId ? String(t.guildId) : '_default';
                        if (!llTimersByGuild.has(gid)) llTimersByGuild.set(gid, []);
                        llTimersByGuild.get(gid).push(t);
                    }
                    rebuildLlTimerIndex();
                }
            } catch (_) {}
        }

        if (typeof api.subscribe === 'function') {
            try {
                llUnsubscribe = api.subscribe('timers:changed', (event) => {
                    if (!event || (world && event.world && String(event.world).toLowerCase() !== world)) return;
                    const gid = event.guildId ? String(event.guildId) : '_default';
                    if (Array.isArray(event.timers) && event.timers.length) {
                        llTimersByGuild.set(gid, event.timers);
                    } else {
                        llTimersByGuild.delete(gid);
                    }
                    rebuildLlTimerIndex();
                    if (cfg.lootlogTimers) {
                        refreshAllItems();
                        tickLlTimers();
                    }
                });
            } catch (_) {}
        }

        window.addEventListener('pagehide', () => {
            stopLlTick();
            if (llWaitTimer) { clearInterval(llWaitTimer); llWaitTimer = null; }
            if (typeof llUnsubscribe === 'function') {
                try { llUnsubscribe(); } catch (_) {}
                llUnsubscribe = null;
            }
        }, { once: true });

        if (cfg.lootlogTimers) refreshAllItems();
    }

    function initLootlogTimerBridge() {
        if (!cfg.lootlogTimers || llSubscribed) return;
        if (uw.lootlogGameClientApi && uw.lootlogGameClientApi.apiVersion === 2) {
            attachLootlogApi(uw.lootlogGameClientApi);
            return;
        }
        if (llWaitTimer) return;
        const deadline = Date.now() + 30000;
        llWaitTimer = setInterval(() => {
            if (!cfg.lootlogTimers) {
                clearInterval(llWaitTimer);
                llWaitTimer = null;
                return;
            }
            const api = uw.lootlogGameClientApi;
            if (api && api.apiVersion === 2) {
                clearInterval(llWaitTimer);
                llWaitTimer = null;
                attachLootlogApi(api);
            } else if (Date.now() >= deadline) {
                clearInterval(llWaitTimer);
                llWaitTimer = null;
            }
        }, 250);
    }

    function clearTooltipBossPreview(includeSticky) {
        activeTipBossUrl = '';
        activeTipRule = null;
        activeTipMapName = '';
        if (tipBossRaf) {
            cancelAnimationFrame(tipBossRaf);
            tipBossRaf = 0;
        }
        if (tipBossTimer) {
            clearTimeout(tipBossTimer);
            tipBossTimer = null;
        }
        const sel = includeSticky
            ? '.tip-wrapper.tpbi-has-tip-boss'
            : '.tip-wrapper.tpbi-has-tip-boss:not(.sticky-tip)';
        document.querySelectorAll(sel).forEach(wrap => {
            wrap.classList.remove('tpbi-has-tip-boss');
            wrap.querySelectorAll('.tpbi-tip-boss').forEach(el => el.remove());
        });
        const tipRowSel = includeSticky
            ? '.tip-wrapper .tpbi-ll-tip-row'
            : '.tip-wrapper:not(.sticky-tip) .tpbi-ll-tip-row';
        document.querySelectorAll(tipRowSel).forEach(el => el.remove());
    }

    function injectBossIntoTipWrap(wrap, iconUrl, rule, tpMapName) {
        if (!wrap) return;
        const contentEl = wrap.querySelector(':scope > .content');
        if (!contentEl) return;
        if (cfg.tooltipBossIcon && iconUrl) {
            wrap.classList.add('tpbi-has-tip-boss');
            let img = contentEl.querySelector('img.tpbi-tip-boss');
            if (!img) {
                img = document.createElement('img');
                img.className = 'tpbi-tip-boss';
                img.alt = '';
                contentEl.appendChild(img);
            }
            if (img.src !== iconUrl) img.src = iconUrl;
        }
        if (cfg.lootlogTimers && rule) {
            updateLlTipRowInWrap(wrap, rule, tpMapName);
        }
    }

    function applyTooltipBossPreview() {
        if ((!cfg.tooltipBossIcon && !cfg.lootlogTimers) || !activeTipRule) {
            clearTooltipBossPreview(false);
            return;
        }
        const tipFromEngine = uw.TIPS && uw.TIPS.$tip && uw.TIPS.$tip[0] ? [uw.TIPS.$tip[0]] : null;
        const wraps = tipFromEngine || document.querySelectorAll('.tip-wrapper.normal-tip, .tip-wrapper[data-type="t_item"]:not(.sticky-tip)');
        for (let i = 0; i < wraps.length; i++) {
            const wrap = wraps[i];
            const style = wrap.style;
            if (!wrap.isConnected || style.display === 'none' || style.visibility === 'hidden') continue;
            if (wrap.dataset.type && wrap.dataset.type !== 't_item') continue;
            const contentEl = wrap.querySelector(':scope > .content');
            if (!contentEl) continue;
            if (!wrap.dataset.type && !contentEl.querySelector('.item-head, .item-tip-section')) continue;

            injectBossIntoTipWrap(wrap, activeTipBossUrl, activeTipRule, activeTipMapName);
            break;
        }
    }

    function scheduleTooltipBossPreview() {
        if (tipBossRaf) cancelAnimationFrame(tipBossRaf);
        if (tipBossTimer) clearTimeout(tipBossTimer);
        tipBossRaf = requestAnimationFrame(() => {
            tipBossRaf = 0;
            applyTooltipBossPreview();
        });
        tipBossTimer = setTimeout(() => {
            tipBossTimer = null;
            applyTooltipBossPreview();
        }, 65);
    }

    function onTooltipBossHover(e) {
        if (!cfg.tooltipBossIcon && !cfg.lootlogTimers) return;
        const t = e.target;
        if (!t || typeof t.closest !== 'function') return;
        const itemEl = t.closest('.item[class*="item-id-"]');
        if (!itemEl) {
            if (activeTipRule) clearTooltipBossPreview(false);
            return;
        }
        const m = itemEl.className.match(/\bitem-id-(\d+)\b/);
        if (!m) {
            if (activeTipRule) clearTooltipBossPreview(false);
            return;
        }
        const item = uw.Engine?.items?.getItemById?.(m[1]);
        const tpInfo = item ? extractTeleportInfo(item) : null;
        if (!tpInfo || !tpInfo.mapId) {
            if (activeTipRule) clearTooltipBossPreview(false);
            return;
        }
        const rule = rulesByMapId.get(String(tpInfo.mapId)) || null;
        const iconUrl = rule && rule.icon ? resolveIconUrl(rule.icon) : '';
        if (!rule || (!iconUrl && !cfg.lootlogTimers)) {
            if (activeTipRule) clearTooltipBossPreview(false);
            return;
        }
        activeTipRule = rule;
        activeTipBossUrl = iconUrl;
        activeTipMapName = tpInfo.mapName || '';
        scheduleTooltipBossPreview();
    }

    function onTooltipBossOut(e) {
        if ((!cfg.tooltipBossIcon && !cfg.lootlogTimers) || !activeTipRule) return;
        const fromItem = e.target && typeof e.target.closest === 'function'
            ? e.target.closest('.item[class*="item-id-"]')
            : null;
        if (!fromItem) return;
        const toEl = e.relatedTarget;
        if (toEl && typeof toEl.closest === 'function' && toEl.closest('.item[class*="item-id-"]') === fromItem) {
            return;
        }
        clearTooltipBossPreview(false);
    }

    function installTooltipBossPreview() {
        if (uw.__tpbiTooltipBossInstalled) return;
        uw.__tpbiTooltipBossInstalled = true;
        window.addEventListener('pointerover', onTooltipBossHover, true);
        window.addEventListener('pointerout', onTooltipBossOut, true);
        if (uw.TIPS && typeof uw.TIPS.contentUpdate === 'function' && !uw.TIPS.contentUpdate.__tpbiWrapped) {
            const origContentUpdate = uw.TIPS.contentUpdate.bind(uw.TIPS);
            const wrappedContentUpdate = function (...args) {
                const res = origContentUpdate(...args);
                try {
                    if ((cfg.tooltipBossIcon || cfg.lootlogTimers) && activeTipRule) applyTooltipBossPreview();
                } catch (_) {}
                return res;
            };
            wrappedContentUpdate.__tpbiWrapped = true;
            uw.TIPS.contentUpdate = wrappedContentUpdate;
        }
        const sticky = uw.Engine?.stickyTips;
        if (sticky && typeof sticky.add === 'function' && !sticky.add.__tpbiWrapped) {
            const origStickyAdd = sticky.add.bind(sticky);
            const wrappedStickyAdd = function (data, ...rest) {
                const res = origStickyAdd(data, ...rest);
                try {
                    if ((cfg.tooltipBossIcon || cfg.lootlogTimers) && data && data.id != null) {
                        const tpInfo = extractTeleportInfo(data);
                        const rule = tpInfo && tpInfo.mapId ? (rulesByMapId.get(String(tpInfo.mapId)) || null) : null;
                        const iconUrl = rule && rule.icon ? resolveIconUrl(rule.icon) : '';
                        if (rule && (iconUrl || cfg.lootlogTimers)) {
                            const wrap = document.querySelector(`.sticky-tip-id-${data.id}`);
                            if (wrap) injectBossIntoTipWrap(wrap, iconUrl, rule, tpInfo.mapName || '');
                        }
                    }
                } catch (_) {}
                return res;
            };
            wrappedStickyAdd.__tpbiWrapped = true;
            sticky.add = wrappedStickyAdd;
        }
        initLootlogTimerBridge();
    }

    function installEngineHooks() {
        const eng = uw.Engine;
        if (!eng || !eng.items || !eng.allInit) return false;
        if (hooksInstalled) return true;
        hooksInstalled = true;

        injectStyles();
        installEqPickInterceptor();
        installTooltipBossPreview();

        // 1. Nowy widok klonu przedmiotu (torba, depozyt, wyszukiwarka TP, dymek, pasek skrótów)
        if (typeof eng.items.createViewIcon === 'function' && !eng.items.createViewIcon.__tpbiWrapped) {
            const origCreateView = eng.items.createViewIcon.bind(eng.items);
            const wrappedCreateView = function (itemId, viewName) {
                const viewData = origCreateView(itemId, viewName);
                try {
                    const item = eng.items.getItemById?.(itemId);
                    if (item) {
                        const tpInfo = extractTeleportInfo(item);
                        if (tpInfo) {
                            const rule = findMatchingRule(tpInfo);
                            const ruleAny = rulesByMapId.get(String(tpInfo.mapId)) || null;
                            const cloneEl = Array.isArray(viewData) && viewData[0] ? viewData[0][0] : null;
                            if (cloneEl) {
                                if (rule) decorateDomItemElement(cloneEl, resolveIconUrl(rule.icon), rule);
                                else cleanDomItemElement(cloneEl, Boolean(cfg.cooldownAllTps));
                                applyStateOverlayClasses(cloneEl, true, Boolean(tpInfo.hasCooldown));
                                updateLlBadgeOnElement(cloneEl, ruleAny, tpInfo.mapName);
                            }
                        }
                    }
                } catch (_) {}
                return viewData;
            };
            wrappedCreateView.__tpbiWrapped = true;
            eng.items.createViewIcon = wrappedCreateView;
        }

        // 2. Podmiana placeholdera po załadowaniu obrazka kamyka
        if (typeof eng.items.changePlaceHolderIconIntoNormalIcon === 'function' && !eng.items.changePlaceHolderIconIntoNormalIcon.__tpbiWrapped) {
            const origChangePh = eng.items.changePlaceHolderIconIntoNormalIcon.bind(eng.items);
            const wrappedChangePh = function (itemId) {
                const res = origChangePh(itemId);
                try {
                    const item = eng.items.getItemById?.(itemId);
                    if (item) processSingleItem(item);
                } catch (_) {}
                return res;
            };
            wrappedChangePh.__tpbiWrapped = true;
            eng.items.changePlaceHolderIconIntoNormalIcon = wrappedChangePh;
        }

        // 3. Aktualizacja przedmiotów z pakietu serwera (fast-path ignoruje zwykłe itemy z lootu/walki w <0.001 ms)
        if (typeof eng.items.updateDATA === 'function' && !eng.items.updateDATA.__tpbiWrapped) {
            const origUpdateData = eng.items.updateDATA.bind(eng.items);
            const wrappedUpdateData = function (data, ...rest) {
                const res = origUpdateData(data, ...rest);
                try {
                    let anyTpUpdated = false;
                    if (data && typeof data === 'object') {
                        for (const id in data) {
                            const it = eng.items.getItemById?.(id);
                            if (it) {
                                processSingleItem(it);
                                if (it.__tpbiCache?.info) anyTpUpdated = true;
                            }
                        }
                    }
                    if (anyTpUpdated && isConfigPaneOpenAndVisible()) {
                        refreshEqTeleportsList();
                    }
                } catch (_) {}
                return res;
            };
            wrappedUpdateData.__tpbiWrapped = true;
            eng.items.updateDATA = wrappedUpdateData;
        }

        // 4. Natywny event zmiany mapy (odświeża pasek obecnej mapy WYŁĄCZNIE gdy zakładka ustawień jest otwarta!)
        try {
            const evName = eng.apiData?.CLEAR_MAP_NPCS || 'clear_map_npcs';
            uw.API?.addCallbackToEvent?.(evName, () => {
                if (isConfigPaneOpenAndVisible()) {
                    setTimeout(() => {
                        refreshCurrentMapBar();
                        if (activePickerSource === 'map') refreshPickerGrid();
                    }, 450);
                }
            });
        } catch (_) {}

        // 5. Wstrzyknięcie do sekcji Dodatki obsługiwane przez wspólny host
        refreshAllItems();
        return true;
    }

    if (uw.__ROPUCH_SETTINGS_HOST__) {
        uw.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'tp-boss-icons',
            titlePl: 'Kamyki TP',
            titleEn: 'Teleport Icons',
            paneClass: 'tpbi-pane',
            keywords: ['teleport', 'tp', 'kcs', 'kamyki', 'ikony', 'icons', 'boss', 'tytan', 'kolos', 'e2', 'heros', 'mapa', 'id', 'dodatki', 'addons'],
            getEnabled: () => Boolean(cfg.enabled),
            setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); refreshAllItems(); },
            mount: (container) => {
                injectStyles();
                paneEl = container;
                paneEl.innerHTML = buildSettingsPaneHtml();
                bindPaneEvents();
                refreshWholeSettingsPane();
            },
            onOpen: () => {
                refreshWholeSettingsPane();
            }
        });
    }

    const bootTimer = setInterval(() => {
        if (installEngineHooks()) clearInterval(bootTimer);
    }, 350);
})();


// =============================================================================
// MODUŁ 3: Ramka dla wybranych NPC (v1.0.1)
// =============================================================================
(function () {
    'use strict';

    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
    const STORAGE_KEY = 'margo_npc_frame_cfg_v1';
    const BTN_POS_KEY = 'margo_npc_frame_btn_pos_v1';

    const DEFAULT_CFG = {
        enabled: false,
        rules: [
            // Przykładowa reguła (możesz edytować w oknie dodatku):
            // { id: 'r1', name: 'Karmazynowy Mściciel', color: '#ff2a2a', style: 'glow', thickness: 2, padding: 3, exact: false, enabled: true }
        ]
    };

    const STYLE_LABELS = {
        solid: 'Ciągła',
        dashed: 'Przerywana',
        corners: 'Narożniki',
        glow: 'Poświata',
        pulse: 'Pulsująca'
    };

    function loadCfg() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { ...DEFAULT_CFG, rules: [] };
            const parsed = JSON.parse(raw);
            return {
                enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_CFG.enabled,
                rules: Array.isArray(parsed.rules) ? parsed.rules : []
            };
        } catch (e) {
            return { ...DEFAULT_CFG, rules: [] };
        }
    }

    function saveCfg() {
        rebuildNpcFrameRulesCache();
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
        } catch (e) {}
    }

    function loadBtnPos() {
        try {
            const raw = localStorage.getItem(BTN_POS_KEY);
            if (!raw) return null;
            const p = JSON.parse(raw);
            if (typeof p.left === 'number' && typeof p.top === 'number') return p;
        } catch (e) {}
        return null;
    }

    function saveBtnPos(left, top) {
        try {
            localStorage.setItem(BTN_POS_KEY, JSON.stringify({ left, top }));
        } catch (e) {}
    }

    let cfg = loadCfg();
    let compiledRules = [];
    const nickRuleCache = new Map();

    function normalize(str) {
        return String(str || '').trim().toLowerCase();
    }

    function rebuildNpcFrameRulesCache() {
        nickRuleCache.clear();
        compiledRules = [];
        if (!cfg || !Array.isArray(cfg.rules)) return;
        for (let i = 0; i < cfg.rules.length; i++) {
            const rule = cfg.rules[i];
            if (!rule || !rule.enabled) continue;
            const target = normalize(rule.name);
            if (!target) continue;
            compiledRules.push({ rule, target, exact: !!rule.exact });
        }
    }
    rebuildNpcFrameRulesCache();

    function findMatchingRule(npcNick) {
        if (!cfg.enabled || !compiledRules.length || !npcNick) return null;
        if (nickRuleCache.has(npcNick)) return nickRuleCache.get(npcNick);
        const nickLower = normalize(npcNick);
        let matched = null;
        for (let i = 0; i < compiledRules.length; i++) {
            const cr = compiledRules[i];
            if (cr.exact) {
                if (nickLower === cr.target) { matched = cr.rule; break; }
            } else {
                if (nickLower.includes(cr.target)) { matched = cr.rule; break; }
            }
        }
        if (nickRuleCache.size > 512) nickRuleCache.clear();
        nickRuleCache.set(npcNick, matched);
        return matched;
    }

    // =========================================================================
    // RYSOWANIE RAMKI NA CANVASIE MARGONEM NI
    // =========================================================================
    function drawNpcFrame(ctx, npc, rule, frameCtx) {
        const Engine = W.Engine;
        if (!Engine || !Engine.map || !Engine.mapShift) return;

        const fw = npc.fw || 32;
        const fh = npc.fh || 32;
        const halffw = typeof npc.halffw === 'number' ? npc.halffw : fw / 2;
        const rx = typeof npc.rx === 'number' ? npc.rx : (npc.d ? npc.d.x : 0);
        const ry = typeof npc.ry === 'number' ? npc.ry : (npc.d ? npc.d.y : 0);

        let offX, offY, shiftX, shiftY, now;
        if (frameCtx) {
            offX = frameCtx.offX; offY = frameCtx.offY;
            shiftX = frameCtx.shiftX; shiftY = frameCtx.shiftY;
            now = frameCtx.now;
        } else {
            const mapShift = Engine.mapShift.getShift();
            offX = Engine.map.offset[0]; offY = Engine.map.offset[1];
            shiftX = mapShift[0]; shiftY = mapShift[1];
            now = performance.now();
        }
        const ofsetX = typeof npc.ofsetX !== 'undefined' ? npc.ofsetX : 0;
        const leftPosMod = typeof npc.leftPosMod !== 'undefined' ? npc.leftPosMod : 0;

        let left = Math.round(rx * 32 + 16 - halffw + ofsetX - offX - shiftX + leftPosMod);
        let top = Math.round(ry * 32 - fh + 32 - offY - shiftY);

        const pad = Number(rule.padding) || 0;
        const x = left - pad + 0.5;
        const y = top - pad + 0.5;
        const w = fw + pad * 2 - 1;
        const h = fh + pad * 2 - 1;
        const lineWidth = Math.max(1, Math.min(6, Number(rule.thickness) || 2));
        const color = rule.color || '#ff2a2a';
        const style = rule.style || 'solid';
        const fastPerf = W.__ROPUCH_PERF_OPT__ !== false;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = 'miter';

        if (style === 'glow') {
            if (fastPerf) {
                ctx.globalAlpha = 0.25;
                ctx.lineWidth = lineWidth + 6;
                ctx.strokeRect(x, y, w, h);
                ctx.globalAlpha = 1;
                ctx.lineWidth = lineWidth;
                ctx.strokeRect(x, y, w, h);
            } else {
                ctx.shadowColor = color;
                ctx.shadowBlur = 10;
                ctx.strokeRect(x, y, w, h);
            }
        } else if (style === 'pulse') {
            const t = (Math.sin(now / 220) + 1) / 2; // 0..1
            if (fastPerf) {
                ctx.globalAlpha = 0.14 + t * 0.18;
                ctx.lineWidth = lineWidth + 4 + t * 4;
                ctx.strokeRect(x, y, w, h);
                ctx.globalAlpha = 0.45 + t * 0.55;
                ctx.lineWidth = lineWidth + t * 1.2;
                ctx.strokeRect(x, y, w, h);
            } else {
                ctx.globalAlpha = 0.45 + t * 0.55;
                ctx.shadowColor = color;
                ctx.shadowBlur = 4 + t * 10;
                ctx.lineWidth = lineWidth + t * 1.2;
                ctx.strokeRect(x, y, w, h);
            }
        } else if (style === 'dashed') {
            ctx.setLineDash([6, 4]);
            ctx.lineDashOffset = -(now / 45) % 10;
            ctx.strokeRect(x, y, w, h);
        } else if (style === 'corners') {
            const cornerLen = Math.max(6, Math.min(14, Math.floor(Math.min(w, h) * 0.3)));
            ctx.beginPath();
            // Lewy górny
            ctx.moveTo(x, y + cornerLen);
            ctx.lineTo(x, y);
            ctx.lineTo(x + cornerLen, y);
            // Prawy górny
            ctx.moveTo(x + w - cornerLen, y);
            ctx.lineTo(x + w, y);
            ctx.lineTo(x + w, y + cornerLen);
            // Prawy dolny
            ctx.moveTo(x + w, y + h - cornerLen);
            ctx.lineTo(x + w, y + h);
            ctx.lineTo(x + w - cornerLen, y + h);
            // Lewy dolny
            ctx.moveTo(x + cornerLen, y + h);
            ctx.lineTo(x, y + h);
            ctx.lineTo(x, y + h - cornerLen);
            if (fastPerf) {
                ctx.globalAlpha = 0.26;
                ctx.lineWidth = lineWidth + 4;
                ctx.stroke();
                ctx.globalAlpha = 1;
                ctx.lineWidth = lineWidth;
                ctx.stroke();
            } else {
                ctx.shadowColor = color;
                ctx.shadowBlur = 4;
                ctx.stroke();
            }
        } else {
            ctx.strokeRect(x, y, w, h);
        }

        ctx.restore();
    }

    // =========================================================================
    // HOOK NA ENGINE.NPCS.GETDRAWABLELIST
    // =========================================================================
    const npcDrawableCache = new WeakMap();
    const npcFrameCtx = { offX: 0, offY: 0, shiftX: 0, shiftY: 0, now: 0 };
    function npcFrameAlwaysDraw() { return false; }
    function npcFrameGetOrder() {
        const obj = this._obj;
        const base = typeof obj.getOrder === 'function' ? obj.getOrder() : (obj.ry || 0);
        return base + 0.01;
    }
    function npcFrameDraw(ctx) {
        drawNpcFrame(ctx, this._obj, this._rule, npcFrameCtx);
    }

    function hookNpcManager() {
        const Engine = W.Engine;
        if (!Engine || !Engine.npcs || typeof Engine.npcs.getDrawableList !== 'function') {
            return false;
        }
        if (Engine.npcs.__npcFrameHooked) return true;
        Engine.npcs.__npcFrameHooked = true;

        const origGetDrawableList = Engine.npcs.getDrawableList;
        Engine.npcs.getDrawableList = function () {
            const arr = origGetDrawableList.apply(this, arguments);
            if (!cfg.enabled || !compiledRules.length || !Array.isArray(arr) || !arr.length) {
                return arr;
            }

            const baseLen = arr.length;
            const mapShift = Engine.mapShift ? Engine.mapShift.getShift() : [0, 0];
            const mapOff = Engine.map ? Engine.map.offset : [0, 0];
            npcFrameCtx.offX = mapOff[0] || 0;
            npcFrameCtx.offY = mapOff[1] || 0;
            npcFrameCtx.shiftX = mapShift[0] || 0;
            npcFrameCtx.shiftY = mapShift[1] || 0;
            npcFrameCtx.now = performance.now();

            for (let i = 0; i < baseLen; i++) {
                const obj = arr[i];
                if (!obj || !obj.d || !obj.d.nick) continue;
                if (obj.canvasObjectType && obj.canvasObjectType !== 'NPC' && obj.canvasObjectType !== 'FAKE_NPC') continue;

                const rule = findMatchingRule(obj.d.nick);
                if (!rule) continue;

                let wrap = npcDrawableCache.get(obj);
                if (!wrap) {
                    wrap = {
                        _obj: obj,
                        _rule: rule,
                        rx: 0,
                        ry: 0,
                        getAlwaysDraw: npcFrameAlwaysDraw,
                        getOrder: npcFrameGetOrder,
                        draw: npcFrameDraw
                    };
                    npcDrawableCache.set(obj, wrap);
                } else {
                    wrap._rule = rule;
                }
                wrap.rx = typeof obj.rx === 'number' ? obj.rx : (obj.d ? obj.d.x : 0);
                wrap.ry = typeof obj.ry === 'number' ? obj.ry : (obj.d ? obj.d.y : 0);
                arr.push(wrap);
            }

            return arr;
        };

        return true;
    }

    // =========================================================================
    // INTERFEJS KONFIGURACYJNY
    // =========================================================================
    function getUniqueMapNpcNames() {
        const Engine = W.Engine;
        if (!Engine || !Engine.npcs || typeof Engine.npcs.check !== 'function') return [];
        const npcs = Engine.npcs.check();
        if (!npcs) return [];
        const set = new Set();
        for (const k in npcs) {
            const n = npcs[k];
            if (n && n.d && n.d.nick) {
                set.add(n.d.nick);
            }
        }
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'));
    }

    function injectStyles() {}

    function mountNpcSettingsPane(container) {
        if (!container) return;
        if (container._mnfMounted) {
            if (container._mnfRefresh) container._mnfRefresh();
            return;
        }
        container._mnfMounted = true;

        container.innerHTML = `
            <div class="opt-header interface-element-header-3">Ramka dla wybranych NPC</div>
            <div class="rp-card">
                <label class="rp-check-row">
                    <input type="checkbox" id="mnf-global-toggle" ${cfg.enabled ? 'checked' : ''}>
                    <span><b>Włącz wyświetlanie ramek</b></span>
                </label>
            </div>

            <div class="opt-header interface-element-header-3">Dodaj NPC</div>
            <div class="rp-card">
                <div class="rp-row">
                    <input type="text" id="mnf-new-name" class="rp-input" style="flex:1;min-width:140px;" placeholder="Nazwa NPC (np. Karmazynowy)">
                    <input type="color" id="mnf-new-color" class="rp-color" value="#ff2a2a" title="Kolor ramki">
                    <select id="mnf-new-style" class="rp-select" title="Styl ramki">
                        <option value="glow">Poświata</option>
                        <option value="solid">Ciągła</option>
                        <option value="pulse">Pulsująca</option>
                        <option value="corners">Narożniki</option>
                        <option value="dashed">Przerywana</option>
                    </select>
                </div>
                <div class="rp-row" style="justify-content:space-between;">
                    <label class="rp-check-row" style="padding:0;">
                        <input type="checkbox" id="mnf-new-exact">
                        <span>Dokładna nazwa</span>
                    </label>
                    <button type="button" id="mnf-add-btn" class="rp-btn">+ Dodaj</button>
                </div>
                <div class="rp-row" style="margin-top:4px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.08);">
                    <select id="mnf-map-npcs" class="rp-select" style="flex:1;min-width:160px;">
                        <option value="">-- Wybierz NPC z obecnej mapy --</option>
                    </select>
                    <button type="button" id="mnf-refresh-map" class="rp-btn secondary" title="Odśwież listę NPC na mapie">↻</button>
                </div>
            </div>

            <div class="opt-header interface-element-header-3">Aktywne reguły (<span id="mnf-count">0</span>)</div>
            <div class="rp-card">
                <div id="mnf-list" class="rp-list"></div>
            </div>
        `;

        const globalToggle = container.querySelector('#mnf-global-toggle');
        const newNameInput = container.querySelector('#mnf-new-name');
        const newColorInput = container.querySelector('#mnf-new-color');
        const newStyleSelect = container.querySelector('#mnf-new-style');
        const newExactInput = container.querySelector('#mnf-new-exact');
        const addBtn = container.querySelector('#mnf-add-btn');
        const mapNpcsSelect = container.querySelector('#mnf-map-npcs');
        const refreshMapBtn = container.querySelector('#mnf-refresh-map');
        const listEl = container.querySelector('#mnf-list');
        const countEl = container.querySelector('#mnf-count');

        function notifyScroll() {
            if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
        }

        function populateMapNpcs() {
            const names = getUniqueMapNpcNames();
            mapNpcsSelect.innerHTML = `<option value="">-- Wybierz NPC z obecnej mapy (${names.length}) --</option>`;
            names.forEach((name) => {
                const opt = document.createElement('option');
                opt.value = name;
                opt.textContent = name;
                mapNpcsSelect.appendChild(opt);
            });
        }

        function renderRules() {
            countEl.textContent = String(cfg.rules.length);
            listEl.innerHTML = '';

            if (!cfg.rules.length) {
                listEl.innerHTML = `<div style="color:#888;font-size:11px;padding:4px 0;">Brak dodanych NPC. Wpisz nazwę powyżej lub wybierz z mapy.</div>`;
                notifyScroll();
                return;
            }

            cfg.rules.forEach((rule, idx) => {
                const item = document.createElement('div');
                item.className = 'rp-rule-box';
                item.innerHTML = `
                    <div class="rp-rule-top">
                        <input type="checkbox" class="mnf-r-en" ${rule.enabled ? 'checked' : ''} title="Włącz/wyłącz">
                        <span class="rp-rule-name"></span>
                        <button type="button" class="rp-btn danger mnf-r-del" title="Usuń" style="padding:2px 7px;">✕</button>
                    </div>
                    <div class="rp-rule-controls">
                        <input type="color" class="rp-color mnf-r-col" value="${rule.color || '#ff2a2a'}" title="Kolor">
                        <select class="rp-select mnf-r-style" title="Styl">
                            ${Object.keys(STYLE_LABELS).map(k => `<option value="${k}" ${rule.style === k ? 'selected' : ''}>${STYLE_LABELS[k]}</option>`).join('')}
                        </select>
                        <label class="rp-inline-lbl" title="Grubość linii (px)">Gr:
                            <input type="number" class="rp-input rp-num mnf-r-thick" min="1" max="6" value="${rule.thickness || 2}">
                        </label>
                        <label class="rp-inline-lbl" title="Odstęp od grafiki (px)">Pad:
                            <input type="number" class="rp-input rp-num mnf-r-pad" min="-4" max="16" value="${typeof rule.padding === 'number' ? rule.padding : 2}">
                        </label>
                        <label class="rp-check-row" style="padding:0;" title="Wymagaj identycznej nazwy zamiast fragmentu">
                            <input type="checkbox" class="mnf-r-exact" ${rule.exact ? 'checked' : ''}>
                            <span>Dokł.</span>
                        </label>
                    </div>
                `;

                item.querySelector('.rp-rule-name').textContent = rule.name;

                item.querySelector('.mnf-r-en').addEventListener('change', (e) => {
                    cfg.rules[idx].enabled = e.target.checked;
                    saveCfg();
                });
                item.querySelector('.mnf-r-col').addEventListener('input', (e) => {
                    cfg.rules[idx].color = e.target.value;
                    saveCfg();
                });
                item.querySelector('.mnf-r-style').addEventListener('change', (e) => {
                    cfg.rules[idx].style = e.target.value;
                    saveCfg();
                });
                item.querySelector('.mnf-r-thick').addEventListener('change', (e) => {
                    cfg.rules[idx].thickness = Math.max(1, Math.min(6, Number(e.target.value) || 2));
                    saveCfg();
                });
                item.querySelector('.mnf-r-pad').addEventListener('change', (e) => {
                    cfg.rules[idx].padding = Math.max(-4, Math.min(16, Number(e.target.value) || 0));
                    saveCfg();
                });
                item.querySelector('.mnf-r-exact').addEventListener('change', (e) => {
                    cfg.rules[idx].exact = e.target.checked;
                    saveCfg();
                });
                item.querySelector('.mnf-r-del').addEventListener('click', () => {
                    cfg.rules.splice(idx, 1);
                    saveCfg();
                    renderRules();
                });

                listEl.appendChild(item);
            });
            notifyScroll();
        }

        function addRule() {
            const name = newNameInput.value.trim();
            if (!name) return;
            cfg.rules.push({
                id: 'r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
                name,
                color: newColorInput.value || '#ff2a2a',
                style: newStyleSelect.value || 'glow',
                thickness: 2,
                padding: 2,
                exact: !!newExactInput.checked,
                enabled: true
            });
            saveCfg();
            newNameInput.value = '';
            renderRules();
        }

        globalToggle.addEventListener('change', () => {
            cfg.enabled = globalToggle.checked;
            saveCfg();
        });

        addBtn.addEventListener('click', addRule);
        newNameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addRule();
            }
            e.stopPropagation();
        });
        ['keydown', 'keyup', 'keypress'].forEach(type => {
            container.addEventListener(type, (e) => e.stopPropagation());
        });

        mapNpcsSelect.addEventListener('change', () => {
            if (mapNpcsSelect.value) {
                newNameInput.value = mapNpcsSelect.value;
            }
        });

        refreshMapBtn.addEventListener('click', populateMapNpcs);

        container._mnfRefresh = () => {
            globalToggle.checked = !!cfg.enabled;
            populateMapNpcs();
            renderRules();
        };

        populateMapNpcs();
        renderRules();
    }

    if (W.__ROPUCH_SETTINGS_HOST__) {
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'npc-frame',
            titlePl: 'Ramka NPC',
            titleEn: 'NPC Frame',
            paneClass: 'rp-pane-npc',
            keywords: ['ramka', 'frame', 'npc', 'obrys', 'kolor', 'poswiata', 'puls', 'dodatki', 'addons'],
            getEnabled: () => Boolean(cfg.enabled),
            setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); },
            mount: (container) => mountNpcSettingsPane(container),
            onOpen: (container) => {
                mountNpcSettingsPane(container);
                const g = container.querySelector('#mnf-global-toggle');
                if (g) g.checked = Boolean(cfg.enabled);
            }
        });
    }

    function bootstrap() {
        const hooked = hookNpcManager();
        if (!hooked) {
            setTimeout(bootstrap, 500);
        }
    }

    bootstrap();
})();

// =============================================================================
// MODUŁ 4: Niszczarka itemów (v1.2.0)
// =============================================================================
(function () {
    'use strict';

    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
    const STORAGE_KEY = 'margo_salvage_autofiller_cfg_v1';
    const MAX_SLOTS = 25;

    const DEFAULT_CFG = {
        enabled: false,
        hotkeysEnabled: true,
        key1AllBags: true,
        minLvl: 20,
        skipUpgraded: true,
        skipBound: true
    };

    function loadCfg() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return Object.assign({}, DEFAULT_CFG, JSON.parse(raw));
        } catch (_) {}
        return Object.assign({}, DEFAULT_CFG);
    }

    let cfg = loadCfg();

    function saveCfg() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
    }

    function isTypingInInput(target) {
        if (!target) return false;
        const tag = target.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    }

    function getSalvageInstance() {
        const salvage = W.Engine?.crafting?.salvage;
        return salvage && typeof salvage === 'object' ? salvage : null;
    }

    function isSalvageVisible() {
        const el = document.querySelector('.salvage__content');
        return !!(el && el.offsetParent !== null);
    }

    function getAllowedCls() {
        const filters = W.Engine?.crafting?.AutofillerFiltersData?.getData?.();
        if (!filters?.cl) return null;

        return new Set(
            filters.cl
                .filter((entry) => entry.checked && typeof entry.key === 'number')
                .map((entry) => entry.key)
        );
    }

    function isItemInBag(item, bagNumber = null) {
        if (item.st !== 0 || item.del) return false;
        if (bagNumber === null || bagNumber === undefined) return true;

        const min = (bagNumber - 1) * 6;
        const max = min + 6;
        return item.y >= min && item.y < max;
    }

    function matchesFilters(item, allowedCls) {
        if (allowedCls && !allowedCls.has(item.cl)) return false;

        const stats = item._cachedStats || {};
        if ((stats.rarity || 'common') !== 'common') return false;
        if (Number(stats.lvl || 0) < (Number(cfg.minLvl) || 0)) return false;

        if ('artisan_worthless' in stats) return false;
        if (cfg.skipBound && ('soulbound' in stats || 'permbound' in stats)) return false;

        // Bezpieczeństwo w Salvage: nie dobieraj ulepszonych itemów
        if (cfg.skipUpgraded && (Number(stats.enhancement_upgrade_lvl || 0) > 0 || 'upgraded' in stats)) return false;

        return true;
    }

    function grabBagItems(bagNumber = null) {
        const Engine = W.Engine;
        if (!Engine?.heroEquipment?.getHItems) return [];

        const allowedCls = getAllowedCls();
        const items = Object.values(Engine.heroEquipment.getHItems());

        return items.filter((item) => isItemInBag(item, bagNumber) && matchesFilters(item, allowedCls));
    }

    function autofillSalvage(bagNumber = null) {
        if (!cfg.enabled) return;
        const salvage = getSalvageInstance();
        if (!salvage || salvage.requestBlock) return;
        if (!Array.isArray(salvage.selectedInventoryItems)) return;

        const items = grabBagItems(bagNumber);
        let added = 0;

        for (const item of items) {
            if (salvage.selectedInventoryItems.length >= MAX_SLOTS) break;
            if (!salvage.selectedInventoryItems.includes(item.id)) {
                salvage.selectedInventoryItems.push(item.id);
                added++;
            }
        }

        if (added > 0 && typeof salvage.sendRequest === 'function') {
            salvage.sendRequest();
        }
    }

    function createNativeButton({ textHtml, classes, tip, onClick }) {
        const btn = document.createElement('div');
        btn.className = ['button', ...classes].join(' ');
        btn.innerHTML = `<div class="background"></div><div class="label">${textHtml}</div>`;

        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            onClick();
        });

        if (tip && typeof W.$ === 'function' && typeof W.$.fn.tip === 'function') {
            W.$(btn).tip(tip);
        }

        return btn;
    }

    function removeAutofiller() {
        const holder = document.querySelector('.salvage__autofiller');
        if (holder) holder.remove();
    }

    function injectAutofiller() {
        if (!cfg.enabled) {
            removeAutofiller();
            return;
        }
        if (document.querySelector('.salvage__autofiller')) return;

        const contentEl = document.querySelector('.salvage__content');
        if (!contentEl) return;

        const reagentsGrid = contentEl.querySelector('.salvage__reagents.items-grid');
        if (!reagentsGrid) return;

        const t = typeof W._t === 'function' ? W._t : (k) => k;

        const wrapper = document.createElement('div');
        wrapper.className = 'enhance__wrapper salvage__wrapper';

        const autofillerHolder = document.createElement('div');
        autofillerHolder.className = 'enhance__autofiller salvage__autofiller';

        const autofillerEl = document.createElement('div');
        autofillerEl.className = 'autofiller';

        for (let i = 1; i <= 3; i++) {
            const tip = `${t('advanced_craftsman_choose_bag %val%', { '%val%': i })}<br><b>[${i}]</b>`;
            const bagBtn = createNativeButton({
                textHtml: String(i),
                classes: ['small', 'green', `grab-bag-${i}`],
                tip,
                onClick: () => autofillSalvage(i),
            });
            autofillerEl.appendChild(bagBtn);
        }

        const configBtn = createNativeButton({
            textHtml: '<div class="add-bck config"></div>',
            classes: ['small', 'green', 'autofiller-config-btn', 'not-peak'],
            tip: t('config_tip', null, 'buttons'),
            onClick: () => W.Engine?.settings?.open?.('ADVANCED_CRAFTSMAN_HEADER'),
        });
        autofillerEl.appendChild(configBtn);

        autofillerHolder.appendChild(autofillerEl);

        if (reagentsGrid.parentNode.classList.contains('salvage__wrapper')) {
            reagentsGrid.parentNode.insertBefore(autofillerHolder, reagentsGrid);
        } else {
            reagentsGrid.parentNode.insertBefore(wrapper, reagentsGrid);
            wrapper.appendChild(autofillerHolder);
            wrapper.appendChild(reagentsGrid);
        }
    }

    function mountSalvageSettingsPane(container) {
        if (!container) return;
        if (container._salMounted) {
            container.querySelector('#rps-chk-enabled').checked = !!cfg.enabled;
            container.querySelector('#rps-chk-hotkeys').checked = !!cfg.hotkeysEnabled;
            container.querySelector('#rps-chk-key1all').checked = !!cfg.key1AllBags;
            container.querySelector('#rps-chk-upgraded').checked = !!cfg.skipUpgraded;
            container.querySelector('#rps-chk-bound').checked = !!cfg.skipBound;
            container.querySelector('#rps-inp-minlvl').value = String(Number(cfg.minLvl) || 0);
            if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
            return;
        }
        container._salMounted = true;

        container.innerHTML = `
            <div class="opt-header interface-element-header-3">Niszczarka itemów (Salvage)</div>
            <div class="rp-card">
                <label class="rp-check-row">
                    <input type="checkbox" id="rps-chk-enabled" ${cfg.enabled ? 'checked' : ''}>
                    <span><b>Włącz niszczarkę itemów (przyciski 1, 2, 3 w zakładce Salvage)</b></span>
                </label>
                <div class="rp-sep"></div>
                <label class="rp-check-row">
                    <input type="checkbox" id="rps-chk-hotkeys" ${cfg.hotkeysEnabled ? 'checked' : ''}>
                    <span>Włącz skróty klawiszowe [1], [2], [3] przy otwartym Salvage</span>
                </label>
                <label class="rp-check-row">
                    <input type="checkbox" id="rps-chk-key1all" ${cfg.key1AllBags ? 'checked' : ''}>
                    <span>Klawisz [1] dobiera ze wszystkich toreb (1 → 2 → 3) zamiast tylko z torby 1</span>
                </label>
            </div>

            <div class="opt-header interface-element-header-3">Filtry i bezpieczeństwo</div>
            <div class="rp-card">
                <div class="rp-row" style="justify-content:space-between;">
                    <span>Minimalny poziom przedmiotu:</span>
                    <input type="number" id="rps-inp-minlvl" class="rp-input" min="0" max="500" value="${Number(cfg.minLvl) || 20}" style="width:70px;text-align:center;">
                </div>
                <label class="rp-check-row">
                    <input type="checkbox" id="rps-chk-upgraded" ${cfg.skipUpgraded ? 'checked' : ''}>
                    <span>Pomijaj ulepszone przedmioty (zalecane)</span>
                </label>
                <label class="rp-check-row">
                    <input type="checkbox" id="rps-chk-bound" ${cfg.skipBound ? 'checked' : ''}>
                    <span>Pomijaj przedmioty związane (soulbound / permbound)</span>
                </label>
                <div class="rp-sep"></div>
                <div class="rp-row" style="justify-content:space-between;">
                    <span style="color:#aaa;font-size:11px;">Typy przedmiotów pobierane są z natywnych ustawień Rzemiosła.</span>
                    <button type="button" id="rps-btn-craft-cfg" class="rp-btn secondary">Filtry Rzemiosła</button>
                </div>
            </div>
        `;

        const bindChk = (sel, key, cb) => {
            const el = container.querySelector(sel);
            el.addEventListener('change', () => {
                cfg[key] = el.checked;
                saveCfg();
                if (cb) cb();
            });
        };
        bindChk('#rps-chk-enabled', 'enabled', () => {
            syncSalvageObserver();
            if (cfg.enabled) injectAutofiller();
            else removeAutofiller();
        });
        bindChk('#rps-chk-hotkeys', 'hotkeysEnabled');
        bindChk('#rps-chk-key1all', 'key1AllBags');
        bindChk('#rps-chk-upgraded', 'skipUpgraded');
        bindChk('#rps-chk-bound', 'skipBound');

        const minLvlEl = container.querySelector('#rps-inp-minlvl');
        minLvlEl.addEventListener('change', () => {
            const v = Math.max(0, Math.min(500, parseInt(minLvlEl.value, 10) || 0));
            minLvlEl.value = String(v);
            cfg.minLvl = v;
            saveCfg();
        });

        container.querySelector('#rps-btn-craft-cfg').addEventListener('click', () => {
            W.Engine?.settings?.open?.('ADVANCED_CRAFTSMAN_HEADER');
        });

        ['keydown', 'keyup', 'keypress'].forEach(type => {
            container.addEventListener(type, (e) => e.stopPropagation());
        });

        if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
    }

    if (W.__ROPUCH_SETTINGS_HOST__) {
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'salvage-autofiller',
            titlePl: 'Niszczarka itemów',
            titleEn: 'Salvage Autofiller',
            paneClass: 'rp-pane-salvage',
            keywords: ['niszczarka', 'salvage', 'autofiller', 'rozklad', 'item', 'torba', 'crafting', 'dodatki', 'addons'],
            getEnabled: () => Boolean(cfg.enabled),
            setEnabled: (v) => {
                cfg.enabled = Boolean(v);
                saveCfg();
                syncSalvageObserver();
                if (cfg.enabled) injectAutofiller();
                else removeAutofiller();
            },
            mount: (container) => mountSalvageSettingsPane(container),
            onOpen: (container) => mountSalvageSettingsPane(container)
        });
    }

    let salvageObserver = null;
    let salvageHooked = false;
    function installSalvageCraftingHook() {
        const ic = W.Engine?.crafting?.itemCraft;
        if (!ic || typeof ic.open !== 'function') return false;
        if (!ic.open.__rpSalvageWrapped) {
            const origOpen = ic.open;
            const wrappedOpen = function (type) {
                const res = origOpen.apply(this, arguments);
                if (cfg.enabled && type === 'salvage') {
                    setTimeout(() => { if (cfg.enabled) injectAutofiller(); }, 0);
                    setTimeout(() => { if (cfg.enabled) injectAutofiller(); }, 80);
                }
                return res;
            };
            wrappedOpen.__rpSalvageWrapped = true;
            ic.open = wrappedOpen;
        }
        salvageHooked = true;
        if (salvageObserver) {
            salvageObserver.disconnect();
            salvageObserver = null;
        }
        return true;
    }

    function syncSalvageObserver() {
        if (salvageHooked) {
            if (salvageObserver) { salvageObserver.disconnect(); salvageObserver = null; }
            return;
        }
        if (!salvageObserver || !document.body) return;
        if (cfg.enabled) {
            salvageObserver.observe(document.body, { childList: true, subtree: true });
        } else {
            salvageObserver.disconnect();
        }
    }

    function startObserver() {
        if (installSalvageCraftingHook()) {
            if (cfg.enabled) injectAutofiller();
            return;
        }
        if (document.body) {
            let timer = 0;
            salvageObserver = new MutationObserver((mutations) => {
                if (!cfg.enabled || timer || salvageHooked) return;
                let maybeSalvage = false;
                for (let i = 0; i < mutations.length && !maybeSalvage; i++) {
                    const t = mutations[i].target;
                    if (t?.closest?.('.crafting-window, .salvage__content')) {
                        maybeSalvage = true;
                        break;
                    }
                    const added = mutations[i].addedNodes;
                    for (let j = 0; j < added.length; j++) {
                        const node = added[j];
                        if (node.nodeType !== 1) continue;
                        if (node.classList?.contains('salvage__content') ||
                            node.classList?.contains('crafting-window') ||
                            node.querySelector?.('.salvage__content')) {
                            maybeSalvage = true;
                            break;
                        }
                    }
                }
                if (!maybeSalvage) return;
                timer = setTimeout(() => {
                    timer = 0;
                    injectAutofiller();
                }, 120);
            });
            syncSalvageObserver();
        }
        const salvageHookTimer = setInterval(() => {
            if (installSalvageCraftingHook()) {
                clearInterval(salvageHookTimer);
                if (cfg.enabled) injectAutofiller();
            }
        }, 400);
        if (cfg.enabled) injectAutofiller();
    }

    if (document.body) startObserver();
    else document.addEventListener('DOMContentLoaded', startObserver, { once: true });

    // Skróty działają wyłącznie przy otwartej i widocznej zakładce Salvage
    document.addEventListener('keydown', (e) => {
        if (!cfg.enabled || !cfg.hotkeysEnabled) return;
        if (e.repeat || isTypingInInput(e.target)) return;
        if (!['1', '2', '3'].includes(e.key)) return;
        if (!getSalvageInstance() || !isSalvageVisible()) return;

        e.preventDefault();
        if (e.key === '1') {
            autofillSalvage(cfg.key1AllBags ? null : 1);
        } else {
            autofillSalvage(parseInt(e.key, 10));
        }
    });
})();


// =============================================================================
// MODUŁ 5: Kalendarz i dobre uczynki (prototyp)
// =============================================================================
(function () {
    'use strict';

    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    const STORAGE_KEY = 'rp-calendar-good-deeds-v1';
    const SCAN_META_KEY = 'rp-calendar-scan-meta-v1';
    const ACTIVITY_CFG_KEY = 'rp-calendar-activity-cfg-v1';
    const DISCOVERED_ACTIVITIES_KEY = 'rp-calendar-discovered-v1';
    const DEFAULT_ACTIVITY_CFG = {
        trackCalendar: true,
        trackGoodDeed: true,
        trackElite3: true,
        hideDone: false,
        customActivities: []
    };
    const WORLD_SCAN_FRESH_MS = 30 * 60 * 1000;
    const DEED_CATEGORY_RE = /(good\s*deeds?|uczynk)/;
    const CALENDAR_ACTIVITY_RE = /(calendar|kalendarz)/;
    const ELITE3_ACTIVITY_RE = /(elit[aey]?\s*(iii|3))/;
    let activeScan = null;
    let activePane = null;
    let selectedWorld = '*';
    let backgroundRefreshId = '';
    let backgroundRefreshTimer = null;
    let lastRefreshRequestAt = 0;
    let autoScanTimer = null;
    let autoLoginMonitorTimer = null;
    let autoScanAttemptedKey = '';
    let observedLoginKey = '';
    let lastAutoLoginSignature = '';
    let lastAutoLoginTriggerAt = 0;
    let activityStateRefreshTimer = null;
    let pendingActivityRefresh = false;
    let activityRefreshRetryTimer = null;

    function getAccountId() {
        const accountId = W.Engine?.hero?.d?.account;
        return accountId === undefined || accountId === null ? '' : String(accountId);
    }

    function parseStoredObject(raw) {
        if (raw === null || raw === undefined || raw === '') return {};
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        return parsed;
    }

    function readLocalStorageObject(key) {
        try {
            if (!W.localStorage) return {};
            return parseStoredObject(W.localStorage.getItem(key));
        } catch (error) {
            return {};
        }
    }

    function writeLocalStorageObject(key, value) {
        try {
            if (W.localStorage) W.localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {}
    }

    function mergeAccountRecords(primaryRows, secondaryRows) {
        const merged = new Map();
        const addRow = (row) => {
            if (!row || row.id === undefined || row.id === null) return;
            const key = `${String(row.id)}::${String(row.world || '').toLowerCase()}`;
            const existing = merged.get(key);
            if (!existing || (Number(row.scannedAt) || 0) > (Number(existing.scannedAt) || 0)) {
                merged.set(key, row);
            }
        };
        if (Array.isArray(primaryRows)) primaryRows.forEach(addRow);
        if (Array.isArray(secondaryRows)) secondaryRows.forEach(addRow);
        return Array.from(merged.values());
    }

    function getStoredAccounts() {
        const gmRaw = typeof GM_getValue === 'function' ? GM_getValue(STORAGE_KEY, null) : null;
        const gmAccounts = parseStoredObject(gmRaw);
        const lsAccounts = readLocalStorageObject(STORAGE_KEY);
        const allAccountIds = new Set([...Object.keys(gmAccounts), ...Object.keys(lsAccounts)]);
        const result = {};
        allAccountIds.forEach(accountId => {
            result[accountId] = mergeAccountRecords(gmAccounts[accountId], lsAccounts[accountId]);
        });
        if (!gmRaw && Object.keys(lsAccounts).length > 0 && typeof GM_setValue === 'function') {
            try { GM_setValue(STORAGE_KEY, JSON.stringify(result)); } catch (_) {}
        }
        return result;
    }

    function saveStoredAccounts(accounts) {
        const serialized = JSON.stringify(accounts);
        if (typeof GM_setValue === 'function') {
            GM_setValue(STORAGE_KEY, serialized);
        }
        writeLocalStorageObject(STORAGE_KEY, accounts);
    }

    function getRecords() {
        const accountId = getAccountId();
        if (!accountId) return [];
        const accounts = getStoredAccounts();
        const rows = accounts[accountId];
        return Array.isArray(rows) ? rows : [];
    }

    function saveRecords(records) {
        const accountId = getAccountId();
        if (!accountId) throw new Error('Nie można ustalić konta gry.');
        const accounts = getStoredAccounts();
        accounts[accountId] = records;
        saveStoredAccounts(accounts);
    }

    function getScanMeta() {
        const gmRaw = typeof GM_getValue === 'function' ? GM_getValue(SCAN_META_KEY, null) : null;
        const gmMeta = parseStoredObject(gmRaw);
        const lsMeta = readLocalStorageObject(SCAN_META_KEY);
        const merged = Object.assign({}, lsMeta, gmMeta);
        Object.keys(lsMeta).forEach(key => {
            if ((Number(lsMeta[key]) || 0) > (Number(merged[key]) || 0)) merged[key] = lsMeta[key];
        });
        return merged;
    }

    function markWorldScanned(accountId, world) {
        if (!accountId || !world) return;
        const key = `${accountId}:${String(world).toLowerCase()}`;
        const meta = getScanMeta();
        meta[key] = Date.now();
        if (typeof GM_setValue === 'function') {
            GM_setValue(SCAN_META_KEY, JSON.stringify(meta));
        }
        writeLocalStorageObject(SCAN_META_KEY, meta);
    }

    function clearWorldScanMeta(accountId, world = '*') {
        if (!accountId) return;
        const meta = getScanMeta();
        if (world === '*') {
            const prefix = `${accountId}:`;
            Object.keys(meta).forEach(key => {
                if (key.startsWith(prefix)) delete meta[key];
            });
        } else {
            delete meta[`${accountId}:${String(world).toLowerCase()}`];
        }
        if (typeof GM_setValue === 'function') {
            GM_setValue(SCAN_META_KEY, JSON.stringify(meta));
        }
        writeLocalStorageObject(SCAN_META_KEY, meta);
    }

    function isWorldScanFresh(accountId, world) {
        if (!accountId || !world) return false;
        const key = `${accountId}:${String(world).toLowerCase()}`;
        const ts = Number(getScanMeta()[key]) || 0;
        if (!ts) return false;
        const now = Date.now();
        if (now - ts > WORLD_SCAN_FRESH_MS) return false;
        if (new Date(ts).toDateString() !== new Date(now).toDateString()) return false;
        const trackedDefs = getTrackedDefinitions();
        if (!trackedDefs.length) return true;
        const characters = getCharactersForWorld(W.Engine, world);
        const records = getRecords();
        const worldKey = String(world).toLowerCase();
        return characters.every(ch => {
            const rec = records.find(r => String(r.id) === String(ch.id) && String(r.world).toLowerCase() === worldKey);
            return trackedDefs.every(def => {
                if (!isActivityApplicable(def.key, ch?.lvl)) return true;
                if (!rec) return false;
                if (def.key === 'goodDeed') {
                    return typeof rec.goodDeedDone === 'number' && typeof rec.goodDeedTotal === 'number';
                }
                return getEffectiveActivityStatus(rec, def.key, now) !== null;
            });
        });
    }

    function stripActivityTags(value) {
        return String(value == null ? '' : value)
            .replace(/\[[^\]]*\]/g, ' ')
            .replace(/<[^>]*>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function normalizeText(value) {
        return stripActivityTags(value)
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }

    function readStatus(activities, requireAll = false) {
        if (!activities.length) return null;
        if (requireAll) {
            if (activities.every(activity => activity.isDone === true)) return true;
            if (activities.some(activity => activity.isDone === false)) return false;
            return null;
        }
        if (activities.some(activity => activity.isDone === true)) return true;
        if (activities.every(activity => activity.isDone === false)) return false;
        return null;
    }

    function getCalendarDayKey(ms = Date.now()) {
        const dt = new Date(ms);
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const d = String(dt.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function getMargonemDayKey(ms = Date.now()) {
        const shifted = new Date(ms - (5 * 60 + 25) * 60 * 1000);
        const y = shifted.getFullYear();
        const m = String(shifted.getMonth() + 1).padStart(2, '0');
        const d = String(shifted.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function loadActivityCfg() {
        const gmRaw = typeof GM_getValue === 'function' ? GM_getValue(ACTIVITY_CFG_KEY, null) : null;
        const gmObj = parseStoredObject(gmRaw);
        const lsObj = readLocalStorageObject(ACTIVITY_CFG_KEY);
        const src = Object.keys(gmObj).length ? gmObj : lsObj;
        return {
            trackCalendar: false,
            trackGoodDeed: false,
            trackElite3: src.trackElite3 !== undefined ? Boolean(src.trackElite3) : true,
            hideDone: Boolean(src.hideDone),
            showCharLevels: src.showCharLevels !== undefined ? Boolean(src.showCharLevels) : false,
            e2RelogEnabled: src.e2RelogEnabled !== undefined ? Boolean(src.e2RelogEnabled) : false,
            e2AutoByLocation: src.e2AutoByLocation !== undefined ? Boolean(src.e2AutoByLocation) : true,
            e2CountdownMode: src.e2CountdownMode === 'max' ? 'max' : 'min',
            e2PriorityOrder: ['resp,max,wait', 'resp,wait,max', 'max,resp,wait', 'max,wait,resp', 'wait,resp,max', 'wait,max,resp'].includes(String(src.e2PriorityOrder || ''))
                ? String(src.e2PriorityOrder)
                : 'resp,max,wait',
            e2KeepAfterMaxMin: Number.isFinite(Number(src.e2KeepAfterMaxMin)) ? Math.max(1, Math.min(120, Math.round(Number(src.e2KeepAfterMaxMin)))) : 30,
            e2PriorityAfterMaxMin: Number.isFinite(Number(src.e2PriorityAfterMaxMin)) ? Math.max(0, Math.min(120, Math.round(Number(src.e2PriorityAfterMaxMin)))) : 5,
            e2ColorWait: /^#[0-9a-f]{6}$/i.test(String(src.e2ColorWait || '')) ? String(src.e2ColorWait) : '#94a3b8',
            e2ColorResp: /^#[0-9a-f]{6}$/i.test(String(src.e2ColorResp || '')) ? String(src.e2ColorResp) : '#f59e0b',
            e2ColorMax: /^#[0-9a-f]{6}$/i.test(String(src.e2ColorMax || '')) ? String(src.e2ColorMax) : '#ef4444',
            e2GlowSize: Number.isFinite(Number(src.e2GlowSize)) ? Math.max(0, Math.min(3, Number(src.e2GlowSize))) : 1,
            e2GlowBlur: Number.isFinite(Number(src.e2GlowBlur)) ? Math.max(0, Math.min(12, Number(src.e2GlowBlur))) : 2,
            e2GlowStrength: Number.isFinite(Number(src.e2GlowStrength)) ? Math.max(1, Math.min(3, Math.round(Number(src.e2GlowStrength)))) : 2,
            manualE2ByChar: (src.manualE2ByChar && typeof src.manualE2ByChar === 'object' && !Array.isArray(src.manualE2ByChar))
                ? Object.fromEntries(
                    Object.entries(src.manualE2ByChar)
                        .filter(([k, v]) => k && Array.isArray(v))
                        .map(([k, v]) => [String(k), v.map(name => String(name || '').trim()).filter(Boolean)])
                        .filter(([, v]) => v.length > 0)
                )
                : {},
            customActivities: Array.isArray(src.customActivities)
                ? src.customActivities.filter(r => r && r.id && r.pattern).map(r => ({
                    id: String(r.id),
                    label: String(r.label || r.pattern),
                    pattern: String(r.pattern)
                }))
                : []
        };
    }

    function saveActivityCfg(nextCfg) {
        const serialized = JSON.stringify(nextCfg);
        if (typeof GM_setValue === 'function') {
            try { GM_setValue(ACTIVITY_CFG_KEY, serialized); } catch (_) {}
        }
        writeLocalStorageObject(ACTIVITY_CFG_KEY, nextCfg);
    }

    function getTrackedDefinitions(cfgObj = loadActivityCfg()) {
        const defs = [];
        if (cfgObj.trackElite3) defs.push({ key: 'elite3', label: 'Elita III', shortLabel: 'Elita III', minLevel: 40, isBuiltIn: true });
        (cfgObj.customActivities || []).forEach((rule) => {
            defs.push({
                key: rule.id,
                label: rule.label || rule.pattern,
                shortLabel: rule.label || rule.pattern,
                pattern: rule.pattern,
                minLevel: 0,
                isBuiltIn: false
            });
        });
        return defs;
    }

    function loadDiscoveredActivities() {
        try {
            const raw = W.localStorage ? W.localStorage.getItem(DISCOVERED_ACTIVITIES_KEY) : null;
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr : [];
        } catch (_) {
            return [];
        }
    }

    function saveDiscoveredActivities(activities, categoriesById) {
        if (!Array.isArray(activities) || !activities.length) return;
        const existing = loadDiscoveredActivities();
        const byKey = new Map();
        existing.forEach((item) => {
            if (item && item.name) byKey.set(`${item.name}::${item.category || ''}`, item);
        });
        activities.forEach((act) => {
            const name = stripActivityTags(act?.name);
            const category = categoriesById.get(String(act?.category)) || '';
            if (name) byKey.set(`${name}::${category}`, { name, category });
        });
        const merged = Array.from(byKey.values()).slice(0, 80);
        try {
            if (W.localStorage) W.localStorage.setItem(DISCOVERED_ACTIVITIES_KEY, JSON.stringify(merged));
        } catch (_) {}
    }

    function getEffectiveActivityStatus(record, field, now = Date.now()) {
        if (!record) return null;
        if (field !== 'calendar' && field !== 'goodDeed' && field !== 'elite3') {
            const entry = record.custom && record.custom[field];
            if (!entry) return null;
            const rawVal = entry.status ?? null;
            if (rawVal === true && record.scannedAt && getMargonemDayKey(record.scannedAt) !== getMargonemDayKey(now)) {
                return false;
            }
            return rawVal;
        }
        const rawValue = record[field] ?? null;
        if (rawValue === true && record.scannedAt) {
            if (field === 'calendar' && getCalendarDayKey(record.scannedAt) !== getCalendarDayKey(now)) {
                return false;
            }
            if (field === 'elite3' && getMargonemDayKey(record.scannedAt) !== getMargonemDayKey(now)) {
                return false;
            }
        }
        return rawValue;
    }

    function getActivityDisplayMeta(record, def) {
        if (!record) return null;
        if (def.key === 'goodDeed') {
            return {
                done: record.goodDeedDone,
                total: record.goodDeedTotal,
                doneToday: getDeedDoneToday(record),
                limitHit: isDeedLimitReached(record)
            };
        }
        if (!def.isBuiltIn && record.custom && record.custom[def.key]) {
            const entry = record.custom[def.key];
            if (typeof entry.done === 'number' && typeof entry.total === 'number' && entry.total > 1) {
                return { done: entry.done, total: entry.total, doneToday: 0, limitHit: false };
            }
        }
        return null;
    }

    function isActivityOrange(record, def) {
        if (!record) return false;
        if (def.key === 'goodDeed') return isDeedOrange(record);
        if (!def.isBuiltIn && record.custom && record.custom[def.key]) {
            const entry = record.custom[def.key];
            return entry.status === false && typeof entry.done === 'number' && typeof entry.total === 'number' && entry.done > 0 && entry.done < entry.total;
        }
        return false;
    }

    function isRecordAllDone(record, effectiveLevel, trackedDefs) {
        if (!trackedDefs.length) return false;
        if (!record) return false;
        return trackedDefs.every((def) => {
            if (!isActivityApplicable(def.key, effectiveLevel)) return true;
            if (def.key === 'goodDeed' && isDeedLimitReached(record)) return true;
            return getEffectiveActivityStatus(record, def.key) === true;
        });
    }

    function getDeedDoneToday(record) {
        if (!record || record.deedDayKey !== getMargonemDayKey()) return 0;
        if (typeof record.goodDeedDone !== 'number' || typeof record.deedDayStartDone !== 'number') return 0;
        return Math.min(3, Math.max(0, record.goodDeedDone - record.deedDayStartDone));
    }

    function isDeedLimitReached(record) {
        return Boolean(record && record.goodDeed === false && getDeedDoneToday(record) >= 3);
    }

    function isDeedOrange(record) {
        if (!record || record.goodDeed !== false) return false;
        if (isDeedLimitReached(record)) return false;
        return typeof record.goodDeedDone === 'number' &&
            typeof record.goodDeedTotal === 'number' &&
            record.goodDeedDone > 0 &&
            record.goodDeedDone < record.goodDeedTotal;
    }

    function summarizeMatchedActivity(activity, categoriesById) {
        return {
            id: activity.id,
            name: stripActivityTags(activity.name),
            categoryId: activity.category,
            categoryName: categoriesById.get(String(activity.category)) || '',
            isDone: activity.isDone,
            isAvailable: activity.isAvailable
        };
    }

    function extractStatuses(data) {
        const cfgObj = loadActivityCfg();
        const activities = Array.isArray(data.activities) ? data.activities : [];
        const categories = Array.isArray(data.categories) ? data.categories : [];
        const categoriesById = new Map(categories.map(category => [
            String(category.id),
            stripActivityTags(category.name)
        ]));
        const calendarActivities = cfgObj.trackCalendar
            ? activities.filter(activity => CALENDAR_ACTIVITY_RE.test(normalizeText(activity.name)))
            : [];
        const deedCategories = cfgObj.trackGoodDeed
            ? categories.filter(category => DEED_CATEGORY_RE.test(normalizeText(category.name)))
            : [];
        const deedCategoryIds = deedCategories.map(category => String(category.id));
        const deedActivities = cfgObj.trackGoodDeed
            ? activities.filter(activity => deedCategoryIds.includes(String(activity.category)))
            : [];
        const elite3Activities = cfgObj.trackElite3
            ? activities.filter(activity => ELITE3_ACTIVITY_RE.test(normalizeText(activity.name)))
            : [];

        const goodDeedDone = (cfgObj.trackGoodDeed && deedActivities.length)
            ? deedActivities.filter(activity => activity.isDone === true).length
            : null;
        const goodDeedTotal = (cfgObj.trackGoodDeed && deedActivities.length) ? deedActivities.length : null;

        saveDiscoveredActivities(activities, categoriesById);

        const custom = {};
        (cfgObj.customActivities || []).forEach((rule) => {
            const keywords = String(rule.pattern || '')
                .split(/[|,]/)
                .map(s => normalizeText(s))
                .filter(Boolean);
            if (!keywords.length) return;
            const matched = activities.filter((act) => {
                const actName = normalizeText(act?.name);
                const catName = normalizeText(categoriesById.get(String(act?.category)) || '');
                return keywords.some(kw => actName.includes(kw) || catName.includes(kw));
            });
            custom[rule.id] = {
                status: readStatus(matched, true),
                done: matched.length ? matched.filter(a => a.isDone === true).length : null,
                total: matched.length ? matched.length : null
            };
        });

        const statuses = {
            calendar: cfgObj.trackCalendar ? readStatus(calendarActivities, false) : null,
            goodDeed: cfgObj.trackGoodDeed ? readStatus(deedActivities, true) : null,
            goodDeedDone,
            goodDeedTotal,
            elite3: cfgObj.trackElite3 ? readStatus(elite3Activities, false) : null,
            custom
        };

        const hasMissingTracked =
            (cfgObj.trackCalendar && statuses.calendar === null) ||
            (cfgObj.trackGoodDeed && statuses.goodDeed === null) ||
            (cfgObj.trackElite3 && statuses.elite3 === null);

        return {
            ...statuses,
            details: {
                totalActivities: activities.length,
                totalCategories: categories.length,
                deedCategories: deedCategories.map(category => ({
                    id: category.id,
                    name: stripActivityTags(category.name)
                })),
                calendarMatches: calendarActivities.map(activity => summarizeMatchedActivity(activity, categoriesById)),
                goodDeedMatches: deedActivities.map(activity => summarizeMatchedActivity(activity, categoriesById)),
                elite3Matches: elite3Activities.map(activity => summarizeMatchedActivity(activity, categoriesById)),
                unmatchedSample: hasMissingTracked
                    ? activities.map(activity => ({
                        id: activity.id,
                        name: stripActivityTags(activity.name),
                        category: categoriesById.get(String(activity.category)) || activity.category,
                        isDone: activity.isDone,
                        isAvailable: activity.isAvailable
                    }))
                    : null
            }
        };
    }

    function formatTimestamp(ms = Date.now()) {
        const d = new Date(ms);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        const mmm = String(d.getMilliseconds()).padStart(3, '0');
        return `${hh}:${mm}:${ss}.${mmm}`;
    }

    const ACTIVITY_MIN_LEVEL = {
        calendar: 25,
        goodDeed: 25,
        elite3: 40
    };

    function isActivityApplicable(field, level) {
        const minLevel = ACTIVITY_MIN_LEVEL[field];
        if (!minLevel) return true;
        const lvl = Number(level);
        if (!Number.isFinite(lvl) || lvl <= 0) return true;
        return lvl >= minLevel;
    }

    function isFieldPending(record, field, level) {
        if (!isActivityApplicable(field, level)) return false;
        if (field === 'goodDeed' && isDeedLimitReached(record)) return false;
        return getEffectiveActivityStatus(record, field) !== true;
    }

    function hasAnyMissingRead(record, level) {
        return getTrackedDefinitions().some(def =>
            isActivityApplicable(def.key, level) && (!record || getEffectiveActivityStatus(record, def.key) === null)
        );
    }

    function hasAnyTodo(record, level) {
        return getTrackedDefinitions().some(def =>
            isFieldPending(record, def.key, level)
        );
    }

    function getCurrentHeroLevel(record = null) {
        const heroLvl = Number(W.Engine?.hero?.d?.lvl);
        if (Number.isFinite(heroLvl) && heroLvl > 0) return heroLvl;
        const charId = W.Engine?.hero?.d?.id;
        const charLvl = Number(W.Engine?.characterList?.getCharacter?.(charId)?.lvl);
        if (Number.isFinite(charLvl) && charLvl > 0) return charLvl;
        return Number(record?.level) || null;
    }

    let lastTriggerEvent = { type: '', at: 0, timestamp: '' };
    let pendingFollowupVerify = null;

    function queueFollowupVerify(field, retries = 2, initialDeedDone = null) {
        if (!pendingFollowupVerify) {
            pendingFollowupVerify = {
                fields: new Set([field]),
                retries,
                initialDeedDone
            };
            return;
        }
        pendingFollowupVerify.fields.add(field);
        pendingFollowupVerify.retries = Math.max(pendingFollowupVerify.retries, retries);
        if (field === 'goodDeed' && typeof initialDeedDone === 'number' && pendingFollowupVerify.initialDeedDone == null) {
            pendingFollowupVerify.initialDeedDone = initialDeedDone;
        }
    }

    function getCurrentHeroRecord() {
        const heroId = W.Engine?.hero?.d?.id;
        if (!heroId) return null;
        const world = currentWorld();
        return getRecords().find(record =>
            String(record.id) === String(heroId) &&
            (!world || String(record.world).toLowerCase() === world.toLowerCase())
        ) || null;
    }

    function isQuestFinishPayload(v) {
        if (!v || typeof v !== 'object') return false;
        if (v.quests?.remove || /finish|remove/i.test(String(v.quests?.action || v.action || ''))) return true;
        const finishedSource = v.finished?.list ?? v.finishedQuests;
        if (Array.isArray(finishedSource) && finishedSource.length > 0) return true;
        if (finishedSource && typeof finishedSource === 'object' && Object.keys(finishedSource).length > 0) return true;

        const listSource = v.quests?.list ?? v.list ?? v.activeQuests;
        const list = Array.isArray(listSource)
            ? listSource
            : (listSource && typeof listSource === 'object' ? Object.values(listSource) : []);
        return list.some(q => q && /finish|remove/i.test(String(q.action || '')));
    }

    function recordActivityTrigger(type, message) {
        const now = Date.now();
        const timestamp = formatTimestamp(now);
        lastTriggerEvent = { type, at: now, timestamp };
    }

    function formatConsoleBadge(value) {
        return value === true ? 'TAK' : value === false ? 'NIE' : '?';
    }

    function saveActivityData(data, source = 'unknown') {
        const engine = W.Engine;
        const targetId = data && data.targetId;
        if (targetId === undefined || targetId === null) return false;

        const charData = engine?.characterList?.getCharacter?.(targetId);
        if (!charData) return false;

        const now = Date.now();
        const timestamp = formatTimestamp(now);
        const { calendar, goodDeed, goodDeedDone, goodDeedTotal, elite3, custom, details } = extractStatuses(data);
        const records = getRecords();
        const id = String(targetId);
        const existingIndex = records.findIndex(record =>
            String(record.id) === id && String(record.world).toLowerCase() === String(charData.world).toLowerCase()
        );
        const existingRecord = existingIndex >= 0 ? records[existingIndex] : null;
        const dayKey = getMargonemDayKey(now);
        let deedDayStartDone = null;
        if (typeof goodDeedDone === 'number') {
            if (existingRecord && existingRecord.deedDayKey === dayKey && typeof existingRecord.deedDayStartDone === 'number') {
                deedDayStartDone = Math.min(existingRecord.deedDayStartDone, goodDeedDone);
            } else {
                deedDayStartDone = goodDeedDone;
            }
        }
        const effectiveCalendar = (existingRecord && getEffectiveActivityStatus(existingRecord, 'calendar', now) === true)
            ? true
            : calendar;
        const record = {
            id,
            name: String(charData.nick || `Postać ${id}`),
            level: Number(charData.lvl) || null,
            world: String(charData.world || ''),
            calendar: effectiveCalendar,
            goodDeed,
            goodDeedDone,
            goodDeedTotal,
            deedDayKey: dayKey,
            deedDayStartDone,
            elite3,
            custom,
            scannedAt: now
        };

        if (existingIndex < 0) records.push(record);
        else records[existingIndex] = record;

        if (typeof goodDeedTotal === 'number' && goodDeedTotal > 0) {
            const worldKey = String(record.world || '').toLowerCase();
            records.forEach(other => {
                if (!other) return;
                if (String(other.id) === id && String(other.world || '').toLowerCase() === worldKey) return;
                if (typeof other.goodDeedTotal === 'number' && other.goodDeedTotal < goodDeedTotal) {
                    other.goodDeedTotal = goodDeedTotal;
                    if (typeof other.goodDeedDone === 'number') {
                        other.goodDeed = other.goodDeedDone >= goodDeedTotal;
                    } else if (other.goodDeed === true) {
                        other.goodDeed = false;
                    }
                }
            });
        }

        saveRecords(records);
        refreshRelogAvatarDecorations();

        const statusChanged = !existingRecord ||
            existingRecord.calendar !== record.calendar ||
            existingRecord.goodDeed !== record.goodDeed ||
            existingRecord.goodDeedDone !== record.goodDeedDone ||
            existingRecord.goodDeedTotal !== record.goodDeedTotal ||
            existingRecord.elite3 !== record.elite3 ||
            JSON.stringify(existingRecord.custom || {}) !== JSON.stringify(record.custom || {});

        const hasUnknown = hasAnyMissingRead(record, record.level);
        if ((source !== 'skan-świata' && (source !== 'auto-odświeżenie' || statusChanged)) || hasUnknown) {
            const elapsedMs = lastTriggerEvent.at && (now - lastTriggerEvent.at) <= 120000
                ? now - lastTriggerEvent.at
                : null;
            const timingText = elapsedMs !== null
                ? ` | od ${lastTriggerEvent.type} (${lastTriggerEvent.timestamp}): ${elapsedMs} ms (${(elapsedMs / 1000).toFixed(2)} s)`
                : '';

            const doneToday = getDeedDoneToday(record);
            const fmtField = (field, val) => {
                if (!isActivityApplicable(field, record.level)) return `— (<${ACTIVITY_MIN_LEVEL[field]} lvl)`;
                if (field === 'goodDeed' && typeof goodDeedDone === 'number' && typeof goodDeedTotal === 'number') {
                    const base = `${formatConsoleBadge(val)} [${goodDeedDone}/${goodDeedTotal}]`;
                    return doneToday > 0 ? `${base} (dziś ${doneToday}/3)` : base;
                }
                if (field !== 'calendar' && field !== 'goodDeed' && field !== 'elite3') {
                    const entry = record.custom && record.custom[field];
                    if (entry && typeof entry.done === 'number' && typeof entry.total === 'number') {
                        return `${formatConsoleBadge(val)} [${entry.done}/${entry.total}]`;
                    }
                }
                return formatConsoleBadge(val);
            };

            const cfgObj = loadActivityCfg();
            const trackedDefs = getTrackedDefinitions(cfgObj);
            const summaryText = trackedDefs.length
                ? trackedDefs.map(def => `${def.shortLabel || def.label}: ${fmtField(def.key, getEffectiveActivityStatus(record, def.key, now))}`).join(', ')
                : 'brak śledzonych';

            const matchedObj = {};
            if (cfgObj.trackCalendar) matchedObj.calendar = details.calendarMatches.map(m => `${m.name}=${m.isDone}`);
            if (cfgObj.trackGoodDeed) matchedObj.goodDeed = details.goodDeedMatches.map(m => `${m.name}=${m.isDone}`);
            if (cfgObj.trackElite3) matchedObj.elite3 = details.elite3Matches.map(m => `${m.name}=${m.isDone}`);

            console.info(
                `[RopuchAddons][Aktywności][${timestamp}][${source}] ${record.name} (${record.world}, id=${record.id}) => ` +
                `${summaryText}${timingText}`,
                hasUnknown ? details : {
                    timing: {
                        timestamp,
                        lastTriggerType: lastTriggerEvent.type || null,
                        lastTriggerTimestamp: lastTriggerEvent.timestamp || null,
                        elapsedSinceTriggerMs: elapsedMs
                    },
                    matched: matchedObj
                }
            );
        }

        return true;
    }

    function currentWorld() {
        try {
            return String(W.Engine.worldConfig.getWorldName() || '');
        } catch (error) {
            console.error('[RopuchAddons] Nie udało się ustalić świata:', error);
            return '';
        }
    }

    function getCharactersForWorld(engine, world) {
        const characterList = engine?.characterList;
        const byWorld = characterList?.getCharactersByWorld?.(world);
        if (Array.isArray(byWorld) && byWorld.length) return byWorld;

        const allCharacters = characterList?.getList?.();
        if (!Array.isArray(allCharacters)) return [];
        const worldKey = normalizeText(world).trim();
        return allCharacters.filter(character =>
            normalizeText(character?.world).trim() === worldKey
        );
    }

    const PENDING_VERIFY_KEY = 'margo_rp_pending_activity_verify_v1';

    const PENDING_VERIFY_TTL_MS = 180000;
    const PENDING_SETTLE_MS = 5500;

    function loadPendingVerifyQueueRaw() {
        try {
            const raw = localStorage.getItem(PENDING_VERIFY_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            const list = Array.isArray(parsed) ? parsed : (parsed && parsed.id ? [parsed] : []);
            const now = Date.now();
            return list.filter(item =>
                item && item.id && item.world && (now - Number(item.ts || 0) <= PENDING_VERIFY_TTL_MS)
            );
        } catch (_) {
            return [];
        }
    }

    function savePendingVerifyQueueRaw(queue) {
        try {
            if (!queue || !queue.length) {
                localStorage.removeItem(PENDING_VERIFY_KEY);
            } else {
                localStorage.setItem(PENDING_VERIFY_KEY, JSON.stringify(queue));
            }
        } catch (_) {}
    }

    function setPendingVerifyTarget(characterId, world, field) {
        if (!characterId || !world) return;
        const idStr = String(characterId);
        const worldStr = String(world);
        const now = Date.now();
        const queue = loadPendingVerifyQueueRaw();
        let entry = queue.find(item =>
            String(item.id) === idStr && String(item.world).toLowerCase() === worldStr.toLowerCase()
        );
        if (!entry) {
            entry = {
                id: idStr,
                world: worldStr,
                ts: now,
                nextCheckAt: now + 350,
                retriesLeft: 3,
                fields: []
            };
            queue.push(entry);
        } else {
            entry.ts = now;
            entry.nextCheckAt = now + 350;
            entry.retriesLeft = Math.max(Number(entry.retriesLeft || 0), 3);
        }
        if (field && (!Array.isArray(entry.fields) || !entry.fields.includes(field))) {
            entry.fields = Array.isArray(entry.fields) ? entry.fields : [];
            entry.fields.push(field);
        }
        savePendingVerifyQueueRaw(queue);
    }

    function getPendingVerifyQueue(world) {
        const queue = loadPendingVerifyQueueRaw();
        savePendingVerifyQueueRaw(queue);
        if (!world) return queue;
        const wLow = String(world).toLowerCase();
        return queue.filter(item => String(item.world || '').toLowerCase() === wLow);
    }

    function getPendingVerifyEntry(characterId, world) {
        if (!characterId) return null;
        const idStr = String(characterId);
        const wLow = world ? String(world).toLowerCase() : '';
        return loadPendingVerifyQueueRaw().find(item =>
            String(item.id) === idStr && (!wLow || String(item.world || '').toLowerCase() === wLow)
        ) || null;
    }

    function updatePendingVerifyEntry(characterId, world, updater) {
        if (!characterId) return;
        const idStr = String(characterId);
        const wLow = world ? String(world).toLowerCase() : '';
        const queue = loadPendingVerifyQueueRaw();
        const idx = queue.findIndex(item =>
            String(item.id) === idStr && (!wLow || String(item.world || '').toLowerCase() === wLow)
        );
        if (idx === -1) return;
        const next = updater(queue[idx]);
        if (!next) queue.splice(idx, 1);
        else queue[idx] = next;
        savePendingVerifyQueueRaw(queue);
    }

    function clearPendingVerifyTarget(characterId, world) {
        if (!characterId) {
            savePendingVerifyQueueRaw([]);
            return;
        }
        const idStr = String(characterId);
        const wLow = world ? String(world).toLowerCase() : '';
        const queue = loadPendingVerifyQueueRaw().filter(item =>
            !(String(item.id) === idStr && (!wLow || String(item.world || '').toLowerCase() === wLow))
        );
        savePendingVerifyQueueRaw(queue);
    }

    function refreshCharacterById(targetCharId) {
        if (activeScan || backgroundRefreshId || W.Engine?.logOff) return false;
        const engine = W.Engine;
        const characterId = targetCharId || engine?.hero?.d?.id;
        const character = engine?.characterList?.getCharacter?.(characterId);
        if (!characterId || !character || typeof W._g !== 'function') return false;
        const remainingThrottle = 1200 - (Date.now() - lastRefreshRequestAt);
        if (remainingThrottle > 0) {
            scheduleCurrentCharacterRefresh(remainingThrottle);
            return false;
        }

        backgroundRefreshId = String(characterId);
        lastRefreshRequestAt = Date.now();
        lastScanStatus = `Odświeżam status postaci ${character.nick}...`;
        backgroundRefreshTimer = setTimeout(() => {
            if (backgroundRefreshId !== String(characterId)) return;
            backgroundRefreshId = '';
            backgroundRefreshTimer = null;
            lastScanStatus = `Automatyczne odświeżenie ${character.nick} nie odpowiedziało.`;
            updatePane();
            flushPendingActivityRefresh();
        }, 8000);

        try {
            W._g(`activities&action=show&targetId=${encodeURIComponent(characterId)}`);
        } catch (error) {
            clearTimeout(backgroundRefreshTimer);
            backgroundRefreshId = '';
            backgroundRefreshTimer = null;
            lastScanStatus = `Nie udało się odświeżyć ${character.nick}: ${error.message || error}`;
            console.error('[RopuchAddons] Automatyczne odświeżanie aktywności nie powiodło się:', error);
            flushPendingActivityRefresh();
        }
        updatePane();
        return true;
    }

    function refreshCurrentCharacter() {
        return refreshCharacterById(W.Engine?.hero?.d?.id);
    }

    function scheduleCurrentCharacterRefresh(delay = 300) {
        pendingActivityRefresh = true;
        if (activityRefreshRetryTimer) clearTimeout(activityRefreshRetryTimer);
        activityRefreshRetryTimer = setTimeout(() => {
            activityRefreshRetryTimer = null;
            flushPendingActivityRefresh();
        }, delay);
    }

    function flushPendingActivityRefresh() {
        if (activeScan || backgroundRefreshId || W.Engine?.logOff) return;
        const now = Date.now();
        const remainingThrottle = 1200 - (now - lastRefreshRequestAt);
        const world = currentWorld();
        const queue = world ? getPendingVerifyQueue(world) : [];
        const curId = String(W.Engine?.hero?.d?.id || '');

        let nextDelay = null;
        let targetIdToRefresh = null;

        if (pendingActivityRefresh && curId) {
            targetIdToRefresh = curId;
        } else if (queue.length) {
            const dueItem = queue.find(item => Number(item.nextCheckAt || 0) <= now);
            if (dueItem) {
                targetIdToRefresh = String(dueItem.id);
            } else {
                const earliest = Math.min(...queue.map(item => Math.max(200, Number(item.nextCheckAt || 0) - now)));
                nextDelay = earliest;
            }
        }

        if (!targetIdToRefresh) {
            if (nextDelay !== null && !activityRefreshRetryTimer) {
                activityRefreshRetryTimer = setTimeout(() => {
                    activityRefreshRetryTimer = null;
                    flushPendingActivityRefresh();
                }, nextDelay);
            }
            return;
        }

        if (remainingThrottle > 0) {
            if (!activityRefreshRetryTimer) {
                activityRefreshRetryTimer = setTimeout(() => {
                    activityRefreshRetryTimer = null;
                    flushPendingActivityRefresh();
                }, remainingThrottle);
            }
            return;
        }

        if (targetIdToRefresh === curId) {
            pendingActivityRefresh = false;
        }
        refreshCharacterById(targetIdToRefresh);
    }

    function updatePane() {
        if (activePane && activePane.isConnected) renderPane(activePane);
    }

    function scanNextCharacter() {
        if (!activeScan) return;
        if (W.Engine?.logOff) {
            clearTimeout(activeScan.timer);
            activeScan = null;
            return;
        }
        if (activeScan.index >= activeScan.targets.length) {
            const result = activeScan;
            activeScan = null;
            const action = result.automatic ? 'Automatycznie odczytano' : 'Odczytano';
            lastScanStatus = `${action} ${result.read} z ${result.targets.length} postaci; błędy: ${result.failed}.`;
            if (result.failed === 0 && result.read === result.targets.length) {
                lastScanStatus += ` Pełny skan świata ${result.world} zakończony.`;
                markWorldScannedThisSession(getAccountId(), result.world);
                markWorldScanned(getAccountId(), result.world);
            } else {
                lastScanStatus += ' Niepełny odczyt — przy następnym logowaniu skan spróbuje ponownie.';
            }
            console.info(`[RopuchAddons][Aktywności][${formatTimestamp()}] ${lastScanStatus}`);
            updatePane();
            flushPendingActivityRefresh();
            return;
        }

        const character = activeScan.targets[activeScan.index];
        activeScan.expectedId = String(character.id);
        activeScan.timer = setTimeout(() => {
            if (!activeScan || activeScan.expectedId !== String(character.id)) return;
            activeScan.failed += 1;
            activeScan.index += 1;
            activeScan.expectedId = '';
            activeScan.status = `Odczytywanie ${activeScan.index}/${activeScan.targets.length}: pominięto ${character.nick} (brak odpowiedzi).`;
            updatePane();
            scanNextCharacter();
        }, 8000);

        try {
            lastRefreshRequestAt = Date.now();
            W._g(`activities&action=show&targetId=${encodeURIComponent(character.id)}`);
        } catch (error) {
            clearTimeout(activeScan.timer);
            activeScan.failed += 1;
            activeScan.index += 1;
            activeScan.expectedId = '';
            activeScan.status = `Nie udało się odczytać ${character.nick}: ${error.message || error}`;
            console.error('[RopuchAddons] Błąd odczytu aktywności:', error);
            updatePane();
            scanNextCharacter();
        }
    }

    function startWorldScan(automatic = false) {
        if (activeScan) return;
        const engine = W.Engine;
        const world = currentWorld();
        const accountId = getAccountId();
        if (!accountId) {
            lastScanStatus = 'Nie udało się ustalić konta gry.';
            updatePane();
            return;
        }
        if (!world || !engine?.characterList) {
            lastScanStatus = 'Lista postaci lub świat nie są jeszcze dostępne.';
            updatePane();
            return;
        }

        const targets = getCharactersForWorld(engine, world)
            .slice()
            .sort((a, b) => String(a.nick).localeCompare(String(b.nick), 'pl'));
        if (!targets.length) {
            lastScanStatus = `Nie znaleziono postaci na świecie ${world}.`;
            updatePane();
            return;
        }

        activeScan = {
            targets,
            world,
            automatic,
            index: 0,
            read: 0,
            failed: 0,
            expectedId: '',
            timer: null,
            status: `Rozpoczynam odczyt świata ${world} (${targets.length} postaci)...`
        };
        updatePane();
        scanNextCharacter();
    }

    const SESSION_SCANNED_WORLDS_KEY = 'margo_rp_session_scanned_worlds_v1';

    function getSessionScannedWorlds() {
        try {
            const raw = sessionStorage.getItem(SESSION_SCANNED_WORLDS_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return new Set(Array.isArray(parsed) ? parsed : []);
        } catch (_) {
            return new Set();
        }
    }

    function hasScannedWorldThisSession(accountId, world) {
        if (!accountId || !world) return false;
        return getSessionScannedWorlds().has(`${accountId}:${String(world).toLowerCase()}`);
    }

    function markWorldScannedThisSession(accountId, world) {
        if (!accountId || !world) return;
        try {
            const set = getSessionScannedWorlds();
            set.add(`${accountId}:${String(world).toLowerCase()}`);
            sessionStorage.setItem(SESSION_SCANNED_WORLDS_KEY, JSON.stringify(Array.from(set)));
        } catch (_) {}
    }

    function scheduleFirstWorldScan() {
        if (autoScanTimer) return;
        autoScanTimer = setTimeout(() => {
            autoScanTimer = null;
            if (activeScan || backgroundRefreshId) {
                scheduleFirstWorldScan();
                return;
            }

            const engine = W.Engine;
            const world = currentWorld();
            const accountId = getAccountId();
            const characterId = engine?.hero?.d?.id;
            const characters = world ? getCharactersForWorld(engine, world) : [];
            if (!accountId || !world || !characters.length) {
                scheduleFirstWorldScan();
                return;
            }

            if (typeof W._g !== 'function') {
                scheduleFirstWorldScan();
                return;
            }

            const worldKey = world.toLowerCase();
            const sessionWorldKey = `${accountId}:${worldKey}`;
            const attemptKey = `${sessionWorldKey}:${characterId || 'world'}`;
            if (autoScanAttemptedKey === attemptKey) return;
            autoScanAttemptedKey = attemptKey;

            if (hasScannedWorldThisSession(accountId, world) || isWorldScanFresh(accountId, world)) {
                markWorldScannedThisSession(accountId, world);
                const currentRecord = getCurrentHeroRecord();
                const level = getCurrentHeroLevel(currentRecord);
                const pendingQueue = getPendingVerifyQueue(world);
                if (hasAnyTodo(currentRecord, level)) {
                    pendingActivityRefresh = true;
                }
                if (pendingQueue.length || pendingActivityRefresh) {
                    setTimeout(() => flushPendingActivityRefresh(), 300);
                }
                return;
            }

            markWorldScannedThisSession(accountId, world);
            lastScanStatus = `Logowanie na świecie ${world}: rozpoczynam automatyczny skan postaci.`;
            updatePane();
            startWorldScan(true);
        }, 1000);
    }

    function scheduleActivityStateRefresh() {
        if (activityStateRefreshTimer) return;
        activityStateRefreshTimer = setInterval(() => {
            if (document.hidden || activeScan || backgroundRefreshId) return;
            const currentRecord = getCurrentHeroRecord();
            const level = getCurrentHeroLevel(currentRecord);
            if (hasAnyMissingRead(currentRecord, level)) {
                refreshCurrentCharacter();
            }
        }, 60000);
    }

    function triggerAutoLoginCheck(force = false) {
        const now = Date.now();
        const accountId = getAccountId();
        const world = currentWorld();
        const characterId = W.Engine?.hero?.d?.id || 'world';
        const signature = `${accountId}:${world.toLowerCase()}:${characterId}`;
        if (!force && signature === lastAutoLoginSignature) return;

        lastAutoLoginSignature = signature;
        lastAutoLoginTriggerAt = now;
        if (activeScan && normalizeText(activeScan.world).trim() === normalizeText(world).trim()) return;

        autoScanAttemptedKey = '';
        scheduleFirstWorldScan();
    }

    function monitorLoggedInCharacter() {
        if (autoLoginMonitorTimer) return;
        autoLoginMonitorTimer = setTimeout(() => {
            autoLoginMonitorTimer = null;
            const engine = W.Engine;
            const characterId = engine?.hero?.d?.id;
            if (!characterId) {
                observedLoginKey = '';
            } else {
                const accountId = getAccountId();
                const world = currentWorld();
                const character = engine?.characterList?.getCharacter?.(characterId);
                if (accountId && world && character) {
                    const loginKey = `${accountId}:${world.toLowerCase()}:${characterId}`;
                    if (loginKey !== observedLoginKey) {
                        observedLoginKey = loginKey;
                        triggerAutoLoginCheck();
                    }
                }
            }
            monitorLoggedInCharacter();
        }, 1000);
    }

    let lastObservedSignature = '';

    function installActivityHook() {
        const dispatcher = W.Engine?.communication?.dispatcher;
        if (!dispatcher || typeof dispatcher.on_activities !== 'function') return false;

        if (!dispatcher.on_activities.__rpCalendarTracker) {
            const original = dispatcher.on_activities;
            const wrapped = function (payload) {
                if (payload && payload.observed) {
                    const heroId = W.Engine?.hero?.d?.id;
                    const heroObserved = heroId != null ? payload.observed?.activities?.[String(heroId)] : null;
                    const obsSig = heroObserved ? JSON.stringify(heroObserved) : '';
                    if (obsSig && ((lastObservedSignature && obsSig !== lastObservedSignature) || pendingFollowupVerify)) {
                        recordActivityTrigger('observed', 'Wykryto zmianę w obserwowanych aktywnościach (observed) — planuję ciche odświeżenie.');
                        scheduleCurrentCharacterRefresh(350);
                    }
                    if (obsSig) lastObservedSignature = obsSig;
                }

                const data = payload && payload.show;
                if (!data) return original.call(this, payload);

                const targetId = data.targetId === undefined || data.targetId === null ? '' : String(data.targetId);
                const isExpectedResponse = activeScan &&
                    activeScan.expectedId &&
                    targetId === activeScan.expectedId;
                const isBackgroundRefresh = backgroundRefreshId &&
                    targetId === backgroundRefreshId;
                const isScanTargetResponse = activeScan &&
                    activeScan.targets.some(character => String(character.id) === targetId);
                const isSilentBackground = Boolean(
                    isExpectedResponse || isBackgroundRefresh || isScanTargetResponse
                );
                let previousRecord = null;
                let statusesMatch = false;
                if (isBackgroundRefresh) {
                    try {
                        const character = W.Engine?.characterList?.getCharacter?.(data.targetId);
                        previousRecord = getRecords().find(record =>
                            String(record.id) === targetId &&
                            String(record.world).toLowerCase() === String(character?.world || '').toLowerCase()
                        ) || null;
                        const incomingStatuses = extractStatuses(data);
                        statusesMatch = Boolean(previousRecord) &&
                            (incomingStatuses.calendar !== null || incomingStatuses.goodDeed !== null || incomingStatuses.elite3 !== null) &&
                            previousRecord.calendar === incomingStatuses.calendar &&
                            previousRecord.goodDeed === incomingStatuses.goodDeed &&
                            previousRecord.elite3 === incomingStatuses.elite3;
                    } catch (error) {
                        console.error('[RopuchAddons] Nie udało się porównać zapisanych statusów:', error);
                    }
                }
                let saved = false;
                const sourceLabel = isExpectedResponse
                    ? 'skan-świata'
                    : isBackgroundRefresh
                        ? 'auto-odświeżenie'
                        : 'panel-gry';

                try {
                    saved = saveActivityData(data, sourceLabel);
                    if (isExpectedResponse) {
                        if (saved) activeScan.read += 1;
                        else activeScan.failed += 1;
                    }
                } catch (error) {
                    console.error('[RopuchAddons] Nie udało się zapisać statusów:', error);
                    if (isExpectedResponse) activeScan.failed += 1;
                }

                const forwardPayload = isSilentBackground
                    ? (() => {
                        const passthrough = Object.assign({}, payload);
                        delete passthrough.show;
                        return passthrough;
                    })()
                    : payload;

                if (isBackgroundRefresh && !isExpectedResponse) {
                    clearTimeout(backgroundRefreshTimer);
                    backgroundRefreshId = '';
                    backgroundRefreshTimer = null;
                    const character = W.Engine?.characterList?.getCharacter?.(data.targetId);
                    lastScanStatus = saved
                        ? previousRecord
                            ? statusesMatch
                                ? `Statusy postaci ${character?.nick || data.targetId} są zgodne z zapisanymi.`
                                : `Statusy postaci ${character?.nick || data.targetId} różniły się — zapisano aktualne.`
                            : `Sprawdzono i zapisano statusy postaci ${character?.nick || data.targetId}.`
                        : `Nie udało się zapisać statusu postaci ${data.targetId}.`;
                    const result = original.call(this, forwardPayload);
                    const charWorld = character?.world || currentWorld();
                    const queuedEntry = getPendingVerifyEntry(targetId, charWorld);
                    if (queuedEntry && saved) {
                        const savedRec = getRecords().find(r =>
                            String(r.id) === targetId &&
                            String(r.world).toLowerCase() === String(charWorld).toLowerCase()
                        ) || null;
                        const recLvl = Number(character?.lvl) || Number(savedRec?.level) || null;
                        const fields = Array.isArray(queuedEntry.fields) && queuedEntry.fields.length
                            ? queuedEntry.fields
                            : ['elite3'];
                        const stillPending = fields.some(f => isFieldPending(savedRec, f, recLvl));
                        const elapsed = Date.now() - Number(queuedEntry.ts || 0);
                        const retriesLeft = Number(queuedEntry.retriesLeft ?? 0);

                        if (!stillPending || (elapsed >= PENDING_SETTLE_MS + 1500 && retriesLeft <= 0)) {
                            clearPendingVerifyTarget(targetId, charWorld);
                        } else if (retriesLeft > 0) {
                            const nextAt = elapsed < PENDING_SETTLE_MS
                                ? Number(queuedEntry.ts) + PENDING_SETTLE_MS
                                : Date.now() + 2000;
                            updatePendingVerifyEntry(targetId, charWorld, (entry) => Object.assign({}, entry, {
                                nextCheckAt: nextAt,
                                retriesLeft: retriesLeft - 1
                            }));
                        } else {
                            clearPendingVerifyTarget(targetId, charWorld);
                        }
                    } else if (queuedEntry) {
                        clearPendingVerifyTarget(targetId, charWorld);
                    }
                    if (pendingFollowupVerify && saved) {
                        const updatedRecord = getCurrentHeroRecord();
                        const level = getCurrentHeroLevel(updatedRecord);
                        for (const field of Array.from(pendingFollowupVerify.fields)) {
                            const deedProgressed = field === 'goodDeed' &&
                                updatedRecord &&
                                typeof pendingFollowupVerify.initialDeedDone === 'number' &&
                                typeof updatedRecord.goodDeedDone === 'number' &&
                                updatedRecord.goodDeedDone > pendingFollowupVerify.initialDeedDone;
                            if (!isFieldPending(updatedRecord, field, level) || deedProgressed) {
                                pendingFollowupVerify.fields.delete(field);
                            }
                        }
                        if (pendingFollowupVerify.fields.size === 0) {
                            pendingFollowupVerify = null;
                        } else if (pendingFollowupVerify.retries > 0) {
                            pendingFollowupVerify.retries -= 1;
                            scheduleCurrentCharacterRefresh(1500);
                        } else {
                            pendingFollowupVerify = null;
                        }
                    }
                    updatePane();
                    flushPendingActivityRefresh();
                    return result;
                }

                if (isScanTargetResponse && !isExpectedResponse) {
                    return original.call(this, forwardPayload);
                }

                if (isExpectedResponse && isBackgroundRefresh) {
                    clearTimeout(backgroundRefreshTimer);
                    backgroundRefreshId = '';
                    backgroundRefreshTimer = null;
                }

                if (!isExpectedResponse) {
                    updatePane();
                    return original.call(this, forwardPayload);
                }

                clearTimeout(activeScan.timer);
                activeScan.index += 1;
                activeScan.expectedId = '';
                activeScan.status = `Odczytywanie ${activeScan.index}/${activeScan.targets.length}...`;

                const result = original.call(this, forwardPayload);
                updatePane();
                setTimeout(scanNextCharacter, 450);
                return result;
            };
            wrapped.__rpCalendarTracker = true;
            dispatcher.on_activities = wrapped;
        }

        ['on_login', 'on_worldConfig'].forEach(methodName => {
            const handler = dispatcher[methodName];
            if (typeof handler !== 'function' || handler.__rpCalendarLoginHook) return;
            const wrappedHandler = function (...args) {
                const result = handler.apply(this, args);
                lastScanStatus = 'Wykryto logowanie — sprawdzam postacie na aktualnym świecie...';
                updatePane();
                triggerAutoLoginCheck(methodName === 'on_login');
                return result;
            };
            wrappedHandler.__rpCalendarLoginHook = true;
            dispatcher[methodName] = wrappedHandler;
        });

        function markCurrentHeroCalendarDone(sourceLabel) {
            const currentRecord = getCurrentHeroRecord();
            const level = getCurrentHeroLevel(currentRecord);
            if (!isFieldPending(currentRecord, 'calendar', level)) return;
            const heroId = W.Engine?.hero?.d?.id;
            const charData = heroId != null ? W.Engine?.characterList?.getCharacter?.(heroId) : null;
            if (heroId == null || !charData) return;
            const now = Date.now();
            const records = getRecords();
            const id = String(heroId);
            const world = String(charData.world || '');
            const idx = records.findIndex(r =>
                String(r.id) === id && String(r.world).toLowerCase() === world.toLowerCase()
            );
            const prevRecord = idx >= 0 ? records[idx] : null;
            const updated = Object.assign({
                id,
                name: String(charData.nick || `Postać ${id}`),
                level: Number(charData.lvl) || null,
                world,
                goodDeed: null,
                elite3: null
            }, prevRecord || {}, {
                calendar: true,
                elite3: prevRecord ? getEffectiveActivityStatus(prevRecord, 'elite3', now) : null,
                scannedAt: now
            });
            if (idx < 0) records.push(updated);
            else records[idx] = updated;
            saveRecords(records);
            refreshRelogAvatarDecorations();
            updatePane();
            console.info(`[RopuchAddons][Aktywności][${formatTimestamp(now)}][${sourceLabel || 'kalendarz'}] ${updated.name} (${updated.world}, id=${updated.id}) => Kalendarz: TAK (natychmiastowo)`);
        }

        W.__RP_MARK_CALENDAR_DONE__ = () => markCurrentHeroCalendarDone('przypominajka');

        ['on_rewards_calendar', 'before_on_questsData', 'after_on_quests', 'after_on_questJournalRewards'].forEach(methodName => {
            const handler = dispatcher[methodName];
            if (typeof handler !== 'function' || handler.__rpCalendarRefreshHook) return;
            const wrappedHandler = function (v, ...rest) {
                const result = handler.apply(this, [v, ...rest]);
                const currentRecord = getCurrentHeroRecord();
                const level = getCurrentHeroLevel(currentRecord);
                if (methodName === 'on_rewards_calendar') {
                    if (isFieldPending(currentRecord, 'calendar', level)) {
                        const checkCalendarOpened = () => Boolean(W.Engine?.rewardsCalendar?.wnd?.$?.find?.('.day.today .reward.is-open')?.length);
                        if (checkCalendarOpened()) {
                            markCurrentHeroCalendarDone('kalendarz');
                        } else {
                            setTimeout(() => {
                                if (checkCalendarOpened()) {
                                    markCurrentHeroCalendarDone('kalendarz');
                                }
                            }, 120);
                            setPendingVerifyTarget(W.Engine?.hero?.d?.id, currentWorld(), 'calendar');
                            queueFollowupVerify('calendar', 2);
                            recordActivityTrigger('on_rewards_calendar', 'Zdarzenie kalendarza (on_rewards_calendar)');
                            scheduleCurrentCharacterRefresh(350);
                        }
                    }
                    return result;
                }
                if (methodName === 'before_on_questsData' && !isQuestFinishPayload(v)) {
                    return result;
                }
                if (isFieldPending(currentRecord, 'goodDeed', level)) {
                    setPendingVerifyTarget(W.Engine?.hero?.d?.id, currentWorld(), 'goodDeed');
                    queueFollowupVerify(
                        'goodDeed',
                        4,
                        typeof currentRecord?.goodDeedDone === 'number' ? currentRecord.goodDeedDone : null
                    );
                    recordActivityTrigger(methodName, `Zakończono zadanie (${methodName})`);
                    scheduleCurrentCharacterRefresh(350);
                }
                return result;
            };
            wrappedHandler.__rpCalendarRefreshHook = true;
            dispatcher[methodName] = wrappedHandler;
        });

        let lastEndBattleHandledAt = 0;
        const handleEndBattleHook = (fightData) => {
            if (!fightData || !fightData.endBattle) return;
            const now = Date.now();
            if (now - lastEndBattleHandledAt < 1000) return;
            lastEndBattleHandledAt = now;
            const currentRecord = getCurrentHeroRecord();
            const level = getCurrentHeroLevel(currentRecord);
            if (isFieldPending(currentRecord, 'elite3', level)) {
                setPendingVerifyTarget(W.Engine?.hero?.d?.id, currentWorld(), 'elite3');
                queueFollowupVerify('elite3', 2);
                recordActivityTrigger('endBattle', 'Zakończono walkę (endBattle)');
                scheduleCurrentCharacterRefresh(250);
            }
        };

        ['before_on_f', 'after_on_f'].forEach(methodName => {
            const existingBattleHook = dispatcher[methodName];
            if (existingBattleHook && existingBattleHook.__rpCalendarBattleHook) return;
            const wrappedBattleHook = function (fightData, ...rest) {
                if (methodName === 'before_on_f') {
                    handleEndBattleHook(fightData);
                }
                const result = typeof existingBattleHook === 'function'
                    ? existingBattleHook.call(this, fightData, ...rest)
                    : undefined;
                if (methodName === 'after_on_f') {
                    handleEndBattleHook(fightData);
                }
                return result;
            };
            wrappedBattleHook.__rpCalendarBattleHook = true;
            dispatcher[methodName] = wrappedBattleHook;
        });

        return true;
    }

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, character => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[character]);
    }

    function statusBadge(value, applicable = true, minLevel = 0, deedMeta = null) {
        if (!applicable) {
            return `<span title="Dostępne od ${minLevel} lvl" style="display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:22px;text-align:center;padding:0 6px;border:1px solid #444;border-radius:4px;background:rgba(120,120,120,.06);color:#666;font-weight:bold;letter-spacing:.2px;">—</span>`;
        }
        const hasCounts = deedMeta && typeof deedMeta.done === 'number' && typeof deedMeta.total === 'number';
        const limitHit = Boolean(deedMeta && deedMeta.limitHit);
        const isPartial = Boolean(hasCounts && value === false && deedMeta.done > 0 && deedMeta.done < deedMeta.total);
        if (limitHit && hasCounts) {
            const color = '#55d66b';
            const title = `Limit dzienny wykorzystany (${deedMeta.done}/${deedMeta.total}, dziś ${deedMeta.doneToday}/3 od 05:25)`;
            return `<span title="${title}" style="display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:22px;text-align:center;padding:0 5px;border:1px solid ${color};border-radius:4px;background:rgba(85,214,107,.12);color:${color};font-weight:bold;font-size:11px;letter-spacing:.2px;box-shadow:0 0 0 1px rgba(0,0,0,.12) inset;">${deedMeta.done}/${deedMeta.total}</span>`;
        }
        if (isPartial && hasCounts) {
            const color = '#f5a623';
            const title = `Częściowo zrobione (${deedMeta.done}/${deedMeta.total}${deedMeta.doneToday > 0 ? `, dziś ${deedMeta.doneToday}/3 od 05:25` : ''})`;
            return `<span title="${title}" style="display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:22px;text-align:center;padding:0 5px;border:1px solid ${color};border-radius:4px;background:rgba(245,166,35,.14);color:${color};font-weight:bold;font-size:11px;letter-spacing:.2px;box-shadow:0 0 0 1px rgba(0,0,0,.12) inset;">${deedMeta.done}/${deedMeta.total}</span>`;
        }
        const label = hasCounts
            ? `${deedMeta.done}/${deedMeta.total}`
            : (value === true ? 'TAK' : value === false ? 'NIE' : '?');
        const color = value === true ? '#55d66b' : value === false ? '#f05252' : '#777';
        const title = hasCounts
            ? `${value === true ? 'Zrobione' : 'Niezrobione'} (${deedMeta.done}/${deedMeta.total}${deedMeta.doneToday > 0 ? `, +${deedMeta.doneToday} dziś od 05:25` : ''})`
            : (value === true ? 'Zrobione' : value === false ? 'Niezrobione' : 'Brak odczytu');
        const background = value === true
            ? 'rgba(85,214,107,.12)'
            : value === false
                ? 'rgba(240,82,82,.12)'
                : 'rgba(170,170,170,.10)';
        return `<span title="${title}" style="display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:22px;text-align:center;padding:0 6px;border:1px solid ${color};border-radius:4px;background:${background};color:${color};font-weight:bold;letter-spacing:.2px;box-shadow:0 0 0 1px rgba(0,0,0,.12) inset;">${label}</span>`;
    }

    function statusText(value, applicable = true, minLevel = 0, deedMeta = null) {
        if (!applicable) return `Od ${minLevel} lvl`;
        if (deedMeta && typeof deedMeta.done === 'number' && typeof deedMeta.total === 'number') {
            const base = value === true ? 'Zrobione' : (deedMeta.limitHit ? 'Limit' : 'Niezrobione');
            return `${base} [${deedMeta.done}/${deedMeta.total}]${deedMeta.doneToday > 0 ? ` (dziś ${deedMeta.doneToday}/3)` : ''}`;
        }
        return value === true ? 'Zrobione' : value === false ? 'Niezrobione' : 'Nie zczytano';
    }

    function statusColor(value, applicable = true, limitHit = false) {
        if (!applicable) return '#555';
        if (limitHit) return '#f5a623';
        return value === true ? '#55d66b' : value === false ? '#f05252' : '#777';
    }

    const TOPBAR_RELOG_KEY = 'rp-calendar-topbar-relog-v1';
    let topbarSelectedWorld = null;

    function isTopbarRelogEnabled() {
        try {
            const raw = localStorage.getItem(TOPBAR_RELOG_KEY);
            return raw === null ? true : raw === '1';
        } catch (_) {
            return true;
        }
    }

    function setTopbarRelogEnabled(val) {
        try { localStorage.setItem(TOPBAR_RELOG_KEY, val ? '1' : '0'); } catch (_) {}
    }

    const TOPBAR_RELOG_POS_KEY = 'rp-calendar-topbar-relog-pos-v1';
    const DEFAULT_TOPBAR_TOP = 16;

    function loadTopbarRelogPos() {
        try {
            const raw = localStorage.getItem(TOPBAR_RELOG_POS_KEY);
            if (!raw) return { x: 0, y: 0 };
            const parsed = JSON.parse(raw);
            return {
                x: Number.isFinite(Number(parsed?.x)) ? Math.round(Number(parsed.x)) : 0,
                y: Number.isFinite(Number(parsed?.y)) ? Math.round(Number(parsed.y)) : 0
            };
        } catch (_) {
            return { x: 0, y: 0 };
        }
    }

    function saveTopbarRelogPos(pos) {
        try {
            localStorage.setItem(TOPBAR_RELOG_POS_KEY, JSON.stringify({
                x: Math.round(Number(pos?.x) || 0),
                y: Math.round(Number(pos?.y) || 0)
            }));
        } catch (_) {}
    }

    function getRelogCharacter(avatar) {
        if (avatar && avatar.__rpCharData) return avatar.__rpCharData;
        const group = avatar.closest('.relogger__char-group[data-world]');
        const engine = W.Engine;
        const list = engine?.characterList?.getList?.();
        if (!group || !Array.isArray(list)) return null;

        const world = group.getAttribute('data-world');
        const characters = list
            .filter(character => String(character.world) === world)
            .slice()
            .sort((a, b) => a.lvl - b.lvl || a.nick.localeCompare(b.nick));
        const avatars = group.querySelectorAll('.relogger__one-character');
        const index = Array.prototype.indexOf.call(avatars, avatar);
        return index < 0 ? null : characters[index] || null;
    }

    // =========================================================================
    // E2 TIMERS (LOOTLOG API v2) + OSTATNIA MAPA POSTACI + LVL NAD AVATAREM
    // Zero HTTP / Zero WS / Zero pollingu do serwera gry
    // =========================================================================
    const LAST_MAP_BY_CHAR_KEY = 'rp-relog-char-last-map-v1';
    const E2_SOON_MS = 5 * 60 * 1000;
    const E2_MAX_STALE_MS = 30 * 60 * 1000;
    function getE2MaxStaleMs(cfgObj) {
        const min = Number(cfgObj?.e2KeepAfterMaxMin);
        return (Number.isFinite(min) ? Math.max(1, Math.min(120, min)) : 30) * 60 * 1000;
    }
    function getE2PriorityMaxMs(cfgObj) {
        const min = Number(cfgObj?.e2PriorityAfterMaxMin);
        return (Number.isFinite(min) ? Math.max(0, Math.min(120, min)) : 5) * 60 * 1000;
    }
    const relogE2TimersByGuild = new Map();
    const relogE2ByName = new Map();
    const relogE2ByLocation = new Map();
    const relogE2KnownNames = new Set();
    const relogE2KnownLevels = new Map();
    let relogE2LlSubscribed = false;
    let relogE2LlUnsub = null;
    let relogE2LlWaitTimer = null;
    let relogE2TickTimer = null;
    let relogE2MapHooked = false;
    let hoveredRelogAvatar = null;
    const relogNativeTimerByCharNick = new Map();
    const relogNativeTimerByName = new Map();
    let relogNativeTimerLastReadAt = 0;
    const NATIVE_E2_CACHE_KEY = 'rp-relog-e2-last-native-v1';

    function loadNativeE2Cache() {
        try {
            const raw = localStorage.getItem(NATIVE_E2_CACHE_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
        } catch (_) {
            return {};
        }
    }

    function saveNativeE2Cache(cache) {
        try {
            localStorage.setItem(NATIVE_E2_CACHE_KEY, JSON.stringify(cache));
        } catch (_) {}
    }

    function parsePlDateTimeMs(str) {
        const m = String(str || '').match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/);
        if (!m) return NaN;
        const dt = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6]));
        return dt.getTime();
    }

    function stripHtmlToText(html) {
        return String(html || '')
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<\/(div|p|tr|li|h\d)>/gi, '\n')
            .replace(/<[^>]+>/g, '')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&#39;|&apos;/gi, "'")
            .replace(/&quot;/gi, '"')
            .replace(/&amp;/gi, '&');
    }

    function getElementTipHtml(el) {
        if (!el) return '';
        try {
            if (typeof W.$ === 'function') {
                const $el = W.$(el);
                if (typeof $el.getTipData === 'function') {
                    const data = $el.getTipData();
                    if (typeof data === 'string' && data) return data;
                }
                const d = $el.data?.('tip');
                if (typeof d === 'string' && d) return d;
                const a = $el.attr?.('tip');
                if (typeof a === 'string' && a) return a;
            }
        } catch (_) {}
        return el.getAttribute?.('tip') || el.getAttribute?.('data-tip') || '';
    }

    function scanNativeEliteTimerWindow(force = false) {
        const now = Date.now();
        if (!force && now - relogNativeTimerLastReadAt < 900) return relogNativeTimerByCharNick.size > 0;
        relogNativeTimerLastReadAt = now;

        const rows = document.querySelectorAll('.elite-timer .elite-timer-wnd .npc-list .row, .elite-timer-wnd .npc-list .row');
        relogNativeTimerByCharNick.clear();
        relogNativeTimerByName.clear();
        if (!rows.length) return false;

        const cache = loadNativeE2Cache();
        let cacheDirty = false;

        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const nameEl = row.querySelector('.name-val');
            if (!nameEl) continue;
            const rawName = String(nameEl.textContent || '').trim();
            const e2Match = rawName.match(/^\[E2\]\s+(.+)$/i);
            if (!e2Match) continue;
            const cleanName = e2Match[1].trim();
            const cell = row.querySelector('.name.cell') || row.querySelector('[tip-id]') || row;
            const tipHtml = getElementTipHtml(cell) || getElementTipHtml(row);
            if (!tipHtml) continue;
            const text = stripHtmlToText(tipHtml);
            const minMatch = text.match(/Min:\s*([^\n\r]+)/i);
            const maxMatch = text.match(/Max:\s*([^\n\r]+)/i);
            const charMatch = text.match(/(?:Character|Posta[cć]):\s*([^\n\r]+)/i);
            const worldMatch = text.match(/(?:World|[ŚS]wiat):\s*([^\n\r]+)/i);
            const minMs = minMatch ? parsePlDateTimeMs(minMatch[1]) : NaN;
            const maxMs = maxMatch ? parsePlDateTimeMs(maxMatch[1]) : NaN;
            if (!Number.isFinite(minMs) || !Number.isFinite(maxMs)) continue;

            const rawChar = charMatch ? charMatch[1].trim() : '';
            const cleanCharNick = rawChar.replace(/\s+\d+[a-z]?$/i, '').trim();
            const world = worldMatch ? worldMatch[1].trim().toLowerCase() : '';
            const entry = {
                name: cleanName,
                lvl: '',
                prof: '',
                location: '',
                world,
                minMs,
                maxMs,
                isPending: false,
                entranceClosesMs: 0,
                source: 'native'
            };
            const nKey = normE2Key(cleanName);
            if (nKey) {
                if (!relogNativeTimerByName.has(nKey)) relogNativeTimerByName.set(nKey, []);
                relogNativeTimerByName.get(nKey).push(entry);
            }
            if (cleanCharNick) {
                const cKey = `${world}::${cleanCharNick.toLowerCase()}`;
                if (!relogNativeTimerByCharNick.has(cKey)) relogNativeTimerByCharNick.set(cKey, []);
                relogNativeTimerByCharNick.get(cKey).push(entry);
                if (!cache[cKey] || typeof cache[cKey] !== 'object') cache[cKey] = {};
                const prev = cache[cKey][nKey];
                if (!prev || prev.minMs !== minMs || prev.maxMs !== maxMs || prev.name !== cleanName) {
                    cache[cKey][nKey] = { name: cleanName, minMs, maxMs, world, seenAt: now };
                    cacheDirty = true;
                }
            }
        }
        // Usuń stare wpisy z pamięci (> e2KeepAfterMaxMin po max)
        const maxStaleMs = getE2MaxStaleMs(loadActivityCfg());
        Object.keys(cache).forEach(ck => {
            const bucket = cache[ck];
            if (!bucket || typeof bucket !== 'object') { delete cache[ck]; cacheDirty = true; return; }
            Object.keys(bucket).forEach(nk => {
                const item = bucket[nk];
                if (!item || !Number.isFinite(item.maxMs) || now - item.maxMs > maxStaleMs) {
                    delete bucket[nk];
                    cacheDirty = true;
                }
            });
            if (!Object.keys(bucket).length) { delete cache[ck]; cacheDirty = true; }
        });
        if (cacheDirty) saveNativeE2Cache(cache);
        return relogNativeTimerByCharNick.size > 0 || relogNativeTimerByName.size > 0;
    }

    function normE2Key(raw) {
        return String(raw || '')
            .replace(/[\u2018\u2019\u201B\u02BC\u0060\u00B4]/g, "'")
            .trim()
            .toLowerCase();
    }

    function shortCharProf(raw) {
        const s = String(raw || '').trim().toLowerCase();
        if (!s) return '';
        if (s.length === 1) return s;
        if (s.startsWith('blade') || s.startsWith('tanc')) return 'b';
        if (s.startsWith('hunt') || s.startsWith('low') || s.startsWith('łow')) return 'h';
        if (s.startsWith('mage') || s.startsWith('mag')) return 'm';
        if (s.startsWith('pal')) return 'p';
        if (s.startsWith('track') || s.startsWith('trop')) return 't';
        if (s.startsWith('war') || s.startsWith('woj')) return 'w';
        return s[0];
    }

    function makeRelogCharKey(world, charId) {
        return `${String(world || '').trim().toLowerCase()}::${String(charId || '').trim()}`;
    }

    function loadLastMapByChar() {
        try {
            const raw = localStorage.getItem(LAST_MAP_BY_CHAR_KEY);
            const parsed = raw ? JSON.parse(raw) : null;
            return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
        } catch (_) {
            return {};
        }
    }

    function saveCurrentCharLastMap() {
        try {
            const E = W.Engine;
            const charId = E?.hero?.d?.id;
            const world = E?.worldConfig?.getWorldName?.() || '';
            const mapName = E?.map?.d?.name ? String(E.map.d.name).trim() : '';
            if (!charId || !world || !mapName) return;
            const key = makeRelogCharKey(world, charId);
            const store = loadLastMapByChar();
            if (store[key] === mapName) return;
            store[key] = mapName;
            localStorage.setItem(LAST_MAP_BY_CHAR_KEY, JSON.stringify(store));
            refreshRelogE2Only();
        } catch (_) {}
    }

    function rebuildRelogE2Index() {
        relogE2ByName.clear();
        relogE2ByLocation.clear();
        relogE2KnownNames.clear();
        relogE2KnownLevels.clear();
        relogE2TimersByGuild.forEach(list => {
            if (!Array.isArray(list)) return;
            for (let i = 0; i < list.length; i++) {
                const t = list[i];
                if (!t || !t.npc) continue;
                const typeStr = String(t.npc.type || '').toUpperCase();
                if (typeStr !== 'ELITE2' && typeStr !== 'E2') continue;
                const minMs = Date.parse(t.minSpawnTime);
                const maxMs = Date.parse(t.maxSpawnTime);
                if (!Number.isFinite(minMs) || !Number.isFinite(maxMs)) continue;
                const name = String(t.npc.name || '').trim();
                const location = String(t.npc.location || '').trim();
                if (!name) continue;
                const entry = {
                    name,
                    lvl: t.npc.lvl != null ? String(t.npc.lvl) : '',
                    prof: shortCharProf(t.npc.prof),
                    location,
                    minMs,
                    maxMs,
                    isPending: Boolean(t.isPending),
                    entranceClosesMs: t.entranceClosesAt ? Date.parse(t.entranceClosesAt) : 0
                };
                relogE2KnownNames.add(name);
                const npcLvlNum = Number(t.npc.lvl);
                if (Number.isFinite(npcLvlNum) && npcLvlNum > 0) {
                    relogE2KnownLevels.set(name, npcLvlNum);
                }
                const nKey = normE2Key(name);
                if (nKey) {
                    if (!relogE2ByName.has(nKey)) relogE2ByName.set(nKey, []);
                    relogE2ByName.get(nKey).push(entry);
                }
                const lKey = normE2Key(location);
                if (lKey) {
                    if (!relogE2ByLocation.has(lKey)) relogE2ByLocation.set(lKey, []);
                    relogE2ByLocation.get(lKey).push(entry);
                }
            }
        });
    }

    function getE2PriorityRanks(priorityOrder) {
        const valid = ['resp,max,wait', 'resp,wait,max', 'max,resp,wait', 'max,wait,resp', 'wait,resp,max', 'wait,max,resp'];
        const orderStr = valid.includes(String(priorityOrder || '')) ? String(priorityOrder) : 'resp,max,wait';
        const parts = orderStr.split(',');
        return {
            resp: parts.indexOf('resp'),
            max: parts.indexOf('max'),
            wait: parts.indexOf('wait')
        };
    }

    function relogE2TimerScore(t, now, priorityOrder, priorityMaxMs = E2_MAX_STALE_MS) {
        if (!t) return { group: 3, val: Infinity };
        if (t.isPending || (Number.isFinite(t.entranceClosesMs) && t.entranceClosesMs > now)) return { group: -1, val: 0 };
        const ranks = getE2PriorityRanks(priorityOrder);
        if (now >= t.minMs && now <= t.maxMs) return { group: ranks.resp, val: t.maxMs };
        if (now > t.maxMs) {
            if (now - t.maxMs <= priorityMaxMs) return { group: ranks.max, val: -t.maxMs };
            return { group: 2.5, val: -t.maxMs };
        }
        return { group: ranks.wait, val: t.minMs };
    }

    function pickBestTimerFromList(list, now, priorityOrder, maxStaleMs = E2_MAX_STALE_MS, priorityMaxMs = E2_MAX_STALE_MS) {
        if (!Array.isArray(list) || !list.length) return null;
        let best = null;
        let bestScore = null;
        for (let i = 0; i < list.length; i++) {
            const t = list[i];
            if (now - t.maxMs > maxStaleMs && !t.isPending) continue;
            const s = relogE2TimerScore(t, now, priorityOrder, priorityMaxMs);
            if (!best || s.group < bestScore.group || (s.group === bestScore.group && s.val < bestScore.val)) {
                best = t;
                bestScore = s;
            }
        }
        return best;
    }

    function getMatchedE2sForChar(charData, cfgObj = loadActivityCfg(), now = Date.now()) {
        if (!charData || !cfgObj.e2RelogEnabled) return [];
        const charKey = makeRelogCharKey(charData.world, charData.id);
        const charWorldLow = String(charData.world || '').trim().toLowerCase();
        const charNickLow = String(charData.nick || '').trim().toLowerCase();
        const manualList = Array.isArray(cfgObj.manualE2ByChar?.[charKey]) ? cfgObj.manualE2ByChar[charKey] : [];
        const priorityOrder = cfgObj.e2PriorityOrder || 'resp,max,wait';
        const maxStaleMs = getE2MaxStaleMs(cfgObj);
        const priorityMaxMs = getE2PriorityMaxMs(cfgObj);
        const outByKey = new Map();

        const mergeCandidate = (name, timer, manual = false) => {
            const nKey = normE2Key(name);
            if (!nKey) return;
            const prev = outByKey.get(nKey);
            if (!prev) {
                outByKey.set(nKey, { name: timer?.name || name, timer: timer || null, manual });
            } else {
                if (manual) prev.manual = true;
                if (timer && !prev.timer) {
                    prev.timer = timer;
                } else if (timer && prev.timer) {
                    const sa = relogE2TimerScore(timer, now, priorityOrder, priorityMaxMs);
                    const sb = relogE2TimerScore(prev.timer, now, priorityOrder, priorityMaxMs);
                    if (sa.group < sb.group || (sa.group === sb.group && sa.val < sb.val)) {
                        prev.timer = timer;
                    }
                }
            }
        };

        // 0. Natywne okno "Timer" (.elite-timer-wnd) — ma dokładne pole "Character: <nick>"
        scanNativeEliteTimerWindow(false);
        const nativeCharKey = `${charWorldLow}::${charNickLow}`;
        const nativeList = relogNativeTimerByCharNick.get(nativeCharKey) || relogNativeTimerByCharNick.get(`::${charNickLow}`);
        if (Array.isArray(nativeList)) {
            for (let i = 0; i < nativeList.length; i++) {
                const t = nativeList[i];
                if (now - t.maxMs > maxStaleMs) continue;
                mergeCandidate(t.name, t, false);
            }
        }
        // 0b. Zapamiętane z okna "Timer" (gdy właśnie zniknęło po maxie — nie znika od razu z tipa,
        //     wspiera się też świeżym timerem z Lootloga jeśli jest)
        const nativeCache = loadNativeE2Cache();
        const cachedBucket = nativeCache[nativeCharKey] || nativeCache[`::${charNickLow}`];
        if (cachedBucket && typeof cachedBucket === 'object') {
            Object.values(cachedBucket).forEach(item => {
                if (!item || !item.name || !Number.isFinite(item.maxMs)) return;
                if (now - item.maxMs > maxStaleMs) return;
                const nKey = normE2Key(item.name);
                const llFresh = pickBestTimerFromList(relogE2ByName.get(nKey), now, priorityOrder, maxStaleMs, priorityMaxMs);
                const fallbackTimer = {
                    name: item.name,
                    lvl: '',
                    prof: '',
                    location: '',
                    world: item.world || charWorldLow,
                    minMs: item.minMs,
                    maxMs: item.maxMs,
                    isPending: false,
                    entranceClosesMs: 0,
                    source: 'native-cache'
                };
                mergeCandidate(item.name, llFresh || fallbackTimer, false);
            });
        }

        // 1. Ręcznie przypisane E2 — zawsze widoczne (nawet bez aktywnego timera)
        for (let i = 0; i < manualList.length; i++) {
            const rawName = String(manualList[i] || '').trim();
            const nKey = normE2Key(rawName);
            if (!nKey) continue;
            const bestNative = pickBestTimerFromList(relogNativeTimerByName.get(nKey), now, priorityOrder, maxStaleMs, priorityMaxMs);
            const bestLl = pickBestTimerFromList(relogE2ByName.get(nKey), now, priorityOrder, maxStaleMs, priorityMaxMs);
            const bestTimer = bestNative || bestLl || null;
            mergeCandidate(bestTimer?.name || rawName, bestTimer, true);
        }

        // 2. Automatycznie dopasowane po ostatniej zapisanej mapie postaci (Lootlog)
        if (cfgObj.e2AutoByLocation) {
            const lastMap = loadLastMapByChar()[charKey];
            const locKey = normE2Key(lastMap);
            if (locKey) {
                const byLoc = relogE2ByLocation.get(locKey);
                if (Array.isArray(byLoc)) {
                    for (let i = 0; i < byLoc.length; i++) {
                        const t = byLoc[i];
                        if (now - t.maxMs > maxStaleMs && !t.isPending) continue;
                        mergeCandidate(t.name, t, false);
                    }
                }
            }
        }

        const items = Array.from(outByKey.values());
        items.sort((a, b) => {
            const sa = relogE2TimerScore(a.timer, now, priorityOrder, priorityMaxMs);
            const sb = relogE2TimerScore(b.timer, now, priorityOrder, priorityMaxMs);
            if (sa.group !== sb.group) return sa.group - sb.group;
            if (sa.val !== sb.val) return sa.val - sb.val;
            return a.name.localeCompare(b.name, 'pl');
        });
        return items;
    }

    function classifyE2State(timer, now, maxStaleMs = E2_MAX_STALE_MS) {
        if (!timer) return 'none';
        if (timer.isPending || (Number.isFinite(timer.entranceClosesMs) && timer.entranceClosesMs > now)) return 'window';
        if (now >= timer.minMs && now <= timer.maxMs) return 'window';
        if (now < timer.minMs) return (timer.minMs - now <= E2_SOON_MS) ? 'soon' : 'wait';
        if (now - timer.maxMs <= maxStaleMs) return 'expired';
        return 'none';
    }

    function formatE2Countdown(diffSec) {
        const abs = Math.max(0, Math.floor(Math.abs(diffSec)));
        const h = Math.floor(abs / 3600);
        const m = Math.floor((abs % 3600) / 60);
        const s = abs % 60;
        if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
        return `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    }

    function describeE2TooltipLine(item, now, countdownMode = 'min', cfgObj = null) {
        const t = item.timer;
        const nameEsc = escapeHtml(item.name);
        const colWait = cfgObj?.e2ColorWait || '#94a3b8';
        const colResp = cfgObj?.e2ColorResp || '#f59e0b';
        const colMax = cfgObj?.e2ColorMax || '#ef4444';
        if (!t) {
            return `<span style="display:block;text-align:center;line-height:1.25;">${nameEsc}:<br><span style="color:${colWait};">brak timera</span></span>`;
        }
        if (t.isPending || (Number.isFinite(t.entranceClosesMs) && t.entranceClosesMs > now)) {
            return `<span style="display:block;text-align:center;line-height:1.25;">${nameEsc}:<br><b style="color:${colResp};">STOI!</b></span>`;
        }
        if (now >= t.minMs && now <= t.maxMs) {
            const left = formatE2Countdown((t.maxMs - now) / 1000);
            return `<span style="display:block;text-align:center;line-height:1.25;">${nameEsc}:<br><b style="color:${colResp};">${left}</b></span>`;
        }
        if (now < t.minMs) {
            const targetMs = countdownMode === 'max' ? t.maxMs : t.minMs;
            const left = formatE2Countdown((targetMs - now) / 1000);
            return `<span style="display:block;text-align:center;line-height:1.25;">${nameEsc}:<br><b style="color:${colWait};">${left}</b></span>`;
        }
        const over = formatE2Countdown((now - t.maxMs) / 1000);
        return `<span style="display:block;text-align:center;line-height:1.25;">${nameEsc}:<br><b style="color:${colMax};">-${over}</b></span>`;
    }

    function buildE2DropShadowFilter(color, cfgObj, isWait = false) {
        const size = Number.isFinite(Number(cfgObj?.e2GlowSize)) ? Number(cfgObj.e2GlowSize) : 1;
        const blur = Number.isFinite(Number(cfgObj?.e2GlowBlur)) ? Number(cfgObj.e2GlowBlur) : 2;
        const strength = Number.isFinite(Number(cfgObj?.e2GlowStrength)) ? Math.max(1, Math.min(3, Math.round(Number(cfgObj.e2GlowStrength)))) : 2;
        const parts = [];
        if (isWait) parts.push('grayscale(40%)');
        if (size > 0) parts.push(`drop-shadow(0 0 ${size}px ${color})`);
        if (blur > 0) {
            const count = isWait ? Math.max(1, strength - 1) : strength;
            for (let i = 1; i <= count; i++) {
                parts.push(`drop-shadow(0 0 ${blur * i}px ${color})`);
            }
        }
        return parts.length ? parts.join(' ') : 'none';
    }

    function applyRelogE2Outline(avatar, fastestItem, now, cfgObj = null) {
        avatar.classList.remove('rp-e2-window', 'rp-e2-soon', 'rp-e2-wait', 'rp-e2-expired');
        if (!fastestItem || !fastestItem.timer) return;
        const maxStaleMs = getE2MaxStaleMs(cfgObj);
        const priorityMaxMs = getE2PriorityMaxMs(cfgObj);
        const state = classifyE2State(fastestItem.timer, now, maxStaleMs);
        if (!state || state === 'none') return;
        if (state === 'expired' && now - fastestItem.timer.maxMs > priorityMaxMs) return;
        const colWait = cfgObj?.e2ColorWait || '#94a3b8';
        const colResp = cfgObj?.e2ColorResp || '#f59e0b';
        const colMax = cfgObj?.e2ColorMax || '#ef4444';
        avatar.style.setProperty('--rp-e2-filter-wait', buildE2DropShadowFilter(colWait, cfgObj, true));
        avatar.style.setProperty('--rp-e2-filter-wait-hover', buildE2DropShadowFilter(colWait, cfgObj, false));
        avatar.style.setProperty('--rp-e2-filter-resp', buildE2DropShadowFilter(colResp, cfgObj, false));
        avatar.style.setProperty('--rp-e2-filter-max', buildE2DropShadowFilter(colMax, cfgObj, false));
        avatar.classList.add('rp-e2-' + state);
    }

    function applyRelogCharLevelBadge(avatar, showLvl, level, prof) {
        let badge = avatar.querySelector(':scope > .rp-char-lvl-badge');
        if (!showLvl || !level) {
            if (badge) badge.remove();
            return;
        }
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'rp-char-lvl-badge';
            avatar.appendChild(badge);
        }
        const txt = `${level}${shortCharProf(prof)}`;
        if (badge.textContent !== txt) badge.textContent = txt;
    }

    function refreshRelogE2Only() {
        if (document.hidden) return;
        const avatars = document.querySelectorAll('.rp-topbar-relog .rp-topbar-char, .relogger-window .relogger__one-character');
        if (avatars.length === 0) {
            if (relogE2TickTimer) {
                clearInterval(relogE2TickTimer);
                relogE2TickTimer = null;
            }
            return;
        }
        const cfgObj = loadActivityCfg();
        const now = Date.now();
        if (cfgObj.e2RelogEnabled) scanNativeEliteTimerWindow(false);
        let hasActiveE2 = false;
        avatars.forEach(avatar => {
            const charData = getRelogCharacter(avatar);
            if (!charData) return;
            const matched = cfgObj.e2RelogEnabled ? getMatchedE2sForChar(charData, cfgObj, now) : [];
            const fastest = matched[0] || null;
            if (fastest && fastest.timer) hasActiveE2 = true;
            applyRelogE2Outline(avatar, fastest, now, cfgObj);
            if (avatar === hoveredRelogAvatar && avatar.isConnected) {
                updateRelogTooltip(avatar);
            }
        });
        if (cfgObj.e2RelogEnabled && hasActiveE2 && !relogE2TickTimer) {
            relogE2TickTimer = setInterval(refreshRelogE2Only, 1000);
        } else if ((!cfgObj.e2RelogEnabled || !hasActiveE2) && relogE2TickTimer) {
            clearInterval(relogE2TickTimer);
            relogE2TickTimer = null;
        }
    }

    function attachRelogE2LootlogApi(api) {
        if (relogE2LlSubscribed || !api || api.apiVersion !== 2) return;
        relogE2LlSubscribed = true;
        const world = String(W.Engine?.worldConfig?.getWorldName?.() || '').trim().toLowerCase();
        if (world && typeof api.getTimers === 'function') {
            try {
                const initial = api.getTimers({ world });
                relogE2TimersByGuild.clear();
                if (Array.isArray(initial)) {
                    for (let i = 0; i < initial.length; i++) {
                        const t = initial[i];
                        const gid = t && t.guildId ? String(t.guildId) : '_default';
                        if (!relogE2TimersByGuild.has(gid)) relogE2TimersByGuild.set(gid, []);
                        relogE2TimersByGuild.get(gid).push(t);
                    }
                    rebuildRelogE2Index();
                }
            } catch (_) {}
        }
        if (typeof api.subscribe === 'function') {
            try {
                relogE2LlUnsub = api.subscribe('timers:changed', (event) => {
                    const curWorld = String(W.Engine?.worldConfig?.getWorldName?.() || '').trim().toLowerCase();
                    if (!event || (curWorld && event.world && String(event.world).toLowerCase() !== curWorld)) return;
                    const gid = event.guildId ? String(event.guildId) : '_default';
                    if (Array.isArray(event.timers) && event.timers.length) {
                        relogE2TimersByGuild.set(gid, event.timers);
                    } else {
                        relogE2TimersByGuild.delete(gid);
                    }
                    rebuildRelogE2Index();
                    refreshRelogE2Only();
                });
            } catch (_) {}
        }
        window.addEventListener('pagehide', () => {
            if (relogE2TickTimer) { clearInterval(relogE2TickTimer); relogE2TickTimer = null; }
            if (relogE2LlWaitTimer) { clearInterval(relogE2LlWaitTimer); relogE2LlWaitTimer = null; }
            if (typeof relogE2LlUnsub === 'function') {
                try { relogE2LlUnsub(); } catch (_) {}
                relogE2LlUnsub = null;
            }
        }, { once: true });
        refreshRelogE2Only();
    }

    function initRelogE2Bridge() {
        const cfgObj = loadActivityCfg();
        if (!cfgObj.e2RelogEnabled) return;
        if (!relogE2MapHooked) {
            relogE2MapHooked = true;
            try {
                const evName = W.Engine?.apiData?.CLEAR_MAP_NPCS || 'clear_map_npcs';
                W.API?.addCallbackToEvent?.(evName, () => {
                    setTimeout(saveCurrentCharLastMap, 450);
                });
            } catch (_) {}
        }
        saveCurrentCharLastMap();
        if (relogE2LlSubscribed) return;
        if (W.lootlogGameClientApi && W.lootlogGameClientApi.apiVersion === 2) {
            attachRelogE2LootlogApi(W.lootlogGameClientApi);
            return;
        }
        if (relogE2LlWaitTimer) return;
        const deadline = Date.now() + 30000;
        relogE2LlWaitTimer = setInterval(() => {
            const api = W.lootlogGameClientApi;
            if (api && api.apiVersion === 2) {
                clearInterval(relogE2LlWaitTimer);
                relogE2LlWaitTimer = null;
                attachRelogE2LootlogApi(api);
            } else if (Date.now() >= deadline) {
                clearInterval(relogE2LlWaitTimer);
                relogE2LlWaitTimer = null;
            }
        }, 300);
    }

    function installRelogAvatarStyles() {
        if (document.getElementById('rp-calendar-avatar-status-css')) return;
        const style = document.createElement('style');
        style.id = 'rp-calendar-avatar-status-css';
        style.textContent = `
            .relogger-window .relogger__one-character.rp-calendar-avatar-status,
            .rp-topbar-relog .rp-topbar-char.rp-calendar-avatar-status {
                position: relative !important;
                overflow: visible !important;
                box-shadow: none !important;
            }
            .relogger-window .rp-calendar-avatar-statusbars,
            .rp-topbar-relog .rp-calendar-avatar-statusbars {
                position: absolute;
                z-index: 4;
                bottom: -6px;
                left: 50%;
                width: 26px;
                height: 7px;
                transform: translateX(-50%);
                display: flex;
                justify-content: center;
                gap: 1px;
                pointer-events: none;
            }
            .relogger-window .rp-calendar-avatar-statusbars span,
            .rp-topbar-relog .rp-calendar-avatar-statusbars span {
                display: block;
                flex: 1;
                height: 6px;
                border: 1px solid #080808;
                border-radius: 2px;
                box-sizing: border-box;
                box-shadow: 0 0 2px rgba(255,255,255,.28), 0 1px 2px rgba(0,0,0,.9);
            }
            .rp-topbar-relog {
                position: absolute;
                top: 16px;
                height: 32px;
                z-index: 5;
                display: flex;
                align-items: center;
                gap: 2px;
                pointer-events: auto;
                user-select: none;
            }
            .rp-topbar-relog .rp-topbar-chars {
                display: flex;
                align-items: center;
                gap: 2px;
                height: 28px;
            }
            .rp-topbar-relog .rp-topbar-char,
            .rp-topbar-relog .rp-topbar-char:hover {
                width: 32px !important;
                height: 28px !important;
                margin: 0 !important;
                padding: 0 !important;
                top: 0 !important;
                transform: none !important;
                vertical-align: top !important;
                cursor: pointer;
                flex-shrink: 0;
                transition: none !important;
            }
            .rp-topbar-relog .rp-topbar-char .img-avatar-correct {
                filter: grayscale(65%) brightness(0.88);
                transition: filter 0.12s ease;
            }
            .rp-topbar-relog .rp-topbar-char:hover .img-avatar-correct {
                filter: none;
            }
            .rp-topbar-relog .rp-topbar-char.rp-current .img-avatar-correct {
                filter: drop-shadow(0 0 1px rgba(255, 255, 255, 0.85)) drop-shadow(0 0 2px rgba(255, 255, 255, 0.45));
                transform: translateY(-3px);
            }
            .rp-topbar-relog .rp-topbar-char.rp-current {
                cursor: default;
                opacity: 1 !important;
            }
            .rp-topbar-relog .rp-topbar-dots {
                width: 18px;
                height: 28px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                color: #e6dcc6;
                font-size: 16px;
                font-weight: 700;
                line-height: 1;
                text-shadow: 0 1px 2px #000;
                border-radius: 3px;
            }
            .rp-topbar-relog .rp-topbar-dots:hover {
                background: rgba(255, 255, 255, 0.12);
                color: #fff;
            }
            .popup-menu .menu-item.rp-world-active {
                filter: saturate(0.45) brightness(0.82);
                box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
            }
            .relogger-window .rp-char-lvl-badge,
            .rp-topbar-relog .rp-char-lvl-badge {
                position: absolute;
                z-index: 6;
                top: -9px;
                left: 50%;
                transform: translateX(-50%);
                color: #f8fafc;
                font-size: 9px;
                font-weight: 700;
                line-height: 1;
                letter-spacing: -0.2px;
                white-space: nowrap;
                pointer-events: none;
                text-shadow: 0 1px 2px #000, 0 0 2px #000, 1px 0 1px #000, -1px 0 1px #000, 0 -1px 1px #000;
            }
            .relogger-window .relogger__one-character.rp-e2-window .img-avatar-correct,
            .rp-topbar-relog .rp-topbar-char.rp-e2-window .img-avatar-correct {
                filter: var(--rp-e2-filter-resp, drop-shadow(0 0 1px #f59e0b) drop-shadow(0 0 2px #f59e0b) drop-shadow(0 0 4px #f59e0b)) !important;
            }
            .relogger-window .relogger__one-character.rp-e2-soon .img-avatar-correct,
            .rp-topbar-relog .rp-topbar-char.rp-e2-soon .img-avatar-correct,
            .relogger-window .relogger__one-character.rp-e2-wait .img-avatar-correct,
            .rp-topbar-relog .rp-topbar-char.rp-e2-wait .img-avatar-correct {
                filter: var(--rp-e2-filter-wait, grayscale(40%) drop-shadow(0 0 1px #94a3b8) drop-shadow(0 0 2px #94a3b8)) !important;
            }
            .relogger-window .relogger__one-character.rp-e2-soon:hover .img-avatar-correct,
            .rp-topbar-relog .rp-topbar-char.rp-e2-soon:hover .img-avatar-correct,
            .relogger-window .relogger__one-character.rp-e2-wait:hover .img-avatar-correct,
            .rp-topbar-relog .rp-topbar-char.rp-e2-wait:hover .img-avatar-correct {
                filter: var(--rp-e2-filter-wait-hover, drop-shadow(0 0 1px #94a3b8) drop-shadow(0 0 2px #94a3b8)) !important;
            }
            .relogger-window .relogger__one-character.rp-e2-expired .img-avatar-correct,
            .rp-topbar-relog .rp-topbar-char.rp-e2-expired .img-avatar-correct {
                filter: var(--rp-e2-filter-max, drop-shadow(0 0 1px #ef4444) drop-shadow(0 0 2px #ef4444) drop-shadow(0 0 4px #ef4444)) !important;
            }
        `;
        (document.head || document.documentElement).appendChild(style);
    }

    function applyRelogAvatarStatus(avatar, record, level = null, charData = null) {
        const effectiveLevel = Number(level) || Number(record?.level) || null;
        const cfgObj = loadActivityCfg();
        const trackedDefs = getTrackedDefinitions(cfgObj);

        installRelogAvatarStyles();
        avatar.classList.add('rp-calendar-avatar-status');
        avatar.style.boxShadow = 'none';
        let statusBars = avatar.querySelector(':scope > .rp-calendar-avatar-statusbars');
        if (!statusBars) {
            statusBars = document.createElement('span');
            statusBars.className = 'rp-calendar-avatar-statusbars';
            avatar.appendChild(statusBars);
        }

        if (!trackedDefs.length || (cfgObj.hideDone && isRecordAllDone(record, effectiveLevel, trackedDefs))) {
            statusBars.style.display = 'none';
        } else {
            statusBars.style.display = 'flex';
            if (statusBars.children.length !== trackedDefs.length) {
                statusBars.innerHTML = trackedDefs.map(() => '<span></span>').join('');
            }
            const bars = statusBars.querySelectorAll(':scope > span');
            const deedLimit = isDeedLimitReached(record);
            trackedDefs.forEach((def, index) => {
                if (!bars[index]) return;
                const applicable = isActivityApplicable(def.key, effectiveLevel);
                const rawValue = getEffectiveActivityStatus(record, def.key);
                const effValue = (def.key === 'goodDeed' && deedLimit) ? true : rawValue;
                const isOrange = isActivityOrange(record, def);
                bars[index].style.display = 'block';
                bars[index].style.background = statusColor(effValue, applicable, isOrange);
                bars[index].style.opacity = applicable ? '1' : '0.35';
            });
            const barCount = trackedDefs.length;
            const barWidth = barCount <= 3 ? 8 : Math.max(5, Math.floor(26 / barCount));
            statusBars.style.width = `${Math.max(18, barCount * (barWidth + 1))}px`;
            bars.forEach(bar => {
                bar.style.flex = `0 0 ${barWidth}px`;
                bar.style.width = `${barWidth}px`;
            });
        }
        const skin = avatar.querySelector('.img-avatar-correct');
        if (skin) skin.style.boxShadow = 'none';
        const tile = avatar.querySelector('.table-cell-img-avatar') || avatar;
        tile.style.boxShadow = 'none';

        const charObj = charData || getRelogCharacter(avatar);
        applyRelogCharLevelBadge(avatar, cfgObj.showCharLevels, effectiveLevel, charObj?.prof || record?.prof || '');
        const matchedE2 = (cfgObj.e2RelogEnabled && charObj) ? getMatchedE2sForChar(charObj, cfgObj, Date.now()) : [];
        applyRelogE2Outline(avatar, matchedE2[0] || null, Date.now(), cfgObj);
    }

    function getTopbarRelogAnchor(content, bar) {
        if (!content) return null;
        const contentRect = content.getBoundingClientRect();
        if (!contentRect.width) return null;
        const zoom = Number(W.Engine?.zoomFactor) || (content.offsetWidth ? contentRect.width / content.offsetWidth : 1) || 1;
        const contentWidth = content.offsetWidth || (contentRect.width / zoom);
        const contentHeight = content.offsetHeight || (contentRect.height / zoom);
        const barWidth = (bar?.offsetWidth) || document.querySelector('.rp-topbar-relog')?.offsetWidth || 100;
        const barHeight = (bar?.offsetHeight) || document.querySelector('.rp-topbar-relog')?.offsetHeight || 26;

        const hud = content.querySelector('.hud-container');
        if (hud) {
            const hudCs = getComputedStyle(hud);
            const hudRect = hud.getBoundingClientRect();
            const hudVisible = hudCs.display !== 'none'
                && hudCs.visibility !== 'hidden'
                && hudRect.width > 40
                && hudRect.height > 10
                && hudRect.top < contentRect.bottom + 40
                && hudRect.right < contentRect.right - 60
                && hudRect.left > contentRect.left + 60;
            if (hudVisible) {
                return {
                    baseLeft: (hudRect.right - contentRect.left) / zoom + 10,
                    baseTop: DEFAULT_TOPBAR_TOP,
                    contentWidth,
                    barWidth
                };
            }
        }

        let safeMin = 8;
        let safeMax = Math.max(8, contentWidth - 8);
        const topLeftBar = content.querySelector('.main-buttons-container.top-left');
        if (topLeftBar) {
            const csL = getComputedStyle(topLeftBar);
            const rL = topLeftBar.getBoundingClientRect();
            if (csL.display !== 'none' && csL.visibility !== 'hidden' && rL.width > 0) {
                safeMin = Math.max(safeMin, (rL.right - contentRect.left) / zoom + 8);
            }
        }
        const topRightBar = content.querySelector('.main-buttons-container.top-right');
        if (topRightBar) {
            const csR = getComputedStyle(topRightBar);
            const rR = topRightBar.getBoundingClientRect();
            if (csR.display !== 'none' && csR.visibility !== 'hidden' && rR.width > 0) {
                safeMax = Math.min(safeMax, (rR.left - contentRect.left) / zoom - 8);
            }
        }
        const centered = Math.round((safeMin + safeMax - barWidth) / 2);
        const baseLeft = Math.max(8, Math.min(Math.max(8, contentWidth - barWidth - 8), Math.max(safeMin, centered)));
        const baseTop = (contentHeight > 0 && contentHeight <= 54)
            ? Math.max(2, Math.round((contentHeight - barHeight) / 2))
            : DEFAULT_TOPBAR_TOP;
        return { baseLeft, baseTop, contentWidth, barWidth };
    }

    function getTopbarRelogXBounds() {
        const content = document.querySelector('.top.positioner .content');
        const anchor = getTopbarRelogAnchor(content, document.querySelector('.rp-topbar-relog'));
        if (anchor) {
            return {
                minX: -Math.round(anchor.baseLeft),
                maxX: Math.max(200, Math.round(anchor.contentWidth - anchor.baseLeft - anchor.barWidth))
            };
        }
        return { minX: -1600, maxX: 1600 };
    }

    function positionTopbarRelog(bar) {
        const pos = loadTopbarRelogPos();
        const anchor = getTopbarRelogAnchor(bar?.parentElement, bar);
        if (!anchor) {
            bar.style.top = `${DEFAULT_TOPBAR_TOP + pos.y}px`;
            return;
        }
        bar.style.top = `${anchor.baseTop + pos.y}px`;
        const maxLeft = Math.max(0, anchor.contentWidth - Math.min(anchor.barWidth, 48));
        const left = Math.max(0, Math.min(maxLeft, Math.round(anchor.baseLeft + pos.x)));
        bar.style.left = `${left}px`;
    }

    function refreshTopbarRelog() {
        const existing = document.querySelector('.rp-topbar-relog');
        const E = W.Engine;
        if (!isTopbarRelogEnabled() || !E?.allInit) {
            if (existing) existing.remove();
            return;
        }

        const topContent = document.querySelector('.top.positioner .content');
        const list = E.characterList?.getList?.();
        if (!topContent || !Array.isArray(list) || !list.length) return;

        installRelogAvatarStyles();
        const currentWorld = E.worldConfig?.getWorldName?.() || '';
        const worlds = Array.from(new Set(list.map(c => c.world).filter(Boolean)));
        if (!topbarSelectedWorld || !worlds.includes(topbarSelectedWorld)) {
            topbarSelectedWorld = currentWorld && worlds.includes(currentWorld) ? currentWorld : (worlds[0] || '');
        }

        const chars = list
            .filter(c => String(c.world) === String(topbarSelectedWorld))
            .slice()
            .sort((a, b) => a.lvl - b.lvl || a.nick.localeCompare(b.nick));

        let records = [];
        try { records = getRecords(); } catch (_) {}

        let bar = existing;
        if (!bar || bar.parentElement !== topContent) {
            if (existing) existing.remove();
            bar = document.createElement('div');
            bar.className = 'rp-topbar-relog';
            bar.innerHTML = `
                <div class="rp-topbar-chars"></div>
                <div class="rp-topbar-dots" title="Światy / Wyloguj">⋮</div>
            `;
            bar.querySelector('.rp-topbar-dots').addEventListener('click', (e) => {
                const eng = W.Engine;
                const charList = eng?.characterList?.getList?.() || [];
                const worldList = Array.from(new Set(charList.map(c => c.world).filter(Boolean)));
                if (typeof eng?.interface?.showPopupMenu === 'function') {
                    const menu = worldList.map((w) => [
                        w.charAt(0).toUpperCase() + w.slice(1),
                        () => {
                            topbarSelectedWorld = w;
                            refreshTopbarRelog();
                        },
                        w === topbarSelectedWorld ? { button: { cls: 'rp-world-active' } } : undefined
                    ]);
                    menu.push([
                        '<span style="color:#f04848;">Wyloguj</span>',
                        () => {
                            if (typeof eng.changePlayer?.logout === 'function') {
                                eng.changePlayer.logout();
                            } else if (typeof W._g === 'function' && !eng.logOff) {
                                W._g('logoff&a=start');
                            }
                        }
                    ]);
                    eng.interface.showPopupMenu(menu, e, { header: 'Światy' });
                }
            });
            topContent.appendChild(bar);
        }

        const charsWrap = bar.querySelector('.rp-topbar-chars');
        const renderKey = `${topbarSelectedWorld}|${chars.map(c => c.id).join(',')}`;
        if (charsWrap.dataset.renderKey !== renderKey) {
            charsWrap.dataset.renderKey = renderKey;
            charsWrap.innerHTML = '';

            chars.forEach((charData) => {
                const isCurrent = Number(E.hero?.d?.id) === Number(charData.id);
                let avatar = null;
                if (typeof E.characterList?.createCharacterAvatar === 'function') {
                    avatar = E.characterList.createCharacterAvatar(charData, {
                        cssClass: isCurrent ? 'rp-topbar-char rp-current' : 'rp-topbar-char',
                        currentDisabled: false,
                        onClickCallback: () => {
                            if (Number(E.hero?.d?.id) === Number(charData.id)) return;
                            if (!E.changePlayer && typeof E.interface?.initChangePlayer === 'function') {
                                E.interface.initChangePlayer();
                                E.changePlayer?.closePanel?.();
                            }
                            if (typeof E.changePlayer?.changePlayer === 'function') {
                                E.changePlayer.changePlayer(charData.id);
                            } else if (typeof W._g === 'function') {
                                W._g('logoff&a=start');
                            }
                        }
                    });
                }
                if (!avatar) return;
                avatar.__rpCharData = charData;
                const record = records.find(item =>
                    String(item.id) === String(charData.id) &&
                    String(item.world).toLowerCase() === String(charData.world).toLowerCase()
                ) || null;
                applyRelogAvatarStatus(avatar, record, charData.lvl, charData);
                charsWrap.appendChild(avatar);
            });
        } else {
            charsWrap.querySelectorAll('.rp-topbar-char').forEach((avatar) => {
                const charData = avatar.__rpCharData;
                if (!charData) return;
                avatar.classList.toggle('rp-current', Number(E.hero?.d?.id) === Number(charData.id));
                const record = records.find(item =>
                    String(item.id) === String(charData.id) &&
                    String(item.world).toLowerCase() === String(charData.world).toLowerCase()
                ) || null;
                applyRelogAvatarStatus(avatar, record, charData.lvl, charData);
            });
        }

        positionTopbarRelog(bar);
        refreshRelogE2Only();
    }

    function refreshRelogAvatarDecorations() {
        refreshTopbarRelog();
        const avatars = document.querySelectorAll('.relogger-window .relogger__one-character');
        if (!avatars.length) return;

        let records = [];
        try {
            records = getRecords();
        } catch (error) {
            console.error('[RopuchAddons] Nie udało się odczytać statusów avatarów:', error);
        }

        avatars.forEach(avatar => {
            const character = getRelogCharacter(avatar);
            if (!character) return;
            const record = records.find(item =>
                String(item.id) === String(character.id) &&
                String(item.world).toLowerCase() === String(character.world).toLowerCase()
            ) || null;
            applyRelogAvatarStatus(avatar, record, character.lvl, character);
        });
    }

    function updateRelogTooltip(avatar) {
        const character = getRelogCharacter(avatar);
        if (!character) return;

        let record = null;
        try {
            record = getRecords().find(item =>
                String(item.id) === String(character.id) &&
                String(item.world).toLowerCase() === String(character.world).toLowerCase()
            ) || null;
        } catch (error) {
            console.error('[RopuchAddons] Nie udało się odczytać statusów do dymku:', error);
        }

        const now = Date.now();
        const cfgObj = loadActivityCfg();
        const numericLevel = Number(character.lvl) || Number(record?.level) || null;
        applyRelogAvatarStatus(avatar, record, numericLevel, character);
        const level = numericLevel || '?';
        const trackedDefs = getTrackedDefinitions(cfgObj);
        const lines = trackedDefs.map((def) => {
            const ok = isActivityApplicable(def.key, numericLevel);
            const rawStatus = getEffectiveActivityStatus(record, def.key);
            const meta = getActivityDisplayMeta(record, def);
            const isOrange = isActivityOrange(record, def);
            const effStatus = (def.key === 'goodDeed' && meta?.limitHit) ? true : rawStatus;
            return `${escapeHtml(def.label)}: <b style="color:${statusColor(effStatus, ok, isOrange)}">${statusText(rawStatus, ok, def.minLevel, meta)}</b>`;
        });
        const e2Matches = cfgObj.e2RelogEnabled ? getMatchedE2sForChar(character, cfgObj, now) : [];
        const e2Lines = e2Matches.map(item => describeE2TooltipLine(item, now, cfgObj.e2CountdownMode, cfgObj));
        const tip = `<b>${escapeHtml(character.nick)} (${level} lvl)</b>` +
            (lines.length ? `<br>${lines.join('<br>')}` : '') +
            (e2Lines.length ? `<br><span style="display:block;border-top:1px solid rgba(255,255,255,.15);margin:4px 0 3px;"></span>${e2Lines.join('<span style="display:block;height:3px;"></span>')}` : '') +
            (record?.scannedAt ? `<br><small>Odczyt: ${new Date(record.scannedAt).toLocaleString('pl-PL')}</small>` : '');

        if (avatar.__rpLastTip === tip) return;
        avatar.__rpLastTip = tip;
        if (typeof W.$ === 'function' && typeof W.$.fn?.tip === 'function') {
            W.$(avatar).tip(tip);
        } else {
            avatar.title = tip.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '');
        }
    }

    function observeRelogWindow() {
        if (!document.documentElement || typeof MutationObserver !== 'function') return;
        let discoveryObserver;
        const connectToAlertLayer = () => {
            const layer = W.Engine?.interface?.get$alertsLayer?.();
            const alertLayerElement = layer?.[0] ||
                (layer?.nodeType === 1 ? layer : null) ||
                document.querySelector('.alerts-layer');
            if (!alertLayerElement) return false;

            discoveryObserver?.disconnect();
            const relogObserver = new MutationObserver(mutations => {
                const relogAdded = mutations.some(mutation =>
                    Array.from(mutation.addedNodes).some(node =>
                        node.nodeType === 1 &&
                        (node.matches?.('.relogger-window') || node.querySelector?.('.relogger-window'))
                    )
                );
                if (relogAdded) requestAnimationFrame(refreshRelogAvatarDecorations);
            });
            relogObserver.observe(alertLayerElement, { childList: true });
            refreshRelogAvatarDecorations();
            return true;
        };

        if (connectToAlertLayer()) return;
        discoveryObserver = new MutationObserver(() => {
            if (connectToAlertLayer()) discoveryObserver.disconnect();
        });
        discoveryObserver.observe(document.body || document.documentElement, { childList: true, subtree: true });
    }

    function initMainPortalActivityBadges() {
        const installPortalStyles = () => {
            if (document.getElementById('rp-portal-activity-css')) return;
            const st = document.createElement('style');
            st.id = 'rp-portal-activity-css';
            st.textContent = `
                #charlist .charc,
                #charlist .charcs {
                    position: relative !important;
                }
                .rp-portal-statusbars {
                    position: absolute;
                    z-index: 5;
                    bottom: 4px;
                    left: 50%;
                    transform: translateX(-50%);
                    width: 44px;
                    height: 10px;
                    padding: 1px 2px;
                    background: rgba(12, 10, 8, 0.82);
                    border: 1px solid rgba(0, 0, 0, 0.95);
                    border-radius: 3px;
                    box-sizing: border-box;
                    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.65);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 2px;
                    pointer-events: none;
                }
                .rp-portal-statusbars span {
                    display: block;
                    flex: 1;
                    height: 6px;
                    border: 1px solid rgba(0, 0, 0, 0.85);
                    border-radius: 2px;
                    box-sizing: border-box;
                }
            `;
            (document.head || document.documentElement).appendChild(st);
        };

        const getPortalRecordMap = () => {
            const map = new Map();
            let accounts = {};
            try { accounts = getStoredAccounts(); } catch (_) {}
            Object.values(accounts).forEach((rows) => {
                if (!Array.isArray(rows)) return;
                rows.forEach((rec) => {
                    if (!rec || !rec.name || !rec.world) return;
                    const key = `${String(rec.name).trim().toLowerCase()}::${String(rec.world).trim().toLowerCase()}`;
                    const prev = map.get(key);
                    if (!prev || (Number(rec.scannedAt) || 0) > (Number(prev.scannedAt) || 0)) {
                        map.set(key, rec);
                    }
                });
            });
            return map;
        };

        const decoratePortalCharacters = () => {
            const charlist = document.getElementById('charlist');
            if (!charlist) return;
            const tiles = charlist.querySelectorAll('.charc, .charcs');
            if (!tiles.length) return;

            installPortalStyles();
            const recordMap = getPortalRecordMap();

            tiles.forEach((tile) => {
                const cimg = tile.querySelector('.cimg');
                if (!cimg) return;
                if (!cimg.dataset.rpBaseTip) {
                    cimg.dataset.rpBaseTip = cimg.getAttribute('tip') || '';
                }
                const baseTip = cimg.dataset.rpBaseTip;
                if (!baseTip) return;

                const nick = baseTip.match(/<b>([^<]+)<\/b>/i)?.[1]?.trim() || '';
                const world = baseTip.match(/(?:World|Świat)\s*:\s*([^<\n]+)/i)?.[1]?.trim() || '';
                const lvl = Number(baseTip.match(/(?:Lvl|Poziom)\s*:\s*(\d+)/i)?.[1] || tile.querySelector('.clvl')?.textContent?.trim() || 0) || null;
                if (!nick || !world) return;

                const record = recordMap.get(`${nick.toLowerCase()}::${world.toLowerCase()}`) || null;
                const effectiveLevel = Number(lvl) || Number(record?.level) || null;
                const cfgObj = loadActivityCfg();
                const trackedDefs = getTrackedDefinitions(cfgObj);

                let barsWrap = tile.querySelector(':scope > .rp-portal-statusbars');
                if (!barsWrap) {
                    barsWrap = document.createElement('span');
                    barsWrap.className = 'rp-portal-statusbars';
                    tile.appendChild(barsWrap);
                }

                const deedLimit = isDeedLimitReached(record);
                if (!trackedDefs.length || (cfgObj.hideDone && isRecordAllDone(record, effectiveLevel, trackedDefs))) {
                    barsWrap.style.display = 'none';
                } else {
                    barsWrap.style.display = 'flex';
                    if (barsWrap.children.length !== trackedDefs.length) {
                        barsWrap.innerHTML = trackedDefs.map(() => '<span></span>').join('');
                    }
                    const bars = barsWrap.querySelectorAll(':scope > span');
                    trackedDefs.forEach((def, idx) => {
                        if (!bars[idx]) return;
                        const applicable = isActivityApplicable(def.key, effectiveLevel);
                        const rawVal = getEffectiveActivityStatus(record, def.key);
                        const effVal = (def.key === 'goodDeed' && deedLimit) ? true : rawVal;
                        const isOrange = isActivityOrange(record, def);
                        bars[idx].style.background = statusColor(effVal, applicable, isOrange);
                        bars[idx].style.opacity = applicable ? '1' : '0.35';
                    });
                }

                const statusLines = trackedDefs.map((def) => {
                    const ok = isActivityApplicable(def.key, effectiveLevel);
                    const rawVal = getEffectiveActivityStatus(record, def.key);
                    const meta = getActivityDisplayMeta(record, def);
                    const isOrange = isActivityOrange(record, def);
                    const effVal = (def.key === 'goodDeed' && meta?.limitHit) ? true : rawVal;
                    return `<br />${escapeHtml(def.label)}: <span style="font-weight:bold;color:${statusColor(effVal, ok, isOrange)}">${statusText(rawVal, ok, def.minLevel, meta)}</span>`;
                }).join('') +
                (record?.scannedAt ? `<br /><small>Odczyt: ${new Date(record.scannedAt).toLocaleString('pl-PL')}</small>` : '');

                cimg.setAttribute('tip', baseTip + statusLines);
            });
        };

        const start = () => {
            decoratePortalCharacters();
            const charlist = document.getElementById('charlist');
            if (charlist && typeof MutationObserver === 'function') {
                let scheduled = false;
                const obs = new MutationObserver(() => {
                    if (scheduled) return;
                    scheduled = true;
                    requestAnimationFrame(() => {
                        scheduled = false;
                        decoratePortalCharacters();
                    });
                });
                obs.observe(charlist, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
            }
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', start, { once: true });
        } else {
            start();
        }
    }

    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) {
        initMainPortalActivityBadges();
        return;
    }

    if (document.documentElement) observeRelogWindow();
    else document.addEventListener('DOMContentLoaded', observeRelogWindow, { once: true });

    window.addEventListener('resize', () => {
        const updatePos = () => {
            const bar = document.querySelector('.rp-topbar-relog');
            if (bar) positionTopbarRelog(bar);
        };
        requestAnimationFrame(updatePos);
        setTimeout(updatePos, 80);
    });

    const topbarInitTimer = setInterval(() => {
        if (!W.Engine?.allInit) return;
        const list = W.Engine?.characterList?.getList?.();
        if (!Array.isArray(list) || !list.length) return;
        clearInterval(topbarInitTimer);
        initRelogE2Bridge();
        refreshTopbarRelog();
    }, 500);

    document.addEventListener('mouseover', event => {
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const avatar = target.closest('.relogger__one-character, .rp-topbar-char');
        if (!avatar || (!avatar.closest('.relogger-window') && !avatar.closest('.rp-topbar-relog'))) return;
        hoveredRelogAvatar = avatar;
        updateRelogTooltip(avatar);
    }, true);

    document.addEventListener('mouseout', event => {
        if (!hoveredRelogAvatar) return;
        const target = event.target;
        if (!target || typeof target.closest !== 'function') return;
        const avatar = target.closest('.relogger__one-character, .rp-topbar-char');
        if (avatar !== hoveredRelogAvatar) return;
        const toEl = event.relatedTarget;
        if (toEl && avatar.contains(toEl)) return;
        hoveredRelogAvatar = null;
    }, true);

    function renderPane(container) {
        activePane = container;
        let records = [];
        let readError = '';
        try {
            records = getRecords();
        } catch (error) {
            readError = error.message || String(error);
            console.error('[RopuchAddons] Nie udało się odczytać zapisanych danych:', error);
        }

        const cfgObj = loadActivityCfg();
        const topbarPos = loadTopbarRelogPos();
        const topbarXBounds = getTopbarRelogXBounds();
        const topbarEnabled = isTopbarRelogEnabled();
        const trackedDefs = getTrackedDefinitions(cfgObj);
        const discovered = loadDiscoveredActivities();
        const worlds = Array.from(new Set(records.map(record => record.world).filter(Boolean))).sort((a, b) => a.localeCompare(b, 'pl'));
        if (selectedWorld !== '*' && !worlds.includes(selectedWorld)) selectedWorld = '*';
        const visibleRecords = records
            .filter(record => selectedWorld === '*' || record.world === selectedWorld)
            .sort((a, b) => String(a.world).localeCompare(String(b.world), 'pl') || String(a.name).localeCompare(String(b.name), 'pl'));
        const clearLabel = selectedWorld === '*'
            ? 'Wyczyść wszystkie'
            : `Wyczyść (${escapeHtml(selectedWorld)})`;
        const summaryCountsHtml = trackedDefs.map(def => {
            const cnt = records.filter(record => {
                if (def.key === 'goodDeed' && isDeedLimitReached(record)) return true;
                return getEffectiveActivityStatus(record, def.key) === true;
            }).length;
            return `<span>${escapeHtml(def.shortLabel)}: <b>${cnt}</b></span>`;
        }).join('');
        const worldOptions = ['<option value="*">Wszystkie światy</option>']
            .concat(worlds.map(world => `<option value="${escapeHtml(world)}"${selectedWorld === world ? ' selected' : ''}>${escapeHtml(world)}</option>`))
            .join('');
        const gridCols = trackedDefs.length
            ? `minmax(72px,1fr) repeat(${trackedDefs.length}, 58px)`
            : '1fr';
        const headerColsHtml = trackedDefs.map(def => `<span title="${escapeHtml(def.label)}">${escapeHtml(def.shortLabel)}</span>`).join('');
        const rowsHtml = visibleRecords.length
            ? visibleRecords.map(record => {
                const character = W.Engine?.characterList?.getCharacter?.(record.id);
                const numericLevel = Number(record.level) || Number(character?.lvl) || null;
                const level = numericLevel || '?';
                const scannedAt = record.scannedAt ? new Date(record.scannedAt).toLocaleString('pl-PL') : 'Brak daty odczytu';
                const cellsHtml = trackedDefs.map(def => {
                    const applicable = isActivityApplicable(def.key, numericLevel);
                    const val = getEffectiveActivityStatus(record, def.key);
                    const meta = getActivityDisplayMeta(record, def);
                    return `<span>${statusBadge(val, applicable, def.minLevel, meta)}</span>`;
                }).join('');
                return `
                <div title="Odczyt: ${escapeHtml(scannedAt)}" style="display:grid;grid-template-columns:${gridCols};gap:4px;align-items:center;padding:7px 4px;border-bottom:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.018);">
                    <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><b>${escapeHtml(record.name)}</b><small style="display:block;color:#b8b8b8;white-space:nowrap;">${escapeHtml(record.world)} · <b>${escapeHtml(level)} lvl</b></small></span>
                    ${cellsHtml}
                </div>`;
            })
                .join('')
            : '<div style="padding:8px;color:#aaa;">Brak zapisanych wyników dla tego filtra.</div>';

        const customChipsHtml = cfgObj.customActivities.length
            ? cfgObj.customActivities.map(rule => `
                <span style="display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border:1px solid rgba(255,255,255,.18);border-radius:3px;background:rgba(255,255,255,.05);font-size:11px;">
                    <span><b>${escapeHtml(rule.label)}</b> <span style="color:#9a9a9a;">(${escapeHtml(rule.pattern)})</span></span>
                    <button type="button" data-rp-rename-custom="${escapeHtml(rule.id)}" title="Zmień nazwę" style="background:none;border:none;color:#b8d4ff;cursor:pointer;font-size:11px;padding:0 2px;">✎</button>
                    <button type="button" data-rp-del-custom="${escapeHtml(rule.id)}" title="Usuń" style="background:none;border:none;color:#f07070;cursor:pointer;font-weight:bold;padding:0 2px;">×</button>
                </span>`).join('')
            : '<span style="color:#888;font-size:11px;">Brak własnych aktywności (np. Questy).</span>';

        const discoveredCats = Array.from(new Set(discovered.map(d => d.category).filter(Boolean)));
        const discoveredOptsHtml = ['<option value="">— wybierz kategorię lub aktywność —</option>']
            .concat(discoveredCats.map(cat => `<option value="${escapeHtml(cat)}">[Kategoria] ${escapeHtml(cat)}</option>`))
            .concat(discovered.map(d => {
                const label = d.category ? `${d.name} [${d.category}]` : d.name;
                return `<option value="${escapeHtml(d.name)}">${escapeHtml(label)}</option>`;
            }))
            .join('');

        container.innerHTML = `
            <div class="opt-header interface-element-header-3">Checklista postaci</div>
            <div class="rp-card">
                <div class="rp-row" style="justify-content:space-between;">
                    <span style="color:#aaa;font-size:11px;">Przy każdym logowaniu lub relogowaniu skanowane są wszystkie postacie dostępne na aktualnym świecie.</span>
                    <button type="button" class="rp-btn" data-rp-scan ${activeScan ? 'disabled' : ''}>${activeScan ? 'Zczytywanie...' : 'Zczytaj ten świat'}</button>
                </div>
                <div style="color:#888;font-size:10px;">Paski na relogu / belce / stronie głównej odpowiadają kolejności wybranych aktywności (zielony = zrobione, pomarańczowy = w trakcie, czerwony = do zrobienia, szary = brak danych).</div>
                <label class="rp-check-row" style="margin-top:6px;">
                    <input type="checkbox" id="rp-act-hide-done" ${cfgObj.hideDone ? 'checked' : ''}>
                    <span>Ukryj paski po zakończeniu (chowa paski na awatarach, gdy wszystko zrobione)</span>
                </label>
                <div class="rp-sep"></div>
                <div style="font-size:11px;color:#ccc;margin-bottom:4px;"><b>Śledzone aktywności:</b></div>
                <div class="rp-row" style="gap:12px;">
                    <label class="rp-check-row"><input type="checkbox" id="rp-act-track-e3" ${cfgObj.trackElite3 ? 'checked' : ''}><span>Elita III</span></label>
                </div>
                <div class="rp-row" style="margin-top:4px;gap:6px;flex-wrap:wrap;">${customChipsHtml}</div>
                <div class="rp-row" style="margin-top:6px;gap:4px;">
                    <select id="rp-act-discovered" style="max-width:195px;">${discoveredOptsHtml}</select>
                    <input type="text" id="rp-act-custom-label" placeholder="Nazwa (np. Questy)" style="width:115px;">
                    <input type="text" id="rp-act-custom-pattern" placeholder="Fraza (np. quest)" style="width:115px;">
                    <button type="button" class="rp-btn secondary" id="rp-act-add-custom">Dodaj</button>
                </div>
                <div class="rp-row" style="margin-top:7px;">
                    <span>Postacie: <b>${records.length}</b></span>
                    ${summaryCountsHtml}
                </div>
                <div class="rp-sep"></div>
                <div data-rp-progress style="min-height:16px;color:#b9d6a8;font-size:11px;">${escapeHtml(activeScan?.status || lastScanStatus || readError)}</div>
            </div>
            <div class="rp-card">
                <div class="rp-row">
                    <label for="rp-calendar-world-filter">Świat:</label>
                    <select id="rp-calendar-world-filter">${worldOptions}</select>
                    <button type="button" class="rp-btn danger" data-rp-clear>${clearLabel}</button>
                </div>
                <div style="display:grid;grid-template-columns:${gridCols};gap:4px;padding:5px 4px 6px;font-weight:bold;color:#ddd;text-align:center;border-bottom:1px solid rgba(255,255,255,.12);">
                    <span style="text-align:left;">Postać / świat</span>${headerColsHtml}
                </div>
                ${rowsHtml}
            </div>`;

        const scanButton = container.querySelector('[data-rp-scan]');
        if (scanButton) scanButton.addEventListener('click', startWorldScan);

        const bindActChk = (selector, prop) => {
            const el = container.querySelector(selector);
            if (!el) return;
            el.addEventListener('change', () => {
                const next = loadActivityCfg();
                next[prop] = el.checked;
                saveActivityCfg(next);
                refreshRelogAvatarDecorations();
                renderPane(container);
            });
        };
        bindActChk('#rp-act-hide-done', 'hideDone');
        bindActChk('#rp-act-track-e3', 'trackElite3');

        const discSel = container.querySelector('#rp-act-discovered');
        const labelInput = container.querySelector('#rp-act-custom-label');
        const patternInput = container.querySelector('#rp-act-custom-pattern');
        if (discSel && labelInput && patternInput) {
            discSel.addEventListener('change', () => {
                if (!discSel.value) return;
                labelInput.value = discSel.value;
                patternInput.value = discSel.value;
            });
        }

        const addCustomBtn = container.querySelector('#rp-act-add-custom');
        if (addCustomBtn && labelInput && patternInput) {
            addCustomBtn.addEventListener('click', () => {
                const pattern = patternInput.value.trim();
                const label = labelInput.value.trim() || pattern;
                if (!pattern) return;
                const next = loadActivityCfg();
                next.customActivities.push({
                    id: `custom_${Date.now().toString(36)}`,
                    label,
                    pattern
                });
                saveActivityCfg(next);
                scheduleCurrentCharacterRefresh(80);
                refreshRelogAvatarDecorations();
                renderPane(container);
            });
        }

        container.querySelectorAll('[data-rp-rename-custom]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-rp-rename-custom');
                const next = loadActivityCfg();
                const rule = next.customActivities.find(r => r.id === id);
                if (!rule) return;
                const newLabel = W.prompt('Nowa nazwa aktywności:', rule.label || rule.pattern);
                if (newLabel === null) return;
                const trimmed = newLabel.trim();
                if (!trimmed) return;
                rule.label = trimmed;
                saveActivityCfg(next);
                refreshRelogAvatarDecorations();
                renderPane(container);
            });
        });

        container.querySelectorAll('[data-rp-del-custom]').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-rp-del-custom');
                const next = loadActivityCfg();
                next.customActivities = next.customActivities.filter(r => r.id !== id);
                saveActivityCfg(next);
                refreshRelogAvatarDecorations();
                renderPane(container);
            });
        });

        const worldFilter = container.querySelector('#rp-calendar-world-filter');
        if (worldFilter) worldFilter.addEventListener('change', () => {
            selectedWorld = worldFilter.value;
            renderPane(container);
        });

        const clearButton = container.querySelector('[data-rp-clear]');
        if (clearButton) clearButton.addEventListener('click', () => {
            const targetWorld = worldFilter ? worldFilter.value : selectedWorld;
            const confirmMsg = targetWorld === '*'
                ? 'Usunąć zapisane wyniki tego konta ze wszystkich światów?'
                : `Usunąć zapisane wyniki tego konta dla świata ${targetWorld}?`;
            if (!W.confirm(confirmMsg)) return;
            try {
                const accountId = getAccountId();
                if (!accountId) throw new Error('Nie można ustalić konta gry.');
                const accounts = getStoredAccounts();
                if (targetWorld === '*') {
                    delete accounts[accountId];
                    clearWorldScanMeta(accountId, '*');
                    lastScanStatus = 'Usunięto zapisane wyniki ze wszystkich światów.';
                    console.info('[RopuchAddons][Aktywności] Wyczyszczono zapisane wyniki dla wszystkich światów.');
                } else {
                    const currentRows = Array.isArray(accounts[accountId]) ? accounts[accountId] : [];
                    const worldKey = targetWorld.toLowerCase();
                    const remainingRows = currentRows.filter(record =>
                        String(record?.world || '').toLowerCase() !== worldKey
                    );
                    const removedCount = currentRows.length - remainingRows.length;
                    if (remainingRows.length) accounts[accountId] = remainingRows;
                    else delete accounts[accountId];
                    clearWorldScanMeta(accountId, targetWorld);
                    lastScanStatus = `Usunięto ${removedCount} zapisanych wyników dla świata ${targetWorld}.`;
                    console.info(`[RopuchAddons][Aktywności] Wyczyszczono świat "${targetWorld}": usunięto ${removedCount}, pozostało ${remainingRows.length}.`);
                }
                saveStoredAccounts(accounts);
                refreshRelogAvatarDecorations();
                renderPane(container);
            } catch (error) {
                console.error('[RopuchAddons] Nie udało się wyczyścić wyników:', error);
                lastScanStatus = `Błąd czyszczenia: ${error.message || error}`;
                renderPane(container);
            }
        });

        if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
    }

    let lastScanStatus = '';

    function renderE2RelogPane(container) {
        const cfgObj = loadActivityCfg();
        const topbarPos = loadTopbarRelogPos();
        const topbarXBounds = getTopbarRelogXBounds();
        const topbarEnabled = isTopbarRelogEnabled();
        const currentWorld = String(W.Engine?.worldConfig?.getWorldName?.() || '').trim().toLowerCase();
        const allCharList = Array.isArray(W.Engine?.characterList?.getList?.()) ? W.Engine.characterList.getList().slice() : [];
        const charList = currentWorld
            ? allCharList.filter(c => String(c.world || '').trim().toLowerCase() === currentWorld)
            : allCharList.slice();
        charList.sort((a, b) => (Number(a.lvl) || 0) - (Number(b.lvl) || 0) || String(a.nick).localeCompare(String(b.nick), 'pl'));
        const charOpts = charList.map(c => {
            const ck = makeRelogCharKey(c.world, c.id);
            return `<option value="${escapeHtml(ck)}">${escapeHtml(c.nick)} (${c.lvl}${shortCharProf(c.prof)})</option>`;
        }).join('');
        const buildKnownE2OptionsForChar = (ck) => {
            const targetChar = charList.find(c => makeRelogCharKey(c.world, c.id) === ck) || null;
            const charLvl = Number(targetChar?.lvl) || 0;
            const names = Array.from(relogE2KnownNames).filter(name => {
                if (!charLvl) return true;
                const e2Lvl = relogE2KnownLevels.get(name);
                if (!Number.isFinite(e2Lvl) || e2Lvl <= 0) return true;
                return e2Lvl >= charLvl - 13 && e2Lvl <= charLvl + 40;
            });
            names.sort((a, b) => {
                const la = relogE2KnownLevels.get(a) || 0;
                const lb = relogE2KnownLevels.get(b) || 0;
                if (la !== lb) return la - lb;
                return a.localeCompare(b, 'pl');
            });
            return names.map(n => {
                const l = relogE2KnownLevels.get(n);
                return `<option value="${escapeHtml(n)}">${Number.isFinite(l) && l > 0 ? `${l} lvl` : ''}</option>`;
            }).join('');
        };
        const initialCharKey = charList[0] ? makeRelogCharKey(charList[0].world, charList[0].id) : '';
        const knownNamesOpts = buildKnownE2OptionsForChar(initialCharKey);
        const lastMaps = loadLastMapByChar();
        const manualMap = cfgObj.manualE2ByChar || {};
        const manualRows = Object.entries(manualMap).map(([ck, names]) => {
            const cObj = allCharList.find(c => makeRelogCharKey(c.world, c.id) === ck);
            const cLabel = cObj ? `${cObj.nick} (${cObj.lvl}${shortCharProf(cObj.prof)})` : ck;
            const mapHint = lastMaps[ck] ? ` <span style="color:#888;font-size:10px;">[${escapeHtml(lastMaps[ck])}]</span>` : '';
            const chips = (names || []).map((name, idx) => `
                <span style="display:inline-flex;align-items:center;gap:4px;padding:1px 6px;border:1px solid rgba(255,255,255,.18);border-radius:3px;background:rgba(255,255,255,.06);font-size:11px;">
                    <span>${escapeHtml(name)}</span>
                    <button type="button" data-rp-e2-del-char="${escapeHtml(ck)}" data-rp-e2-del-idx="${idx}" title="Usuń E2" style="background:none;border:none;color:#f07070;cursor:pointer;font-weight:bold;padding:0 2px;">×</button>
                </span>`).join('');
            return `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.06);">
                <b style="font-size:11px;min-width:110px;">${escapeHtml(cLabel)}</b>${chips}${mapHint}
            </div>`;
        }).join('') || '<div style="color:#888;font-size:11px;padding-top:4px;">Brak ręcznie przypisanych E2 (automatycznie czyta z okna <b>Timer</b> i Lootloga po ostatniej mapie).</div>';

        container.innerHTML = `
            <div class="opt-header interface-element-header-3">Better Relog</div>
            <div class="rp-card">
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-calendar-topbar-relog" ${topbarEnabled ? 'checked' : ''}>
                    <span>Pokazuj pasek postaci na górnej belce (szybki relog)</span>
                </label>
                <div class="rp-row" id="rp-topbar-pos-row" style="margin:2px 0 6px 22px;gap:10px;font-size:11px;color:#ccc;${topbarEnabled ? '' : 'opacity:0.5;pointer-events:none;'}">
                    <label style="display:inline-flex;align-items:center;gap:5px;">
                        <span>Lewo/Prawo:</span>
                        <input type="range" id="rp-topbar-pos-x-rng" min="${topbarXBounds.minX}" max="${topbarXBounds.maxX}" step="1" value="${topbarPos.x}" style="width:110px;">
                        <input type="number" id="rp-topbar-pos-x-num" min="${topbarXBounds.minX}" max="${topbarXBounds.maxX}" step="1" value="${topbarPos.x}" style="width:58px;text-align:center;">
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:5px;">
                        <span>Góra/Dół:</span>
                        <input type="range" id="rp-topbar-pos-y-rng" min="-16" max="20" step="1" value="${topbarPos.y}" style="width:90px;">
                        <input type="number" id="rp-topbar-pos-y-num" min="-16" max="20" step="1" value="${topbarPos.y}" style="width:52px;text-align:center;">
                    </label>
                    <button type="button" class="rp-btn secondary" id="rp-topbar-pos-reset" title="Przywróć domyślną pozycję">Reset</button>
                </div>
                <div class="rp-sep"></div>
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-act-show-lvls" ${cfgObj.showCharLevels ? 'checked' : ''}>
                    <span>Pokazuj lvl i profesję nad postacią</span>
                </label>
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-act-e2-enabled" ${cfgObj.e2RelogEnabled ? 'checked' : ''}>
                    <span>Pokazuj timery E2 w dymku i poświatę na zmianie postaci</span>
                </label>
                <label class="rp-check-row" style="margin-left:18px;${cfgObj.e2RelogEnabled ? '' : 'opacity:0.5;pointer-events:none;'}">
                    <input type="checkbox" id="rp-act-e2-auto-loc" ${cfgObj.e2AutoByLocation ? 'checked' : ''}>
                    <span>Dopasuj E2 automatycznie po ostatniej mapie postaci</span>
                </label>
                <div class="rp-row" style="margin:4px 0 2px 22px;gap:6px;flex-wrap:wrap;font-size:11px;color:#ccc;${cfgObj.e2RelogEnabled ? '' : 'opacity:0.5;pointer-events:none;'}">
                    <span>Licz do (E2):</span>
                    <select id="rp-act-e2-mode" class="rp-select">
                        <option value="min"${cfgObj.e2CountdownMode !== 'max' ? ' selected' : ''}>Min</option>
                        <option value="max"${cfgObj.e2CountdownMode === 'max' ? ' selected' : ''}>Max</option>
                    </select>
                    <span style="margin-left:8px;">Priorytet:</span>
                    <select id="rp-act-e2-priority" class="rp-select" title="Kolejność ważności stanów E2 (dla koloru poświaty i sortowania w dymku)">
                        <option value="resp,max,wait"${cfgObj.e2PriorityOrder === 'resp,max,wait' ? ' selected' : ''}>Respi → Po maxie → Nie respi</option>
                        <option value="resp,wait,max"${cfgObj.e2PriorityOrder === 'resp,wait,max' ? ' selected' : ''}>Respi → Nie respi → Po maxie</option>
                        <option value="max,resp,wait"${cfgObj.e2PriorityOrder === 'max,resp,wait' ? ' selected' : ''}>Po maxie → Respi → Nie respi</option>
                        <option value="max,wait,resp"${cfgObj.e2PriorityOrder === 'max,wait,resp' ? ' selected' : ''}>Po maxie → Nie respi → Respi</option>
                        <option value="wait,resp,max"${cfgObj.e2PriorityOrder === 'wait,resp,max' ? ' selected' : ''}>Nie respi → Respi → Po maxie</option>
                        <option value="wait,max,resp"${cfgObj.e2PriorityOrder === 'wait,max,resp' ? ' selected' : ''}>Nie respi → Po maxie → Respi</option>
                    </select>
                </div>
                <div class="rp-row" style="margin:4px 0 2px 22px;gap:10px;flex-wrap:wrap;font-size:11px;color:#ccc;${cfgObj.e2RelogEnabled ? '' : 'opacity:0.5;pointer-events:none;'}">
                    <label style="display:inline-flex;align-items:center;gap:4px;" title="Ile minut po 0:00 (max respie) timer zostaje w dymku i pamięci">
                        <span>Trzymaj po 0:00:</span>
                        <input type="number" id="rp-e2-keep-max-min" min="1" max="120" step="1" value="${cfgObj.e2KeepAfterMaxMin}" style="width:46px;text-align:center;">
                        <span>min</span>
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:4px;" title="Ile minut po 0:00 (max respie) timer jest jeszcze liczony jako Po maxie w kolejności i poświacie avatara (0 = nigdy)">
                        <span>W priorytecie po 0:00:</span>
                        <input type="number" id="rp-e2-prio-max-min" min="0" max="120" step="1" value="${cfgObj.e2PriorityAfterMaxMin}" style="width:46px;text-align:center;">
                        <span>min</span>
                    </label>
                </div>
                <div class="rp-sep"></div>
                <div style="font-size:11px;color:#ccc;margin-bottom:4px;"><b>Kolory poświaty i timera:</b></div>
                <div class="rp-row" style="gap:10px;flex-wrap:wrap;font-size:11px;color:#ccc;${cfgObj.e2RelogEnabled ? '' : 'opacity:0.5;pointer-events:none;'}">
                    <label style="display:inline-flex;align-items:center;gap:4px;">
                        <input type="color" id="rp-e2-col-wait" value="${escapeHtml(cfgObj.e2ColorWait)}" style="width:24px;height:20px;padding:0;border:none;background:none;cursor:pointer;">
                        <span>Nie respi</span>
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:4px;">
                        <input type="color" id="rp-e2-col-resp" value="${escapeHtml(cfgObj.e2ColorResp)}" style="width:24px;height:20px;padding:0;border:none;background:none;cursor:pointer;">
                        <span>Respi</span>
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:4px;">
                        <input type="color" id="rp-e2-col-max" value="${escapeHtml(cfgObj.e2ColorMax)}" style="width:24px;height:20px;padding:0;border:none;background:none;cursor:pointer;">
                        <span>Max</span>
                    </label>
                    <button type="button" class="rp-btn secondary" id="rp-e2-col-reset" title="Przywróć domyślne kolory i poświatę">Reset</button>
                </div>
                <div class="rp-row" style="margin-top:6px;gap:12px;flex-wrap:wrap;font-size:11px;color:#ccc;${cfgObj.e2RelogEnabled ? '' : 'opacity:0.5;pointer-events:none;'}">
                    <label style="display:inline-flex;align-items:center;gap:5px;">
                        <span>Obrys:</span>
                        <input type="range" id="rp-e2-glow-size" min="0" max="3" step="0.5" value="${cfgObj.e2GlowSize}" style="width:70px;">
                        <b id="rp-e2-glow-size-val" style="min-width:26px;">${cfgObj.e2GlowSize}px</b>
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:5px;">
                        <span>Blur:</span>
                        <input type="range" id="rp-e2-glow-blur" min="0" max="12" step="0.5" value="${cfgObj.e2GlowBlur}" style="width:80px;">
                        <b id="rp-e2-glow-blur-val" style="min-width:28px;">${cfgObj.e2GlowBlur}px</b>
                    </label>
                    <label style="display:inline-flex;align-items:center;gap:5px;">
                        <span>Moc:</span>
                        <input type="range" id="rp-e2-glow-strength" min="1" max="3" step="1" value="${cfgObj.e2GlowStrength}" style="width:55px;">
                        <b id="rp-e2-glow-strength-val" style="min-width:14px;">${cfgObj.e2GlowStrength}</b>
                    </label>
                </div>
            </div>
            <div class="opt-header interface-element-header-3">Ręczne E2 per postać</div>
            <div class="rp-card">
                <div style="color:#999;font-size:10px;margin-bottom:6px;">Automatycznie czyta z okna <b>Timer</b> (<code>Character:</code>), następnie ręczne E2, a na końcu z Lootloga po ostatniej mapie postaci.</div>
                <div class="rp-row" style="gap:5px;flex-wrap:wrap;">
                    <select id="rp-e2-manual-char" style="max-width:200px;">${charOpts || '<option value="">Brak listy postaci</option>'}</select>
                    <input type="text" id="rp-e2-manual-name" list="rp-e2-known-names" placeholder="Nazwa E2 (np. Sturdy Maddok)" style="width:190px;">
                    <datalist id="rp-e2-known-names">${knownNamesOpts}</datalist>
                    <button type="button" class="rp-btn secondary" id="rp-e2-manual-add">Dodaj E2</button>
                </div>
                <div style="margin-top:6px;">${manualRows}</div>
            </div>`;

        const topbarToggle = container.querySelector('#rp-calendar-topbar-relog');
        const posRow = container.querySelector('#rp-topbar-pos-row');
        if (topbarToggle) topbarToggle.addEventListener('change', () => {
            setTopbarRelogEnabled(topbarToggle.checked);
            if (posRow) {
                posRow.style.opacity = topbarToggle.checked ? '' : '0.5';
                posRow.style.pointerEvents = topbarToggle.checked ? '' : 'none';
            }
            refreshTopbarRelog();
        });

        const posXRng = container.querySelector('#rp-topbar-pos-x-rng');
        const posXNum = container.querySelector('#rp-topbar-pos-x-num');
        const posYRng = container.querySelector('#rp-topbar-pos-y-rng');
        const posYNum = container.querySelector('#rp-topbar-pos-y-num');
        const posReset = container.querySelector('#rp-topbar-pos-reset');
        const applyPosChange = (nextX, nextY) => {
            const bounds = getTopbarRelogXBounds();
            const x = Math.max(bounds.minX, Math.min(bounds.maxX, Math.round(Number(nextX) || 0)));
            const y = Math.max(-16, Math.min(20, Math.round(Number(nextY) || 0)));
            saveTopbarRelogPos({ x, y });
            if (posXRng) {
                posXRng.min = String(bounds.minX);
                posXRng.max = String(bounds.maxX);
                posXRng.value = String(x);
            }
            if (posXNum) {
                posXNum.min = String(bounds.minX);
                posXNum.max = String(bounds.maxX);
                posXNum.value = String(x);
            }
            if (posYRng) posYRng.value = String(y);
            if (posYNum) posYNum.value = String(y);
            const bar = document.querySelector('.rp-topbar-relog');
            if (bar) positionTopbarRelog(bar);
        };
        if (posXRng && posXNum && posYRng && posYNum) {
            posXRng.addEventListener('input', () => applyPosChange(posXRng.value, posYNum.value));
            posXNum.addEventListener('input', () => {
                if (posXNum.value === '' || posXNum.value === '-') return;
                applyPosChange(posXNum.value, posYNum.value);
            });
            posYRng.addEventListener('input', () => applyPosChange(posXNum.value, posYRng.value));
            posYNum.addEventListener('input', () => {
                if (posYNum.value === '' || posYNum.value === '-') return;
                applyPosChange(posXNum.value, posYNum.value);
            });
        }
        if (posReset) {
            posReset.addEventListener('click', () => applyPosChange(0, 0));
        }

        const bindChk = (sel, key) => {
            const el = container.querySelector(sel);
            if (!el) return;
            el.addEventListener('change', () => {
                const next = loadActivityCfg();
                next[key] = el.checked;
                saveActivityCfg(next);
                if (key === 'e2RelogEnabled' && el.checked) initRelogE2Bridge();
                refreshRelogAvatarDecorations();
                renderE2RelogPane(container);
            });
        };
        bindChk('#rp-act-show-lvls', 'showCharLevels');
        bindChk('#rp-act-e2-enabled', 'e2RelogEnabled');
        bindChk('#rp-act-e2-auto-loc', 'e2AutoByLocation');

        const e2ModeSel = container.querySelector('#rp-act-e2-mode');
        if (e2ModeSel) e2ModeSel.addEventListener('change', () => {
            const next = loadActivityCfg();
            next.e2CountdownMode = e2ModeSel.value === 'max' ? 'max' : 'min';
            saveActivityCfg(next);
            refreshRelogE2Only();
        });

        const e2PrioritySel = container.querySelector('#rp-act-e2-priority');
        if (e2PrioritySel) e2PrioritySel.addEventListener('change', () => {
            const next = loadActivityCfg();
            next.e2PriorityOrder = e2PrioritySel.value;
            saveActivityCfg(next);
            refreshRelogE2Only();
        });

        const bindE2Minutes = (sel, key, minVal, maxVal) => {
            const inp = container.querySelector(sel);
            if (!inp) return;
            inp.addEventListener('input', () => {
                if (inp.value === '') return;
                const v = Math.max(minVal, Math.min(maxVal, Math.round(Number(inp.value) || 0)));
                const next = loadActivityCfg();
                next[key] = v;
                saveActivityCfg(next);
                refreshRelogE2Only();
            });
        };
        bindE2Minutes('#rp-e2-keep-max-min', 'e2KeepAfterMaxMin', 1, 120);
        bindE2Minutes('#rp-e2-prio-max-min', 'e2PriorityAfterMaxMin', 0, 120);

        const bindE2Color = (sel, key) => {
            const inp = container.querySelector(sel);
            if (!inp) return;
            inp.addEventListener('input', () => {
                const next = loadActivityCfg();
                next[key] = inp.value;
                saveActivityCfg(next);
                refreshRelogE2Only();
            });
        };
        bindE2Color('#rp-e2-col-wait', 'e2ColorWait');
        bindE2Color('#rp-e2-col-resp', 'e2ColorResp');
        bindE2Color('#rp-e2-col-max', 'e2ColorMax');

        const bindE2Slider = (sel, valSel, key, suffix = '') => {
            const inp = container.querySelector(sel);
            const valEl = container.querySelector(valSel);
            if (!inp) return;
            inp.addEventListener('input', () => {
                const v = Number(inp.value);
                if (valEl) valEl.textContent = `${v}${suffix}`;
                const next = loadActivityCfg();
                next[key] = v;
                saveActivityCfg(next);
                refreshRelogE2Only();
            });
        };
        bindE2Slider('#rp-e2-glow-size', '#rp-e2-glow-size-val', 'e2GlowSize', 'px');
        bindE2Slider('#rp-e2-glow-blur', '#rp-e2-glow-blur-val', 'e2GlowBlur', 'px');
        bindE2Slider('#rp-e2-glow-strength', '#rp-e2-glow-strength-val', 'e2GlowStrength', '');

        const e2ColReset = container.querySelector('#rp-e2-col-reset');
        if (e2ColReset) e2ColReset.addEventListener('click', () => {
            const next = loadActivityCfg();
            next.e2ColorWait = '#94a3b8';
            next.e2ColorResp = '#f59e0b';
            next.e2ColorMax = '#ef4444';
            next.e2GlowSize = 1;
            next.e2GlowBlur = 2;
            next.e2GlowStrength = 2;
            saveActivityCfg(next);
            refreshRelogE2Only();
            renderE2RelogPane(container);
        });

        const e2AddBtn = container.querySelector('#rp-e2-manual-add');
        const e2CharSel = container.querySelector('#rp-e2-manual-char');
        const e2NameInput = container.querySelector('#rp-e2-manual-name');
        const e2KnownList = container.querySelector('#rp-e2-known-names');
        if (e2CharSel && e2KnownList) {
            e2CharSel.addEventListener('change', () => {
                e2KnownList.innerHTML = buildKnownE2OptionsForChar(e2CharSel.value);
            });
        }
        if (e2AddBtn && e2CharSel && e2NameInput) {
            e2AddBtn.addEventListener('click', () => {
                const ck = e2CharSel.value;
                const name = e2NameInput.value.trim();
                if (!ck || !name) return;
                const next = loadActivityCfg();
                if (!next.manualE2ByChar || typeof next.manualE2ByChar !== 'object') next.manualE2ByChar = {};
                const arr = Array.isArray(next.manualE2ByChar[ck]) ? next.manualE2ByChar[ck].slice() : [];
                const nKey = normE2Key(name);
                if (!arr.some(existing => normE2Key(existing) === nKey)) {
                    arr.push(name);
                    next.manualE2ByChar[ck] = arr;
                    saveActivityCfg(next);
                }
                refreshRelogAvatarDecorations();
                renderE2RelogPane(container);
            });
        }

        container.querySelectorAll('[data-rp-e2-del-char]').forEach(btn => {
            btn.addEventListener('click', () => {
                const ck = btn.getAttribute('data-rp-e2-del-char');
                const idx = Number(btn.getAttribute('data-rp-e2-del-idx'));
                const next = loadActivityCfg();
                if (next.manualE2ByChar && Array.isArray(next.manualE2ByChar[ck])) {
                    next.manualE2ByChar[ck] = next.manualE2ByChar[ck].filter((_, i) => i !== idx);
                    if (!next.manualE2ByChar[ck].length) delete next.manualE2ByChar[ck];
                    saveActivityCfg(next);
                }
                refreshRelogAvatarDecorations();
                renderE2RelogPane(container);
            });
        });
    }

    if (W.__ROPUCH_SETTINGS_HOST__) {
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'calendar-good-deeds',
            titlePl: 'Checklista',
            titleEn: 'Checklist',
            paneClass: 'rp-pane-calendar-good-deeds',
            keywords: ['checklista', 'checklist', 'aktywności', 'elita iii', 'postacie', 'światy', 'kalendarz', 'dobre uczynki'],
            mount: renderPane,
            onOpen: renderPane
        });
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'relog-e2-timers',
            titlePl: 'Better Relog',
            titleEn: 'Better Relog',
            paneClass: 'rp-pane-relog-e2',
            keywords: ['better relog', 'e2', 'elita ii', 'timer', 'relog', 'poświata', 'glow', 'blur', 'lvl', 'poziom', 'zmiana postaci'],
            getEnabled: () => {
                const c = loadActivityCfg();
                return Boolean(c.e2RelogEnabled || c.showCharLevels);
            },
            setEnabled: (val) => {
                const next = loadActivityCfg();
                next.e2RelogEnabled = Boolean(val);
                next.showCharLevels = Boolean(val);
                saveActivityCfg(next);
                if (next.e2RelogEnabled) initRelogE2Bridge();
                refreshRelogAvatarDecorations();
            },
            mount: renderE2RelogPane,
            onOpen: renderE2RelogPane
        });
    }

    let hooksInitialized = false;
    const hookTimer = setInterval(() => {
        if (installActivityHook() && !hooksInitialized) {
            hooksInitialized = true;
            clearInterval(hookTimer);
            monitorLoggedInCharacter();
            scheduleActivityStateRefresh();
            setInterval(() => { if (!document.hidden) installActivityHook(); }, 10000);
        }
    }, 350);
})();


// =============================================================================
// MODUŁ: Fog Light (Moby i herosy nie znikają poza mgłą wojny)
// =============================================================================
(function () {
    'use strict';

    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
    const STORAGE_KEY = 'margo_fog_light_cfg_v1';

    let cfg = {
        enabled: false,
        heroes: true,
        titans: true,
        colossus: true,
        elite23: true,
        elite1: false,
        normal: false
    };
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                cfg = { ...cfg, ...parsed };
            }
        }
    } catch (_) {}

    function saveCfg() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
    }

    function shouldKeepInFog(npc) {
        if (!npc || !npc.d) return false;
        const type = Number(npc.d.type ?? -1);
        if (type !== 2 && type !== 3) return false;
        const wt = Number(npc.d.wt ?? 0);
        if (wt >= 100) return !!cfg.titans;
        if (wt >= 90) return !!cfg.colossus;
        if (wt >= 80) return !!cfg.heroes;
        if (wt >= 20 && wt <= 39) return !!cfg.elite23;
        if (wt >= 10 && wt <= 19) return !!cfg.elite1;
        return !!cfg.normal;
    }

    function mountFogLightPane(container) {
        container.innerHTML = `
            <div class="opt-header interface-element-header-3">Fog Light</div>
            <div class="rp-card">
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-foglight-enabled" ${cfg.enabled ? 'checked' : ''}>
                    <span><b>Włącz Fog Light</b> (wybrane typy nie znikają poza mgłą wojny)</span>
                </label>
                <div class="rp-sep"></div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:2px 10px;">
                    <label class="rp-check-row"><input type="checkbox" data-fl-key="heroes" ${cfg.heroes ? 'checked' : ''}><span>Herosi (wt 80–89)</span></label>
                    <label class="rp-check-row"><input type="checkbox" data-fl-key="titans" ${cfg.titans ? 'checked' : ''}><span>Tytani (wt 100+)</span></label>
                    <label class="rp-check-row"><input type="checkbox" data-fl-key="colossus" ${cfg.colossus ? 'checked' : ''}><span>Kolosy (wt 90–99)</span></label>
                    <label class="rp-check-row"><input type="checkbox" data-fl-key="elite23" ${cfg.elite23 ? 'checked' : ''}><span>Elity II / III</span></label>
                    <label class="rp-check-row"><input type="checkbox" data-fl-key="elite1" ${cfg.elite1 ? 'checked' : ''}><span>Elity</span></label>
                    <label class="rp-check-row"><input type="checkbox" data-fl-key="normal" ${cfg.normal ? 'checked' : ''}><span>Zwykłe moby</span></label>
                </div>
                <div class="rp-sep"></div>
                <div style="font-size:11px;color:#aaa;line-height:1.45;">
                    Zostawia na mapie zaznaczone typy po odejściu poza mgłę wojny. Moby zabite w walce, z timerem respu (<code>respBaseSeconds</code>) lub przy zmianie mapy znikają normalnie.
                </div>
            </div>
        `;
        const chk = container.querySelector('#rp-foglight-enabled');
        if (chk) {
            chk.addEventListener('change', () => {
                cfg.enabled = chk.checked;
                saveCfg();
            });
        }
        container.querySelectorAll('input[data-fl-key]').forEach(el => {
            el.addEventListener('change', () => {
                cfg[el.dataset.flKey] = el.checked;
                saveCfg();
            });
        });
        if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
    }

    if (W.__ROPUCH_SETTINGS_HOST__) {
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'fog-light',
            titlePl: 'Fog Light',
            titleEn: 'Fog Light',
            paneClass: 'rp-pane-fog-light',
            keywords: ['fog', 'light', 'mgla', 'wojny', 'moby', 'herosy', 'npcs_del', 'dodatki', 'addons'],
            getEnabled: () => Boolean(cfg.enabled),
            setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); },
            mount: mountFogLightPane,
            onOpen: mountFogLightPane
        });
    }

    const hookTimer = setInterval(() => {
        const E = W.Engine;
        if (!E || !E.communication?.parseJSON || !E.npcs?.getById || !E.npcs?.updateData_npcs_del) return;
        clearInterval(hookTimer);

        if (E.npcs.updateData_npcs_del.__rpFogLightHooked) return;

        let lastMapId = E.map?.d?.id || null;
        let mapVisibility = 0;
        let isMapChanging = false;
        let lastPacketHeroPos = null;

        const getMapVisibility = () => {
            if (mapVisibility > 0) return mapVisibility;
            const wr = Number(E.warShadow?.warRangeAndMargin ?? 0);
            const wm = Number(E.warShadow?.magin ?? 0);
            if (wr > wm) return wr - wm;
            return Number(E.map?.d?.visibility ?? 0);
        };

        const isWithinHeroSight = (pos, heroPos, visibility, marginTiles = 1) => {
            if (!pos || !heroPos) return true;
            if (!(visibility > 0)) return true;
            return Math.max(Math.abs(Number(pos.x) - Number(heroPos.x)), Math.abs(Number(pos.y) - Number(heroPos.y))) <= (visibility - marginTiles);
        };

        const shouldPassDelete = (id, item, data) => {
            if (data && data.f) {
                return true;
            }
            const npc = E.npcs.getById(id);
            if (!shouldKeepInFog(npc)) return true;
            const h = (data && data.h && data.h.x !== undefined && data.h.y !== undefined)
                ? data.h
                : (lastPacketHeroPos || E.hero?.d);
            const visibility = getMapVisibility();
            return (npc?.d && h) ? isWithinHeroSight(npc.d, h, visibility, 1) : true;
        };

        const filterNpcsDelPacket = (packet, data) => {
            if (!cfg.enabled || isMapChanging || !packet) return packet;
            const curMapId = E.map?.d?.id || null;
            if (lastMapId && curMapId && curMapId !== lastMapId) {
                lastMapId = curMapId;
                return packet;
            }
            lastMapId = curMapId;
            if (Array.isArray(packet)) {
                return packet.filter(item => {
                    const id = typeof item === 'object' ? (item?.id ?? item?.d?.id) : item;
                    return shouldPassDelete(id, item, data);
                });
            }
            if (typeof packet === 'object') {
                if (Array.isArray(packet.npcs_del)) {
                    const next = packet.npcs_del.filter(item => {
                        const id = typeof item === 'object' ? (item?.id ?? item?.d?.id) : item;
                        return shouldPassDelete(id, item, data);
                    });
                    return { ...packet, npcs_del: next };
                }
                const kept = {};
                for (const [id, item] of Object.entries(packet)) {
                    if (shouldPassDelete(id, item, data)) kept[id] = item;
                }
                return kept;
            }
            return packet;
        };

        if (!E.communication.parseJSON.__rpFogLightHooked) {
            const origParse = E.communication.parseJSON;
            const wrappedParse = function (data) {
                if (!cfg.enabled || !data || (!data.town && !data.npcs_del && !data.h)) {
                    return origParse.apply(this, arguments);
                }
                try {
                    const curMapId = E.map?.d?.id || lastMapId;
                    isMapChanging = Boolean(data && data.town && data.town.id && data.town.id !== curMapId);
                    if (data && data.town && Number(data.town.visibility) > 0) {
                        mapVisibility = Number(data.town.visibility);
                    }
                    lastPacketHeroPos = (data && data.h && data.h.x !== undefined && data.h.y !== undefined)
                        ? { x: Number(data.h.x), y: Number(data.h.y) }
                        : null;
                    if (!isMapChanging && data && data.npcs_del) {
                        const filtered = filterNpcsDelPacket(data.npcs_del, data);
                        const empty = Array.isArray(filtered) ? filtered.length === 0 : Object.keys(filtered || {}).length === 0;
                        if (empty) delete data.npcs_del;
                        else data.npcs_del = filtered;
                    }
                } catch (_) {}
                try {
                    return origParse.apply(this, arguments);
                } finally {
                    isMapChanging = false;
                    lastPacketHeroPos = null;
                    if (E.map?.d?.id) lastMapId = E.map.d.id;
                }
            };
            wrappedParse.__rpFogLightHooked = true;
            E.communication.parseJSON = wrappedParse;
        }

        const origDel = E.npcs.updateData_npcs_del;
        const wrappedDel = function (packet) {
            if (!cfg.enabled) return origDel.apply(this, arguments);
            const filtered = filterNpcsDelPacket(packet, null);
            const isEmpty = Array.isArray(filtered)
                ? filtered.length === 0
                : (filtered && typeof filtered === 'object' && Array.isArray(filtered.npcs_del)
                    ? filtered.npcs_del.length === 0
                    : (filtered && typeof filtered === 'object' ? Object.keys(filtered).length === 0 : false));
            if (isEmpty) return;
            return origDel.call(this, filtered);
        };
        wrappedDel.__rpFogLightHooked = true;
        E.npcs.updateData_npcs_del = wrappedDel;
    }, 500);
})();


// =============================================================================
// MODUŁ: Block & Roll (Blokada rolowania wzmocnienia w Craftingu)
// =============================================================================
(function () {
    'use strict';

    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
    const STORAGE_KEY = 'margo_bonus_guard_cfg_v1';

    const ITEM_CATEGORY_BY_CL = {
        // Broń (Weapons)
        1: 'weapons',
        2: 'weapons',
        3: 'weapons',
        4: 'weapons',
        5: 'weapons',
        6: 'weapons',
        7: 'weapons',
        29: 'weapons',
        // Pancerz (Helmets, Gloves, Armors, Boots, Shields)
        8: 'armor',
        9: 'armor',
        10: 'armor',
        11: 'armor',
        14: 'armor',
        // Biżuteria (Rings, Necklaces)
        12: 'jewelry',
        13: 'jewelry'
    };

    const CATEGORY_META = {
        weapons: {
            label: 'Broń',
            bonuses: [
                { key: 'da', label: 'Wszystkie cechy' },
                { key: 'ds', label: 'Siła' },
                { key: 'di', label: 'Intelekt' },
                { key: 'dz', label: 'Zręczność' },
                { key: 'sa', label: 'SA' },
                { key: 'crit', label: 'Cios krytyczny' },
                { key: 'resdmg', label: 'Niszczenie odporności magicznych' },
                { key: 'manafatig', label: 'Niszczenie many', aliases: ['manafatig', 'manadest'] },
                { key: 'enfatig', label: 'Niszczenie energii', aliases: ['enfatig', 'endest'] },
                { key: 'acdmg', label: 'Niszczenie pancerza', aliases: ['acdmg', 'adest'] },
                { key: 'abdest', label: 'Niszczenie absorpcji' }
            ]
        },
        armor: {
            label: 'Pancerze',
            shortLabel: 'Pancerze',
            bonuses: [
                { key: 'da', label: 'Wszystkie cechy' },
                { key: 'ds', label: 'Siła' },
                { key: 'di', label: 'Intelekt' },
                { key: 'dz', label: 'Zręczność' },
                { key: 'act', label: 'Odporność na truciznę' },
                { key: 'resfire', label: 'Odporność na ogień' },
                { key: 'resfrost', label: 'Odporność na zimno' },
                { key: 'reslight', label: 'Odporność na błyskawice' },
                { key: 'ac', label: 'Pancerz' },
                { key: 'blok', label: 'Blok' },
                { key: 'hp', label: 'Życie', aliases: ['hp', 'hpbon'] },
                { key: 'absorb', label: 'Absorpcja fizyczna' },
                { key: 'absorbm', label: 'Absorpcja magiczna' },
                { key: 'evade', label: 'Unik' }
            ]
        },
        jewelry: {
            label: 'Biżuteria',
            shortLabel: 'Biżuteria',
            bonuses: [
                { key: 'da', label: 'Wszystkie cechy' },
                { key: 'ds', label: 'Siła' },
                { key: 'di', label: 'Intelekt' },
                { key: 'dz', label: 'Zręczność' },
                { key: 'energybon', label: 'Energia', aliases: ['energybon', 'energy'] },
                { key: 'manabon', label: 'Mana', aliases: ['manabon', 'mana'] },
                { key: 'critmval', label: 'Siła krytyka magicznego' },
                { key: 'critval', label: 'Siła krytyka fizycznego' },
                { key: 'lowcritallval', label: 'Obniżenie ciosu krytycznego', aliases: ['lowcritallval', 'lowcrit'] },
                { key: 'lowevade', label: 'Zmniejszenie uniku' },
                { key: 'heal', label: 'Przywracanie życia' },
                { key: 'slow', label: 'Spowolnienie' }
            ]
        }
    };

    const DEFAULT_CFG = {
        enabled: false,
        blockStep1: true,
        targets: {
            weapons: [],
            armor: [],
            jewelry: []
        }
    };

    let cfg = loadCfg();
    let paneContainer = null;

    function normalizeTargetList(val) {
        if (Array.isArray(val)) {
            return Array.from(new Set(val.map(v => String(v || '').trim()).filter(Boolean)));
        }
        if (typeof val === 'string' && val.trim()) {
            return [val.trim()];
        }
        return [];
    }

    function loadCfg() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return cloneDefaultCfg();
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return cloneDefaultCfg();
            return {
                enabled: parsed.enabled !== undefined ? Boolean(parsed.enabled) : DEFAULT_CFG.enabled,
                blockStep1: parsed.blockStep1 !== undefined ? Boolean(parsed.blockStep1) : true,
                targets: {
                    weapons: normalizeTargetList(parsed.targets?.weapons),
                    armor: normalizeTargetList(parsed.targets?.armor),
                    jewelry: normalizeTargetList(parsed.targets?.jewelry)
                }
            };
        } catch (_) {
            return cloneDefaultCfg();
        }
    }

    function cloneDefaultCfg() {
        return {
            enabled: DEFAULT_CFG.enabled,
            blockStep1: DEFAULT_CFG.blockStep1,
            targets: {
                weapons: [],
                armor: [],
                jewelry: []
            }
        };
    }

    function saveCfg() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
        } catch (_) {}
    }

    function injectBonusGuardStyles() {
        if (document.getElementById('rp-bonus-guard-css')) return;
        const st = document.createElement('style');
        st.id = 'rp-bonus-guard-css';
        st.textContent = `
            .bonus_reselect__submit.rp-bg-hide-submit {
                display: none !important;
                pointer-events: none !important;
            }
            .rp-bg-inline {
                margin: 10px 0 4px 0;
                padding: 6px 8px;
                display: flex;
                flex-direction: column;
                gap: 5px;
                text-align: left;
            }
            .rp-bg-inline-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 6px;
                font-size: 11px;
                color: #dcdcdc;
            }
            .rp-bg-inline-title {
                font-weight: 700;
                color: #efbf04;
            }
            .rp-bg-inline-cat {
                font-size: 10px;
                color: #b8b8b8;
            }
            .rp-bg-inline .menu {
                width: 100% !important;
                box-sizing: border-box;
                position: relative;
            }
            .rp-bg-inline .menu .rp-bg-select-btn,
            .rp-pane-bonus-guard .menu .rp-bg-select-btn {
                width: 100% !important;
                box-sizing: border-box;
                display: flex !important;
                align-items: center;
                justify-content: space-between;
                padding: 4px 24px 4px 7px !important;
                text-align: left !important;
                cursor: pointer;
                min-height: 26px;
                background: #141414 !important;
                border: 1px solid #525252 !important;
                color: #f0f0f0 !important;
                border-radius: 3px !important;
                font-family: Arial, Tahoma, sans-serif !important;
            }
            .rp-bg-inline .menu .rp-bg-select-btn:hover,
            .rp-pane-bonus-guard .menu .rp-bg-select-btn:hover {
                border-color: #6abf59 !important;
            }
            .rp-bg-inline .menu .rp-bg-select-btn.is-disabled {
                opacity: 0.6;
                cursor: default;
            }
            .rp-bg-inline .menu .menu-option,
            .rp-pane-bonus-guard .menu .menu-option {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                display: block;
                width: 100%;
                font-size: 12px;
                font-weight: 400;
            }
            .rp-bg-inline .menu .dropdown-menu,
            .rp-pane-bonus-guard .menu .dropdown-menu {
                position: absolute;
                right: 8px;
                top: 50%;
                transform: translateY(-50%);
                pointer-events: none;
            }
            .rp-bg-inline .menu .menu-arrow,
            .rp-pane-bonus-guard .menu .menu-arrow {
                width: 0;
                height: 0;
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-top: 5px solid #dcdcdc;
            }
            .rp-bg-checklist {
                display: none;
                position: absolute;
                left: 0;
                right: 0;
                top: calc(100% + 2px);
                z-index: 9999;
                max-height: 185px;
                overflow-y: auto;
                background: #1a1816;
                border: 1px solid #6c5a3e;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.88);
                padding: 4px;
                border-radius: 3px;
            }
            .rp-bg-checklist.is-open {
                display: block;
            }
            .rp-bg-check-item {
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 3px 5px;
                cursor: pointer;
                color: #dcdcdc;
                font-size: 11px;
                border-radius: 2px;
                user-select: none;
            }
            .rp-bg-check-item:hover {
                background: rgba(255, 255, 255, 0.08);
                color: #ffffff;
            }
            .rp-bg-check-label {
                flex: 1;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .rp-bg-rank-badge {
                font-size: 10px;
                font-weight: 700;
                color: #efbf04;
                background: rgba(239, 191, 4, 0.14);
                border: 1px solid rgba(239, 191, 4, 0.35);
                border-radius: 2px;
                padding: 0 4px;
                flex-shrink: 0;
            }
            .rp-bg-move-btns {
                display: inline-flex;
                gap: 2px;
                flex-shrink: 0;
            }
            .rp-bg-move-btn {
                background: #2a2a2a;
                border: 1px solid #555;
                color: #ddd;
                font-size: 9px;
                line-height: 1;
                padding: 2px 4px;
                border-radius: 2px;
                cursor: pointer;
            }
            .rp-bg-move-btn:hover {
                background: #3d3d3d;
                color: #fff;
            }
            .rp-bg-check-item input[type="checkbox"] {
                -webkit-appearance: none !important;
                appearance: none !important;
                width: 14px !important;
                height: 14px !important;
                min-width: 14px !important;
                margin: 0 !important;
                background: linear-gradient(180deg, #2d2d2d 0%, #1d1d1d 100%) !important;
                border: 1px solid #666666 !important;
                border-radius: 2px !important;
                box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.65) !important;
                position: relative !important;
                cursor: pointer !important;
                flex-shrink: 0 !important;
            }
            .rp-bg-check-item input[type="checkbox"]:checked::after {
                content: '' !important;
                position: absolute !important;
                left: 4px !important;
                top: 1px !important;
                width: 4px !important;
                height: 7px !important;
                border: solid #24f024 !important;
                border-width: 0 2px 2px 0 !important;
                transform: rotate(42deg) !important;
            }
            .rp-bg-clear-row {
                display: flex;
                justify-content: flex-end;
                padding: 2px 4px 4px 4px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.08);
                margin-bottom: 3px;
            }
            .rp-bg-clear-btn {
                background: none;
                border: none;
                color: #aaa;
                font-size: 10px;
                cursor: pointer;
                padding: 0;
            }
            .rp-bg-clear-btn:hover {
                color: #fff;
                text-decoration: underline;
            }
            .rp-bg-inline-status {
                font-size: 11px;
                line-height: 1.3;
                display: none;
                text-align: center;
                padding-top: 2px;
            }
            .rp-bg-inline-status.is-warn {
                display: block;
                color: orange;
            }
            .rp-bg-inline-status.is-ok {
                display: block;
                color: #87f187;
            }
            .rp-pane-bonus-guard .rp-bg-grid {
                display: grid;
                grid-template-columns: 1fr;
                gap: 10px;
            }
            .rp-pane-bonus-guard .rp-bg-field {
                display: flex;
                flex-direction: column;
                align-items: stretch;
                gap: 4px;
            }
            .rp-pane-bonus-guard .rp-bg-field-label {
                color: #dcdcdc;
                font-weight: 400;
                font-size: 12px;
            }
            .rp-pane-bonus-guard .rp-bg-field-menu {
                width: 100%;
            }
        `;
        document.head.appendChild(st);
    }

    function getBonusDef(category, key) {
        const meta = CATEGORY_META[category];
        if (!meta || !key) return null;
        return meta.bonuses.find(b => b.key === key) || null;
    }

    function getBonusRank(statKey, category, targetKeys) {
        if (!statKey || !category) return Infinity;
        const list = normalizeTargetList(targetKeys);
        if (!list.length) return Infinity;
        const normStat = String(statKey).trim().toLowerCase();
        for (let i = 0; i < list.length; i++) {
            const targetKey = list[i];
            const def = getBonusDef(category, targetKey);
            const candidates = def ? (def.aliases || [def.key]) : [targetKey];
            if (candidates.some(alias => alias.toLowerCase() === normStat)) {
                return i + 1;
            }
        }
        return Infinity;
    }

    function getMatchingBonusLabel(statKey, category, targetKeys) {
        const rank = getBonusRank(statKey, category, targetKeys);
        if (rank === Infinity) return statKey;
        const list = normalizeTargetList(targetKeys);
        const key = list[rank - 1];
        return getBonusDef(category, key)?.label || key;
    }

    function getInsertedItem(reselectEl) {
        const itemEl = reselectEl.querySelector('.bonus_reselect__source-item-slot .item[class*="item-id-"]');
        if (!itemEl) return null;
        const m = itemEl.className.match(/\bitem-id-(\d+)\b/);
        if (!m) return null;
        const itemId = m[1];
        const itemsApi = W.Engine?.items;
        if (!itemsApi?.getItemById) return null;
        return itemsApi.getItemById(itemId) || itemsApi.getItemById(Number(itemId)) || null;
    }

    function getItemBonusKey(item) {
        if (!item) return '';
        const rawBonus = item.getBonusStat?.() ?? item._cachedStats?.bonus ?? '';
        if (!rawBonus) return '';
        return String(rawBonus).split(',')[0].trim();
    }

    function updateMenuSummaryText(panel, category, selectedKeys) {
        const textEl = panel.querySelector('.menu-option');
        if (!textEl) return;
        const meta = CATEGORY_META[category];
        if (!meta) {
            textEl.textContent = '— Włóż przedmiot do slotu —';
            return;
        }
        const list = normalizeTargetList(selectedKeys);
        if (!list.length) {
            textEl.textContent = '— Brak (nie blokuj) —';
            return;
        }
        const labels = list.map((k, idx) => `#${idx + 1} ${getBonusDef(category, k)?.label || k}`);
        textEl.textContent = labels.join(', ');
        textEl.title = labels.join(', ');
    }

    function renderChecklistItems(panel, listEl, category) {
        const meta = CATEGORY_META[category];
        listEl.innerHTML = '';
        if (!meta) return;

        const orderedKeys = normalizeTargetList(cfg.targets[category]);
        const activeSet = new Set(orderedKeys);

        const clearRow = document.createElement('div');
        clearRow.className = 'rp-bg-clear-row';
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'rp-bg-clear-btn';
        clearBtn.textContent = 'Wyczyść wszystkie';
        clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            cfg.targets[category] = [];
            saveCfg();
            syncAllCategoryMenus(category);
            evaluateBonusReselect();
        });
        clearRow.appendChild(clearBtn);
        listEl.appendChild(clearRow);

        // Wyświetl najpierw wybrane (według kolejności #1, #2...), potem pozostałe
        const sortedBonuses = [
            ...orderedKeys.map(k => getBonusDef(category, k)).filter(Boolean),
            ...meta.bonuses.filter(b => !activeSet.has(b.key))
        ];

        for (const bonus of sortedBonuses) {
            const rankIdx = orderedKeys.indexOf(bonus.key);
            const isSelected = rankIdx !== -1;

            const row = document.createElement('label');
            row.className = 'rp-bg-check-item';

            const chk = document.createElement('input');
            chk.type = 'checkbox';
            chk.value = bonus.key;
            chk.checked = isSelected;

            const span = document.createElement('span');
            span.className = 'rp-bg-check-label';
            span.textContent = bonus.label;

            chk.addEventListener('change', () => {
                const current = normalizeTargetList(cfg.targets[category]);
                const next = chk.checked
                    ? (current.includes(bonus.key) ? current : [...current, bonus.key])
                    : current.filter(k => k !== bonus.key);
                cfg.targets[category] = next;
                saveCfg();
                syncAllCategoryMenus(category);
                evaluateBonusReselect();
            });

            row.appendChild(chk);
            row.appendChild(span);

            if (isSelected) {
                const badge = document.createElement('span');
                badge.className = 'rp-bg-rank-badge';
                badge.textContent = `#${rankIdx + 1}`;
                row.appendChild(badge);

                if (orderedKeys.length > 1) {
                    const moveBox = document.createElement('span');
                    moveBox.className = 'rp-bg-move-btns';

                    if (rankIdx > 0) {
                        const upBtn = document.createElement('button');
                        upBtn.type = 'button';
                        upBtn.className = 'rp-bg-move-btn';
                        upBtn.textContent = '▲';
                        upBtn.title = 'Wyższy priorytet';
                        upBtn.addEventListener('click', (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const next = [...orderedKeys];
                            [next[rankIdx - 1], next[rankIdx]] = [next[rankIdx], next[rankIdx - 1]];
                            cfg.targets[category] = next;
                            saveCfg();
                            syncAllCategoryMenus(category);
                            evaluateBonusReselect();
                        });
                        moveBox.appendChild(upBtn);
                    }

                    if (rankIdx < orderedKeys.length - 1) {
                        const downBtn = document.createElement('button');
                        downBtn.type = 'button';
                        downBtn.className = 'rp-bg-move-btn';
                        downBtn.textContent = '▼';
                        downBtn.title = 'Niższy priorytet';
                        downBtn.addEventListener('click', (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const next = [...orderedKeys];
                            [next[rankIdx], next[rankIdx + 1]] = [next[rankIdx + 1], next[rankIdx]];
                            cfg.targets[category] = next;
                            saveCfg();
                            syncAllCategoryMenus(category);
                            evaluateBonusReselect();
                        });
                        moveBox.appendChild(downBtn);
                    }

                    row.appendChild(moveBox);
                }
            }

            listEl.appendChild(row);
        }
    }

    function renderInlineMenu(panel, category, selectedKeys) {
        const host = panel.querySelector('.rp-bg-inline-menu-host');
        if (!host) return;

        const meta = CATEGORY_META[category];

        host.innerHTML = `
            <div class="menu menu-list">
                <div class="rp-bg-select-btn ${meta ? '' : 'is-disabled'}">
                    <span class="menu-option"></span>
                </div>
                <div class="dropdown-menu">
                    <div class="arrow"><div class="menu-arrow"></div></div>
                </div>
                <div class="rp-bg-checklist"></div>
            </div>
        `;

        const btnEl = host.querySelector('.rp-bg-select-btn');
        const listEl = host.querySelector('.rp-bg-checklist');
        updateMenuSummaryText(panel, category, selectedKeys);

        if (!meta) return;

        renderChecklistItems(panel, listEl, category);

        btnEl.addEventListener('click', (e) => {
            e.stopPropagation();
            listEl.classList.toggle('is-open');
        });
        listEl.addEventListener('click', (e) => e.stopPropagation());
    }

    function ensureInlinePanel(reselectEl) {
        const contentEl = reselectEl.querySelector('.bonus_reselect__content');
        if (!contentEl) return null;

        let panel = contentEl.querySelector('.rp-bg-inline');
        if (!cfg.enabled) {
            if (panel) panel.remove();
            return null;
        }

        if (!panel) {
            panel = document.createElement('div');
            panel.className = 'rp-bg-inline info-box';
            panel.innerHTML = `
                <div class="rp-bg-inline-head">
                    <span class="rp-bg-inline-title">Block &amp; Roll</span>
                    <span class="rp-bg-inline-cat"></span>
                </div>
                <div class="rp-bg-inline-menu-host"></div>
            `;

            const submitEl = contentEl.querySelector('.bonus_reselect__submit');
            if (submitEl && submitEl.parentNode === contentEl) {
                contentEl.insertBefore(panel, submitEl);
            } else {
                contentEl.appendChild(panel);
            }
        }

        return panel;
    }

    function setSubmitBlocked(submitEl, blocked) {
        if (!submitEl) return;
        if (submitEl.classList.contains('rp-bg-hide-submit') !== blocked) {
            submitEl.classList.toggle('rp-bg-hide-submit', blocked);
        }
        const btn = submitEl.querySelector('.button, button');
        if (btn) {
            if (blocked) {
                if (!btn.classList.contains('disable')) {
                    btn.dataset.rpBgWasDisabled = '0';
                    btn.classList.add('disable');
                }
            } else if (btn.dataset.rpBgWasDisabled === '0') {
                btn.classList.remove('disable');
                delete btn.dataset.rpBgWasDisabled;
            }
        }
    }

    let isEvaluating = false;

    function evaluateBonusReselect() {
        if (isEvaluating) return false;
        isEvaluating = true;
        try {
            return evaluateBonusReselectInner();
        } finally {
            isEvaluating = false;
            if (contentObserver) contentObserver.takeRecords();
        }
    }

    function evaluateBonusReselectInner() {
        injectBonusGuardStyles();
        const reselectEl = document.querySelector('.bonus_reselect');
        if (!reselectEl) return false;

        const submitEl = reselectEl.querySelector('.bonus_reselect__submit');
        if (!cfg.enabled) {
            setSubmitBlocked(submitEl, false);
            const oldPanel = reselectEl.querySelector('.rp-bg-inline');
            if (oldPanel) oldPanel.remove();
            return false;
        }

        const item = getInsertedItem(reselectEl);
        const category = item ? (ITEM_CATEGORY_BY_CL[Number(item.cl)] || '') : '';
        const targetKeys = category ? normalizeTargetList(cfg.targets[category]) : [];

        const panel = ensureInlinePanel(reselectEl);
        if (panel) {
            const catEl = panel.querySelector('.rp-bg-inline-cat');
            const menuHost = panel.querySelector('.rp-bg-inline-menu-host');
            const needsInit = !menuHost || menuHost.children.length === 0;

            if (category && CATEGORY_META[category]) {
                catEl.textContent = CATEGORY_META[category].shortLabel || CATEGORY_META[category].label;
                if (panel.dataset.category !== category || needsInit) {
                    panel.dataset.category = category;
                    renderInlineMenu(panel, category, targetKeys);
                }
            } else {
                const prevCat = panel.dataset.category;
                panel.dataset.category = '';
                catEl.textContent = 'Brak przedmiotu';
                if (prevCat !== '' || needsInit) {
                    renderInlineMenu(panel, '', []);
                }
            }
        }

        if (!category || !targetKeys.length) {
            setSubmitBlocked(submitEl, false);
            return false;
        }

        const applyStepEl = reselectEl.querySelector('.bonus_reselect__step--apply');
        const selectStepEl = reselectEl.querySelector('.bonus_reselect__step--select');
        const isApplyStep = applyStepEl && !applyStepEl.classList.contains('bonus_reselect__step--hidden');
        const isSelectStep = selectStepEl && !selectStepEl.classList.contains('bonus_reselect__step--hidden');

        if (isSelectStep) {
            const radios = Array.from(reselectEl.querySelectorAll('.bonus_reselect__bonuses input[type="radio"][name="enhance-bonus"]'));
            let bestRank = Infinity;
            for (const r of radios) {
                const rank = getBonusRank(r.id, category, targetKeys);
                if (rank < bestRank) bestRank = rank;
            }

            if (bestRank < Infinity) {
                const checkedRadio = radios.find(r => r.checked);
                const checkedRank = checkedRadio ? getBonusRank(checkedRadio.id, category, targetKeys) : Infinity;
                const shouldBlock = checkedRank !== bestRank;
                setSubmitBlocked(submitEl, shouldBlock);
                return shouldBlock;
            }
            setSubmitBlocked(submitEl, false);
            return false;
        }

        if (isApplyStep && cfg.blockStep1) {
            const currentBonusKey = getItemBonusKey(item);
            const currentRank = getBonusRank(currentBonusKey, category, targetKeys);
            if (currentRank === 1) {
                setSubmitBlocked(submitEl, true);
                return true;
            }
        }

        setSubmitBlocked(submitEl, false);
        return false;
    }

    function syncAllCategoryMenus(category) {
        const keys = normalizeTargetList(cfg.targets[category]);
        const inlinePanel = document.querySelector(`.bonus_reselect .rp-bg-inline[data-category="${category}"]`);
        if (inlinePanel) {
            const listEl = inlinePanel.querySelector('.rp-bg-checklist');
            if (listEl) renderChecklistItems(inlinePanel, listEl, category);
            updateMenuSummaryText(inlinePanel, category, keys);
        }
        if (paneContainer && paneContainer.isConnected) {
            const paneMenu = paneContainer.querySelector(`.rp-bg-field-menu[data-category="${category}"]`);
            if (paneMenu) {
                const listEl = paneMenu.querySelector('.rp-bg-checklist');
                if (listEl) renderChecklistItems(paneMenu, listEl, category);
                updateMenuSummaryText(paneMenu, category, keys);
            }
        }
    }

    function mountBonusGuardPane(container) {
        paneContainer = container;
        container.innerHTML = `
            <div class="opt-header interface-element-header-3">Block &amp; Roll</div>
            <div class="rp-card">
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-bg-enabled" ${cfg.enabled ? 'checked' : ''}>
                    <span><b>Włącz Block &amp; Roll (blokada rolowania wzmocnienia)</b></span>
                </label>
                <div class="rp-sep"></div>
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-bg-step1" ${cfg.blockStep1 ? 'checked' : ''}>
                    <span>Blokuj także przycisk losowania, gdy przedmiot ma już priorytet #1</span>
                </label>
            </div>

            <div class="opt-header interface-element-header-3">Domyślne bonusy do rolowania</div>
            <div class="rp-card">
                <div class="rp-bg-grid">
                    ${Object.entries(CATEGORY_META).map(([catKey, meta]) => `
                        <div class="rp-bg-field">
                            <span class="rp-bg-field-label">${meta.label}:</span>
                            <div class="rp-bg-field-menu" data-category="${catKey}">
                                <div class="rp-bg-inline-menu-host"></div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="opt-header interface-element-header-3">Jak to działa</div>
            <div class="rp-card" style="font-size:11.5px;color:#b8b8b8;line-height:1.45;">
                Domyślne bonusy ustawione tutaj są automatycznie używane w oknie <b>Zmiany Wzmocnienia</b> (Crafting) po włożeniu przedmiotu — możesz je też zmieniać na bieżąco bezpośrednio podczas rolowania.<br><br>
                Kolejność na liście (<b>#1, #2, #3...</b>) oznacza priorytet: mając bonus <b>#2</b> nadal możesz rolować o <b>#1</b>, a po wylosowaniu lepszego bonusu przycisk zatwierdzania znika do czasu jego zaznaczenia.
            </div>
        `;

        Object.keys(CATEGORY_META).forEach((catKey) => {
            const menuWrap = container.querySelector(`.rp-bg-field-menu[data-category="${catKey}"]`);
            if (!menuWrap) return;
            renderInlineMenu(menuWrap, catKey, cfg.targets[catKey] || []);
        });

        const chkEnabled = container.querySelector('#rp-bg-enabled');
        const chkStep1 = container.querySelector('#rp-bg-step1');

        chkEnabled?.addEventListener('change', () => {
            cfg.enabled = chkEnabled.checked;
            saveCfg();
            syncBonusBodyObserver();
            evaluateBonusReselect();
        });
        chkStep1?.addEventListener('change', () => {
            cfg.blockStep1 = chkStep1.checked;
            saveCfg();
            evaluateBonusReselect();
        });

        if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
    }

    if (W.__ROPUCH_SETTINGS_HOST__) {
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'bonus-guard',
            titlePl: 'Block & Roll',
            titleEn: 'Block & Roll',
            paneClass: 'rp-pane-bonus-guard',
            keywords: ['block', 'roll', 'block & roll', 'bonus', 'wzmocnienie', 'rolowanie', 'zmiana wzmocnienia', 'blokada', 'reselect'],
            getEnabled: () => Boolean(cfg.enabled),
            setEnabled: (v) => {
                cfg.enabled = Boolean(v);
                saveCfg();
                syncBonusBodyObserver();
                evaluateBonusReselect();
            },
            mount: mountBonusGuardPane,
            onOpen: mountBonusGuardPane
        });
    }

    let evalScheduled = false;
    let observedContentEl = null;
    let contentObserver = null;

    function scheduleEvaluate() {
        if (evalScheduled) return;
        evalScheduled = true;
        requestAnimationFrame(() => {
            evalScheduled = false;
            attachContentObserver();
            evaluateBonusReselect();
        });
    }

    function attachContentObserver() {
        const contentEl = document.querySelector('.bonus_reselect__content');
        if (contentEl === observedContentEl) return;

        if (contentObserver) {
            contentObserver.disconnect();
            contentObserver = null;
        }
        observedContentEl = contentEl || null;
        if (!contentEl) return;

        contentObserver = new MutationObserver((mutations) => {
            for (const mut of mutations) {
                const el = mut.target && mut.target.nodeType === 1 ? mut.target : mut.target?.parentElement;
                if (el && (el.closest('.rp-bg-inline') || el.closest('.bonus_reselect__submit'))) continue;
                evaluateBonusReselect();
                break;
            }
        });
        contentObserver.observe(contentEl, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class']
        });
    }

    let bonusBodyObserver = null;
    let bonusHooked = false;
    function detachContentObserver() {
        if (contentObserver) {
            contentObserver.disconnect();
            contentObserver = null;
            observedContentEl = null;
        }
    }

    function installBonusCraftingHook() {
        const ic = W.Engine?.crafting?.itemCraft;
        if (!ic || typeof ic.open !== 'function') return false;
        if (!ic.open.__rpBonusGuardWrapped) {
            const origOpen = ic.open;
            const wrappedOpen = function (type) {
                const res = origOpen.apply(this, arguments);
                if (cfg.enabled && type === 'bonus_reselect') {
                    scheduleEvaluate();
                    setTimeout(() => { if (cfg.enabled) scheduleEvaluate(); }, 60);
                } else {
                    detachContentObserver();
                }
                return res;
            };
            wrappedOpen.__rpBonusGuardWrapped = true;
            ic.open = wrappedOpen;
        }
        if (typeof ic.close === 'function' && !ic.close.__rpBonusGuardWrapped) {
            const origClose = ic.close;
            const wrappedClose = function () {
                detachContentObserver();
                return origClose.apply(this, arguments);
            };
            wrappedClose.__rpBonusGuardWrapped = true;
            ic.close = wrappedClose;
        }
        bonusHooked = true;
        if (bonusBodyObserver) {
            bonusBodyObserver.disconnect();
            bonusBodyObserver = null;
        }
        return true;
    }

    function syncBonusBodyObserver() {
        if (bonusHooked) {
            if (bonusBodyObserver) { bonusBodyObserver.disconnect(); bonusBodyObserver = null; }
            if (!cfg.enabled) detachContentObserver();
            return;
        }
        if (!bonusBodyObserver || !document.body) return;
        if (cfg.enabled) {
            bonusBodyObserver.observe(document.body, { childList: true, subtree: true });
        } else {
            bonusBodyObserver.disconnect();
            detachContentObserver();
        }
    }

    function initObservers() {
        if (document.body.__rpBonusGuardObserved) return;
        document.body.__rpBonusGuardObserved = true;

        document.addEventListener('click', () => {
            if (!cfg.enabled) return;
            document.querySelectorAll('.rp-bg-checklist.is-open').forEach(el => el.classList.remove('is-open'));
        });

        // Twarda blokada w fazie capture przed kliknięciem i klawiszem Enter (zero opóźnienia)
        document.addEventListener('click', (e) => {
            if (!cfg.enabled) return;
            const target = e.target;
            if (!target || !target.closest) return;
            if (!target.closest('.bonus_reselect__submit')) return;
            if (evaluateBonusReselect()) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
            }
        }, true);

        document.addEventListener('keydown', (e) => {
            if (!cfg.enabled || e.key !== 'Enter') return;
            const t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
            if (document.querySelector('.mAlert')) return;
            const reselectEl = document.querySelector('.bonus_reselect');
            if (!reselectEl || reselectEl.getClientRects().length === 0) return;
            const contentPane = reselectEl.closest('.bonus_reselect-content');
            if (contentPane && !contentPane.classList.contains('active')) return;
            if (evaluateBonusReselect()) {
                e.preventDefault();
                e.stopPropagation();
                e.stopImmediatePropagation();
            }
        }, true);

        document.addEventListener('change', (e) => {
            if (!cfg.enabled) return;
            const target = e.target;
            if (target && target.matches && target.matches('.bonus_reselect__bonuses input[type="radio"][name="enhance-bonus"]')) {
                evaluateBonusReselect();
            }
        }, true);

        if (!installBonusCraftingHook()) {
            bonusBodyObserver = new MutationObserver((mutations) => {
                if (!cfg.enabled || bonusHooked) return;
                if (observedContentEl && observedContentEl.isConnected) return;
                for (const mut of mutations) {
                    for (let i = 0; i < mut.addedNodes.length; i++) {
                        const node = mut.addedNodes[i];
                        if (node.nodeType !== 1) continue;
                        if (node.classList.contains('bonus_reselect') || node.querySelector?.('.bonus_reselect__content')) {
                            scheduleEvaluate();
                            return;
                        }
                    }
                }
            });
            syncBonusBodyObserver();
            const bonusHookTimer = setInterval(() => {
                if (installBonusCraftingHook()) {
                    clearInterval(bonusHookTimer);
                    if (cfg.enabled) scheduleEvaluate();
                }
            }, 400);
        }

        if (cfg.enabled) scheduleEvaluate();
    }

    if (document.body) {
        initObservers();
    } else {
        document.addEventListener('DOMContentLoaded', initObservers, { once: true });
    }
})();


// =============================================================================
// MODUŁ: Przypominajka (Aktualności, nieaktywne przedmioty, kalendarz)
// =============================================================================
(function () {
    'use strict';

    const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
    if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
    const STORAGE_KEY = 'margo_reminder_cfg_v1';

    const DEFAULT_CFG = {
        enabled: false,
        showNews: true,
        showExpired: true,
        showCalendar: true,
        hideWhenEmpty: true,
        posX: null,
        posY: null
    };

    const CLAIMED_KEY = 'margo_reminder_claimed_v2';

    function getTodayKey() {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function getCharStorageKey() {
        const heroId = W.Engine?.hero?.d?.id || '0';
        const world = W.Engine?.worldConfig?.getWorldName?.() || location.hostname;
        return `${world}:${heroId}`;
    }

    function getClaimedState() {
        const today = getTodayKey();
        let news = false;
        let calendar = false;
        try {
            const raw = localStorage.getItem(CLAIMED_KEY);
            const all = raw ? JSON.parse(raw) : {};
            const entry = all[getCharStorageKey()] || {};
            news = entry.newsDay === today;
            calendar = entry.calendarDay === today;
        } catch (_) {}

        if (!calendar) {
            try {
                const heroId = String(W.Engine?.hero?.d?.id || '');
                const world = String(W.Engine?.worldConfig?.getWorldName?.() || '').toLowerCase();
                if (heroId) {
                    const calRaw = localStorage.getItem('rp-calendar-good-deeds-v1');
                    const calList = calRaw ? JSON.parse(calRaw) : [];
                    if (Array.isArray(calList)) {
                        const rec = calList.find(r =>
                            r &&
                            String(r.id) === heroId &&
                            (!world || String(r.world || '').toLowerCase() === world)
                        );
                        if (rec && rec.calendar === true && rec.scannedAt) {
                            const d = new Date(rec.scannedAt);
                            const recDay = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                            if (recDay === today) calendar = true;
                        }
                    }
                }
            } catch (_) {}
        }

        return { news, calendar };
    }

    function markClaimedToday(type) {
        try {
            const raw = localStorage.getItem(CLAIMED_KEY);
            const all = raw ? JSON.parse(raw) : {};
            const k = getCharStorageKey();
            const entry = all[k] && typeof all[k] === 'object' ? all[k] : {};
            const today = getTodayKey();
            if (type === 'news') entry.newsDay = today;
            if (type === 'calendar') entry.calendarDay = today;
            all[k] = entry;
            localStorage.setItem(CLAIMED_KEY, JSON.stringify(all));
        } catch (_) {}
    }

    let cfg = loadCfg();
    let dismissedForSession = false;
    let noticeState = { news: false, calendar: false };
    let newsVerified = false;
    let calendarVerified = false;
    let initialHeroLvl = null;
    let freePromoIds = new Set();
    let pendingAutoClaimNews = false;
    let pendingAutoClaimCalendar = false;
    let pendingSilentNewsCheck = false;
    let pendingSilentCalendarCheck = false;
    let silentNewsCheckSent = false;
    let silentCalendarCheckSent = false;
    let lastCheckedDayKey = getTodayKey();
    let widgetEl = null;
    let isDestroying = false;
    let lastRenderKey = '';

    function loadCfg() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { ...DEFAULT_CFG };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_CFG };
            return {
                enabled: parsed.enabled !== undefined ? Boolean(parsed.enabled) : DEFAULT_CFG.enabled,
                showNews: parsed.showNews !== undefined ? Boolean(parsed.showNews) : true,
                showExpired: parsed.showExpired !== undefined ? Boolean(parsed.showExpired) : true,
                showCalendar: parsed.showCalendar !== undefined ? Boolean(parsed.showCalendar) : true,
                hideWhenEmpty: parsed.hideWhenEmpty !== undefined ? Boolean(parsed.hideWhenEmpty) : true,
                posX: typeof parsed.posX === 'number' ? parsed.posX : null,
                posY: typeof parsed.posY === 'number' ? parsed.posY : null
            };
        } catch (_) {
            return { ...DEFAULT_CFG };
        }
    }

    function saveCfg() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
    }

    function injectStyles() {
        if (document.getElementById('rp-reminder-css')) return;
        const st = document.createElement('style');
        st.id = 'rp-reminder-css';
        st.textContent = `
            .rp-reminder-wnd {
                position: fixed;
                z-index: 10;
                min-width: 158px;
                background: rgba(0, 0, 0, 0.74);
                border: 1px solid #969696;
                border-radius: 5px;
                box-shadow: 0 0 0 1px #0c0c0c, inset 0 0 0 1px rgba(255, 255, 255, 0.12);
                color: #e6e6e6;
                font-family: Arial, Tahoma, sans-serif;
                user-select: none;
            }
            .rp-reminder-head {
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 5px 24px 4px 24px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.12);
                cursor: move;
            }
            .rp-reminder-title {
                font-size: 11px;
                font-weight: 600;
                letter-spacing: 0.4px;
                color: #f2f2f2;
                text-align: center;
                text-shadow: 0 1px 2px #000;
            }
            .rp-reminder-close {
                position: absolute;
                right: 5px;
                top: 3px;
                background: none;
                border: none;
                color: #cfcfcf;
                font-size: 15px;
                line-height: 1;
                cursor: pointer;
                padding: 0 3px;
            }
            .rp-reminder-close:hover {
                color: #ffffff;
            }
            .rp-reminder-body {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                padding: 10px 12px;
            }
            .rp-reminder-btn.widget-button {
                position: relative !important;
                left: auto !important;
                top: auto !important;
                width: 44px !important;
                height: 44px !important;
                margin: 0 !important;
                display: flex !important;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                flex-shrink: 0;
            }
            .rp-reminder-btn.widget-button .icon {
                position: relative !important;
                left: auto !important;
                top: auto !important;
                margin: 0 !important;
                transform: none !important;
                pointer-events: none;
            }
            .rp-reminder-btn.widget-button:hover {
                filter: brightness(1.15);
            }
            .rp-reminder-badge {
                position: absolute;
                right: -4px;
                bottom: -4px;
                min-width: 15px;
                height: 15px;
                padding: 0 3px;
                background: #9e2222;
                border: 1px solid #f08080;
                border-radius: 8px;
                color: #fff;
                font-size: 10px;
                font-weight: 700;
                line-height: 13px;
                text-align: center;
                box-sizing: border-box;
            }
            .rp-reminder-empty {
                font-size: 11px;
                color: #9a9a9a;
                padding: 4px 2px;
            }
            .rp-expired-modal {
                position: fixed;
                z-index: 15;
                min-width: 240px;
                max-width: 320px;
                background: rgba(12, 12, 14, 0.94);
                border: 1px solid #969696;
                border-radius: 5px;
                box-shadow: 0 4px 18px rgba(0, 0, 0, 0.75), 0 0 0 1px #0c0c0c, inset 0 0 0 1px rgba(255, 255, 255, 0.12);
                color: #e6e6e6;
                font-family: Arial, Tahoma, sans-serif;
                user-select: none;
            }
            .rp-expired-body {
                padding: 10px 12px 12px 12px;
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 10px;
            }
            .rp-expired-desc {
                font-size: 12px;
                color: #dcdcdc;
                text-align: center;
                line-height: 1.35;
            }
            .rp-expired-grid {
                display: flex;
                flex-wrap: wrap;
                justify-content: center;
                gap: 6px;
                max-width: 280px;
                max-height: 180px;
                overflow-y: auto;
                padding: 4px;
            }
            .rp-expired-slot {
                position: relative;
                width: 34px;
                height: 34px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: rgba(0, 0, 0, 0.55);
                border: 1px solid #5a5a5a;
                border-radius: 3px;
                box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.8);
                overflow: hidden;
            }
            .rp-expired-slot .item {
                position: relative !important;
                left: 0 !important;
                top: 0 !important;
                margin: 0 !important;
            }
            .rp-expired-btn {
                width: 100%;
                padding: 5px 12px;
                background: linear-gradient(180deg, #3c3c3c 0%, #232323 100%);
                border: 1px solid #6e6e6e;
                border-radius: 3px;
                color: #f0f0f0;
                font-size: 12px;
                font-weight: 600;
                cursor: pointer;
            }
            .rp-expired-btn:hover:not(:disabled) {
                filter: brightness(1.15);
                border-color: #9a9a9a;
            }
            .rp-expired-btn:disabled {
                opacity: 0.6;
                cursor: default;
            }
        `;
        document.head.appendChild(st);
    }

    function getExpiredItems() {
        const E = W.Engine;
        if (!E?.heroEquipment?.getHItems) return [];
        const items = Object.values(E.heroEquipment.getHItems() || {});
        const nowTs = typeof W.ts === 'function' ? Number(W.ts()) : Math.floor(Date.now() / 1000);
        return items.filter((item) => {
            if (!item) return false;
            if (typeof item.checkExpires === 'function') {
                return Boolean(item.checkExpires());
            }
            const exp = Number(item._cachedStats?.expires || 0);
            return exp > 0 && nowTs > exp;
        });
    }

    function hasWidgetNotice(iconSelector, stateFlag) {
        if (stateFlag) return true;
        const icon = document.querySelector(iconSelector);
        const btn = icon?.closest?.('.widget-button');
        if (!btn) return false;
        return btn.classList.contains('widget-notification');
    }

    let expiredModalEl = null;

    function closeExpiredPreview() {
        if (expiredModalEl) {
            expiredModalEl.remove();
            expiredModalEl = null;
        }
    }

    function destroyExpiredItems(items) {
        if (isDestroying || !items.length) return;
        const sendCmd = W._g;
        if (typeof sendCmd !== 'function') return;

        closeExpiredPreview();
        injectStyles();

        const modal = document.createElement('div');
        modal.className = 'rp-expired-modal';
        modal.innerHTML = `
            <div class="rp-reminder-head">
                <span class="rp-reminder-title">Wygasłe przedmioty</span>
                <button type="button" class="rp-reminder-close" title="Zamknij">×</button>
            </div>
            <div class="rp-expired-body">
                <div class="rp-expired-desc">Wygasłe przedmioty do usunięcia (${items.length}):</div>
                <div class="rp-expired-grid"></div>
                <button type="button" class="rp-expired-btn">Usuń wszystkie (${items.length})</button>
            </div>
        `;

        const grid = modal.querySelector('.rp-expired-grid');
        const E = W.Engine;

        items.forEach((item) => {
            const slot = document.createElement('div');
            slot.className = 'rp-expired-slot';

            let rendered = false;
            if (E?.items?.createViewIcon && item.id) {
                try {
                    const view = E.items.createViewIcon(item.id);
                    const node = view && view[0] && (view[0][0] || view[0]);
                    if (node && node.nodeType === 1) {
                        node.style.position = 'relative';
                        node.style.left = '0';
                        node.style.top = '0';
                        node.style.margin = '0';
                        slot.appendChild(node);
                        rendered = true;
                    }
                } catch (_) {}
            }

            if (!rendered) {
                const label = document.createElement('span');
                label.style.fontSize = '10px';
                label.style.color = '#ccc';
                label.style.textAlign = 'center';
                label.textContent = (item.name || '?').slice(0, 4);
                slot.title = item.name || 'Przedmiot';
                slot.appendChild(label);
            }

            slot.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
            });
            slot.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                e.stopPropagation();
            });

            grid.appendChild(slot);
        });

        modal.querySelector('.rp-reminder-close').addEventListener('click', closeExpiredPreview);

        const confirmBtn = modal.querySelector('.rp-expired-btn');
        confirmBtn.addEventListener('click', () => {
            if (isDestroying) return;
            isDestroying = true;
            confirmBtn.disabled = true;
            confirmBtn.textContent = 'Usuwanie...';

            let idx = 0;
            const step = () => {
                if (idx >= items.length) {
                    isDestroying = false;
                    closeExpiredPreview();
                    setTimeout(updateReminderWindow, 250);
                    return;
                }
                const it = items[idx++];
                if (it && it.id) {
                    sendCmd(`moveitem&st=-2&id=${it.id}`);
                }
                setTimeout(step, 120);
            };
            step();
        });

        document.body.appendChild(modal);
        const w = modal.offsetWidth || 260;
        const h = modal.offsetHeight || 160;
        modal.style.left = `${Math.max(8, Math.round((window.innerWidth - w) / 2))}px`;
        modal.style.top = `${Math.max(8, Math.round((window.innerHeight - h) / 2))}px`;

        makeDraggable(modal, modal.querySelector('.rp-reminder-head'), false);
        expiredModalEl = modal;
    }

    function makeDraggable(wnd, handle, savePos = true) {
        let dragging = false;
        let startX = 0;
        let startY = 0;
        let origLeft = 0;
        let origTop = 0;

        handle.addEventListener('mousedown', (e) => {
            if (e.target.closest('.rp-reminder-close')) return;
            dragging = true;
            const rect = wnd.getBoundingClientRect();
            startX = e.clientX;
            startY = e.clientY;
            origLeft = rect.left;
            origTop = rect.top;
            if (W.__ROPUCH_PERF_OPT__) {
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
            }
            e.preventDefault();
        });

        const onMouseMove = (e) => {
            if (!dragging) return;
            const nextLeft = Math.max(4, Math.min(window.innerWidth - wnd.offsetWidth - 4, origLeft + (e.clientX - startX)));
            const nextTop = Math.max(4, Math.min(window.innerHeight - wnd.offsetHeight - 4, origTop + (e.clientY - startY)));
            wnd.style.left = `${nextLeft}px`;
            wnd.style.top = `${nextTop}px`;
            wnd.style.right = 'auto';
            wnd.style.bottom = 'auto';
            if (savePos) {
                cfg.posX = nextLeft;
                cfg.posY = nextTop;
            }
        };

        const onMouseUp = () => {
            if (!dragging) return;
            dragging = false;
            if (W.__ROPUCH_PERF_OPT__) {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
            }
            if (savePos) saveCfg();
        };

        if (!W.__ROPUCH_PERF_OPT__) {
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        }
    }

    function ensureWidget() {
        if (widgetEl && widgetEl.isConnected) return widgetEl;
        injectStyles();
        const wnd = document.createElement('div');
        wnd.className = 'rp-reminder-wnd';
        wnd.innerHTML = `
            <div class="rp-reminder-head">
                <span class="rp-reminder-title">PRZYPOMINAJKA</span>
                <button type="button" class="rp-reminder-close" title="Ukryj w tej sesji">×</button>
            </div>
            <div class="rp-reminder-body"></div>
        `;

        if (typeof cfg.posX === 'number' && typeof cfg.posY === 'number') {
            wnd.style.left = `${cfg.posX}px`;
            wnd.style.top = `${cfg.posY}px`;
        } else {
            wnd.style.left = '260px';
            wnd.style.top = '110px';
        }

        wnd.querySelector('.rp-reminder-close').addEventListener('click', () => {
            dismissedForSession = true;
            updateReminderWindow();
        });

        makeDraggable(wnd, wnd.querySelector('.rp-reminder-head'));
        document.body.appendChild(wnd);
        widgetEl = wnd;
        return wnd;
    }

    function createIconButton({ html, tip, badgeCount, onClick }) {
        const btn = document.createElement('div');
        btn.className = 'widget-button violet rp-reminder-btn';
        btn.innerHTML = html;
        btn.title = tip;
        if (W.$ && typeof W.$.fn?.tip === 'function') {
            try { W.$(btn).tip(tip); } catch (_) {}
        }
        if (badgeCount > 0) {
            const badge = document.createElement('span');
            badge.className = 'rp-reminder-badge';
            badge.textContent = String(badgeCount);
            btn.appendChild(badge);
        }
        btn.addEventListener('click', onClick);
        return btn;
    }

    function getWarsawMidnightTs(unixSec) {
        const d = unixSec !== undefined ? new Date(Number(unixSec) * 1000) : new Date();
        try {
            const parts = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'Europe/Warsaw',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            }).format(d).split('-');
            if (parts.length === 3) {
                return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])) / 1000;
            }
        } catch (_) {}
        return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 1000;
    }

    function isCalendarTodayUnclaimed(rc) {
        if (!rc || typeof rc !== 'object' || !rc.days || !rc.start_ts) return false;
        const startMidnight = getWarsawMidnightTs(rc.start_ts);
        const nowMidnight = getWarsawMidnightTs();
        if (rc.end_ts && nowMidnight >= Number(rc.end_ts)) return false;
        const dayIndex = Math.round((nowMidnight - startMidnight) / 86400);
        if (dayIndex < 0) return false;
        const dayData = rc.days[dayIndex];
        if (!dayData || typeof dayData !== 'object' || Array.isArray(dayData)) return false;
        return !dayData.isOpened;
    }

    function isFreePromoRecord(rec) {
        if (!rec || rec.is_used) return false;
        if (/free_item/i.test(String(rec.image || ''))) return true;
        return Number(rec.price ?? 0) === 0;
    }

    function syncFreePromosFromNewsDom() {
        const newsSection = document.querySelector('.news-for-you-section');
        if (!newsSection) return;
        const tiles = newsSection.querySelectorAll('.news-classic-tile');
        if (!tiles.length) return;

        let foundAnyFreeInDom = false;
        tiles.forEach((tile) => {
            const match = tile.className.match(/\bpromo-tile-id-(\d+)\b/);
            if (!match) return;
            const id = Number(match[1]);
            const isUsed = tile.classList.contains('is-used');
            const bgStyle = tile.querySelector('.tile-background')?.getAttribute('style') || '';
            const isFreeTile = /free_item/i.test(bgStyle);

            if (isFreeTile) {
                foundAnyFreeInDom = true;
                if (isUsed) {
                    freePromoIds.delete(id);
                } else {
                    freePromoIds.add(id);
                }
            } else if (isUsed) {
                freePromoIds.delete(id);
            }
        });

        if (foundAnyFreeInDom || newsVerified) {
            newsVerified = true;
            noticeState.news = freePromoIds.size > 0;
        }
    }

    let reminderDebounceTimer = null;
    let reminderScheduledTimer = null;

    function scheduleReminderUpdate(delayMs = 120) {
        if (reminderDebounceTimer) clearTimeout(reminderDebounceTimer);
        reminderDebounceTimer = setTimeout(() => {
            reminderDebounceTimer = null;
            updateReminderWindow();
        }, delayMs);
    }

    function getNextReminderWakeDelayMs() {
        const nowMs = Date.now();
        const nextMidnight = new Date(nowMs);
        nextMidnight.setHours(24, 0, 2, 0);
        let minDelay = Math.max(60000, nextMidnight.getTime() - nowMs);
        const E = W.Engine;
        if (cfg.showExpired && E?.heroEquipment?.getHItems) {
            const items = Object.values(E.heroEquipment.getHItems() || {});
            const nowTs = typeof W.ts === 'function' ? Number(W.ts()) : Math.floor(nowMs / 1000);
            for (let i = 0; i < items.length; i++) {
                const exp = Number(items[i]?._cachedStats?.expires || 0);
                if (exp > nowTs) {
                    const d = Math.max(1000, (exp - nowTs + 2) * 1000);
                    if (d < minDelay) minDelay = d;
                }
            }
        }
        return Math.min(minDelay, 2147000000);
    }

    function scheduleNextReminderCheck() {
        if (reminderScheduledTimer) {
            clearTimeout(reminderScheduledTimer);
            reminderScheduledTimer = null;
        }
        if (!cfg.enabled || dismissedForSession) return;
        reminderScheduledTimer = setTimeout(() => {
            reminderScheduledTimer = null;
            updateReminderWindow();
        }, getNextReminderWakeDelayMs());
    }

    function updateReminderWindow() {
        if (document.hidden) return;
        const E = W.Engine;
        if (!cfg.enabled || dismissedForSession || !E?.allInit || !document.body) {
            if (widgetEl) widgetEl.style.display = 'none';
            lastRenderKey = '';
            if (reminderScheduledTimer) { clearTimeout(reminderScheduledTimer); reminderScheduledTimer = null; }
            return;
        }
        scheduleNextReminderCheck();

        const currentDayKey = getTodayKey();
        if (currentDayKey !== lastCheckedDayKey) {
            lastCheckedDayKey = currentDayKey;
            newsVerified = false;
            silentNewsCheckSent = false;
            calendarVerified = false;
            silentCalendarCheckSent = false;
        }

        syncFreePromosFromNewsDom();

        const claimed = getClaimedState();
        const nativeNewsNotice = hasWidgetNotice('.widget-button .news-icon, .widget-button .widget-news-icon', false);
        if (cfg.showNews && !newsVerified && !silentNewsCheckSent && (!claimed.news || nativeNewsNotice) && typeof W._g === 'function') {
            silentNewsCheckSent = true;
            pendingSilentNewsCheck = true;
            W._g('promotions&a=show');
        }
        const newsActive = cfg.showNews && newsVerified && noticeState.news && freePromoIds.size > 0;

        const expiredItems = cfg.showExpired ? getExpiredItems() : [];
        const heroLvl = Number(E.hero?.d?.lvl || 0);
        if (initialHeroLvl === null && heroLvl > 0) initialHeroLvl = heroLvl;
        const leveledTo25InSession = initialHeroLvl !== null && initialHeroLvl < 25 && heroLvl >= 25;
        const calendarEligible = heroLvl >= 25 && Boolean(E.rewardsCalendarActive);
        if (cfg.showCalendar && !claimed.calendar && calendarEligible && !calendarVerified && !silentCalendarCheckSent && typeof W._g === 'function') {
            silentCalendarCheckSent = true;
            pendingSilentCalendarCheck = true;
            console.info('[RopuchAddons][Przypominajka] Wysyłam ciche sprawdzenie kalendarza...');
            W._g('rewards_calendar&action=show');
        }
        const calendarNotice = hasWidgetNotice('.widget-button .rewards-calendar-icon, .widget-button .widget-rewards-calendar-icon', noticeState.calendar);
        const calendarActive = cfg.showCalendar && !claimed.calendar && calendarEligible && (calendarVerified ? noticeState.calendar : (calendarNotice || leveledTo25InSession));

        const hasAnything = newsActive || expiredItems.length > 0 || calendarActive;
        if (cfg.hideWhenEmpty && !hasAnything) {
            if (widgetEl) widgetEl.style.display = 'none';
            lastRenderKey = '';
            return;
        }

        const renderKey = `${newsActive ? 1 : 0}|${expiredItems.length}|${calendarActive ? 1 : 0}|${cfg.hideWhenEmpty ? 1 : 0}|${cfg.showExpired ? 1 : 0}`;
        if (widgetEl && widgetEl.isConnected && widgetEl.style.display === 'block' && renderKey === lastRenderKey) {
            return;
        }
        lastRenderKey = renderKey;

        const wnd = ensureWidget();
        const body = wnd.querySelector('.rp-reminder-body');
        body.innerHTML = '';

        if (newsActive) {
            const hasNativeNewsIcon = Boolean(document.querySelector('.widget-button .news-icon'));
            body.appendChild(createIconButton({
                html: hasNativeNewsIcon
                    ? '<div class="icon news-icon"></div>'
                    : '<span style="font-size:11px;font-weight:700;border:1.5px solid #e6b830;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;color:#f5d35c;">24</span>',
                tip: 'Darmowe pakiety z aktualności (kliknij, aby odebrać)',
                badgeCount: 0,
                onClick: () => claimFreeNews()
            }));
        }

        if (expiredItems.length > 0 || (!cfg.hideWhenEmpty && cfg.showExpired)) {
            body.appendChild(createIconButton({
                html: '<span style="font-size:17px;">🧺</span>',
                tip: expiredItems.length > 0
                    ? `Usuń wygasłe przedmioty z EQ (${expiredItems.length})`
                    : 'Brak wygasłych przedmiotów',
                badgeCount: expiredItems.length,
                onClick: () => destroyExpiredItems(getExpiredItems())
            }));
        }

        if (calendarActive) {
            body.appendChild(createIconButton({
                html: '<div class="icon rewards-calendar-icon"></div>',
                tip: 'Kalendarz nagród — odbierz dzisiejszą nagrodę',
                badgeCount: 0,
                onClick: () => claimTodayCalendar()
            }));
        }

        if (!body.children.length) {
            const empty = document.createElement('div');
            empty.className = 'rp-reminder-empty';
            empty.textContent = 'Brak powiadomień';
            body.appendChild(empty);
        }

        wnd.style.display = 'block';
    }

    function claimFreeNewsList(ids) {
        if (!ids.length || typeof W._g !== 'function') return;
        let idx = 0;
        const step = () => {
            if (idx >= ids.length) {
                freePromoIds.clear();
                noticeState.news = false;
                newsVerified = true;
                markClaimedToday('news');
                updateReminderWindow();
                return;
            }
            const id = ids[idx++];
            freePromoIds.delete(id);
            W._g(`promotions&a=use&id=${id}`);
            setTimeout(step, 140);
        };
        step();
    }

    function claimFreeNews() {
        if (typeof W._g !== 'function') return;
        if (freePromoIds.size > 0) {
            claimFreeNewsList(Array.from(freePromoIds));
            return;
        }
        pendingAutoClaimNews = true;
        W._g('promotions&a=show');
    }

    function tryClickTodayCalendarReward() {
        const canOpenEl = document.querySelector('.day.today > .reward.can-open, .day.today .reward.can-open');
        if (!canOpenEl) return false;
        canOpenEl.click();
        calendarVerified = true;
        noticeState.calendar = false;
        markClaimedToday('calendar');
        setTimeout(updateReminderWindow, 150);
        return true;
    }

    function claimTodayCalendar() {
        if (tryClickTodayCalendarReward()) return;
        if (typeof W._g !== 'function') return;
        pendingAutoClaimCalendar = true;
        W._g('rewards_calendar&action=show');
    }

    function hookWidgetNotices() {
        const E = W.Engine;
        if (E?.communication?.parseJSON && !E.communication.parseJSON.__rpReminderHooked) {
            const origParse = E.communication.parseJSON;
            const wrappedParse = function (data) {
                if (!data || typeof data !== 'object' || (!data.promotions && !data.rewards_calendar && !data.notices && !data.promotion_changed && !data.item && !(data.h && data.h.lvl !== undefined))) {
                    return origParse.apply(this, arguments);
                }
                let suppressedNews = false;
                let suppressedCalendar = false;
                try {
                    if (data && typeof data === 'object') {
                        if (data.promotions && typeof data.promotions === 'object') {
                            const rawActive = data.promotions.active;
                            const activeList = Array.isArray(rawActive)
                                ? rawActive
                                : (rawActive && typeof rawActive === 'object' ? Object.values(rawActive) : []);
                            freePromoIds = new Set(
                                activeList
                                    .filter(isFreePromoRecord)
                                    .map(rec => Number(rec.id))
                            );
                            newsVerified = true;
                            noticeState.news = freePromoIds.size > 0;
                            if (pendingSilentNewsCheck && !pendingAutoClaimNews) {
                                pendingSilentNewsCheck = false;
                                delete data.promotions;
                                suppressedNews = true;
                            } else {
                                pendingSilentNewsCheck = false;
                            }
                            if (pendingAutoClaimNews) {
                                pendingAutoClaimNews = false;
                                if (freePromoIds.size > 0) {
                                    setTimeout(() => claimFreeNewsList(Array.from(freePromoIds)), 80);
                                }
                            }
                            setTimeout(updateReminderWindow, 50);
                        }
                        if (data.rewards_calendar && typeof data.rewards_calendar === 'object') {
                            if (pendingSilentCalendarCheck && !pendingAutoClaimCalendar) {
                                pendingSilentCalendarCheck = false;
                                calendarVerified = true;
                                const rc = data.rewards_calendar;
                                const startMidnight = rc.start_ts ? getWarsawMidnightTs(rc.start_ts) : 0;
                                const nowMidnight = getWarsawMidnightTs();
                                const dayIndex = startMidnight ? Math.round((nowMidnight - startMidnight) / 86400) : -1;
                                const dayData = (rc.days && dayIndex >= 0) ? rc.days[dayIndex] : null;
                                noticeState.calendar = isCalendarTodayUnclaimed(rc);
                                console.info('[RopuchAddons][Przypominajka] Kalendarz:', {
                                    start_ts: rc.start_ts,
                                    dayIndex,
                                    dayData,
                                    unclaimed: noticeState.calendar
                                });
                                if (dayData && typeof dayData === 'object' && dayData.isOpened === true) {
                                    markClaimedToday('calendar');
                                    W.__RP_MARK_CALENDAR_DONE__?.();
                                }
                                delete data.rewards_calendar;
                                suppressedCalendar = true;
                                setTimeout(updateReminderWindow, 50);
                            } else {
                                pendingSilentCalendarCheck = false;
                            }
                        }
                    }
                } catch (_) {}

                const res = origParse.apply(this, arguments);
                if (cfg.enabled && !dismissedForSession && (data.item || (data.h && data.h.lvl !== undefined))) {
                    scheduleReminderUpdate(150);
                }
                try {
                    if (data && typeof data === 'object') {
                        if (Array.isArray(data.notices)) {
                            const sn = E.widgetsData?.serverNotice;
                            const calId = sn?.REWARDS_CALENDAR?.idNotice;
                            if (calId !== undefined && data.notices.includes(calId)) {
                                if (!calendarVerified) noticeState.calendar = true;
                            }
                            setTimeout(updateReminderWindow, 50);
                        }
                        if (data.promotion_changed && typeof data.promotion_changed === 'object') {
                            const changed = Array.isArray(data.promotion_changed)
                                ? data.promotion_changed
                                : Object.values(data.promotion_changed);
                            let claimedAnyFree = false;
                            for (const rec of changed) {
                                if (rec && rec.is_used) {
                                    const numId = Number(rec.id);
                                    if (freePromoIds.has(numId) || freePromoIds.has(rec.id)) {
                                        claimedAnyFree = true;
                                    }
                                    freePromoIds.delete(numId);
                                    freePromoIds.delete(rec.id);
                                }
                            }
                            if (newsVerified) {
                                noticeState.news = freePromoIds.size > 0;
                                if (claimedAnyFree && !noticeState.news) markClaimedToday('news');
                            }
                            setTimeout(updateReminderWindow, 50);
                        }
                        if (!suppressedCalendar && data.rewards_calendar && typeof data.rewards_calendar === 'object') {
                            if (pendingAutoClaimCalendar) {
                                pendingAutoClaimCalendar = false;
                                setTimeout(() => {
                                    tryClickTodayCalendarReward();
                                    setTimeout(() => {
                                        calendarVerified = true;
                                        noticeState.calendar = Boolean(document.querySelector('.day.today .reward.can-open'));
                                        if (!noticeState.calendar) markClaimedToday('calendar');
                                        updateReminderWindow();
                                    }, 150);
                                }, 100);
                            } else {
                                setTimeout(() => {
                                    calendarVerified = true;
                                    noticeState.calendar = Boolean(document.querySelector('.day.today .reward.can-open'));
                                    if (!noticeState.calendar) markClaimedToday('calendar');
                                    updateReminderWindow();
                                }, 80);
                            }
                        }
                    }
                } catch (_) {}
                return res;
            };
            wrappedParse.__rpReminderHooked = true;
            E.communication.parseJSON = wrappedParse;
        }

        if (!E?.widgetManager?.updateOneWidgetServerNoticeProcedure) return false;
        const orig = E.widgetManager.updateOneWidgetServerNoticeProcedure;
        if (orig.__rpReminderHooked) return true;

        const wrapped = function (nameWidget, state) {
            try {
                const wNames = E.widgetsData?.name;
                if (wNames && nameWidget === wNames.NEWS) {
                    if (state) {
                        newsVerified = false;
                        silentNewsCheckSent = false;
                    } else if (!newsVerified || freePromoIds.size === 0) {
                        noticeState.news = false;
                    }
                }
                if (wNames && nameWidget === wNames.REWARDS_CALENDAR) {
                    if (state) {
                        noticeState.calendar = true;
                    } else if (!calendarVerified) {
                        noticeState.calendar = false;
                    }
                }
            } catch (_) {}
            const res = orig.apply(this, arguments);
            setTimeout(updateReminderWindow, 50);
            return res;
        };
        wrapped.__rpReminderHooked = true;
        E.widgetManager.updateOneWidgetServerNoticeProcedure = wrapped;
        return true;
    }

    function mountReminderPane(container) {
        container.innerHTML = `
            <div class="opt-header interface-element-header-3">Przypominajka</div>
            <div class="rp-card">
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-rem-enabled" ${cfg.enabled ? 'checked' : ''}>
                    <span><b>Włącz okienko Przypominajka</b></span>
                </label>
                <div class="rp-sep"></div>
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-rem-expired" ${cfg.showExpired ? 'checked' : ''}>
                    <span>Pokazuj nieaktywne (wygasłe) przedmioty w EQ</span>
                </label>
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-rem-news" ${cfg.showNews ? 'checked' : ''}>
                    <span>Pokazuj darmowe przedmioty z aktualności</span>
                </label>
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-rem-calendar" ${cfg.showCalendar ? 'checked' : ''}>
                    <span>Pokazuj kalendarz nagród (gdy aktywny)</span>
                </label>
                <label class="rp-check-row">
                    <input type="checkbox" id="rp-rem-hide-empty" ${cfg.hideWhenEmpty ? 'checked' : ''}>
                    <span>Ukrywaj okienko automatycznie, gdy nie ma nic do zrobienia</span>
                </label>
                <div class="rp-sep"></div>
                <div class="rp-row">
                    <button type="button" class="rp-btn secondary" id="rp-rem-show">Pokaż okienko teraz</button>
                    <button type="button" class="rp-btn secondary" id="rp-rem-reset-pos">Resetuj pozycję</button>
                </div>
            </div>
        `;

        const bindChk = (id, key) => {
            const el = container.querySelector(id);
            el?.addEventListener('change', () => {
                cfg[key] = el.checked;
                if (key === 'enabled' && cfg.enabled) dismissedForSession = false;
                saveCfg();
                updateReminderWindow();
            });
        };
        bindChk('#rp-rem-enabled', 'enabled');
        bindChk('#rp-rem-expired', 'showExpired');
        bindChk('#rp-rem-news', 'showNews');
        bindChk('#rp-rem-calendar', 'showCalendar');
        bindChk('#rp-rem-hide-empty', 'hideWhenEmpty');

        container.querySelector('#rp-rem-show')?.addEventListener('click', () => {
            dismissedForSession = false;
            updateReminderWindow();
        });
        container.querySelector('#rp-rem-reset-pos')?.addEventListener('click', () => {
            cfg.posX = null;
            cfg.posY = null;
            saveCfg();
            if (widgetEl) {
                widgetEl.style.left = '260px';
                widgetEl.style.top = '110px';
            }
        });

        if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
    }

    if (W.__ROPUCH_SETTINGS_HOST__) {
        W.__ROPUCH_SETTINGS_HOST__.registerAddon({
            id: 'reminder-widget',
            titlePl: 'Przypominajka',
            titleEn: 'Reminder',
            paneClass: 'rp-pane-reminder',
            keywords: ['przypominajka', 'reminder', 'wygasle', 'nieaktywne', 'aktualnosci', 'kalendarz', 'darmowe'],
            getEnabled: () => Boolean(cfg.enabled),
            setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); updateReminderWindow(); },
            mount: mountReminderPane,
            onOpen: mountReminderPane
        });
    }

    let earlyHookDone = false;
    const initTimer = setInterval(() => {
        if (W.Engine?.communication?.parseJSON && !earlyHookDone) {
            earlyHookDone = true;
            hookWidgetNotices();
        }
        if (!W.Engine?.allInit) return;
        clearInterval(initTimer);
        hookWidgetNotices();
        updateReminderWindow();
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden && cfg.enabled && !dismissedForSession && getTodayKey() !== lastCheckedDayKey) {
                updateReminderWindow();
            }
        });
    }, 150);
})();


// =============================================================================
// MODUŁ 9: [Ropuch] Hydraulik (v1.0.0)
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
	if (W.__HYDRAULIK_LOADED__ || W.__ROPUCH_ACCESS_BLOCKED__) return;
	W.__HYDRAULIK_LOADED__ = true;

	const GRID_COLS = 8;
	const PLAY_ROWS = 8;
	const CELL_SIZE = 29;
	const START_ROW = 6;
	const START_COL = 0;
	const START_ENTER = 'l';
	const GOAL_ROW = 1;
	const GOAL_COL = 7;
	const GOAL_EXIT = 'r';

	const OPPOSITE = { u: 'd', d: 'u', l: 'r', r: 'l' };
	const DELTA = {
		u: [-1, 0],
		d: [1, 0],
		l: [0, -1],
		r: [0, 1]
	};
	const DIRS = ['u', 'r', 'd', 'l'];

	const CFG_KEY = 'hydraulik_cfg_v1';
	const DEFAULT_CFG = {
		enabled: false,
		showPath: true,
		showNextMove: true,
		showSecondMove: true,
		highlightOk: true,
		showFitOnDrag: true
	};

	function loadCfg() {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			if (!raw) return Object.assign({}, DEFAULT_CFG);
			return Object.assign({}, DEFAULT_CFG, JSON.parse(raw));
		} catch (_) {
			return Object.assign({}, DEFAULT_CFG);
		}
	}

	function saveCfg() {
		try {
			localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
		} catch (_) {}
	}

	const cfg = loadCfg();
	let syncRootObserver = () => {};
	let currentArrayEl = null;
	let arrayObserver = null;
	let renderScheduled = false;
	let lastRenderState = null;
	let heldPipeType = null;
	let dropRenderTimer = null;
	let dragRafId = null;
	let dragListenersAttached = false;

	function normalizePipe(code) {
		if (!code || code.length !== 2) return null;
		const a = code[0];
		const b = code[1];
		if (!OPPOSITE[a] || !OPPOSITE[b] || a === b) return null;
		return a < b ? a + b : b + a;
	}

	function extractPipeFromElement(el) {
		for (const cls of el.classList) {
			if (cls === 'bl') return { norm: 'bl', raw: 'bl' };
			if (cls.length === 2) {
				const norm = normalizePipe(cls);
				if (norm) return { norm, raw: cls };
			}
		}
		return null;
	}

	function readBoardFromDom(arrayEl) {
		const cells = arrayEl.querySelectorAll('.tile[id^="pipecell_"]');
		let maxRow = PLAY_ROWS - 1;
		const parsed = [];
		const rawClassByType = Object.create(null);

		cells.forEach((el) => {
			if (el.classList.contains('ui-draggable-dragging')) return;
			const match = el.id.match(/^pipecell_(\d+)_(\d+)$/);
			if (!match) return;
			const r = parseInt(match[1], 10);
			const c = parseInt(match[2], 10);
			if (c < 0 || c >= GRID_COLS || r < 0) return;
			if (r > maxRow) maxRow = r;
			const res = extractPipeFromElement(el);
			if (res) {
				parsed.push({ r, c, type: res.norm });
				if (res.norm !== 'bl' && !rawClassByType[res.norm]) {
					rawClassByType[res.norm] = res.raw;
				}
			}
		});

		const totalRows = maxRow + 1;
		const grid = Array.from({ length: totalRows }, () => Array(GRID_COLS).fill(null));
		const pool = Object.create(null);

		for (const item of parsed) {
			grid[item.r][item.c] = item.type;
			if (item.type !== 'bl') {
				pool[item.type] = (pool[item.type] || 0) + 1;
			}
		}

		return { grid, totalRows, pool, rawClassByType };
	}

	function checkCurrentConnected(grid) {
		let r = START_ROW;
		let c = START_COL;
		let enter = START_ENTER;
		const path = [];
		const visited = new Set();

		while (r >= 0 && r < PLAY_ROWS && c >= 0 && c < GRID_COLS) {
			const key = `${r},${c}`;
			if (visited.has(key)) return null;
			visited.add(key);

			const tile = grid[r][c];
			if (!tile || tile === 'bl') return null;

			let exit = null;
			if (tile[0] === enter) exit = tile[1];
			else if (tile[1] === enter) exit = tile[0];
			else return null;

			path.push({ r, c, type: tile });

			if (r === GOAL_ROW && c === GOAL_COL && exit === GOAL_EXIT) {
				return path;
			}

			const [dr, dc] = DELTA[exit];
			r += dr;
			c += dc;
			enter = OPPOSITE[exit];
		}

		return null;
	}

	function isGoalReachable(grid, visited, startR, startC) {
		if (startR === GOAL_ROW && startC === GOAL_COL) return true;
		const queue = [[startR, startC]];
		const seen = new Uint8Array(PLAY_ROWS * GRID_COLS);
		seen[startR * GRID_COLS + startC] = 1;
		let head = 0;

		while (head < queue.length) {
			const [r, c] = queue[head++];
			for (const d of DIRS) {
				const nr = r + DELTA[d][0];
				const nc = c + DELTA[d][1];
				if (nr < 0 || nr >= PLAY_ROWS || nc < 0 || nc >= GRID_COLS) continue;
				const idx = nr * GRID_COLS + nc;
				if (seen[idx] || visited[idx]) continue;
				if (grid[nr][nc] === 'bl') continue;
				if (nr === GOAL_ROW && nc === GOAL_COL) return true;
				seen[idx] = 1;
				queue.push([nr, nc]);
			}
		}
		return false;
	}

	function solvePipes(board) {
		const { grid, pool } = board;

		if (grid[START_ROW][START_COL] === 'bl' || grid[GOAL_ROW][GOAL_COL] === 'bl') {
			return null;
		}

		const remaining = Object.assign(Object.create(null), pool);
		const visited = new Uint8Array(PLAY_ROWS * GRID_COLS);
		const currentPath = [];
		let bestSolution = null;
		let bestMoves = Infinity;
		let bestLen = Infinity;
		let nodesVisited = 0;
		const MAX_NODES = 120000;

		function dfs(r, c, enter, movesSoFar) {
			if (nodesVisited++ > MAX_NODES) return;
			if (movesSoFar > bestMoves) return;
			if (movesSoFar === bestMoves && currentPath.length >= bestLen) return;

			const idx = r * GRID_COLS + c;
			if (visited[idx] || grid[r][c] === 'bl') return;

			if (r === GOAL_ROW && c === GOAL_COL) {
				const needed = normalizePipe(enter + GOAL_EXIT);
				if (!needed || (remaining[needed] || 0) <= 0) return;
				const finalMoves = movesSoFar + (grid[r][c] === needed ? 0 : 1);
				const finalLen = currentPath.length + 1;
				if (finalMoves < bestMoves || (finalMoves === bestMoves && finalLen < bestLen)) {
					bestMoves = finalMoves;
					bestLen = finalLen;
					bestSolution = [...currentPath, { r, c, type: needed }];
				}
				return;
			}

			visited[idx] = 1;

			const candidates = [];
			for (const exit of DIRS) {
				if (exit === enter) continue;
				const needed = normalizePipe(enter + exit);
				if (!needed || (remaining[needed] || 0) <= 0) continue;

				const nr = r + DELTA[exit][0];
				const nc = c + DELTA[exit][1];
				if (nr < 0 || nr >= PLAY_ROWS || nc < 0 || nc >= GRID_COLS) continue;
				const nIdx = nr * GRID_COLS + nc;
				if (visited[nIdx] || grid[nr][nc] === 'bl') continue;

				const matchBonus = grid[r][c] === needed ? 0 : 1;
				const dist = Math.abs(nr - GOAL_ROW) + Math.abs(nc - GOAL_COL);
				candidates.push({ exit, needed, nr, nc, matchBonus, dist });
			}

			candidates.sort((a, b) => (a.matchBonus - b.matchBonus) || (a.dist - b.dist));

			for (const cand of candidates) {
				if (nodesVisited > MAX_NODES) break;
				const nextMoves = movesSoFar + cand.matchBonus;
				if (nextMoves > bestMoves) continue;
				if (!isGoalReachable(grid, visited, cand.nr, cand.nc)) continue;

				remaining[cand.needed]--;
				currentPath.push({ r, c, type: cand.needed });

				dfs(cand.nr, cand.nc, OPPOSITE[cand.exit], nextMoves);

				currentPath.pop();
				remaining[cand.needed]++;
			}

			visited[idx] = 0;
		}

		dfs(START_ROW, START_COL, START_ENTER, 0);
		return bestSolution ? { path: bestSolution, movesNeeded: bestMoves } : null;
	}

	function pickNextMove(board, solutionPath) {
		const { grid, totalRows } = board;
		const pathMap = new Map();
		for (const step of solutionPath) {
			pathMap.set(`${step.r},${step.c}`, step.type);
		}

		const wrongSteps = solutionPath.filter((step) => grid[step.r][step.c] !== step.type);
		if (wrongSteps.length === 0) return null;

		const emptyWrong = wrongSteps.filter((step) => grid[step.r][step.c] === null);
		const targetList = emptyWrong.length > 0 ? emptyWrong : wrongSteps;

		function findSourceFor(neededType, excludeR, excludeC) {
			const outsidePathDock = [];
			const outsidePathBoard = [];
			const wrongOnPath = [];

			for (let r = 0; r < totalRows; r++) {
				for (let c = 0; c < GRID_COLS; c++) {
					if (r === excludeR && c === excludeC) continue;
					const t = grid[r][c];
					if (t !== neededType) continue;

					const pathExpected = pathMap.get(`${r},${c}`);
					if (pathExpected === t) continue;

					if (!pathExpected) {
						if (r >= PLAY_ROWS) outsidePathDock.push({ r, c });
						else outsidePathBoard.push({ r, c });
					} else {
						wrongOnPath.push({ r, c });
					}
				}
			}

			return outsidePathDock[0] || outsidePathBoard[0] || wrongOnPath[0] || null;
		}

		for (const dst of targetList) {
			const src = findSourceFor(dst.type, dst.r, dst.c);
			if (src) {
				return {
					srcR: src.r,
					srcC: src.c,
					dstR: dst.r,
					dstC: dst.c,
					type: dst.type,
					isSwap: grid[dst.r][dst.c] !== null
				};
			}
		}

		return null;
	}

	function injectStyles() {
		if (document.getElementById('pipes-solver-styles')) return;
		const style = document.createElement('style');
		style.id = 'pipes-solver-styles';
		style.textContent = `
			#pipes .gameWrapper {
				isolation: isolate;
			}
			.pipes-solver-overlay {
				position: absolute;
				top: 0;
				left: 0;
				width: 232px;
				height: 290px;
				pointer-events: none;
				z-index: 5;
			}
			.pipes-solver-cell {
				position: absolute;
				width: 29px;
				height: 29px;
				box-sizing: border-box;
				pointer-events: none;
			}
			.pipes-solver-cell--ok {
				border: 2px solid rgba(56, 224, 120, 0.85);
				background: rgba(56, 224, 120, 0.12);
			}
			.pipes-solver-ghost {
				opacity: 0.36 !important;
				pointer-events: none !important;
				z-index: 1;
			}
			.pipes-solver-cell--fit {
				border: 1.5px solid rgba(255, 255, 255, 0.85);
				background: rgba(0, 229, 255, 0.16);
				box-shadow: inset 0 0 6px rgba(0, 229, 255, 0.55), 0 0 6px rgba(0, 229, 255, 0.5);
				border-radius: 2px;
				z-index: 3;
			}
			.pipes-solver-cell--src {
				border: 2px solid #ffb300;
				background: rgba(255, 179, 0, 0.25);
				box-shadow: 0 0 8px rgba(255, 179, 0, 0.9);
			}
			.pipes-solver-cell--dst {
				border: 2px solid #00e5ff;
				background: rgba(0, 229, 255, 0.25);
				box-shadow: 0 0 8px rgba(0, 229, 255, 0.9);
			}
			.pipes-solver-cell--src2 {
				border: 1.5px dashed rgba(255, 179, 0, 0.65);
				background: rgba(255, 179, 0, 0.10);
			}
			.pipes-solver-cell--dst2 {
				border: 1.5px dashed rgba(0, 229, 255, 0.65);
				background: rgba(0, 229, 255, 0.10);
			}
			.pipes-solver-badge {
				position: absolute;
				top: -7px;
				right: -5px;
				font-size: 9px;
				font-weight: 700;
				line-height: 1;
				padding: 2px 3px;
				border-radius: 3px;
				color: #111;
				font-family: sans-serif;
			}
			.pipes-solver-badge--src { background: #ffb300; }
			.pipes-solver-badge--dst { background: #00e5ff; top: auto; right: auto; bottom: -6px; left: -4px; }
			.pipes-solver-badge--2 { opacity: 0.72; font-size: 8px; padding: 1px 2px; }
			.pipes-solver-panel {
				position: absolute;
				bottom: 6px;
				left: 12px;
				right: 12px;
				z-index: 6;
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				margin: 0;
				padding: 4px 8px;
				background: rgba(18, 20, 26, 0.92);
				border: 1px solid rgba(255, 255, 255, 0.18);
				border-radius: 4px;
				color: #e6edf3;
				font-size: 11px;
				font-family: sans-serif;
				box-sizing: border-box;
			}
			.pipes-solver-btn {
				background: #2b3340;
				color: #fff;
				border: 1px solid #48566b;
				border-radius: 3px;
				padding: 2px 7px;
				font-size: 11px;
				cursor: pointer;
			}
			.pipes-solver-btn:hover {
				background: #3a4557;
			}
		`;
		(document.head || document.documentElement).appendChild(style);
	}

	function ensurePanel(pipesEl) {
		const wrapper = pipesEl.querySelector('.gameWrapper');
		if (!wrapper) return null;

		let panel = wrapper.querySelector('.pipes-solver-panel');
		if (!panel) {
			panel = document.createElement('div');
			panel.className = 'pipes-solver-panel';

			const status = document.createElement('span');
			status.className = 'pipes-solver-status';

			const toggleBtn = document.createElement('button');
			toggleBtn.type = 'button';
			toggleBtn.className = 'pipes-solver-btn';
			toggleBtn.textContent = cfg.enabled ? 'Podpowiedź: WŁ' : 'Podpowiedź: WYŁ';
			toggleBtn.addEventListener('click', () => {
				cfg.enabled = !cfg.enabled;
				saveCfg();
				toggleBtn.textContent = cfg.enabled ? 'Podpowiedź: WŁ' : 'Podpowiedź: WYŁ';
				scheduleRender();
			});

			panel.appendChild(status);
			panel.appendChild(toggleBtn);
			wrapper.appendChild(panel);
		} else {
			const toggleBtn = panel.querySelector('.pipes-solver-btn');
			if (toggleBtn) {
				toggleBtn.textContent = cfg.enabled ? 'Podpowiedź: WŁ' : 'Podpowiedź: WYŁ';
			}
		}
		return panel;
	}

	function renderHints() {
		renderScheduled = false;
		if (W.__ROPUCH_ACCESS_BLOCKED__) return;
		const pipesEl = document.getElementById('pipes');
		if (!pipesEl) return;

		const arrayEl = pipesEl.querySelector('.gameWrapper .array');
		if (!arrayEl) return;

		injectStyles();
		const panel = ensurePanel(pipesEl);
		const statusEl = panel ? panel.querySelector('.pipes-solver-status') : null;

		const existingOverlay = arrayEl.querySelector('.pipes-solver-overlay');
		if (existingOverlay) existingOverlay.remove();

		if (!cfg.enabled) {
			lastRenderState = null;
			if (statusEl) statusEl.textContent = 'Podpowiedzi wyłączone';
			return;
		}

		const board = readBoardFromDom(arrayEl);
		const alreadyConnected = checkCurrentConnected(board.grid);
		let solution = null;
		let isComplete = false;

		if (alreadyConnected) {
			isComplete = true;
			solution = { path: alreadyConnected, movesNeeded: 0 };
		} else {
			solution = solvePipes(board);
		}

		if (!solution) {
			lastRenderState = null;
			if (statusEl) statusEl.textContent = 'Nie znaleziono ścieżki dla obecnych rurek';
			return;
		}

		lastRenderState = { path: solution.path, grid: board.grid };

		const overlay = document.createElement('div');
		overlay.className = 'pipes-solver-overlay';

		const svgNS = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(svgNS, 'svg');
		svg.setAttribute('width', String(GRID_COLS * CELL_SIZE));
		svg.setAttribute('height', String(board.totalRows * CELL_SIZE));
		svg.style.position = 'absolute';
		svg.style.top = '0';
		svg.style.left = '0';
		svg.style.overflow = 'visible';

		const points = [];
		points.push(`${START_COL * CELL_SIZE},${START_ROW * CELL_SIZE + CELL_SIZE / 2}`);
		for (const step of solution.path) {
			points.push(`${step.c * CELL_SIZE + CELL_SIZE / 2},${step.r * CELL_SIZE + CELL_SIZE / 2}`);
		}
		points.push(`${(GOAL_COL + 1) * CELL_SIZE},${GOAL_ROW * CELL_SIZE + CELL_SIZE / 2}`);

		if (cfg.showPath) {
			const rawMap = board.rawClassByType || {};
			for (const step of solution.path) {
				if (board.grid[step.r][step.c] !== step.type) {
					const ghost = document.createElement('div');
					const pipeCls = rawMap[step.type] || step.type;
					ghost.className = `tile ${pipeCls} pipes-solver-ghost`;
					ghost.style.top = `${step.r * CELL_SIZE}px`;
					ghost.style.left = `${step.c * CELL_SIZE}px`;
					overlay.appendChild(ghost);
				}
			}

			const polyline = document.createElementNS(svgNS, 'polyline');
			polyline.setAttribute('points', points.join(' '));
			polyline.setAttribute('fill', 'none');
			polyline.setAttribute('stroke', isComplete ? '#38e078' : 'rgba(0, 229, 255, 0.65)');
			polyline.setAttribute('stroke-width', '2');
			polyline.setAttribute('stroke-linecap', 'round');
			polyline.setAttribute('stroke-linejoin', 'round');
			if (!isComplete) {
				polyline.setAttribute('stroke-dasharray', '4 4');
			}
			svg.appendChild(polyline);
		}

		if (cfg.highlightOk) {
			for (const step of solution.path) {
				if (board.grid[step.r][step.c] === step.type) {
					const cell = document.createElement('div');
					cell.className = 'pipes-solver-cell pipes-solver-cell--ok';
					cell.style.top = `${step.r * CELL_SIZE}px`;
					cell.style.left = `${step.c * CELL_SIZE}px`;
					overlay.appendChild(cell);
				}
			}
		}

		function applyMoveToBoard(srcBoard, move) {
			const nextGrid = srcBoard.grid.map((row) => row.slice());
			const srcVal = nextGrid[move.srcR][move.srcC];
			const dstVal = nextGrid[move.dstR][move.dstC];
			nextGrid[move.dstR][move.dstC] = srcVal;
			nextGrid[move.srcR][move.srcC] = move.isSwap ? dstVal : null;
			return { grid: nextGrid, totalRows: srcBoard.totalRows, pool: srcBoard.pool };
		}

		function drawMoveHint(move, isSecondary) {
			const srcCell = document.createElement('div');
			srcCell.className = `pipes-solver-cell ${isSecondary ? 'pipes-solver-cell--src2' : 'pipes-solver-cell--src'}`;
			srcCell.style.top = `${move.srcR * CELL_SIZE}px`;
			srcCell.style.left = `${move.srcC * CELL_SIZE}px`;
			const srcBadge = document.createElement('span');
			srcBadge.className = `pipes-solver-badge pipes-solver-badge--src${isSecondary ? ' pipes-solver-badge--2' : ''}`;
			srcBadge.textContent = isSecondary ? '2' : 'WEŹ';
			srcCell.appendChild(srcBadge);
			overlay.appendChild(srcCell);

			const dstCell = document.createElement('div');
			dstCell.className = `pipes-solver-cell ${isSecondary ? 'pipes-solver-cell--dst2' : 'pipes-solver-cell--dst'}`;
			dstCell.style.top = `${move.dstR * CELL_SIZE}px`;
			dstCell.style.left = `${move.dstC * CELL_SIZE}px`;
			const dstBadge = document.createElement('span');
			dstBadge.className = `pipes-solver-badge pipes-solver-badge--dst${isSecondary ? ' pipes-solver-badge--2' : ''}`;
			dstBadge.textContent = isSecondary ? '2' : 'TU';
			dstCell.appendChild(dstBadge);
			overlay.appendChild(dstCell);

			const x1 = move.srcC * CELL_SIZE + CELL_SIZE / 2;
			const y1 = move.srcR * CELL_SIZE + CELL_SIZE / 2;
			const tx = move.dstC * CELL_SIZE + CELL_SIZE / 2;
			const ty = move.dstR * CELL_SIZE + CELL_SIZE / 2;
			const dx = tx - x1;
			const dy = ty - y1;
			const dist = Math.hypot(dx, dy) || 1;
			const tipOffset = Math.min(5, dist * 0.2);
			const x2 = tx - (dx / dist) * tipOffset;
			const y2 = ty - (dy / dist) * tipOffset;

			const markerId = isSecondary ? 'pipes-solver-arrow-2' : 'pipes-solver-arrow';
			let defs = svg.querySelector('defs');
			if (!defs) {
				defs = document.createElementNS(svgNS, 'defs');
				svg.appendChild(defs);
			}
			const marker = document.createElementNS(svgNS, 'marker');
			marker.setAttribute('id', markerId);
			marker.setAttribute('markerWidth', '6');
			marker.setAttribute('markerHeight', '6');
			marker.setAttribute('refX', '4');
			marker.setAttribute('refY', '3');
			marker.setAttribute('orient', 'auto');
			const arrowPath = document.createElementNS(svgNS, 'path');
			arrowPath.setAttribute('d', 'M0,0 L6,3 L0,6 Z');
			arrowPath.setAttribute('fill', isSecondary ? 'rgba(255, 179, 0, 0.55)' : '#ffb300');
			marker.appendChild(arrowPath);
			defs.appendChild(marker);

			const line = document.createElementNS(svgNS, 'line');
			line.setAttribute('x1', String(x1));
			line.setAttribute('y1', String(y1));
			line.setAttribute('x2', String(x2));
			line.setAttribute('y2', String(y2));
			line.setAttribute('stroke', isSecondary ? 'rgba(255, 179, 0, 0.5)' : '#ffb300');
			line.setAttribute('stroke-width', isSecondary ? '1.8' : '2.5');
			if (isSecondary) line.setAttribute('stroke-dasharray', '3 3');
			line.setAttribute('marker-end', `url(#${markerId})`);
			svg.appendChild(line);
		}

		const nextMove = isComplete ? null : pickNextMove(board, solution.path);
		if (nextMove && cfg.showNextMove) {
			if (cfg.showSecondMove) {
				const afterFirst = applyMoveToBoard(board, nextMove);
				const secondMove = pickNextMove(afterFirst, solution.path);
				if (secondMove) {
					drawMoveHint(secondMove, true);
				}
			}
			drawMoveHint(nextMove, false);

			if (statusEl) {
				const swapNote = nextMove.isSwap ? ' (zamiana)' : '';
				statusEl.textContent = `Pozostało ruchów: ~${solution.movesNeeded}${swapNote}`;
			}
		} else if (isComplete) {
			if (statusEl) statusEl.textContent = 'Ścieżka gotowa!';
		} else {
			if (statusEl) statusEl.textContent = `Ścieżka znaleziona (ruchów: ~${solution.movesNeeded})`;
		}

		overlay.appendChild(svg);
		arrayEl.appendChild(overlay);
		renderHeldFitHighlights();
	}

	function renderHeldFitHighlights() {
		if (!currentArrayEl) return;
		const overlay = currentArrayEl.querySelector('.pipes-solver-overlay');
		if (!overlay) return;

		overlay.querySelectorAll('.pipes-solver-cell--fit').forEach(el => el.remove());

		if (!cfg.enabled || !cfg.showFitOnDrag || !heldPipeType || !lastRenderState) return;
		const { path, grid } = lastRenderState;
		for (const step of path) {
			if (step.type === heldPipeType && grid[step.r][step.c] !== step.type) {
				const cell = document.createElement('div');
				cell.className = 'pipes-solver-cell pipes-solver-cell--fit';
				cell.style.top = `${step.r * CELL_SIZE}px`;
				cell.style.left = `${step.c * CELL_SIZE}px`;
				overlay.appendChild(cell);
			}
		}
	}

	function installDragListeners() {
		if (dragListenersAttached) return;
		dragListenersAttached = true;

		const onPick = (e) => {
			if (!cfg.enabled || !cfg.showFitOnDrag) return;
			const tile = e.target && e.target.closest ? e.target.closest('#pipes .gameWrapper .array .tile:not(.bl)') : null;
			if (!tile) return;
			// Anuluj zaległe odświeżenie po poprzednim upuszczeniu, żeby nie przerwało podnoszenia kolejnej rurki
			if (dropRenderTimer) {
				clearTimeout(dropRenderTimer);
				dropRenderTimer = null;
			}
			const arr = tile.closest('.array');
			if (arr && arr !== currentArrayEl) attachToArray(arr);
			if (!currentArrayEl || !currentArrayEl.contains(tile)) return;
			const res = extractPipeFromElement(tile);
			if (res && res.norm !== 'bl') {
				heldPipeType = res.norm;
				if (dragRafId) cancelAnimationFrame(dragRafId);
				// Odkładamy zmianę DOM na następną klatkę, żeby nie kolidować z handlerem drag Margonem
				dragRafId = requestAnimationFrame(() => {
					dragRafId = null;
					if (!heldPipeType) return;
					if (!lastRenderState) {
						renderHints();
					} else {
						renderHeldFitHighlights();
					}
				});
			}
		};

		const onDrop = () => {
			if (dragRafId) {
				cancelAnimationFrame(dragRafId);
				dragRafId = null;
			}
			if (!heldPipeType) return;
			heldPipeType = null;
			renderHeldFitHighlights();
			if (dropRenderTimer) clearTimeout(dropRenderTimer);
			// Po upuszczeniu rurki odśwież stan planszy z lekkim zapasem (nie w trakcie podnoszenia kolejnej)
			dropRenderTimer = setTimeout(() => {
				dropRenderTimer = null;
				if (!heldPipeType) scheduleRender();
			}, 75);
		};

		document.addEventListener('pointerdown', onPick, true);
		window.addEventListener('pointerup', onDrop, true);
		window.addEventListener('mouseup', onDrop, true);
		window.addEventListener('pointercancel', onDrop, true);
		window.addEventListener('dragend', onDrop, true);
		window.addEventListener('blur', onDrop);
	}

	installDragListeners();

	function scheduleRender() {
		if (heldPipeType || renderScheduled) return;
		renderScheduled = true;
		requestAnimationFrame(() => {
			if (heldPipeType) {
				renderScheduled = false;
				return;
			}
			renderHints();
		});
	}

	function attachToArray(arrayEl) {
		if (currentArrayEl === arrayEl) return;
		if (arrayObserver) {
			arrayObserver.disconnect();
			arrayObserver = null;
		}
		currentArrayEl = arrayEl;
		if (!arrayEl) return;

		arrayObserver = new MutationObserver((mutations) => {
			for (const m of mutations) {
				if (m.type === 'attributes') {
					const t = m.target;
					if (t && t.nodeType === 1 && !t.closest('.pipes-solver-overlay') && t.matches?.('.tile[id^="pipecell_"]')) {
						scheduleRender();
						return;
					}
					continue;
				}
				for (const node of m.addedNodes) {
					if (node.nodeType === 1 && !node.classList.contains('pipes-solver-overlay')) {
						scheduleRender();
						return;
					}
				}
				for (const node of m.removedNodes) {
					if (node.nodeType === 1 && !node.classList.contains('pipes-solver-overlay')) {
						scheduleRender();
						return;
					}
				}
			}
		});
		arrayObserver.observe(arrayEl, { childList: true, attributes: true, attributeFilter: ['class'], subtree: true });
		scheduleRender();
	}

	function startObservers() {
		const target = document.body || document.documentElement;
		if (!target) return;

		let presenceScheduled = false;
		const checkPipesPresence = () => {
			if (W.__ROPUCH_PERF_OPT__ && !cfg.enabled && !currentArrayEl) return;
			const arrayEl = document.querySelector('#pipes .gameWrapper .array');
			if (arrayEl !== currentArrayEl) {
				attachToArray(arrayEl);
			}
		};

		if (W.__ROPUCH_PERF_OPT__ && W.__ROPUCH_DOM_HUB__) {
			W.__ROPUCH_DOM_HUB__.register('hydraulik', {
				isActive: () => Boolean(cfg.enabled),
				onTick: checkPipesPresence
			});
			syncRootObserver = () => {
				if (!cfg.enabled) {
					if (arrayObserver) { arrayObserver.disconnect(); arrayObserver = null; }
					currentArrayEl = null;
				} else {
					const initialArray = document.querySelector('#pipes .gameWrapper .array');
					if (initialArray) attachToArray(initialArray);
				}
				W.__ROPUCH_DOM_HUB__.sync();
			};
			syncRootObserver();
			return;
		}

		const rootObserver = new MutationObserver(() => {
			if (!W.__ROPUCH_PERF_OPT__) {
				checkPipesPresence();
				return;
			}
			if (presenceScheduled) return;
			presenceScheduled = true;
			requestAnimationFrame(() => {
				presenceScheduled = false;
				checkPipesPresence();
			});
		});
		syncRootObserver = () => {
			if (!cfg.enabled) {
				rootObserver.disconnect();
				if (arrayObserver) { arrayObserver.disconnect(); arrayObserver = null; }
				currentArrayEl = null;
				return;
			}
			rootObserver.observe(target, { childList: true, subtree: true });
			const initialArray = document.querySelector('#pipes .gameWrapper .array');
			if (initialArray) attachToArray(initialArray);
		};
		syncRootObserver();
	}

	if (document.body) {
		startObservers();
	} else {
		document.addEventListener('DOMContentLoaded', startObservers, { once: true });
	}

	function renderSettingsPane(container) {
		container.innerHTML = '';

		const hdr = document.createElement('div');
		hdr.className = 'opt-header interface-element-header-3';
		hdr.textContent = 'Hydraulik — Podpowiedzi do minigry Rury';
		container.appendChild(hdr);

		const card = document.createElement('div');
		card.className = 'rp-card';

		const desc = document.createElement('div');
		desc.style.color = '#bdbdbd';
		desc.style.fontSize = '11px';
		desc.style.marginBottom = '8px';
		desc.textContent = 'Wyznacza optymalną ścieżkę dla kulki od wejścia po lewej do wyjścia po prawej i podpowiada kolejny ruch.';
		card.appendChild(desc);

		function addCheckbox(key, labelText) {
			const row = document.createElement('label');
			row.className = 'rp-check-row';
			row.style.cursor = 'pointer';

			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = !!cfg[key];
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				if (key === 'enabled') syncRootObserver();
				scheduleRender();
			});

			const span = document.createElement('span');
			span.textContent = labelText;

			row.appendChild(cb);
			row.appendChild(span);
			card.appendChild(row);
		}

		addCheckbox('enabled', 'Włącz podpowiedzi w minigrze Rury');
		addCheckbox('showPath', 'Pokazuj kontury rurek i linię ścieżki');
		addCheckbox('showFitOnDrag', 'Delikatny obrys pasujących pól po podniesieniu rurki');
		addCheckbox('showNextMove', 'Podświetlaj kolejny ruch (WEŹ → TU)');
		addCheckbox('showSecondMove', 'Lekko podświetlaj drugi kolejny ruch (podgląd)');
		addCheckbox('highlightOk', 'Podświetlaj na zielono dobrze ułożone rurki');

		const sep = document.createElement('div');
		sep.className = 'rp-sep';
		card.appendChild(sep);

		const legend = document.createElement('div');
		legend.style.fontSize = '11px';
		legend.style.color = '#bdbdbd';
		legend.innerHTML =
			'Legenda: <span style="color:#ffb300;font-weight:bold;">WEŹ</span> – rurka do przeniesienia, ' +
			'<span style="color:#00e5ff;font-weight:bold;">TU</span> – docelowe pole na ścieżce, ' +
			'<span style="color:#38e078;font-weight:bold;">Zielony</span> – rurka już na miejscu.';
		card.appendChild(legend);

		container.appendChild(card);
		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'hydraulik',
			titlePl: 'Hydraulik',
			titleEn: 'Pipes Helper',
			paneClass: 'rp-pane-hydraulik',
			keywords: ['hydraulik', 'rury', 'pipes', 'minigra', 'kulka', 'solver', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); syncRootObserver(); scheduleRender(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();


// =============================================================================
// MODUŁ 10: [Ropuch] Skróty sklepu NPC (Wielki Kupiec) (v1.0.0)
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	const CFG_KEY = 'rp-shop-hotkeys-v1';
	const DEFAULT_CFG = {
		enabled: false,
		fillCode: 'Digit1',
		acceptCode: 'Digit2',
		allBags: true,
		requireItemsToSell: true
	};

	const loadCfg = () => {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			return raw ? { ...DEFAULT_CFG, ...JSON.parse(raw) } : { ...DEFAULT_CFG };
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	};
	const saveCfg = (cfg) => {
		try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
	};

	let cfg = loadCfg();
	let activeCapture = null; // 'fillCode' | 'acceptCode' | null

	function formatKeyCode(code) {
		if (!code) return 'Brak (wyłączony)';
		if (code.startsWith('Digit')) return code.slice(5);
		if (code.startsWith('Key')) return code.slice(3);
		if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
		if (code === 'Space') return 'Spacja';
		return code;
	}

	function isTypingInInput(target) {
		if (!target) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
	}

	function getVisibleShopContent() {
		const el = document.querySelector('.shop-content.normal-shop-zl') || document.querySelector('.shop-content');
		if (!el || el.offsetParent === null) return null;
		return el;
	}

	function triggerFillBags(shopEl) {
		const bags = cfg.allBags ? [1, 2, 3] : [1];
		let clicked = false;
		for (const nr of bags) {
			const btn = shopEl.querySelector(`.great-merchamp .grab-bag-${nr}`);
			if (btn && btn.offsetParent !== null) {
				btn.click();
				clicked = true;
			}
		}
		return clicked;
	}

	function triggerAcceptShop(shopEl) {
		const acceptBtn = shopEl.querySelector('.finalize-button .button');
		if (!acceptBtn || acceptBtn.offsetParent === null) return false;
		if (acceptBtn.classList.contains('disabled')) return false;
		if (cfg.requireItemsToSell) {
			const hasSellItems = !!shopEl.querySelector('.sell-items .item');
			const hasBuyItems = !!shopEl.querySelector('.buy-items .item');
			if (!hasSellItems && !hasBuyItems) return false;
		}
		acceptBtn.click();
		return true;
	}

	function renderSettingsPane(container) {
		if (!container) return;
		activeCapture = null;
		container.innerHTML = `
			<div class="opt-header interface-element-header-3">Quick Szop</div>
			<div class="rp-card">
				<label class="rp-check-row">
					<input type="checkbox" id="rpsh-chk-enabled" ${cfg.enabled ? 'checked' : ''}>
					<span><b>Włącz skróty klawiszowe w oknie sklepu NPC</b></span>
				</label>
				<div class="rp-sep"></div>
				<div class="rp-row" style="justify-content:space-between;margin-bottom:6px;">
					<span>Skrót: <b>Uzupełnij</b> (wrzuć itemy z toreb):</span>
					<div style="display:flex;gap:6px;align-items:center;">
						<button type="button" id="rpsh-key-fill" class="rp-btn secondary" style="min-width:110px;">${formatKeyCode(cfg.fillCode)}</button>
						<button type="button" id="rpsh-clr-fill" class="rp-btn secondary" title="Wyczyść skrót">✕</button>
					</div>
				</div>
				<div class="rp-row" style="justify-content:space-between;">
					<span>Skrót: <b>Sprzedaj</b> (kliknij Accept):</span>
					<div style="display:flex;gap:6px;align-items:center;">
						<button type="button" id="rpsh-key-accept" class="rp-btn secondary" style="min-width:110px;">${formatKeyCode(cfg.acceptCode)}</button>
						<button type="button" id="rpsh-clr-accept" class="rp-btn secondary" title="Wyczyść skrót">✕</button>
					</div>
				</div>
			</div>

			<div class="opt-header interface-element-header-3">Zachowanie</div>
			<div class="rp-card">
				<label class="rp-check-row">
					<input type="checkbox" id="rpsh-chk-allbags" ${cfg.allBags ? 'checked' : ''}>
					<span>Uzupełniaj ze wszystkich toreb po kolei (1 → 2 → 3)</span>
				</label>
				<label class="rp-check-row">
					<input type="checkbox" id="rpsh-chk-reqitems" ${cfg.requireItemsToSell ? 'checked' : ''}>
					<span>Blokuj „Sprzedaj”, gdy koszyk sprzedaży/kupna jest pusty</span>
				</label>
				<div class="rp-sep"></div>
				<div style="color:#aaa;font-size:11px;line-height:1.45;">
					Uzupełnianie używa natywnych przycisków Wielkiego Kupca w sklepie (dodaje itemy lokalnie do koszyka, bez zapytań do serwera aż do kliknięcia Accept).
				</div>
			</div>
		`;

		const chkEnabled = container.querySelector('#rpsh-chk-enabled');
		const chkAllBags = container.querySelector('#rpsh-chk-allbags');
		const chkReqItems = container.querySelector('#rpsh-chk-reqitems');
		const btnFill = container.querySelector('#rpsh-key-fill');
		const btnAccept = container.querySelector('#rpsh-key-accept');
		const clrFill = container.querySelector('#rpsh-clr-fill');
		const clrAccept = container.querySelector('#rpsh-clr-accept');

		chkEnabled.addEventListener('change', () => { cfg.enabled = chkEnabled.checked; saveCfg(cfg); });
		chkAllBags.addEventListener('change', () => { cfg.allBags = chkAllBags.checked; saveCfg(cfg); });
		chkReqItems.addEventListener('change', () => { cfg.requireItemsToSell = chkReqItems.checked; saveCfg(cfg); });

		const refreshKeyLabels = () => {
			btnFill.textContent = activeCapture === 'fillCode' ? 'Naciśnij klawisz...' : formatKeyCode(cfg.fillCode);
			btnAccept.textContent = activeCapture === 'acceptCode' ? 'Naciśnij klawisz...' : formatKeyCode(cfg.acceptCode);
		};

		btnFill.addEventListener('click', () => {
			activeCapture = activeCapture === 'fillCode' ? null : 'fillCode';
			refreshKeyLabels();
		});
		btnAccept.addEventListener('click', () => {
			activeCapture = activeCapture === 'acceptCode' ? null : 'acceptCode';
			refreshKeyLabels();
		});
		clrFill.addEventListener('click', () => {
			activeCapture = null;
			cfg.fillCode = '';
			saveCfg(cfg);
			refreshKeyLabels();
		});
		clrAccept.addEventListener('click', () => {
			activeCapture = null;
			cfg.acceptCode = '';
			saveCfg(cfg);
			refreshKeyLabels();
		});

		container._rpshRefresh = refreshKeyLabels;

		['keydown', 'keyup', 'keypress'].forEach(type => {
			container.addEventListener(type, (e) => e.stopPropagation());
		});

		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'shop-hotkeys',
			titlePl: 'Quick Szop',
			titleEn: 'Quick Szop',
			paneClass: 'rp-pane-shop-hotkeys',
			keywords: ['quick', 'szop', 'sklep', 'shop', 'sprzedaj', 'uzupelnij', 'accept', 'merchamp', 'kupiec', 'skrot', 'hotkey', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(cfg); W.__ROPUCH_DOM_HUB__?.sync(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}

	window.addEventListener('keydown', (e) => {
		if (activeCapture) {
			if (['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) {
				return;
			}
			e.preventDefault();
			e.stopPropagation();
			if (e.code !== 'Escape') {
				cfg[activeCapture] = e.code;
				saveCfg(cfg);
			}
			activeCapture = null;
			const pane = document.querySelector('.rp-pane-shop-hotkeys');
			if (pane && typeof pane._rpshRefresh === 'function') pane._rpshRefresh();
			return;
		}

		if (!cfg.enabled || e.repeat || isTypingInInput(e.target)) return;
		if (e.ctrlKey || e.altKey || e.metaKey) return;

		const shopEl = getVisibleShopContent();
		if (!shopEl) return;

		if (cfg.fillCode && cfg.acceptCode && cfg.fillCode === cfg.acceptCode && e.code === cfg.fillCode) {
			const beforeCount = shopEl.querySelectorAll('.sell-items .item').length;
			const filled = triggerFillBags(shopEl);
			const afterCount = shopEl.querySelectorAll('.sell-items .item').length;
			if (afterCount > beforeCount) {
				e.preventDefault();
			} else if (triggerAcceptShop(shopEl) || filled) {
				e.preventDefault();
			}
		} else if (cfg.fillCode && e.code === cfg.fillCode) {
			if (triggerFillBags(shopEl)) {
				e.preventDefault();
			}
		} else if (cfg.acceptCode && e.code === cfg.acceptCode) {
			if (triggerAcceptShop(shopEl)) {
				e.preventDefault();
			}
		}
	}, true);
})();

// =============================================================================
// MODUŁ: LEPSZA NAWIGACJA QUESTÓW
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
	if (W.__ROPUCH_QUEST_NAV_LOADED__ || W.__ROPUCH_ACCESS_BLOCKED__) return;
	W.__ROPUCH_QUEST_NAV_LOADED__ = true;

	const QUEST_REGION = /\.margonem\.com$/i.test(location.hostname) ? 'com' : 'pl';
	const CFG_KEY = 'rp_quest_navigation_cfg_v1';
	const COMMUNITY_CACHE_KEY = 'rp_quest_community_cache_v1_' + QUEST_REGION;
	const LOCAL_LEARNED_KEY = 'rp_quest_local_learned_v1_' + QUEST_REGION;
	const COMMUNITY_API_URL = 'https://rzabboard.cytr.us/klany/api/quest_lines.php';
	const COMMUNITY_TTL_MS = 6 * 60 * 60 * 1000;
	const DEFAULT_CFG = {
		enabled: false,
		goCode: 'Digit1',
		preferLocalTargets: true,
		avoidElite2: true,
		prioritizeQuestAnswers: true,
		useCommunityDb: true,
		customPhrases: ''
	};

	const loadCfg = () => {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			return raw ? { ...DEFAULT_CFG, ...JSON.parse(raw) } : { ...DEFAULT_CFG };
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	};
	const saveCfg = (cfg) => {
		try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
	};

	let cfg = loadCfg();
	let activeCapture = false;
	let isReorderingDialogue = false;
	let dialogueObserver = null;

	function loadCommunityCache() {
		try {
			const raw = localStorage.getItem(COMMUNITY_CACHE_KEY);
			if (!raw) return { fetchedAt: 0, items: [] };
			const parsed = JSON.parse(raw);
			return {
				fetchedAt: Number(parsed?.fetchedAt || 0),
				items: Array.isArray(parsed?.items) ? parsed.items : []
			};
		} catch (_) {
			return { fetchedAt: 0, items: [] };
		}
	}

	let communityCache = loadCommunityCache();
	let communityFetchInFlight = false;

	function loadLocalLearned() {
		try {
			const raw = localStorage.getItem(LOCAL_LEARNED_KEY);
			const parsed = raw ? JSON.parse(raw) : [];
			return Array.isArray(parsed) ? parsed : [];
		} catch (_) {
			return [];
		}
	}

	let localLearned = loadLocalLearned();

	function saveLocalLearnedEntry(entry) {
		const nNpc = String(entry.npc || '').trim().toLowerCase();
		const nAns = String(entry.answer || '').trim().toLowerCase();
		const lineNum = Math.max(0, Math.min(99, parseInt(entry.line_num, 10) || 0));
		if (!nAns) return;
		const existing = localLearned.find(it =>
			String(it.npc || '').trim().toLowerCase() === nNpc &&
			String(it.answer || '').trim().toLowerCase() === nAns
		);
		if (!existing) {
			localLearned.push({
				npc: String(entry.npc || '').trim(),
				question: String(entry.question || '').trim(),
				answer: String(entry.answer || '').trim(),
				line_num: lineNum
			});
			try { localStorage.setItem(LOCAL_LEARNED_KEY, JSON.stringify(localLearned)); } catch (_) {}
		} else if (!existing.line_num && lineNum > 0) {
			existing.line_num = lineNum;
			try { localStorage.setItem(LOCAL_LEARNED_KEY, JSON.stringify(localLearned)); } catch (_) {}
		}
	}

	async function pushLocalLearnedToServer() {
		if (!localLearned.length) return;
		const nick = String(W.Engine?.hero?.d?.nick || W.Engine?.hero?.nick || 'gracz');
		for (const entry of localLearned) {
			if (entry.synced) continue;
			const nNpc = String(entry.npc || '').trim().toLowerCase();
			const nAns = String(entry.answer || '').trim().toLowerCase();
			const alreadyApproved = communityCache.items.some(a =>
				String(a.npc || '').trim().toLowerCase() === nNpc &&
				String(a.answer || '').trim().toLowerCase() === nAns
			);
			if (alreadyApproved) {
				entry.synced = true;
				continue;
			}
			try {
				const res = await fetch(COMMUNITY_API_URL, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						action: 'propose',
						region: QUEST_REGION,
						npc: entry.npc || '',
						question: entry.question || '',
						answer: entry.answer || '',
						line_num: parseInt(entry.line_num, 10) || 0,
						nick
					})
				});
				const data = await res.json();
				if (data && data.ok) entry.synced = true;
			} catch (_) {}
		}
		try { localStorage.setItem(LOCAL_LEARNED_KEY, JSON.stringify(localLearned)); } catch (_) {}
	}

	async function syncCommunityDb(force) {
		if (communityFetchInFlight) return communityCache.items.length;
		if (!force && !cfg.useCommunityDb) return communityCache.items.length;
		if (!force && communityCache.fetchedAt && (Date.now() - communityCache.fetchedAt) < COMMUNITY_TTL_MS) {
			return communityCache.items.length;
		}
		communityFetchInFlight = true;
		try {
			if (force) {
				await pushLocalLearnedToServer();
			}
			const res = await fetch(COMMUNITY_API_URL + '?region=' + encodeURIComponent(QUEST_REGION), { method: 'GET', cache: 'no-store' });
			const data = await res.json();
			if (data && data.ok && Array.isArray(data.approved)) {
				communityCache = { fetchedAt: Date.now(), items: data.approved };
				try { localStorage.setItem(COMMUNITY_CACHE_KEY, JSON.stringify(communityCache)); } catch (_) {}
			}
		} catch (_) {
			// ciche pominięcie w trybie offline / braku sieci
		} finally {
			communityFetchInFlight = false;
		}
		return communityCache.items.length;
	}

	if (cfg.useCommunityDb) {
		setTimeout(() => { syncCommunityDb(false); }, 1500);
	}

	function isBoldDialogueAnswer(li) {
		if (!li || li.nodeType !== 1) return false;
		if (li.classList.contains('line_new_quest') || li.classList.contains('line_cont_quest')) {
			return true;
		}
		const textEl = li.querySelector('.answer-text') || li;
		if (typeof window.getComputedStyle === 'function') {
			const weight = window.getComputedStyle(textEl).fontWeight;
			const numericWeight = parseInt(weight, 10);
			if (weight === 'bold' || weight === 'bolder' || (!Number.isNaN(numericWeight) && numericWeight >= 600)) {
				return true;
			}
		}
		const boldEl = textEl.querySelector('b, strong');
		if (boldEl) {
			const fullText = (textEl.textContent || '').replace(/^\s*\d+\.\s*/, '').trim();
			const boldText = (boldEl.textContent || '').trim();
			if (fullText && boldText === fullText) return true;
		}
		return false;
	}

	function renumberDialogueAnswers(items) {
		let num = 1;
		for (const li of items) {
			const answerText = li.querySelector('.answer-text');
			if (!answerText) continue;
			const firstNode = answerText.firstChild;
			if (firstNode && firstNode.nodeType === Node.TEXT_NODE) {
				const match = firstNode.nodeValue.match(/^(\s*)\d+(\.\s*)/);
				if (match) {
					firstNode.nodeValue = `${match[1]}${num}${match[2]}${firstNode.nodeValue.slice(match[0].length)}`;
					num++;
				}
			}
		}
	}

	function getCustomPhrasesList() {
		if (!cfg.customPhrases) return [];
		return String(cfg.customPhrases)
			.split(/\r?\n/)
			.map(s => s.trim().toLowerCase())
			.filter(Boolean);
	}

	function getAnswerCleanText(li) {
		const textEl = li.querySelector('.answer-text') || li;
		return (textEl.textContent || '').replace(/^\s*\d+\.\s*/, '').trim().toLowerCase();
	}

	function matchesCustomPhrase(li, phrases) {
		if (!phrases.length || !li || li.nodeType !== 1) return false;
		const text = getAnswerCleanText(li);
		if (!text) return false;
		return phrases.some(p => text.includes(p));
	}

	function getDialogueContext(answersEl) {
		const win = answersEl ? answersEl.closest('.dialogue-window') : null;
		const npc = (win?.querySelector('.h_content')?.textContent || '').replace(/\s+/g, ' ').trim();
		const question = (win?.querySelector('.npc-message')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 140);
		return { npc, question };
	}

	function matchesCommunityEntry(li, npcLower, questionLower, items) {
		if (!items || !items.length || !li || li.nodeType !== 1) return false;
		const ansText = getAnswerCleanText(li);
		if (!ansText) return false;
		for (const entry of items) {
			const eAns = String(entry.answer || '').trim().toLowerCase();
			if (!eAns) continue;
			const ansMatch = ansText === eAns || (eAns.length >= 6 && ansText.includes(eAns));
			if (!ansMatch) continue;
			const eNpc = String(entry.npc || '').trim().toLowerCase();
			if (eNpc && (!npcLower || !npcLower.includes(eNpc))) continue;
			const eQ = String(entry.question || '').trim().toLowerCase();
			if (eQ && (!questionLower || !questionLower.includes(eQ))) continue;
			return true;
		}
		return false;
	}

	function attachDialogueProposeButtons(answersEl, items) {
		if (!cfg.useCommunityDb || !answersEl) return;
		const ctx = getDialogueContext(answersEl);
		for (let i = 0; i < items.length; i++) {
			const li = items[i];
			if (!li.classList.contains('line_option') || isBoldDialogueAnswer(li)) continue;
			if (li.querySelector('.rpqn-propose-btn')) continue;
			const rawText = (li.querySelector('.answer-text')?.textContent || '').trim();
			const numMatch = rawText.match(/^(\d+)\./);
			const optionNumber = numMatch ? (parseInt(numMatch[1], 10) || (i + 1)) : (i + 1);
			const answerRaw = rawText.replace(/^\s*\d+\.\s*/, '').trim();
			if (answerRaw.length < 2) continue;

			const btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'rpqn-propose-btn';
			btn.textContent = '+';
			btn.title = 'Zaproponuj tę opcję do wspólnej bazy Quest Trackera';
			btn.style.cssText = 'margin-left:auto;padding:0 5px;font-size:11px;line-height:15px;background:rgba(56,189,248,0.16);color:#7dd3fc;border:1px solid rgba(56,189,248,0.35);border-radius:3px;cursor:pointer;opacity:0.45;flex-shrink:0;';
			btn.addEventListener('mouseenter', () => { btn.style.opacity = '1'; });
			btn.addEventListener('mouseleave', () => { if (!btn.dataset.sent) btn.style.opacity = '0.45'; });
			btn.addEventListener('click', async (ev) => {
				ev.preventDefault();
				ev.stopPropagation();
				if (btn.dataset.sent) return;
				btn.dataset.sent = '1';
				btn.textContent = '✓';
				btn.style.opacity = '1';
				saveLocalLearnedEntry({ npc: ctx.npc, question: ctx.question, answer: answerRaw, line_num: optionNumber });
				scanDialogueWindows();
				try {
					const nick = String(W.Engine?.hero?.d?.nick || W.Engine?.hero?.nick || 'gracz');
					await fetch(COMMUNITY_API_URL, {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({
							action: 'propose',
							region: QUEST_REGION,
							npc: ctx.npc,
							question: ctx.question,
							answer: answerRaw,
							line_num: optionNumber,
							nick
						})
					});
				} catch (_) {
					// lokalnie już zapisane i przeniesione na górę
				}
			});
			li.style.display = 'flex';
			li.style.alignItems = 'center';
			li.style.gap = '6px';
			li.appendChild(btn);
		}
	}

	function reorderDialogueAnswers(answersEl) {
		if (W.__ROPUCH_ACCESS_BLOCKED__) return;
		if (answersEl && answersEl.dataset && answersEl.dataset.rpPsLock === '1') return;
		const phrases = getCustomPhrasesList();
		const useComm = !!cfg.useCommunityDb && communityCache.items.length > 0;
		const hasLocal = localLearned.length > 0;
		if (!answersEl || isReorderingDialogue) return;
		const items = Array.from(answersEl.children).filter(el => el.tagName === 'LI');
		if (items.length === 0) return;

		isReorderingDialogue = true;
		try {
			attachDialogueProposeButtons(answersEl, items);

			if ((cfg.prioritizeQuestAnswers || phrases.length > 0 || hasLocal || useComm) && items.length >= 2) {
				let targetIdx = cfg.prioritizeQuestAnswers ? items.findIndex(isBoldDialogueAnswer) : -1;
				if (targetIdx === -1 && phrases.length > 0) {
					targetIdx = items.findIndex(li => matchesCustomPhrase(li, phrases));
				}
				if (targetIdx === -1 && (hasLocal || useComm)) {
					const ctx = getDialogueContext(answersEl);
					const npcLow = ctx.npc.toLowerCase();
					const qLow = ctx.question.toLowerCase();
					if (hasLocal) {
						targetIdx = items.findIndex(li => matchesCommunityEntry(li, npcLow, qLow, localLearned));
					}
					if (targetIdx === -1 && useComm) {
						targetIdx = items.findIndex(li => matchesCommunityEntry(li, npcLow, qLow, communityCache.items));
					}
				}
				if (targetIdx > 0) {
					answersEl.insertBefore(items[targetIdx], items[0]);
					const reordered = Array.from(answersEl.children).filter(el => el.tagName === 'LI');
					renumberDialogueAnswers(reordered);
				}
			}
		} finally {
			if (dialogueObserver) dialogueObserver.takeRecords();
			isReorderingDialogue = false;
		}
	}

	function scanDialogueWindows() {
		document.querySelectorAll('.dialogue-window .answers').forEach(reorderDialogueAnswers);
	}

	function isDialogueFeatureActive() {
		return Boolean(cfg.enabled && (cfg.prioritizeQuestAnswers || cfg.useCommunityDb || String(cfg.customPhrases || '').trim()));
	}

	function installDialogueObserver() {
		if (W.__ROPUCH_PERF_OPT__ && W.__ROPUCH_DOM_HUB__) {
			W.__ROPUCH_DOM_HUB__.register('quest-nav-dialogue', {
				isActive: isDialogueFeatureActive,
				onTick: scanDialogueWindows
			});
			if (isDialogueFeatureActive()) scanDialogueWindows();
			return;
		}
		if (dialogueObserver || typeof MutationObserver !== 'function') return;
		const root = document.body || document.documentElement;
		if (!root) {
			document.addEventListener('DOMContentLoaded', installDialogueObserver, { once: true });
			return;
		}

		dialogueObserver = new MutationObserver((mutations) => {
			if (isReorderingDialogue) return;
			if (W.__ROPUCH_PERF_OPT__ && !cfg.prioritizeQuestAnswers && !cfg.useCommunityDb && !String(cfg.customPhrases || '').trim()) {
				return;
			}
			for (const mut of mutations) {
				const target = mut.target;
				if (target && target.nodeType === 1 && target.classList.contains('answers') && target.closest('.dialogue-window')) {
					reorderDialogueAnswers(target);
					continue;
				}
				for (const node of mut.addedNodes) {
					if (node.nodeType !== 1) continue;
					if (node.classList.contains('dialogue-window')) {
						const answersEl = node.querySelector('.answers');
						if (answersEl) reorderDialogueAnswers(answersEl);
					} else if (node.classList.contains('answers') && node.closest('.dialogue-window')) {
						reorderDialogueAnswers(node);
					} else if (node.querySelector) {
						const answersEl = node.querySelector('.dialogue-window .answers');
						if (answersEl) reorderDialogueAnswers(answersEl);
					}
				}
			}
		});

		dialogueObserver.observe(root, { childList: true, subtree: true });
		scanDialogueWindows();
	}

	installDialogueObserver();

	function formatKeyCode(code) {
		if (!code) return 'Brak (wyłączony)';
		if (code.startsWith('Digit')) return code.slice(5);
		if (code.startsWith('Key')) return code.slice(3);
		if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
		if (code === 'Space') return 'Spacja';
		return code;
	}

	function isTypingInInput(target) {
		if (!target) return false;
		const tag = target.tagName;
		return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
	}

	function getNpcStatsMap(E) {
		const npcs = E.npcs?.check?.();
		const groupHasElite2 = new Map();
		const list = [];
		if (!npcs) return { list, groupHasElite2 };

		for (const id in npcs) {
			const npc = npcs[id];
			if (!npc || !npc.d) continue;
			list.push(npc);
			const grp = Number(npc.d.grp || 0);
			const wt = Number(npc.d.wt || 0);
			if (grp > 0 && ((wt >= 20 && wt < 30) || Number(npc.d.groupType) === 2)) {
				groupHasElite2.set(grp, true);
			}
		}
		return { list, groupHasElite2 };
	}

	function findNpcsAt(npcStats, x, y) {
		const matches = [];
		for (const npc of npcStats.list) {
			const nx = Math.round(npc.rx ?? npc.d.x ?? -999);
			const ny = Math.round(npc.ry ?? npc.d.y ?? -999);
			if ((npc.d.x === x && npc.d.y === y) || (nx === x && ny === y)) {
				matches.push(npc);
			}
		}
		return matches;
	}

	function isNpcElite2(npcStats, npc) {
		if (!npc || !npc.d) return false;
		const wt = Number(npc.d.wt || 0);
		if (wt >= 20 && wt < 30) return true;
		const grp = Number(npc.d.grp || 0);
		return grp > 0 && (Number(npc.d.groupType) === 2 || npcStats.groupHasElite2.has(grp));
	}

	function isGateNpc(E, npc) {
		if (!npc) return false;
		const icon = String(npc.d?.icon || '').toLowerCase();
		if (icon === 'mas/exit.gif' || icon === 'mas/exit-h64c.gif') return true;
		// obj/cos.gif bywa w Margonem także używane przez obiekty questowe (np. Pantry),
		// więc nie traktujemy go w ciemno jako przejścia.
		if (icon && icon !== 'obj/cos.gif' && typeof E.npcs?.isGateUrl === 'function' && E.npcs.isGateUrl(icon)) {
			return true;
		}
		if (!icon && typeof npc.isGateNpc === 'function' && npc.isGateNpc()) return true;
		return false;
	}

	function classifyQuestTarget(E, npcStats, x, y) {
		const npcsAt = findNpcsAt(npcStats, x, y);
		if (cfg.avoidElite2 && npcsAt.some(npc => isNpcElite2(npcStats, npc))) {
			return 'elite2';
		}
		const hasGateNpc = npcsAt.some(npc => isGateNpc(E, npc));
		const hasRegularNpc = npcsAt.some(npc => !isGateNpc(E, npc));
		const hasUnknownNpc = npcsAt.length === 0 && Boolean(E.npcs?.checkNpcPos?.(x, y));
		const hasItem = Boolean(E.map?.groundItems?.getGroundItemOnPosition?.(x, y)?.length);
		if (hasRegularNpc || hasUnknownNpc || hasItem) return 'entity';
		if (hasGateNpc || E.map?.gateways?.getGtwAtPosition?.(x, y)) return 'gateway';
		return 'placeholder';
	}

	function isBlockingUiOpen(E) {
		if (!E) return true;
		if (E.dialogue) return true;
		if (E.battle?.getShow?.() || E.battle?.show) return true;
		if (E.crafting?.isOpen?.() || E.crafting?.window?.opened) return true;
		if (E.shop) return true;
		return false;
	}

	function goToTrackedQuestTarget() {
		const E = W.Engine;
		if (!E || !E.targets || !E.hero || isBlockingUiOpen(E)) return false;

		const arrows = E.targets.check?.();
		if (!arrows) return false;

		const hx = E.hero.rx ?? E.hero.d?.x ?? 0;
		const hy = E.hero.ry ?? E.hero.d?.y ?? 0;
		const npcStats = getNpcStatsMap(E);

		let bestEntityPos = null;
		let bestEntityDist = Infinity;
		let bestPlaceholderPos = null;
		let bestPlaceholderDist = Infinity;
		let bestGatewayPos = null;
		let bestGatewayDist = Infinity;
		let bestAnyPos = null;
		let bestAnyDist = Infinity;

		for (const id in arrows) {
			const arrow = arrows[id];
			if (!arrow || arrow.getTypeParent?.() !== 'TRACKING_ARROW') continue;

			const pos = arrow.getPos?.();
			if (!pos || pos[1] == null || pos[2] == null) continue;

			const x = Math.round(pos[1]);
			const y = Math.round(pos[2]);
			const kind = classifyQuestTarget(E, npcStats, x, y);
			if (kind === 'elite2') continue;

			const dist = Math.hypot(x - hx, y - hy);
			if (dist < bestAnyDist) {
				bestAnyDist = dist;
				bestAnyPos = { x, y };
			}

			if (!cfg.preferLocalTargets) continue;

			if (kind === 'entity' && dist < bestEntityDist) {
				bestEntityDist = dist;
				bestEntityPos = { x, y };
			} else if (kind === 'placeholder' && dist < bestPlaceholderDist) {
				bestPlaceholderDist = dist;
				bestPlaceholderPos = { x, y };
			} else if (kind === 'gateway' && dist < bestGatewayDist) {
				bestGatewayDist = dist;
				bestGatewayPos = { x, y };
			}
		}

		const targetPos = cfg.preferLocalTargets
			? (bestEntityPos || bestPlaceholderPos || bestGatewayPos || bestAnyPos)
			: bestAnyPos;
		if (!targetPos) return false;
		E.hero.autoGoTo(targetPos);
		return true;
	}

	function renderSettingsPane(container) {
		if (!container) return;
		activeCapture = false;
		container.innerHTML = `
			<div class="opt-header interface-element-header-3">Pałowanie+</div>
			<div class="rp-card">
				<label class="rp-check-row">
					<input type="checkbox" id="rpqn-chk-enabled" ${cfg.enabled ? 'checked' : ''}>
					<span><b>Włącz skrót do śledzonego questa</b></span>
				</label>
				<div class="rp-sep"></div>
				<label class="rp-check-row">
					<input type="checkbox" id="rpqn-chk-prefer-local" ${cfg.preferLocalTargets ? 'checked' : ''}>
					<span><b>Ignoruj strzałki do przejść, gdy na mapie jest inny cel</b></span>
				</label>
				<div class="rp-sep"></div>
				<label class="rp-check-row">
					<input type="checkbox" id="rpqn-chk-avoid-elite2" ${cfg.avoidElite2 ? 'checked' : ''}>
					<span><b>Pomijaj Elity II</b> (w tym grupy z Elitą II)</span>
				</label>
				<div class="rp-sep"></div>
				<label class="rp-check-row">
					<input type="checkbox" id="rpqn-chk-prioritize" ${cfg.prioritizeQuestAnswers ? 'checked' : ''}>
					<span><b>Przenoś pogrubione odpowiedzi (questowe) na górę dialogu</b></span>
				</label>
				<div class="rp-sep"></div>
				<label class="rp-check-row">
					<input type="checkbox" id="rpqn-chk-community" ${cfg.useCommunityDb ? 'checked' : ''}>
					<span><b>Używaj wspólnej bazy linii dialogowych</b> (lekki cache co 6h)</span>
				</label>
				<div class="rp-row" style="margin-top:6px;justify-content:space-between;gap:6px;">
					<span id="rpqn-community-info" style="color:#aaa;font-size:11px;">W cache (${QUEST_REGION.toUpperCase()}): <b>${communityCache.items.length}</b> · Z (+): <b>${localLearned.length}</b></span>
					<div style="display:flex;gap:5px;align-items:center;">
						<button type="button" id="rpqn-btn-toggle-db" class="rp-btn secondary">Pokaż bazę</button>
						<button type="button" id="rpqn-btn-sync-community" class="rp-btn secondary">Odśwież bazę</button>
					</div>
				</div>
				<div id="rpqn-db-preview" style="display:none;margin-top:8px;max-height:170px;overflow-y:auto;background:rgba(0,0,0,0.4);border:1px solid #444;border-radius:3px;padding:6px;font-size:11px;line-height:1.4;"></div>
				<div class="rp-sep"></div>
				<div class="rp-row" style="justify-content:space-between;">
					<span>Skrót: <b>Podejdź</b> (cel śledzonego questa):</span>
					<div style="display:flex;gap:6px;align-items:center;">
						<button type="button" id="rpqn-key-go" class="rp-btn secondary" style="min-width:110px;">${formatKeyCode(cfg.goCode)}</button>
						<button type="button" id="rpqn-clr-go" class="rp-btn secondary" title="Wyczyść skrót">✕</button>
					</div>
				</div>
				<div class="rp-sep"></div>
				<div style="margin-bottom:6px;"><b>Własne frazy dialogowe na górę</b> (jedna na linię):</div>
				<textarea id="rpqn-custom-phrases" spellcheck="false" placeholder="Let's get to the point." style="width:100%;min-height:84px;background:rgba(0,0,0,0.45);color:#dcdcdc;border:1px solid #555;border-radius:3px;padding:6px 8px;font-size:11px;line-height:1.4;resize:vertical;outline:none;"></textarea>
				<div class="rp-row" style="margin-top:6px;justify-content:space-between;">
					<div style="display:flex;gap:6px;align-items:center;">
						<button type="button" id="rpqn-btn-save-phrases" class="rp-btn">Zapisz frazy</button>
						<button type="button" id="rpqn-btn-clear-phrases" class="rp-btn secondary">Wyczyść</button>
					</div>
					<span id="rpqn-phrases-status" style="color:#8fd48f;font-size:11px;"></span>
				</div>
				<div class="rp-sep"></div>
				<div style="color:#aaa;font-size:11px;line-height:1.45;">
					Po naciśnięciu skrótu postać podchodzi do najbliższej aktywnej strzałki śledzonego questa (<code>TRACKING_ARROW</code>). W dialogu na górę trafiają pogrubione kwestie, potem własne frazy (sam tekst odpowiedzi, 1 na linię), a na końcu wspólna baza. Przycisk <b>+</b> obok zwykłej opcji w dialogu automatycznie zgłasza NPC, pytanie i odpowiedź na stronę.
				</div>
			</div>
		`;

		const chkEnabled = container.querySelector('#rpqn-chk-enabled');
		const chkPreferLocal = container.querySelector('#rpqn-chk-prefer-local');
		const chkAvoidElite2 = container.querySelector('#rpqn-chk-avoid-elite2');
		const chkPrioritize = container.querySelector('#rpqn-chk-prioritize');
		const chkCommunity = container.querySelector('#rpqn-chk-community');
		const communityInfo = container.querySelector('#rpqn-community-info');
		const btnToggleDb = container.querySelector('#rpqn-btn-toggle-db');
		const dbPreview = container.querySelector('#rpqn-db-preview');
		const btnSyncCommunity = container.querySelector('#rpqn-btn-sync-community');
		const txtPhrases = container.querySelector('#rpqn-custom-phrases');
		const btnSavePhrases = container.querySelector('#rpqn-btn-save-phrases');
		const btnClearPhrases = container.querySelector('#rpqn-btn-clear-phrases');
		const phrasesStatus = container.querySelector('#rpqn-phrases-status');
		const btnGo = container.querySelector('#rpqn-key-go');
		const clrGo = container.querySelector('#rpqn-clr-go');

		txtPhrases.value = cfg.customPhrases || '';

		const setPhrasesStatus = (msg) => {
			phrasesStatus.textContent = msg;
			if (msg) {
				setTimeout(() => {
					if (phrasesStatus.textContent === msg) phrasesStatus.textContent = '';
				}, 2200);
			}
		};

		chkEnabled.addEventListener('change', () => { cfg.enabled = chkEnabled.checked; saveCfg(cfg); W.__ROPUCH_DOM_HUB__?.sync(); });
		chkPreferLocal.addEventListener('change', () => { cfg.preferLocalTargets = chkPreferLocal.checked; saveCfg(cfg); });
		chkAvoidElite2.addEventListener('change', () => { cfg.avoidElite2 = chkAvoidElite2.checked; saveCfg(cfg); });
		chkPrioritize.addEventListener('change', () => {
			cfg.prioritizeQuestAnswers = chkPrioritize.checked;
			saveCfg(cfg);
			W.__ROPUCH_DOM_HUB__?.sync();
			if (cfg.prioritizeQuestAnswers) scanDialogueWindows();
		});
		const escHtml = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

		const refreshCommunityInfo = () => {
			communityInfo.innerHTML = `W cache (${QUEST_REGION.toUpperCase()}): <b>${communityCache.items.length}</b> · Z (+): <b>${localLearned.length}</b>`;
		};

		const renderDbPreview = () => {
			if (!dbPreview || dbPreview.style.display === 'none') return;
			const parts = [];
			if (localLearned.length) {
				parts.push(`<div style="color:#7dd3fc;font-weight:bold;margin-bottom:4px;">Zapamiętane lokalnie (+):</div>`);
				localLearned.forEach((it, idx) => {
					const numLabel = it.line_num > 0 ? `<span style="color:#9ca3af;">#${parseInt(it.line_num, 10)}</span> ` : '';
					const npcLabel = it.npc ? `<span style="color:#ffd26a;">${escHtml(it.npc)}</span> → ` : '';
					const qTitle = it.question ? ` title="${escHtml(it.question)}"` : '';
					parts.push(`<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:2px 0;border-bottom:1px solid rgba(255,255,255,0.06);"${qTitle}><span>${numLabel}${npcLabel}<b>${escHtml(it.answer)}</b></span><button type="button" data-del-local="${idx}" class="rp-btn secondary" style="padding:0 5px;font-size:10px;line-height:15px;" title="Usuń z lokalnych">✕</button></div>`);
				});
			}
			if (communityCache.items.length) {
				parts.push(`<div style="color:#8fd48f;font-weight:bold;margin:${localLearned.length ? '8px' : '0'} 0 4px;">Wspólna baza (${QUEST_REGION.toUpperCase()}):</div>`);
				communityCache.items.forEach((it) => {
					const numLabel = it.line_num > 0 ? `<span style="color:#9ca3af;">#${parseInt(it.line_num, 10)}</span> ` : '';
					const npcLabel = it.npc ? `<span style="color:#ffd26a;">${escHtml(it.npc)}</span> → ` : '';
					const qTitle = it.question ? ` title="${escHtml(it.question)}"` : '';
					parts.push(`<div style="padding:2px 0;border-bottom:1px solid rgba(255,255,255,0.06);"${qTitle}>${numLabel}${npcLabel}<b>${escHtml(it.answer)}</b></div>`);
				});
			}
			dbPreview.innerHTML = parts.length ? parts.join('') : '<div style="color:#888;">Brak wpisów w bazie dla tego regionu.</div>';
			dbPreview.querySelectorAll('[data-del-local]').forEach(btn => {
				btn.addEventListener('click', () => {
					const idx = parseInt(btn.getAttribute('data-del-local'), 10);
					if (!Number.isNaN(idx) && idx >= 0 && idx < localLearned.length) {
						localLearned.splice(idx, 1);
						try { localStorage.setItem(LOCAL_LEARNED_KEY, JSON.stringify(localLearned)); } catch (_) {}
						refreshCommunityInfo();
						renderDbPreview();
					}
				});
			});
			if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
		};

		btnToggleDb.addEventListener('click', () => {
			const open = dbPreview.style.display === 'none';
			dbPreview.style.display = open ? 'block' : 'none';
			btnToggleDb.textContent = open ? 'Ukryj bazę' : 'Pokaż bazę';
			if (open) renderDbPreview();
			else if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
		});

		chkCommunity.addEventListener('change', () => {
			cfg.useCommunityDb = chkCommunity.checked;
			saveCfg(cfg);
			W.__ROPUCH_DOM_HUB__?.sync();
			if (cfg.useCommunityDb) {
				syncCommunityDb(false).then(() => {
					refreshCommunityInfo();
					renderDbPreview();
					scanDialogueWindows();
				});
			}
		});
		btnSyncCommunity.addEventListener('click', async () => {
			btnSyncCommunity.disabled = true;
			btnSyncCommunity.textContent = 'Pobieranie...';
			await syncCommunityDb(true);
			refreshCommunityInfo();
			renderDbPreview();
			btnSyncCommunity.disabled = false;
			btnSyncCommunity.textContent = 'Odśwież bazę';
			scanDialogueWindows();
		});
		btnSavePhrases.addEventListener('click', () => {
			cfg.customPhrases = txtPhrases.value;
			saveCfg(cfg);
			W.__ROPUCH_DOM_HUB__?.sync();
			scanDialogueWindows();
			setPhrasesStatus('Zapisano');
		});
		btnClearPhrases.addEventListener('click', () => {
			txtPhrases.value = '';
			cfg.customPhrases = '';
			saveCfg(cfg);
			W.__ROPUCH_DOM_HUB__?.sync();
			setPhrasesStatus('Wyczyszczono');
		});

		const refreshKeyLabel = () => {
			btnGo.textContent = activeCapture ? 'Naciśnij klawisz...' : formatKeyCode(cfg.goCode);
		};

		btnGo.addEventListener('click', () => {
			activeCapture = !activeCapture;
			refreshKeyLabel();
		});
		clrGo.addEventListener('click', () => {
			activeCapture = false;
			cfg.goCode = '';
			saveCfg(cfg);
			refreshKeyLabel();
		});

		container._rpqnRefresh = refreshKeyLabel;

		['keydown', 'keyup', 'keypress'].forEach(type => {
			container.addEventListener(type, (e) => e.stopPropagation());
		});

		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'quest-navigation',
			titlePl: 'Pałowanie+',
			titleEn: 'Pałowanie+',
			paneClass: 'rp-pane-quest-navigation',
			keywords: ['palowanie', 'quest', 'questy', 'nawigacja', 'podejdz', 'strzalka', 'sledzenie', 'tracking', 'skrot', 'hotkey', 'dialog', 'odpowiedzi', 'pogrubione', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(cfg); W.__ROPUCH_DOM_HUB__?.sync(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}

	window.addEventListener('keydown', (e) => {
		if (activeCapture) {
			if (['ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(e.code)) {
				return;
			}
			e.preventDefault();
			e.stopPropagation();
			if (e.code !== 'Escape') {
				cfg.goCode = e.code;
				saveCfg(cfg);
			}
			activeCapture = false;
			const pane = document.querySelector('.rp-pane-quest-navigation');
			if (pane && typeof pane._rpqnRefresh === 'function') pane._rpqnRefresh();
			return;
		}

		if (!cfg.enabled || !cfg.goCode || e.repeat || isTypingInInput(e.target)) return;
		if (e.ctrlKey || e.altKey || e.metaKey) return;
		if (e.code !== cfg.goCode) return;

		if (goToTrackedQuestTarget()) {
			e.preventDefault();
			e.stopPropagation();
		}
	}, true);
})();

// =============================================================================
// MODUŁ: WŁASNY CSS
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
	if (W.__ROPUCH_CUSTOM_CSS_LOADED__ || W.__ROPUCH_ACCESS_BLOCKED__) return;
	W.__ROPUCH_CUSTOM_CSS_LOADED__ = true;

	const CFG_KEY = 'rp_custom_css_cfg_v1';
	const STYLE_ID = 'rp-custom-user-css';
	const DEFAULT_CFG = {
		enabled: false,
		css: ''
	};

	const loadCfg = () => {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			return raw ? { ...DEFAULT_CFG, ...JSON.parse(raw) } : { ...DEFAULT_CFG };
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	};
	const saveCfg = (cfg) => {
		try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
	};

	let cfg = loadCfg();

	function applyCustomCss() {
		let styleEl = document.getElementById(STYLE_ID);
		const shouldEnable = cfg.enabled && cfg.css.trim().length > 0;

		if (!shouldEnable) {
			if (styleEl) styleEl.remove();
			return;
		}

		if (!styleEl) {
			styleEl = document.createElement('style');
			styleEl.id = STYLE_ID;
			const target = document.head || document.documentElement;
			if (target) target.appendChild(styleEl);
		}
		styleEl.textContent = cfg.css;
	}

	applyCustomCss();
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', applyCustomCss, { once: true });
	}

	function renderSettingsPane(container) {
		if (!container) return;
		container.innerHTML = `
			<div class="opt-header interface-element-header-3">Własny CSS</div>
			<div class="rp-card">
				<label class="rp-check-row">
					<input type="checkbox" id="rpcss-chk-enabled" ${cfg.enabled ? 'checked' : ''}>
					<span><b>Włącz własny CSS</b></span>
				</label>
				<div class="rp-sep"></div>
				<textarea id="rpcss-textarea" spellcheck="false" placeholder="/* Przykład: */\n/* .game-window { opacity: 0.95; } */" style="width:100%;min-height:180px;background:rgba(0,0,0,0.45);color:#dcdcdc;border:1px solid #555;border-radius:3px;padding:8px;font-family:Consolas,Monaco,monospace;font-size:11px;line-height:1.4;resize:vertical;outline:none;"></textarea>
				<div class="rp-row" style="margin-top:8px;justify-content:space-between;">
					<div style="display:flex;gap:6px;align-items:center;">
						<button type="button" id="rpcss-btn-apply" class="rp-btn">Zapisz i zastosuj</button>
						<button type="button" id="rpcss-btn-clear" class="rp-btn secondary">Wyczyść</button>
					</div>
					<span id="rpcss-status" style="color:#8fd48f;font-size:11px;"></span>
				</div>
				<div class="rp-sep"></div>
				<div style="color:#aaa;font-size:11px;line-height:1.45;">
					Reguły zapisują się lokalnie i ładują automatycznie przy starcie gry.
				</div>
			</div>
		`;

		const chkEnabled = container.querySelector('#rpcss-chk-enabled');
		const textarea = container.querySelector('#rpcss-textarea');
		const btnApply = container.querySelector('#rpcss-btn-apply');
		const btnClear = container.querySelector('#rpcss-btn-clear');
		const statusEl = container.querySelector('#rpcss-status');

		textarea.value = cfg.css;

		const setStatus = (msg) => {
			statusEl.textContent = msg;
			if (msg) {
				setTimeout(() => {
					if (statusEl.textContent === msg) statusEl.textContent = '';
				}, 2200);
			}
		};

		chkEnabled.addEventListener('change', () => {
			cfg.enabled = chkEnabled.checked;
			saveCfg(cfg);
			applyCustomCss();
			setStatus(cfg.enabled ? 'Włączono' : 'Wyłączono');
		});

		btnApply.addEventListener('click', () => {
			cfg.css = textarea.value;
			saveCfg(cfg);
			applyCustomCss();
			setStatus('Zapisano i zastosowano');
		});

		btnClear.addEventListener('click', () => {
			textarea.value = '';
			cfg.css = '';
			saveCfg(cfg);
			applyCustomCss();
			setStatus('Wyczyszczono');
		});

		['keydown', 'keyup', 'keypress'].forEach(type => {
			container.addEventListener(type, (e) => e.stopPropagation());
		});

		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'custom-css',
			titlePl: 'Własny CSS',
			titleEn: 'Custom CSS',
			paneClass: 'rp-pane-custom-css',
			keywords: ['css', 'styl', 'style', 'wyglad', 'wlasny', 'custom', 'ui', 'motyw', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(cfg); applyCustomCss(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();

// =============================================================================
// MODUŁ: GDZIE TE QUESTY (ZNACZNIKI ? / ! NA MINIMAPIE)
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
	if (W.__ROPUCH_WHERE_QUESTS_LOADED__ || W.__ROPUCH_ACCESS_BLOCKED__) return;
	W.__ROPUCH_WHERE_QUESTS_LOADED__ = true;

	const CFG_KEY = 'rp_where_quests_cfg_v1';
	const DEFAULT_CFG = {
		enabled: false,
		showNormal: true,
		showDaily: true,
		showExclamation: true,
		scale: 1,
		markerStyle: 'badge', // 'badge' | 'plain'
		colorMode: 'classic', // 'custom' | 'classic'
		customColor: '#ff2bd6'
	};

	const loadCfg = () => {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			return raw ? { ...DEFAULT_CFG, ...JSON.parse(raw) } : { ...DEFAULT_CFG };
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	};
	const saveCfg = (cfg) => {
		try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
	};

	let cfg = loadCfg();
	let hookAttached = false;

	function resolveQuestMarker(qm) {
		if (!Array.isArray(qm) || !qm.length) return null;
		const useCustom = cfg.colorMode !== 'classic';
		const customCol = cfg.customColor || '#ff2bd6';

		if (cfg.showExclamation) {
			if (qm.includes('r_exclamation')) return { char: '!', color: useCustom ? customCol : '#ff5252' };
			if (qm.includes('y_exclamation')) return { char: '!', color: useCustom ? customCol : '#ffd43b' };
			if (qm.includes('b_exclamation')) return { char: '!', color: useCustom ? customCol : '#4dabf7' };
		}
		if (cfg.showNormal && qm.includes('NORMAL_QUEST')) {
			return { char: '?', color: useCustom ? customCol : '#ffd43b' };
		}
		if (cfg.showDaily && qm.includes('DAILY_QUEST')) {
			return { char: '?', color: useCustom ? customCol : '#4dabf7' };
		}
		return null;
	}

	function drawQuestMarkersOnMinimap(ctx) {
		if (!cfg.enabled || !ctx) return;
		const E = W.Engine;
		if (!E || !E.npcs) return;

		const mmCtrl = E.miniMapController?.handHeldMiniMapController;
		const mmWin = mmCtrl?.getHandHeldMiniMapWindow?.();
		if (!mmWin) return;

		const margin = mmWin.getMargin?.();
		const squareData = mmWin.getSquareData?.();
		const normalSize = squareData?.normalSize;
		if (!margin || !normalSize) return;

		const npcs = E.npcs.check?.();
		if (!npcs) return;

		const isPlain = cfg.markerStyle === 'plain';
		const baseFontSize = Math.min(isPlain ? 16 : 18, Math.max(isPlain ? 10 : 12, Math.round(normalSize * (isPlain ? 2.2 : 2.8))));
		const fontSize = Math.max(8, Math.round(baseFontSize * (cfg.scale || 1)));
		const radius = Math.max(7, Math.round(fontSize * 0.56));

		ctx.save();
		ctx.font = `bold ${fontSize}px Arial, Tahoma, sans-serif`;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		if (isPlain) {
			ctx.lineJoin = 'round';
			ctx.lineWidth = Math.max(2.5, fontSize * 0.24);
			ctx.strokeStyle = 'rgba(0, 0, 0, 0.92)';
		}

		for (const id in npcs) {
			const npc = npcs[id];
			if (!npc) continue;

			const marker = resolveQuestMarker(npc.qm);
			if (!marker) continue;

			const rx = npc.rx ?? npc.d?.x;
			const ry = npc.ry ?? npc.d?.y;
			if (rx == null || ry == null) continue;

			const x = Math.round(rx * normalSize + margin.left + normalSize * 0.5);
			const y = Math.round(ry * normalSize + margin.top + normalSize * 0.5);

			if (isPlain) {
				ctx.strokeText(marker.char, x, y);
				ctx.fillStyle = marker.color;
				ctx.fillText(marker.char, x, y);
			} else {
				// Tło badge'a z kolorową obwódką, żeby znak był wyraźny na każdym tle i nad graczami
				ctx.save();
				ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
				ctx.shadowBlur = 4;
				ctx.beginPath();
				ctx.arc(x, y, radius, 0, Math.PI * 2);
				ctx.fillStyle = 'rgba(18, 18, 22, 0.92)';
				ctx.fill();
				ctx.shadowBlur = 0;
				ctx.lineWidth = 1.6;
				ctx.strokeStyle = marker.color;
				ctx.stroke();
				ctx.restore();

				ctx.fillStyle = marker.color;
				ctx.fillText(marker.char, x, y + 0.5);
			}
		}

		ctx.restore();
	}

	function tryAttachMinimapHook() {
		if (hookAttached) return true;
		const E = W.Engine;
		// Podpinamy się pod MiniMapHeroController.draw, bo rysuje się jako ostatnia warstwa (nad NPC i innymi graczami)
		const heroCtrl = E?.miniMapController?.handHeldMiniMapController?.getMiniMapHeroController?.();
		if (!heroCtrl || typeof heroCtrl.draw !== 'function') return false;

		if (!heroCtrl.__rpWhereQuestsOrigDraw) {
			const origDraw = heroCtrl.draw;
			heroCtrl.__rpWhereQuestsOrigDraw = origDraw;
			heroCtrl.draw = function (ctx, dt) {
				origDraw.apply(this, arguments);
				drawQuestMarkersOnMinimap(ctx);
			};
		}
		hookAttached = true;
		return true;
	}

	const hookTimer = setInterval(() => {
		if (tryAttachMinimapHook()) {
			clearInterval(hookTimer);
		}
	}, 500);

	function renderSettingsPane(container) {
		if (!container) return;
		container.innerHTML = `
			<div class="opt-header interface-element-header-3">Gdzie te questy (Minimapa)</div>
			<div class="rp-card">
				<label class="rp-check-row">
					<input type="checkbox" id="rpwq-chk-enabled" ${cfg.enabled ? 'checked' : ''}>
					<span><b>Pokazuj znaczniki questów (? / !) na minimapie</b></span>
				</label>
				<div class="rp-sep"></div>
				<label class="rp-check-row">
					<input type="checkbox" id="rpwq-chk-normal" ${cfg.showNormal ? 'checked' : ''}>
					<span>Zwykłe questy (żółte <b>?</b>)</span>
				</label>
				<label class="rp-check-row">
					<input type="checkbox" id="rpwq-chk-daily" ${cfg.showDaily ? 'checked' : ''}>
					<span>Dzienne questy (niebieskie <b>?</b>)</span>
				</label>
				<label class="rp-check-row">
					<input type="checkbox" id="rpwq-chk-excl" ${cfg.showExclamation ? 'checked' : ''}>
					<span>Kontynuacja / oddanie (<b>!</b>)</span>
				</label>
				<div class="rp-sep"></div>
				<div class="rp-row" style="justify-content:space-between;">
					<span>Styl znacznika:</span>
					<select id="rpwq-sel-style" style="background:#1d1d1d;color:#dcdcdc;border:1px solid #555;border-radius:3px;padding:3px 6px;font-size:11px;">
						<option value="badge" ${cfg.markerStyle !== 'plain' ? 'selected' : ''}>Badge (kółko)</option>
						<option value="plain" ${cfg.markerStyle === 'plain' ? 'selected' : ''}>Zwykły znak (? / !)</option>
					</select>
				</div>
				<div class="rp-row" style="justify-content:space-between;margin-top:6px;">
					<span>Rozmiar znacznika:</span>
					<select id="rpwq-sel-scale" style="background:#1d1d1d;color:#dcdcdc;border:1px solid #555;border-radius:3px;padding:3px 6px;font-size:11px;">
						<option value="0.85" ${cfg.scale === 0.85 ? 'selected' : ''}>Mały</option>
						<option value="1" ${!cfg.scale || cfg.scale === 1 ? 'selected' : ''}>Średni</option>
						<option value="1.25" ${cfg.scale === 1.25 ? 'selected' : ''}>Duży</option>
					</select>
				</div>
				<div class="rp-row" style="justify-content:space-between;margin-top:6px;">
					<span>Kolor znacznika:</span>
					<div style="display:flex;gap:6px;align-items:center;">
						<select id="rpwq-sel-color" style="background:#1d1d1d;color:#dcdcdc;border:1px solid #555;border-radius:3px;padding:3px 6px;font-size:11px;">
							<option value="#ff2bd6" ${cfg.colorMode !== 'classic' && (cfg.customColor || '#ff2bd6').toLowerCase() === '#ff2bd6' ? 'selected' : ''}>Neonowy róż</option>
							<option value="#2eff7b" ${cfg.colorMode !== 'classic' && (cfg.customColor || '').toLowerCase() === '#2eff7b' ? 'selected' : ''}>Neonowa zieleń</option>
							<option value="#ff6b00" ${cfg.colorMode !== 'classic' && (cfg.customColor || '').toLowerCase() === '#ff6b00' ? 'selected' : ''}>Pomarańczowy</option>
							<option value="#00e5ff" ${cfg.colorMode !== 'classic' && (cfg.customColor || '').toLowerCase() === '#00e5ff' ? 'selected' : ''}>Cyjan</option>
							<option value="classic" ${cfg.colorMode === 'classic' ? 'selected' : ''}>Klasyczny (żółty/niebieski)</option>
						</select>
						<input type="color" id="rpwq-inp-color" value="${cfg.customColor || '#ff2bd6'}" title="Własny kolor" style="width:28px;height:22px;padding:0;border:1px solid #555;border-radius:3px;background:#1d1d1d;cursor:pointer;">
					</div>
				</div>
				<div class="rp-sep"></div>
				<div style="color:#aaa;font-size:11px;line-height:1.45;">
					Dorysowuje wyraźny badge z symbolem na wierzchu minimapy (nad NPC i innymi graczami).
				</div>
			</div>
		`;

		const chkEnabled = container.querySelector('#rpwq-chk-enabled');
		const chkNormal = container.querySelector('#rpwq-chk-normal');
		const chkDaily = container.querySelector('#rpwq-chk-daily');
		const chkExcl = container.querySelector('#rpwq-chk-excl');
		const selStyle = container.querySelector('#rpwq-sel-style');
		const selScale = container.querySelector('#rpwq-sel-scale');
		const selColor = container.querySelector('#rpwq-sel-color');
		const inpColor = container.querySelector('#rpwq-inp-color');

		chkEnabled.addEventListener('change', () => { cfg.enabled = chkEnabled.checked; saveCfg(cfg); });
		chkNormal.addEventListener('change', () => { cfg.showNormal = chkNormal.checked; saveCfg(cfg); });
		chkDaily.addEventListener('change', () => { cfg.showDaily = chkDaily.checked; saveCfg(cfg); });
		chkExcl.addEventListener('change', () => { cfg.showExclamation = chkExcl.checked; saveCfg(cfg); });
		selStyle.addEventListener('change', () => { cfg.markerStyle = selStyle.value === 'plain' ? 'plain' : 'badge'; saveCfg(cfg); });
		selScale.addEventListener('change', () => { cfg.scale = parseFloat(selScale.value) || 1; saveCfg(cfg); });
		selColor.addEventListener('change', () => {
			if (selColor.value === 'classic') {
				cfg.colorMode = 'classic';
			} else {
				cfg.colorMode = 'custom';
				cfg.customColor = selColor.value;
				inpColor.value = selColor.value;
			}
			saveCfg(cfg);
		});
		inpColor.addEventListener('input', () => {
			cfg.colorMode = 'custom';
			cfg.customColor = inpColor.value;
			saveCfg(cfg);
		});

		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'where-quests',
			titlePl: 'Gdzie te questy',
			titleEn: 'Where Are The Quests',
			paneClass: 'rp-pane-where-quests',
			keywords: ['quest', 'questy', 'gdzie', 'minimapa', 'minimap', 'znak', 'pytajnik', 'wykrzyknik', 'npc', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(cfg); W.__ROPUCH_DOM_HUB__?.sync(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();


// =============================================================================
// MODUŁ 12: [Ropuch] Minigra - Hidden Object (tylko *.margonem.com) (v1.0.0)
// =============================================================================
(function () {
	'use strict';

	if (!/\.margonem\.com$/i.test(location.hostname)) return;

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	const CFG_KEY = 'rp-hidden-object-cfg-v1';
	const DB_KEY = 'rp-hidden-object-db-v1';

	const DEFAULT_CFG = {
		enabled: false,
		showBoxes: true,
		showNumbers: true,
		showMiniatures: false,
		highlightTargets: true,
		autoLearn: true
	};

	const BUILTIN_LEARNED = {
		'itemy/kon/jajko04.gif': ['egg'],
		'itemy/luk/luk02.gif': ['bow'],
		'itemy/neu/kociolek1.gif': ['cauldron'],
		'itemy/bag/torba11.gif': ['sack'],
		'itemy/kon/czer-japko.gif': ['apple'],
		'itemy/drz/galaz-dendro.gif': ['branch'],
		'itemy/mie/koch-sztylet.gif': ['dagger'],
		'itemy/neu/gitara.gif': ['guitar'],
		'itemy/hat/kap3.gif': ['hat'],
		'itemy/pie/m_ring.gif': ['band'],
		'itemy/neu/brylkasrebra.gif': ['silver nugget'],
		'itemy/rek/furbol_r3.gif': ['bracers'],
		'itemy/hat/kap24.gif': ['hat'],
		'itemy/pot/miodek1.gif': ['honey'],
		'itemy/kon/kar_drink13.gif': ['candy'],
		'itemy/que/szafirek.gif': ['sapphire'],
		'itemy/arr/arrow09.gif': ['arrow'],
		'itemy/eve/old-tarcza3.gif': ['shield'],
		'itemy/eve/boc_pioro.gif': ['feather'],
		'itemy/eve/serwetka.gif': ['napkin'],
		'itemy/luk/kbunny_luk.gif': ['bow'],
		'itemy/eve/poduszka.gif': ['pillow'],
		'itemy/neu/lina3.gif': ['rope'],
		'itemy/kon/sur59.gif': ['potatoes'],
		'itemy/kon/sur43.gif': ['wine'],
		'itemy/but/buty55.gif': ['shoes'],
		'itemy/eve/grabokulary.gif': ['glasses'],
		'itemy/neu/zlo-manierka.gif': ['canteen'],
		'itemy/neu/kostki.gif': ['dice'],
		'itemy/eve/kupala-paproc2.gif': ['fern'],
		'itemy/ros/n-wrzos.gif': ['heather'],
		'itemy/tar/wladcy_tarcza01.gif': ['metal shield'],
		'itemy/kon/zie-nal6.gif': ['bottle'],
		'npc/odn/echinacea.gif': ['echinacea'],
		'itemy/que/beza.gif': ['meringue'],
		'npc/odn/pajeczn.gif': ['cobweb'],
		'itemy/kon/roz-sloik1.gif': ['jar'],
		'itemy/que/szczotka.gif': ['brush'],
		'itemy/neu/kh-piorko.gif': ['feather'],
		'itemy/kon/ark-lamp-nie.gif': ['lantern'],
		'itemy/nas/naswilka5.gif': ['collar'],
		'itemy/neu/klepsydra.gif': ['hourglass'],
		'npc/odn/stokrotki.gif': ['daisies'],
		'itemy/que/chusteczka.gif': ['scarf'],
		'itemy/neu/5kier.gif': ['card'],
		'itemy/zlo/patr_coin01.gif': ['coin'],
		'itemy/neu/amfora11.gif': ['vase'],
		'itemy/neu/sickle01.gif': ['sickle'],
		'itemy/sur/foxtail.gif': ['fox tail'],
		'itemy/que/lutnia.gif': ['lute'],
		'itemy/que/13-podkowa.gif': ['horseshoe'],
		'npc/odn/fiolek.gif': ['violet'],
		'itemy/rek/rekawice322.gif': ['gloves'],
		'itemy/kon/maj-miod.gif': ['honeycomb'],
		'itemy/que/lapacz_quest.gif': ['dreamcatcher'],
		'itemy/arr/trutka3.gif': ['arrow'],
		'itemy/pap/k3.gif': ['paper'],
		'itemy/neu/manierki01.gif': ['tankard'],
		'itemy/neu/dom-scha.gif': ['key'],
		'itemy/bag/toolsbag.gif': ['bag'],
		'itemy/kon/gruszka1.gif': ['pear'],
		'itemy/neu/balw-grzebien2.gif': ['comb'],
		'itemy/but/sandaly1.gif': ['sandals'],
		'itemy/que/wegiel.gif': ['charcoal'],
		'itemy/que/kolek.gif': ['peg'],
		'itemy/arr/wilstrz3.gif': ['arrows'],
		'itemy/ros/tuz122.gif': ['mushroom'],
		'itemy/bro/goral_widelec.gif': ['pitchforks'],
		'itemy/ros/macierzanka.gif': ['marjoram'],
		'itemy/tar/sek_tar_u.gif': ['shield'],
		'itemy/kon/sur46.gif': ['package'],
		'itemy/neu/atalia-miotla.gif': ['broom'],
		'itemy/eve/lisc-debu.gif': ['leaves'],
		'itemy/hel/tuz240.gif': ['helmet'],
		'itemy/eve/koce.gif': ['blankets'],
		'itemy/mie/thuz-sztyl1.gif': ['dagger'],
		'itemy/luk/furbol_kusza.gif': ['crossbow'],
		'itemy/neu/sidla02.gif': ['trap'],
		'itemy/neu/neu08.gif': ['horn'],
		'itemy/ros/grzyb3n.gif': ['truffles'],
		'itemy/top/wladcy_topor.gif': ['axe'],
		'itemy/mie/miecz01.gif': ['sword'],
		'itemy/eve/cuks7.gif': ['candy'],
		'itemy/hel/shj-helm04.gif': ['helmet'],
		'itemy/drz/trojzab02.gif': ['trident'],
		'itemy/hat/kap33.gif': ['hat'],
		'npc/odn/barwinek.gif': ['periwinkle'],
		'itemy/bro/bicz01.gif': ['whip'],
		'itemy/eve/ev-7.gif': ['pipe'],
		'npc/odn/grzyb3n.gif': ['mushrooms'],
		'itemy/drz/tasak.gif': ['cleaver'],
		'itemy/ros/alpinia.gif': ['alpinia'],
		'itemy/neu/kosz1.gif': ['basket'],
		'itemy/que/mirror-b.gif': ['mirror'],
		'itemy/zlo/tuz115.gif': ['rubies'],
		'itemy/kon/chmiel.gif': ['hops'],
		'itemy/tar/furbol_tar03.gif': ['wooden shield'],
		'itemy/kon/ananas.gif': ['pineapple'],
		'itemy/kon/czajniczek1.gif': ['kettle'],
		'itemy/sur/tuz287.gif': ['claws'],
		'itemy/zlo/roz-brylant.gif': ['diamond'],
		'itemy/rek/rekawice75.gif': ['gloves'],
		'itemy/rek/rekawice88.gif': ['bracers'],
		'itemy/kon/mis-pusta.gif': ['bowl'],
		'itemy/neu/swieca06.gif': ['candle'],
		'itemy/pap/mapb05.gif': ['map'],
		'itemy/que/lopata.gif': ['shovel'],
		'itemy/eve/wlk-podkowa.gif': ['horseshoe'],
		'itemy/que/flos-doniczka.gif': ['flowerpot'],
		'itemy/que/kamien.gif': ['stone'],
		'itemy/eve/musz02.gif': ['shell'],
		'itemy/hel/helm111.gif': ['hat'],
		'itemy/eve/psia-kosc.gif': ['bone'],
		'itemy/eve/maska1.gif': ['mask'],
		'itemy/pap/pap45.gif': ['scroll'],
		'itemy/kon/chleb1.gif': ['bread'],
		'itemy/eve/stos.gif': ['campfire'],
		'itemy/rek/rekawice72.gif': ['gloves'],
		'itemy/kon/jed31.gif': ['plate'],
		'itemy/sur/skora_korkodyla.gif': ['crocodile skin'],
		'itemy/neu/bucket02.gif': ['bucket'],
		'itemy/bro/barb_club02.gif': ['mace'],
		'itemy/eve/sob-wianek4.gif': ['wreath'],
		'itemy/neu/butelka11.gif': ['bottle'],
		'itemy/pie/piersc30.gif': ['ring'],
		'npc/odn/sasanka.gif': ['anemone'],
		'itemy/neu/paleczki.gif': ['chopsticks'],
		'itemy/hel/helm33.gif': ['helmet'],
		'itemy/neu/kapelusz.gif': ['hat'],
		'itemy/nas/naszyjnik239.gif': ['necklace'],
		'itemy/eve/mik-moneta.gif': ['coin'],
		'itemy/bag/heromonk10.gif': ['crate'],
		'itemy/eve/karach.gif': ['cockroach'],
		'itemy/neu/mag-pyl01.gif': ['sand']
	};

	function loadCfg() {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			if (!raw) return Object.assign({}, DEFAULT_CFG);
			return Object.assign({}, DEFAULT_CFG, JSON.parse(raw));
		} catch (_) {
			return Object.assign({}, DEFAULT_CFG);
		}
	}

	function saveCfg() {
		try {
			localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
		} catch (_) {}
	}

	function loadDb() {
		const mergedLearned = {};
		for (const [src, names] of Object.entries(BUILTIN_LEARNED)) {
			mergedLearned[src] = names.slice();
		}
		const srcs = Object.keys(BUILTIN_LEARNED);
		const namesSet = new Set();
		for (const list of Object.values(BUILTIN_LEARNED)) {
			for (const n of list) namesSet.add(n);
		}

		try {
			const raw = localStorage.getItem(DB_KEY);
			const parsed = raw ? JSON.parse(raw) : {};
			if (parsed && typeof parsed.learned === 'object' && parsed.learned) {
				for (const [src, list] of Object.entries(parsed.learned)) {
					if (!Array.isArray(list)) continue;
					if (!mergedLearned[src]) mergedLearned[src] = [];
					for (const n of list) {
						if (typeof n === 'string' && n.trim() && !mergedLearned[src].some((x) => x.toLowerCase() === n.trim().toLowerCase())) {
							mergedLearned[src].push(n.trim());
						}
					}
					if (!srcs.includes(src)) srcs.push(src);
				}
			}
			if (Array.isArray(parsed?.srcs)) {
				for (const s of parsed.srcs) {
					if (typeof s === 'string' && s && !srcs.includes(s)) srcs.push(s);
				}
			}
			if (Array.isArray(parsed?.names)) {
				for (const n of parsed.names) {
					if (typeof n === 'string' && n.trim()) namesSet.add(n.trim());
				}
			}
		} catch (_) {}

		return {
			learned: mergedLearned,
			srcs,
			names: Array.from(namesSet)
		};
	}

	function saveDb() {
		try {
			const customLearned = {};
			for (const [src, list] of Object.entries(db.learned)) {
				const base = BUILTIN_LEARNED[src] || [];
				const extra = list.filter((n) => !base.some((b) => b.toLowerCase() === n.toLowerCase()));
				if (extra.length) customLearned[src] = extra;
			}
			const customSrcs = db.srcs.filter((s) => !BUILTIN_LEARNED[s]);
			localStorage.setItem(DB_KEY, JSON.stringify({
				learned: customLearned,
				srcs: customSrcs,
				names: db.names
			}));
		} catch (_) {}
	}

	const cfg = loadCfg();
	const db = loadDb();

	let syncRootObserver = () => {};
	let currentBoardEl = null;
	let renderScheduled = false;
	let pollTimer = null;
	let lastSignature = '';
	let lastElements = [];
	let dbModalTab = 'unmatched';
	let dbModalPos = null;

	function recordSrc(src) {
		if (!src || typeof src !== 'string') return false;
		if (!db.srcs.includes(src)) {
			db.srcs.push(src);
			return true;
		}
		return false;
	}

	function recordName(name) {
		if (!name || typeof name !== 'string') return false;
		const clean = name.trim();
		if (!clean) return false;
		if (!db.names.includes(clean)) {
			db.names.push(clean);
			return true;
		}
		return false;
	}

	function showNewObjectToast(src, name) {
		injectStyles();
		let container = document.getElementById('rp-hh-toast-wrap');
		if (!container) {
			container = document.createElement('div');
			container.id = 'rp-hh-toast-wrap';
			container.className = 'rp-hh-toast-wrap';
			document.body.appendChild(container);
		}
		const toast = document.createElement('div');
		toast.className = 'rp-hh-toast';
		toast.innerHTML =
			`<div style="font-weight:700;color:#4ade80;margin-bottom:2px;">Nowy obiekt zapisany!</div>` +
			`<div style="font-size:11px;color:#e5e7eb;"><b>${name}</b> → <code style="color:#ffd26a;">${src}</code></div>` +
			`<div style="font-size:10px;color:#9ca3af;margin-top:2px;">Wypisano w konsoli (F12) do skopiowania.</div>`;
		container.appendChild(toast);
		setTimeout(() => {
			toast.style.opacity = '0';
			setTimeout(() => toast.remove(), 300);
		}, 5500);
	}

	function learnMapping(src, name, notifyIfNew) {
		if (!src || !name) return false;
		const clean = name.trim();
		if (!clean) return false;
		recordSrc(src);
		recordName(clean);
		if (!Array.isArray(db.learned[src])) {
			db.learned[src] = [];
		}
		if (!db.learned[src].some((n) => n.toLowerCase() === clean.toLowerCase())) {
			db.learned[src].push(clean);
			saveDb();
			if (notifyIfNew) {
				console.log(`[Minigra - Hidden Object] Nowy obiekt:\n"${src}": [\n  "${clean}"\n],`);
				showNewObjectToast(src, clean);
			}
			return true;
		}
		return false;
	}

	function removeMapping(src) {
		if (db.learned[src]) {
			delete db.learned[src];
			saveDb();
			lastSignature = '';
			scheduleRender();
		}
	}

	function getMatchedTargetName(src, currentNames) {
		const mapped = db.learned[src];
		if (!Array.isArray(mapped) || !mapped.length || !currentNames.length) return null;
		const lowerMap = new Map(currentNames.map((n) => [n.toLowerCase(), n]));
		for (const m of mapped) {
			const hit = lowerMap.get(m.toLowerCase());
			if (hit) return hit;
		}
		return null;
	}

	function getCurrentElementsFromDom() {
		const els = document.querySelectorAll('#hiddenobject .itemsList .itemName');
		const list = [];
		els.forEach((el) => {
			const t = (el.textContent || '').trim();
			if (t) list.push(t);
		});
		return list;
	}

	function findRemovedElement(prevList, nextList) {
		if (!Array.isArray(prevList) || !Array.isArray(nextList)) return null;
		if (prevList.length !== nextList.length + 1) return null;
		const counts = new Map();
		for (const n of nextList) {
			counts.set(n, (counts.get(n) || 0) + 1);
		}
		for (const p of prevList) {
			const c = counts.get(p) || 0;
			if (c === 0) return p;
			counts.set(p, c - 1);
		}
		return null;
	}

	function injectStyles() {
		if (document.getElementById('rp-hh-css')) return;
		const style = document.createElement('style');
		style.id = 'rp-hh-css';
		style.textContent = `
			#hiddenobject .board {
				position: relative !important;
			}
			#hiddenobject .timerContainer {
				position: relative !important;
			}
			.rp-hh-timer-db-btn {
				position: absolute;
				right: 6px;
				top: 50%;
				transform: translateY(-50%);
				z-index: 10;
			}
			.rp-hh-overlay {
				position: absolute;
				top: 0;
				left: 0;
				width: 480px;
				height: 300px;
				pointer-events: none;
				z-index: 6;
			}
			.rp-hh-box {
				position: absolute;
				box-sizing: border-box;
				border: 1.5px solid rgba(255, 210, 80, 0.9);
				background: rgba(255, 210, 80, 0.10);
				border-radius: 3px;
				box-shadow: 0 0 4px rgba(0, 0, 0, 0.85);
				transition: border-color 0.12s, background 0.12s, box-shadow 0.12s;
			}
			.rp-hh-box.rp-hh-target {
				border: 2px solid #24f024;
				background: rgba(36, 240, 36, 0.18);
				box-shadow: 0 0 8px rgba(36, 240, 36, 0.75);
				z-index: 1;
			}
			.rp-hh-box.rp-hh-hover {
				border: 2.5px solid #00f0ff !important;
				background: rgba(0, 240, 255, 0.24) !important;
				box-shadow: 0 0 12px rgba(0, 240, 255, 0.95), inset 0 0 6px rgba(0, 240, 255, 0.5) !important;
				z-index: 2;
			}
			.rp-hh-badge {
				position: absolute;
				top: -7px;
				left: -7px;
				min-width: 14px;
				height: 14px;
				padding: 0 3px;
				border-radius: 7px;
				background: rgba(15, 18, 24, 0.92);
				border: 1px solid rgba(255, 210, 80, 0.9);
				color: #ffd250;
				font-family: Arial, Tahoma, sans-serif;
				font-size: 9px;
				font-weight: 700;
				line-height: 12px;
				text-align: center;
				white-space: nowrap;
				box-sizing: border-box;
			}
			.rp-hh-box.rp-hh-target .rp-hh-badge {
				border-color: #24f024;
				color: #7cff7c;
			}
			.rp-hh-box.rp-hh-hover .rp-hh-badge {
				border-color: #00f0ff;
				color: #00f0ff;
				transform: scale(1.15);
			}
			.rp-hh-tray {
				margin: 6px 0 4px 0;
				padding: 6px 8px;
				background: rgba(0, 0, 0, 0.45);
				border: 1px solid rgba(255, 255, 255, 0.15);
				border-radius: 4px;
				display: flex;
				flex-wrap: wrap;
				gap: 5px;
				align-items: center;
				justify-content: flex-start;
				max-width: 480px;
				box-sizing: border-box;
			}
			.rp-hh-tray-title {
				width: 100%;
				font-family: Arial, Tahoma, sans-serif;
				font-size: 11px;
				color: #ffd26a;
				margin-bottom: 2px;
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
			}
			.rp-hh-db-btn {
				background: linear-gradient(180deg, #353b48 0%, #22262f 100%);
				border: 1px solid #6b7280;
				border-radius: 3px;
				color: #ffd26a;
				font-family: Arial, Tahoma, sans-serif;
				font-size: 10px;
				font-weight: 700;
				padding: 2px 7px;
				cursor: pointer;
			}
			.rp-hh-db-btn:hover {
				border-color: #ffd26a;
				background: linear-gradient(180deg, #434b5c 0%, #2a2f3a 100%);
			}
			.rp-hh-mini {
				position: relative;
				width: 38px;
				height: 38px;
				background: rgba(20, 24, 32, 0.85);
				border: 1px solid rgba(255, 210, 80, 0.45);
				border-radius: 3px;
				display: flex;
				align-items: center;
				justify-content: center;
				cursor: pointer;
				overflow: hidden;
				box-sizing: border-box;
			}
			.rp-hh-mini.rp-hh-target {
				border-color: #24f024;
				background: rgba(36, 240, 36, 0.16);
			}
			.rp-hh-mini:hover,
			.rp-hh-mini.rp-hh-hover {
				border-color: #00f0ff;
				background: rgba(0, 240, 255, 0.18);
				box-shadow: 0 0 6px rgba(0, 240, 255, 0.65);
			}
			.rp-hh-mini-sprite {
				pointer-events: none;
				flex-shrink: 0;
			}
			.rp-hh-mini-num {
				position: absolute;
				top: 1px;
				left: 2px;
				font-family: Arial, Tahoma, sans-serif;
				font-size: 9px;
				font-weight: 700;
				color: #ffd250;
				text-shadow: 0 1px 2px #000, 0 0 2px #000;
				pointer-events: none;
			}
			.rp-hh-mini.rp-hh-target .rp-hh-mini-num {
				color: #7cff7c;
			}
			.rp-hh-db-modal {
				position: fixed;
				top: 50%;
				left: 50%;
				transform: translate(-50%, -50%);
				width: 520px;
				max-width: 92vw;
				max-height: 80vh;
				background: rgba(18, 21, 28, 0.97);
				border: 1.5px solid #6b7280;
				border-radius: 6px;
				box-shadow: 0 10px 35px rgba(0, 0, 0, 0.85);
				color: #e5e7eb;
				font-family: Arial, Tahoma, sans-serif;
				font-size: 12px;
				z-index: 99999;
				display: flex;
				flex-direction: column;
			}
			.rp-hh-db-header {
				display: flex;
				align-items: center;
				justify-content: space-between;
				padding: 8px 12px;
				border-bottom: 1px solid rgba(255, 255, 255, 0.12);
				background: rgba(0, 0, 0, 0.35);
				font-weight: 700;
				color: #ffd26a;
				cursor: move;
				user-select: none;
			}
			.rp-hh-db-body {
				padding: 10px 12px;
				overflow-y: auto;
				display: flex;
				flex-direction: column;
				gap: 10px;
			}
			.rp-hh-db-tabs {
				display: flex;
				gap: 6px;
				flex-wrap: wrap;
			}
			.rp-hh-db-tab {
				background: #232834;
				border: 1px solid #4b5563;
				border-radius: 3px;
				color: #cbd5e1;
				font-size: 11px;
				padding: 3px 8px;
				cursor: pointer;
			}
			.rp-hh-db-tab.active {
				border-color: #ffd26a;
				color: #ffd26a;
				background: #2f3545;
				font-weight: 700;
			}
			.rp-hh-db-list {
				display: flex;
				flex-direction: column;
				gap: 4px;
				max-height: 360px;
				overflow-y: auto;
			}
			.rp-hh-db-item {
				display: flex;
				align-items: center;
				gap: 8px;
				padding: 4px 6px;
				background: rgba(0, 0, 0, 0.32);
				border: 1px solid rgba(255, 255, 255, 0.08);
				border-radius: 3px;
			}
			.rp-hh-toast-wrap {
				position: fixed;
				top: 14px;
				right: 14px;
				z-index: 100000;
				display: flex;
				flex-direction: column;
				gap: 6px;
				pointer-events: none;
			}
			.rp-hh-toast {
				background: rgba(18, 22, 30, 0.96);
				border: 1.5px solid #4ade80;
				border-radius: 5px;
				padding: 8px 11px;
				box-shadow: 0 6px 20px rgba(0, 0, 0, 0.75);
				font-family: Arial, Tahoma, sans-serif;
				transition: opacity 0.3s;
				max-width: 340px;
			}
		`;
		document.head.appendChild(style);
	}

	function getHiddenGame() {
		const game = W.Engine && W.Engine.miniGames && W.Engine.miniGames.game;
		if (!game || !game.initData) return null;
		if (game.initData.name && game.initData.name !== 'hidden') return null;
		if (!Array.isArray(game.initData.objects)) return null;
		return game;
	}

	function getItemUrl(src) {
		const base = (W.CFG && W.CFG.a_imgpath) ? W.CFG.a_imgpath : '';
		return base + src;
	}

	function recordGameSnapshot(game) {
		let changed = false;
		if (game?.initData?.objects) {
			for (const o of game.initData.objects) {
				if (o && o.src && recordSrc(o.src)) changed = true;
			}
		}
		const domNames = getCurrentElementsFromDom();
		for (const n of domNames) {
			if (recordName(n)) changed = true;
		}
		if (domNames.length) lastElements = domNames;
		if (changed) saveDb();
	}

	function hookGameMethods(game) {
		if (!game || game.__rpHhHooked) return;
		game.__rpHhHooked = true;
		recordGameSnapshot(game);

		if (typeof game.checkStatus === 'function') {
			const origCheck = game.checkStatus;
			game.checkStatus = function (msg) {
				const prevEls = lastElements.length ? lastElements.slice() : getCurrentElementsFromDom();
				let removedSrc = null;
				if (msg && msg.removeObj !== undefined && msg.removeObj !== null) {
					const obj = this.initData && this.initData.objects && this.initData.objects[msg.removeObj];
					if (obj && obj.src) removedSrc = obj.src;
				}

				const res = origCheck.apply(this, arguments);

				let dbChanged = false;
				if (msg && Array.isArray(msg.elements)) {
					for (const n of msg.elements) {
						if (recordName(n)) dbChanged = true;
					}
					if (cfg.autoLearn && removedSrc) {
						const removedName = findRemovedElement(prevEls, msg.elements);
						if (removedName) {
							learnMapping(removedSrc, removedName, true);
						}
					}
					lastElements = msg.elements.slice();
				}
				if (dbChanged) saveDb();
				scheduleRender();
				return res;
			};
		}

		for (const fnName of ['updateBoard', 'removeObject', 'endGame']) {
			if (typeof game[fnName] === 'function') {
				const orig = game[fnName];
				game[fnName] = function () {
					const res = orig.apply(this, arguments);
					scheduleRender();
					return res;
				};
			}
		}
	}

	function clearUI() {
		if (currentBoardEl) {
			const oldOverlay = currentBoardEl.querySelector('.rp-hh-overlay');
			if (oldOverlay) oldOverlay.remove();
		}
		const wrapper = document.querySelector('#hiddenobject .gameWrapper');
		if (wrapper) {
			const oldTray = wrapper.querySelector('.rp-hh-tray');
			if (oldTray) oldTray.remove();
		}
		lastSignature = '';
	}

	function setHover(idx) {
		if (currentBoardEl) {
			const boxes = currentBoardEl.querySelectorAll('.rp-hh-box');
			boxes.forEach((box, i) => {
				box.classList.toggle('rp-hh-hover', i === idx);
			});
		}
		const tray = document.querySelector('#hiddenobject .hh-tray, #hiddenobject .rp-hh-tray');
		if (tray) {
			const minis = tray.querySelectorAll('.rp-hh-mini');
			minis.forEach((mini, i) => {
				mini.classList.toggle('rp-hh-hover', i === idx);
			});
		}
	}

	function render() {
		renderScheduled = false;
		injectStyles();

		const boardEl = document.querySelector('#hiddenobject .board');
		currentBoardEl = boardEl;
		if (!boardEl || !cfg.enabled) {
			clearUI();
			return;
		}

		const game = getHiddenGame();
		if (!game) {
			clearUI();
			return;
		}
		hookGameMethods(game);
		if (game.__rpHhHooked && pollTimer) {
			ensurePolling(false);
		}
		recordGameSnapshot(game);

		const objects = game.initData.objects;
		const currentNames = getCurrentElementsFromDom();
		const sig = objects.length + '|' +
			objects.map((o) => `${o.pos?.[0]},${o.pos?.[1]},${o.size?.[2]},${o.size?.[3]},${o.src}`).join(';') +
			'|' + currentNames.join(',') +
			`|${cfg.showBoxes}|${cfg.showNumbers}|${cfg.showMiniatures}|${cfg.highlightTargets}|${Object.keys(db.learned).length}`;

		if (sig === lastSignature && boardEl.querySelector('.rp-hh-overlay')) {
			return;
		}
		lastSignature = sig;

		let overlay = boardEl.querySelector('.rp-hh-overlay');
		if (overlay) overlay.remove();

		if (cfg.showBoxes) {
			overlay = document.createElement('div');
			overlay.className = 'rp-hh-overlay';

			objects.forEach((obj, idx) => {
				if (!obj || !Array.isArray(obj.pos) || !Array.isArray(obj.size)) return;
				const [x, y] = obj.pos;
				const w = obj.size[2];
				const h = obj.size[3];
				const targetName = cfg.highlightTargets ? getMatchedTargetName(obj.src, currentNames) : null;

				const box = document.createElement('div');
				box.className = 'rp-hh-box' + (targetName ? ' rp-hh-target' : '');
				box.style.left = x + 'px';
				box.style.top = y + 'px';
				box.style.width = w + 'px';
				box.style.height = h + 'px';

				if (cfg.showNumbers || targetName) {
					const badge = document.createElement('span');
					badge.className = 'rp-hh-badge';
					badge.textContent = targetName
						? (cfg.showNumbers ? `${idx + 1}: ${targetName}` : targetName)
						: String(idx + 1);
					box.appendChild(badge);
				}

				overlay.appendChild(box);
			});

			boardEl.appendChild(overlay);
		}

		const wrapper = document.querySelector('#hiddenobject .gameWrapper');
		if (!wrapper) return;

		let tray = wrapper.querySelector('.rp-hh-tray');
		if (tray) tray.remove();

		if (cfg.showMiniatures && objects.length > 0) {
			tray = document.createElement('div');
			tray.className = 'rp-hh-tray';

			const title = document.createElement('div');
			title.className = 'rp-hh-tray-title';
			title.textContent = `Obiekty na planszy (${objects.length}) — najedź, aby podświetlić:`;
			tray.appendChild(title);

			objects.forEach((obj, idx) => {
				if (!obj || !Array.isArray(obj.size) || !obj.src) return;
				const targetName = cfg.highlightTargets ? getMatchedTargetName(obj.src, currentNames) : null;

				const mini = document.createElement('div');
				mini.className = 'rp-hh-mini' + (targetName ? ' rp-hh-target' : '');
				mini.title = targetName ? `${targetName} (${obj.src})` : obj.src;

				const [fullW, fullH, drawW, drawH, offX, offY] = obj.size;
				const maxBox = 32;
				const scale = Math.min(1, maxBox / Math.max(drawW || 1, drawH || 1));

				const sprite = document.createElement('div');
				sprite.className = 'rp-hh-mini-sprite';
				sprite.style.width = drawW + 'px';
				sprite.style.height = drawH + 'px';
				sprite.style.backgroundImage = `url("${getItemUrl(obj.src)}")`;
				sprite.style.backgroundSize = `${fullW}px ${fullH}px`;
				sprite.style.backgroundPosition = `${offX}px ${offY}px`;
				sprite.style.backgroundRepeat = 'no-repeat';
				if (scale < 1) {
					sprite.style.transform = `scale(${scale.toFixed(3)})`;
					sprite.style.transformOrigin = 'center center';
				}

				mini.appendChild(sprite);

				if (cfg.showNumbers) {
					const num = document.createElement('span');
					num.className = 'rp-hh-mini-num';
					num.textContent = String(idx + 1);
					mini.appendChild(num);
				}

				mini.addEventListener('mouseenter', () => setHover(idx));
				mini.addEventListener('mouseleave', () => setHover(-1));

				tray.appendChild(mini);
			});

			const boardContainer = boardEl.closest('.boardContainer');
			if (boardContainer && boardContainer.parentNode === wrapper) {
				boardContainer.insertAdjacentElement('afterend', tray);
			} else {
				wrapper.appendChild(tray);
			}
		}
	}

	function scheduleRender() {
		if (renderScheduled) return;
		renderScheduled = true;
		requestAnimationFrame(render);
	}

	function ensurePolling(active) {
		if (active && !pollTimer) {
			pollTimer = setInterval(() => {
				if (!document.querySelector('#hiddenobject .board')) {
					ensurePolling(false);
					return;
				}
				render();
			}, 350);
		} else if (!active && pollTimer) {
			clearInterval(pollTimer);
			pollTimer = null;
		}
	}

	function startObservers() {
		const target = document.body || document.documentElement;
		if (!target) return;

		let hoScheduled = false;
		const checkHiddenPresence = () => {
			if (!cfg.enabled) return;
			if (currentBoardEl && currentBoardEl.isConnected) return;
			const hiddenEl = document.getElementById('hiddenobject');
			const boardEl = hiddenEl ? hiddenEl.querySelector('.board') : null;
			if (boardEl) {
				const game = getHiddenGame();
				if (!game || !game.__rpHhHooked) ensurePolling(true);
				scheduleRender();
			} else if (currentBoardEl) {
				currentBoardEl = null;
				lastSignature = '';
				lastElements = [];
				ensurePolling(false);
			}
		};
		if (W.__ROPUCH_PERF_OPT__ && W.__ROPUCH_DOM_HUB__) {
			W.__ROPUCH_DOM_HUB__.register('hidden-object', {
				isActive: () => Boolean(cfg.enabled),
				onTick: checkHiddenPresence
			});
			syncRootObserver = () => {
				if (!cfg.enabled) {
					ensurePolling(false);
				} else {
					checkHiddenPresence();
				}
				W.__ROPUCH_DOM_HUB__.sync();
			};
			syncRootObserver();
			return;
		}
		const observer = new MutationObserver(() => {
			if (!cfg.enabled || hoScheduled) return;
			hoScheduled = true;
			requestAnimationFrame(() => {
				hoScheduled = false;
				checkHiddenPresence();
			});
		});
		syncRootObserver = () => {
			if (!cfg.enabled) {
				observer.disconnect();
				ensurePolling(false);
				return;
			}
			observer.observe(target, { childList: true, subtree: true });
			checkHiddenPresence();
		};
		syncRootObserver();
	}

	if (document.body) {
		startObservers();
	} else {
		document.addEventListener('DOMContentLoaded', startObservers, { once: true });
	}

	function makeModalDraggable(modal, handle) {
		handle.addEventListener('mousedown', (e) => {
			if (e.button !== 0 || e.target.closest('button')) return;
			e.preventDefault();
			const rect = modal.getBoundingClientRect();
			modal.style.transform = 'none';
			modal.style.left = rect.left + 'px';
			modal.style.top = rect.top + 'px';
			const offX = e.clientX - rect.left;
			const offY = e.clientY - rect.top;

			function onMove(ev) {
				const maxL = Math.max(0, window.innerWidth - modal.offsetWidth);
				const maxT = Math.max(0, window.innerHeight - modal.offsetHeight);
				const left = Math.min(maxL, Math.max(0, ev.clientX - offX));
				const top = Math.min(maxT, Math.max(0, ev.clientY - offY));
				modal.style.left = left + 'px';
				modal.style.top = top + 'px';
				dbModalPos = { left, top };
			}

			function onUp() {
				document.removeEventListener('mousemove', onMove);
				document.removeEventListener('mouseup', onUp);
			}

			document.addEventListener('mousemove', onMove);
			document.addEventListener('mouseup', onUp);
		});
	}

	function openDbModal() {
		injectStyles();
		let modal = document.getElementById('rp-hh-db-modal');
		if (modal) {
			const r = modal.getBoundingClientRect();
			dbModalPos = { left: r.left, top: r.top };
			modal.remove();
		}

		modal = document.createElement('div');
		modal.id = 'rp-hh-db-modal';
		modal.className = 'rp-hh-db-modal';
		if (dbModalPos) {
			modal.style.transform = 'none';
			modal.style.left = dbModalPos.left + 'px';
			modal.style.top = dbModalPos.top + 'px';
		}

		const header = document.createElement('div');
		header.className = 'rp-hh-db-header';
		makeModalDraggable(modal, header);

		const hTitle = document.createElement('span');
		hTitle.textContent = 'Minigra - Hidden Object — Baza grafik';

		const closeBtn = document.createElement('button');
		closeBtn.type = 'button';
		closeBtn.className = 'rp-hh-db-btn';
		closeBtn.textContent = 'Zamknij ✕';
		closeBtn.addEventListener('click', () => modal.remove());

		header.appendChild(hTitle);
		header.appendChild(closeBtn);
		modal.appendChild(header);

		const body = document.createElement('div');
		body.className = 'rp-hh-db-body';

		const matchedSrcs = db.srcs.filter((s) => Array.isArray(db.learned[s]) && db.learned[s].length);
		const unmatchedSrcs = db.srcs.filter((s) => !db.learned[s] || !db.learned[s].length);

		const topBar = document.createElement('div');
		topBar.style.display = 'flex';
		topBar.style.justifyContent = 'space-between';
		topBar.style.alignItems = 'center';
		topBar.style.flexWrap = 'wrap';
		topBar.style.gap = '6px';

		const tabs = document.createElement('div');
		tabs.className = 'rp-hh-db-tabs';

		const tabDefs = [
			{ id: 'unmatched', label: `Niedopasowane (${unmatchedSrcs.length})` },
			{ id: 'matched', label: `Dopasowane (${matchedSrcs.length})` },
			{ id: 'names', label: `Nazwy (${db.names.length})` }
		];

		tabDefs.forEach((t) => {
			const b = document.createElement('button');
			b.type = 'button';
			b.className = 'rp-hh-db-tab' + (dbModalTab === t.id ? ' active' : '');
			b.textContent = t.label;
			b.addEventListener('click', () => {
				dbModalTab = t.id;
				openDbModal();
			});
			tabs.appendChild(b);
		});

		const actions = document.createElement('div');
		actions.style.display = 'flex';
		actions.style.gap = '5px';

		const copyBtn = document.createElement('button');
		copyBtn.type = 'button';
		copyBtn.className = 'rp-hh-db-btn';
		copyBtn.textContent = 'Kopiuj JSON';
		copyBtn.addEventListener('click', async () => {
			const txt = exportJson();
			try {
				await navigator.clipboard.writeText(txt);
				copyBtn.textContent = 'Skopiowano!';
				setTimeout(() => { copyBtn.textContent = 'Kopiuj JSON'; }, 1500);
			} catch (_) {
				prompt('Skopiuj JSON:', txt);
			}
		});

		const importBtn = document.createElement('button');
		importBtn.type = 'button';
		importBtn.className = 'rp-hh-db-btn';
		importBtn.textContent = 'Importuj JSON';
		importBtn.addEventListener('click', () => {
			const raw = prompt('Wklej JSON z dopasowaniami:');
			if (!raw) return;
			try {
				const added = importLearned(JSON.parse(raw));
				openDbModal();
				alert(`Zaimportowano nowych wpisów: ${added}`);
			} catch (err) {
				alert('Niepoprawny JSON: ' + err.message);
			}
		});

		actions.appendChild(copyBtn);
		actions.appendChild(importBtn);
		topBar.appendChild(tabs);
		topBar.appendChild(actions);
		body.appendChild(topBar);

		const datalistId = 'rp-hh-names-datalist';
		let datalist = document.getElementById(datalistId);
		if (!datalist) {
			datalist = document.createElement('datalist');
			datalist.id = datalistId;
			document.body.appendChild(datalist);
		}
		datalist.innerHTML = '';
		db.names.slice().sort().forEach((n) => {
			const opt = document.createElement('option');
			opt.value = n;
			datalist.appendChild(opt);
		});

		const list = document.createElement('div');
		list.className = 'rp-hh-db-list';

		if (dbModalTab === 'unmatched') {
			if (!unmatchedSrcs.length) {
				const empty = document.createElement('div');
				empty.style.color = '#9ca3af';
				empty.textContent = 'Wszystkie zebrane grafiki są już dopasowane!';
				list.appendChild(empty);
			} else {
				unmatchedSrcs.forEach((src) => {
					const row = document.createElement('div');
					row.className = 'rp-hh-db-item';

					const img = document.createElement('img');
					img.src = getItemUrl(src);
					img.width = 28;
					img.height = 28;
					img.style.objectFit = 'contain';
					img.style.flexShrink = '0';

					const label = document.createElement('span');
					label.textContent = src;
					label.style.flex = '1';
					label.style.fontSize = '11px';
					label.style.color = '#cbd5e1';
					label.style.overflow = 'hidden';
					label.style.textOverflow = 'ellipsis';
					label.style.whiteSpace = 'nowrap';
					label.title = src;

					const input = document.createElement('input');
					input.type = 'text';
					input.setAttribute('list', datalistId);
					input.placeholder = 'wpisz nazwę...';
					input.style.width = '125px';
					input.style.fontSize = '11px';
					input.style.background = '#111827';
					input.style.color = '#fff';
					input.style.border = '1px solid #4b5563';
					input.style.borderRadius = '3px';
					input.style.padding = '3px 5px';

					const okBtn = document.createElement('button');
					okBtn.type = 'button';
					okBtn.className = 'rp-hh-db-btn';
					okBtn.textContent = 'Zapisz';
					okBtn.addEventListener('click', () => {
						const val = input.value.trim();
						if (!val) return;
						learnMapping(src, val, true);
						lastSignature = '';
						scheduleRender();
						openDbModal();
					});

					row.appendChild(img);
					row.appendChild(label);
					row.appendChild(input);
					row.appendChild(okBtn);
					list.appendChild(row);
				});
			}
		} else if (dbModalTab === 'matched') {
			matchedSrcs.forEach((src) => {
				const row = document.createElement('div');
				row.className = 'rp-hh-db-item';

				const img = document.createElement('img');
				img.src = getItemUrl(src);
				img.width = 28;
				img.height = 28;
				img.style.objectFit = 'contain';
				img.style.flexShrink = '0';

				const label = document.createElement('span');
				label.textContent = src;
				label.style.flex = '1';
				label.style.fontSize = '11px';
				label.style.color = '#9ca3af';
				label.style.overflow = 'hidden';
				label.style.textOverflow = 'ellipsis';
				label.style.whiteSpace = 'nowrap';
				label.title = src;

				const namesSpan = document.createElement('span');
				namesSpan.textContent = db.learned[src].join(', ');
				namesSpan.style.color = '#4ade80';
				namesSpan.style.fontWeight = '700';
				namesSpan.style.fontSize = '11px';

				row.appendChild(img);
				row.appendChild(label);
				row.appendChild(namesSpan);

				if (!BUILTIN_LEARNED[src]) {
					const delBtn = document.createElement('button');
					delBtn.type = 'button';
					delBtn.className = 'rp-hh-db-btn';
					delBtn.textContent = '×';
					delBtn.title = 'Usuń dopasowanie';
					delBtn.addEventListener('click', () => {
						removeMapping(src);
						openDbModal();
					});
					row.appendChild(delBtn);
				}

				list.appendChild(row);
			});
		} else {
			const wrap = document.createElement('div');
			wrap.style.display = 'flex';
			wrap.style.flexWrap = 'wrap';
			wrap.style.gap = '5px';
			db.names.slice().sort().forEach((n) => {
				const tag = document.createElement('span');
				tag.textContent = n;
				tag.style.padding = '2px 7px';
				tag.style.background = '#1f2937';
				tag.style.border = '1px solid #374151';
				tag.style.borderRadius = '3px';
				tag.style.fontSize = '11px';
				wrap.appendChild(tag);
			});
			list.appendChild(wrap);
		}

		body.appendChild(list);
		modal.appendChild(body);
		document.body.appendChild(modal);
	}

	function exportJson() {
		return JSON.stringify({
			learned: db.learned,
			unmatchedSrcs: db.srcs.filter((s) => !db.learned[s] || !db.learned[s].length),
			names: db.names
		}, null, 2);
	}

	function importLearned(obj) {
		if (!obj || typeof obj !== 'object') return 0;
		let count = 0;
		const srcMap = obj.learned || obj;
		for (const [src, val] of Object.entries(srcMap)) {
			const list = Array.isArray(val) ? val : [val];
			for (const name of list) {
				if (typeof name === 'string' && learnMapping(src, name, false)) count++;
			}
		}
		lastSignature = '';
		scheduleRender();
		return count;
	}

	function renderSettingsPane(container) {
		container.innerHTML = '';

		const hdr = document.createElement('div');
		hdr.className = 'opt-header interface-element-header-3';
		hdr.textContent = 'Minigra - Hidden Object (.com)';
		container.appendChild(hdr);

		const card = document.createElement('div');
		card.className = 'rp-card';

		const desc = document.createElement('div');
		desc.style.color = '#bdbdbd';
		desc.style.fontSize = '11px';
		desc.style.marginBottom = '8px';
		desc.textContent = 'Zaznacza obiekty na planszy i podświetla na zielono rozpoznane cele w wersji angielskiej (margonem.com). Nowe trafienia zapisują się lokalnie i wypisują w konsoli.';
		card.appendChild(desc);

		function addCheckbox(key, labelText) {
			const row = document.createElement('label');
			row.className = 'rp-check-row';
			row.style.cursor = 'pointer';

			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = !!cfg[key];
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				lastSignature = '';
				if (key === 'enabled') syncRootObserver();
				scheduleRender();
			});

			const span = document.createElement('span');
			span.textContent = labelText;

			row.appendChild(cb);
			row.appendChild(span);
			card.appendChild(row);
		}

		addCheckbox('enabled', 'Włącz podpowiedzi w minigrze Hidden Object');
		addCheckbox('showBoxes', 'Pokazuj ramki wokół obiektów na planszy');
		addCheckbox('showNumbers', 'Pokazuj numery na ramkach');
		addCheckbox('highlightTargets', 'Podświetlaj na zielono rozpoznane cele');
		addCheckbox('autoLearn', 'Automatycznie ucz się nowych obiektów (z powiadomieniem + console.log)');
		addCheckbox('showMiniatures', 'Pokazuj pasek miniatur pod planszą');

		const sep = document.createElement('div');
		sep.className = 'rp-sep';
		card.appendChild(sep);

		const matchedCount = Object.keys(db.learned).filter((k) => Array.isArray(db.learned[k]) && db.learned[k].length).length;
		const stats = document.createElement('div');
		stats.style.fontSize = '11px';
		stats.style.color = '#dcdcdc';
		stats.style.marginBottom = '6px';
		stats.textContent = `Baza: ${matchedCount} dopasowanych grafik | ${db.names.length} nazw`;
		card.appendChild(stats);

		const btnRow = document.createElement('div');
		btnRow.className = 'rp-row';

		const openBtn = document.createElement('button');
		openBtn.type = 'button';
		openBtn.className = 'rp-btn';
		openBtn.textContent = 'Otwórz listę w oknie';
		openBtn.addEventListener('click', () => openDbModal());

		const copyBtn = document.createElement('button');
		copyBtn.type = 'button';
		copyBtn.className = 'rp-btn';
		copyBtn.textContent = 'Kopiuj JSON';
		copyBtn.addEventListener('click', async () => {
			const txt = exportJson();
			try {
				await navigator.clipboard.writeText(txt);
				copyBtn.textContent = 'Skopiowano!';
				setTimeout(() => { copyBtn.textContent = 'Kopiuj JSON'; }, 1500);
			} catch (_) {
				prompt('Skopiuj JSON:', txt);
			}
		});

		btnRow.appendChild(openBtn);
		btnRow.appendChild(copyBtn);
		card.appendChild(btnRow);

		container.appendChild(card);
		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'hidden-object',
			titlePl: 'Minigra - Hidden Object',
			titleEn: 'Minigra - Hidden Object',
			paneClass: 'rp-pane-hidden-object',
			keywords: ['minigra', 'hidden', 'object', 'ukryte', 'obiekty', 'szukanie', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); lastSignature = ''; syncRootObserver(); scheduleRender(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();

// =============================================================================
// MODUŁ 13: [Ropuch] Minigra - Memory (Memo) (v1.0.0)
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	const CFG_KEY = 'rp-memo-solver-cfg-v1';

	const DEFAULT_CFG = {
		enabled: false,
		highlightPairs: true,
		highlightActiveMatch: true,
		opacity: 0.85
	};

	function clampOpacity(val) {
		const num = Number(val);
		if (!Number.isFinite(num)) return DEFAULT_CFG.opacity;
		return Math.min(1, Math.max(0.35, Math.round(num * 100) / 100));
	}

	function loadCfg() {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			if (!raw) return { ...DEFAULT_CFG };
			const parsed = JSON.parse(raw);
			return {
				enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_CFG.enabled,
				highlightPairs: parsed.highlightPairs !== false,
				highlightActiveMatch: parsed.highlightActiveMatch !== false,
				opacity: clampOpacity(parsed.opacity)
			};
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	}

	function saveCfg() {
		try {
			localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
		} catch (_) {}
	}

	const cfg = loadCfg();

	function ensureStyles() {
		if (document.getElementById('rp-memo-solver-css')) return;
		const st = document.createElement('style');
		st.id = 'rp-memo-solver-css';
		st.textContent = `
			#memocard .memoCard.rp-memo-has-peek {
				position: relative !important;
			}
			#memocard .memoCard .rp-memo-peek {
				position: absolute;
				inset: 0;
				pointer-events: none;
				display: flex;
				align-items: center;
				justify-content: center;
				z-index: 2;
				border-radius: 3px;
				background: rgba(14, 18, 14, 0.72);
				box-sizing: border-box;
			}
			#memocard .memoCard .rp-memo-peek > .cardSymbol {
				margin: 0 !important;
				position: static !important;
				pointer-events: none !important;
			}
			#memocard .memoCard .rp-memo-peek.rp-memo-pair {
				box-shadow: inset 0 0 0 2px #24f024, 0 0 6px rgba(36, 240, 36, 0.65);
			}
			#memocard .memoCard .rp-memo-peek.rp-memo-match-now {
				box-shadow: inset 0 0 0 3px #00e5ff, 0 0 12px rgba(0, 229, 255, 0.95);
				background: rgba(0, 45, 55, 0.65);
				opacity: 1 !important;
			}
		`;
		(document.head || document.documentElement).appendChild(st);
	}

	let currentMemoEl = null;
	let boardObserver = null;
	const remembered = new Map();
	let syncScheduled = false;
	let isApplying = false;

	function resetBoardState() {
		remembered.clear();
		if (boardObserver) {
			boardObserver.disconnect();
			boardObserver = null;
		}
	}

	function syncMemoBoard() {
		syncScheduled = false;
		if (!currentMemoEl || !currentMemoEl.isConnected) {
			resetBoardState();
			currentMemoEl = null;
			return;
		}

		ensureStyles();

		const cards = Array.from(currentMemoEl.querySelectorAll('.itemMap .memoCard'));
		if (!cards.length) return;

		for (const card of cards) {
			if (card.classList.contains('cardBlank')) {
				remembered.delete(card);
				continue;
			}
			const nativeSym = card.querySelector(':scope > .cardSymbol');
			if (nativeSym) {
				const bgPos = nativeSym.style.backgroundPosition || getComputedStyle(nativeSym).backgroundPosition;
				const bgImg = nativeSym.style.backgroundImage || '';
				if (bgPos && bgPos !== '0% 0%') {
					remembered.set(card, { bgPos, bgImg });
				} else if (bgPos) {
					remembered.set(card, { bgPos, bgImg });
				}
			}
		}

		const posCounts = new Map();
		const openPositions = [];
		for (const card of cards) {
			if (card.classList.contains('cardBlank')) continue;
			const info = remembered.get(card);
			if (info && info.bgPos) {
				posCounts.set(info.bgPos, (posCounts.get(info.bgPos) || 0) + 1);
				if (card.classList.contains('cardFront') && card.querySelector(':scope > .cardSymbol')) {
					openPositions.push(info.bgPos);
				}
			}
		}
		const activeOpenPos = (cfg.highlightActiveMatch && openPositions.length === 1) ? openPositions[0] : null;

		const opacityStr = String(clampOpacity(cfg.opacity));

		isApplying = true;
		try {
			for (const card of cards) {
				const existingPeek = card.querySelector(':scope > .rp-memo-peek');
				const isBlank = card.classList.contains('cardBlank');
				const hasNativeSym = !!card.querySelector(':scope > .cardSymbol');
				const info = remembered.get(card);
				const shouldShow = cfg.enabled && !isBlank && !hasNativeSym && card.classList.contains('cardBack') && info && info.bgPos;

				if (shouldShow) {
					card.classList.add('rp-memo-has-peek');
					let peek = existingPeek;
					let sym = peek ? peek.querySelector(':scope > .cardSymbol') : null;
					if (!peek) {
						peek = document.createElement('div');
						peek.className = 'rp-memo-peek';
						sym = document.createElement('div');
						sym.className = 'cardSymbol';
						peek.appendChild(sym);
						card.appendChild(peek);
					} else if (!sym) {
						sym = document.createElement('div');
						sym.className = 'cardSymbol';
						peek.appendChild(sym);
					}

					if (sym.style.backgroundPosition !== info.bgPos) {
						sym.style.backgroundPosition = info.bgPos;
					}
					if (info.bgImg && sym.style.backgroundImage !== info.bgImg) {
						sym.style.backgroundImage = info.bgImg;
					}
					if (peek.style.opacity !== opacityStr) {
						peek.style.opacity = opacityStr;
					}

					const isMatchNow = !!(activeOpenPos && info.bgPos === activeOpenPos);
					const isPair = !isMatchNow && cfg.highlightPairs && (posCounts.get(info.bgPos) || 0) >= 2;
					peek.classList.toggle('rp-memo-match-now', isMatchNow);
					peek.classList.toggle('rp-memo-pair', isPair);
				} else {
					if (existingPeek) existingPeek.remove();
					card.classList.remove('rp-memo-has-peek');
				}
			}
		} finally {
			isApplying = false;
		}
	}

	function scheduleSync() {
		if (syncScheduled) return;
		syncScheduled = true;
		requestAnimationFrame(syncMemoBoard);
	}

	function attachBoard(memoEl) {
		resetBoardState();
		currentMemoEl = memoEl;
		const target = memoEl.querySelector('.itemMap') || memoEl;
		boardObserver = new MutationObserver(() => {
			if (isApplying) return;
			scheduleSync();
		});
		boardObserver.observe(target, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ['class']
		});
		scheduleSync();
	}

	function checkMemoPresence() {
		const memoEl = document.getElementById('memocard');
		if (memoEl && memoEl !== currentMemoEl) {
			attachBoard(memoEl);
		} else if (!memoEl && currentMemoEl) {
			resetBoardState();
			currentMemoEl = null;
		}
	}

	function startObservers() {
		const target = document.querySelector('.alerts-layer') || document.body || document.documentElement;
		if (!target) return;

		if (W.__ROPUCH_PERF_OPT__ && W.__ROPUCH_DOM_HUB__) {
			W.__ROPUCH_DOM_HUB__.register('memo-solver', {
				isActive: () => Boolean(cfg.enabled),
				onTick: () => { if (!isApplying) checkMemoPresence(); }
			});
			W.__rpMemoSyncRoot = () => {
				if (cfg.enabled) checkMemoPresence();
				W.__ROPUCH_DOM_HUB__.sync();
			};
			W.__rpMemoSyncRoot();
			return;
		}

		let presenceScheduled = false;
		const schedulePresence = () => {
			if (presenceScheduled) return;
			presenceScheduled = true;
			requestAnimationFrame(() => {
				presenceScheduled = false;
				checkMemoPresence();
			});
		};

		const rootObserver = new MutationObserver(() => {
			if (isApplying || !cfg.enabled) return;
			schedulePresence();
		});
		W.__rpMemoSyncRoot = () => {
			if (!cfg.enabled) {
				rootObserver.disconnect();
				return;
			}
			rootObserver.observe(target, { childList: true, subtree: true });
			checkMemoPresence();
		};
		W.__rpMemoSyncRoot();
	}

	if (document.body) {
		startObservers();
	} else {
		document.addEventListener('DOMContentLoaded', startObservers, { once: true });
	}

	function renderSettingsPane(container) {
		container.innerHTML = '';

		const hdr = document.createElement('div');
		hdr.className = 'opt-header interface-element-header-3';
		hdr.textContent = 'Minigra - Memo (Memory Solver)';
		container.appendChild(hdr);

		const card = document.createElement('div');
		card.className = 'rp-card';

		const desc = document.createElement('div');
		desc.style.color = '#bdbdbd';
		desc.style.fontSize = '11px';
		desc.style.marginBottom = '8px';
		desc.textContent = 'Zapamiętuje odkryte karty w minigrze Memo i pozostawia ich obrazki widoczne na zakrytych polach, bez blokowania kliknięcia.';
		card.appendChild(desc);

		function addCheckbox(key, labelText) {
			const row = document.createElement('label');
			row.className = 'rp-check-row';

			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = !!cfg[key];
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				if (key === 'enabled' && W.__rpMemoSyncRoot) W.__rpMemoSyncRoot();
				scheduleSync();
			});

			const span = document.createElement('span');
			span.textContent = labelText;

			row.appendChild(cb);
			row.appendChild(span);
			card.appendChild(row);
		}

		addCheckbox('enabled', 'Pozostawiaj odkryte karty w minigrze Memo');
		addCheckbox('highlightPairs', 'Podświetlaj na zielono znane pary');
		addCheckbox('highlightActiveMatch', 'Wyróżniaj na niebiesko pasującą kartę do aktualnie odkrytej');

		const opRow = document.createElement('div');
		opRow.className = 'rp-row';
		opRow.style.marginTop = '8px';

		const opLabel = document.createElement('span');
		opLabel.textContent = 'Widoczność zapamiętanych kart:';

		const opSlider = document.createElement('input');
		opSlider.type = 'range';
		opSlider.min = '0.35';
		opSlider.max = '1';
		opSlider.step = '0.05';
		opSlider.value = String(clampOpacity(cfg.opacity));
		opSlider.style.width = '110px';

		const opVal = document.createElement('span');
		opVal.style.minWidth = '36px';
		opVal.textContent = `${Math.round(clampOpacity(cfg.opacity) * 100)}%`;

		opSlider.addEventListener('input', () => {
			cfg.opacity = clampOpacity(opSlider.value);
			opVal.textContent = `${Math.round(cfg.opacity * 100)}%`;
			saveCfg();
			scheduleSync();
		});

		opRow.appendChild(opLabel);
		opRow.appendChild(opSlider);
		opRow.appendChild(opVal);
		card.appendChild(opRow);

		container.appendChild(card);
		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'memo-solver',
			titlePl: 'Minigra - Memo',
			titleEn: 'Minigra - Memo',
			paneClass: 'rp-pane-memo-solver',
			keywords: ['minigra', 'memo', 'memory', 'karty', 'pary', 'solver', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); if (W.__rpMemoSyncRoot) W.__rpMemoSyncRoot(); scheduleSync(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();

// =============================================================================
// MODUŁ 14: [Ropuch] Minigra - Saper (v1.0.0)
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	const CFG_KEY = 'rp-saper-solver-cfg-v1';

	const DEFAULT_CFG = {
		enabled: false,
		showSafe: true,
		showMines: true,
		showProb: true
	};

	function loadCfg() {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			if (!raw) return { ...DEFAULT_CFG };
			const parsed = JSON.parse(raw);
			return {
				enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_CFG.enabled,
				showSafe: parsed.showSafe !== false,
				showMines: parsed.showMines !== false,
				showProb: parsed.showProb !== false
			};
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	}

	function saveCfg() {
		try {
			localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
		} catch (_) {}
	}

	const cfg = loadCfg();

	function ensureStyles() {
		if (document.getElementById('rp-saper-solver-css')) return;
		const st = document.createElement('style');
		st.id = 'rp-saper-solver-css';
		st.textContent = `
			#saper .jvl .rp-saper-mark {
				position: absolute;
				inset: 0;
				pointer-events: none;
				border-radius: 2px;
				box-sizing: border-box;
				z-index: 3;
			}
			#saper .jvl .rp-saper-mark.rp-saper-safe {
				background: rgba(36, 240, 36, 0.16);
				box-shadow: inset 0 0 0 2px #24f024, 0 0 6px rgba(36, 240, 36, 0.75);
			}
			#saper .jvl .rp-saper-mark.rp-saper-mine {
				background: rgba(190, 25, 25, 0.38);
				box-shadow: inset 0 0 0 2px rgba(255, 65, 65, 0.85);
			}
			#saper .jvl .rp-saper-mark.rp-saper-best {
				background: rgba(255, 210, 106, 0.16);
				box-shadow: inset 0 0 0 2px #ffd26a, 0 0 5px rgba(255, 210, 106, 0.7);
			}
			#saper .jvl .rp-saper-badge {
				position: absolute;
				top: 1px;
				right: 1px;
				padding: 0 2px;
				font-size: 9px;
				line-height: 11px;
				font-weight: bold;
				font-family: Arial, sans-serif;
				border-radius: 2px;
				pointer-events: none;
				text-shadow: 0 1px 1px #000;
			}
			#saper .jvl .rp-saper-mark.rp-saper-mine .rp-saper-badge {
				color: #ff9c9c;
				background: rgba(60, 0, 0, 0.75);
			}
			#saper .jvl .rp-saper-mark.rp-saper-guess .rp-saper-badge,
			#saper .jvl .rp-saper-mark.rp-saper-best .rp-saper-badge {
				color: #ffe28a;
				background: rgba(20, 18, 12, 0.82);
			}
		`;
		(document.head || document.documentElement).appendChild(st);
	}

	function parseClueFromTile(el) {
		const rawPos = el.style.backgroundPosition || getComputedStyle(el).backgroundPosition || '';
		const match = rawPos.match(/(-?\d+(?:\.\d+)?)\s*(?:px)?/);
		if (!match) return null;
		const x = parseFloat(match[1]);
		if (!Number.isFinite(x)) return null;
		const val = Math.round(-x / 30);
		if (val < 0 || val > 4) return null;
		return val;
	}

	function readBoard(saperEl) {
		const arrayEl = saperEl.querySelector('.array');
		if (!arrayEl) return null;

		const tileEls = Array.from(arrayEl.querySelectorAll('.jvl[id^="jevel_"]'));
		if (!tileEls.length) return null;

		const size = Math.round(Math.sqrt(tileEls.length));
		if (size * size !== tileEls.length || size < 2) return null;

		const cells = new Array(tileEls.length);
		let revealedGreen = 0;

		for (const el of tileEls) {
			const m = el.id.match(/^jevel_(\d+)$/);
			if (!m) return null;
			const idx = parseInt(m[1], 10);
			if (idx < 0 || idx >= tileEls.length) return null;

			let color = 'b';
			if (el.classList.contains('g')) {
				color = 'g';
				revealedGreen++;
			} else if (el.classList.contains('r')) {
				color = 'r';
			}

			cells[idx] = {
				idx,
				el,
				color,
				clue: parseClueFromTile(el)
			};
		}

		for (let i = 0; i < cells.length; i++) {
			if (!cells[i]) return null;
		}

		let targetTotalGreen = null;
		const leftEl = document.getElementById('_saper_fieldsleft');
		if (leftEl) {
			const rem = parseInt((leftEl.textContent || '').trim(), 10);
			if (Number.isFinite(rem) && rem >= 0) {
				targetTotalGreen = revealedGreen + rem;
			}
		}

		return { size, cells, targetTotalGreen };
	}

	function buildOrthoNeighbors(size) {
		const n = size * size;
		const neighbors = new Array(n);
		const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
		for (let i = 0; i < n; i++) {
			const r = Math.floor(i / size);
			const c = i % size;
			const list = [];
			for (const [dr, dc] of dirs) {
				const nr = r + dr;
				const nc = c + dc;
				if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
					list.push(nr * size + nc);
				}
			}
			neighbors[i] = list;
		}
		return neighbors;
	}

	function solveBoard(board, useGlobalSum) {
		const { size, cells, targetTotalGreen } = board;
		const n = size * size;
		const ortho = buildOrthoNeighbors(size);

		const initialState = new Int8Array(n);
		const constraints = [];
		const cellConstraintCount = new Int32Array(n);

		for (let i = 0; i < n; i++) {
			if (cells[i].color === 'g') initialState[i] = 1;
			else if (cells[i].color === 'r') initialState[i] = 0;
			else initialState[i] = -1;

			if (cells[i].clue !== null) {
				const nbrs = ortho[i];
				constraints.push({ nbrs, target: cells[i].clue });
				for (const nb of nbrs) cellConstraintCount[nb]++;
			}
		}

		const enforceTarget = useGlobalSum && targetTotalGreen !== null;
		const greenCounts = new Int32Array(n);
		let solutionCount = 0;
		const MAX_SOLUTIONS = 256;

		function propagate(state) {
			let changed = true;
			while (changed) {
				changed = false;
				for (let ci = 0; ci < constraints.length; ci++) {
					const { nbrs, target } = constraints[ci];
					let ones = 0;
					let unkCount = 0;
					for (let k = 0; k < nbrs.length; k++) {
						const v = state[nbrs[k]];
						if (v === 1) ones++;
						else if (v === -1) unkCount++;
					}
					if (ones > target || ones + unkCount < target) return false;
					if (unkCount > 0) {
						if (ones === target) {
							for (let k = 0; k < nbrs.length; k++) {
								if (state[nbrs[k]] === -1) {
									state[nbrs[k]] = 0;
									changed = true;
								}
							}
						} else if (ones + unkCount === target) {
							for (let k = 0; k < nbrs.length; k++) {
								if (state[nbrs[k]] === -1) {
									state[nbrs[k]] = 1;
									changed = true;
								}
							}
						}
					}
				}

				if (enforceTarget) {
					let totalOnes = 0;
					let totalUnk = 0;
					for (let i = 0; i < n; i++) {
						if (state[i] === 1) totalOnes++;
						else if (state[i] === -1) totalUnk++;
					}
					if (totalOnes > targetTotalGreen || totalOnes + totalUnk < targetTotalGreen) return false;
					if (totalUnk > 0) {
						if (totalOnes === targetTotalGreen) {
							for (let i = 0; i < n; i++) {
								if (state[i] === -1) {
									state[i] = 0;
									changed = true;
								}
							}
						} else if (totalOnes + totalUnk === targetTotalGreen) {
							for (let i = 0; i < n; i++) {
								if (state[i] === -1) {
									state[i] = 1;
									changed = true;
								}
							}
						}
					}
				}
			}
			return true;
		}

		function search(state) {
			if (solutionCount >= MAX_SOLUTIONS) return;
			if (!propagate(state)) return;

			let pick = -1;
			let bestScore = -1;
			for (let i = 0; i < n; i++) {
				if (state[i] === -1) {
					const score = cellConstraintCount[i];
					if (score > bestScore) {
						bestScore = score;
						pick = i;
					}
				}
			}

			if (pick === -1) {
				solutionCount++;
				for (let i = 0; i < n; i++) {
					if (state[i] === 1) greenCounts[i]++;
				}
				return;
			}

			const s1 = state.slice();
			s1[pick] = 1;
			search(s1);

			if (solutionCount >= MAX_SOLUTIONS) return;
			const s0 = state.slice();
			s0[pick] = 0;
			search(s0);
		}

		search(initialState);
		return { solutionCount, greenCounts };
	}

	let currentSaperEl = null;
	let boardObserver = null;
	let syncScheduled = false;
	let isApplying = false;

	function clearMarks(saperEl) {
		if (!saperEl) return;
		const marks = saperEl.querySelectorAll('.rp-saper-mark');
		for (const m of marks) m.remove();
	}

	function syncSaperBoard() {
		syncScheduled = false;
		if (!currentSaperEl || !currentSaperEl.isConnected) {
			if (boardObserver) {
				boardObserver.disconnect();
				boardObserver = null;
			}
			currentSaperEl = null;
			return;
		}

		ensureStyles();

		if (!cfg.enabled) {
			isApplying = true;
			try {
				clearMarks(currentSaperEl);
			} finally {
				isApplying = false;
			}
			return;
		}

		const board = readBoard(currentSaperEl);
		if (!board) return;

		let result = solveBoard(board, true);
		if (result.solutionCount === 0 && board.targetTotalGreen !== null) {
			result = solveBoard(board, false);
		}

		isApplying = true;
		try {
			clearMarks(currentSaperEl);
			if (result.solutionCount === 0) return;

			let hasCertainSafe = false;
			let bestGuessProb = 0;
			for (let i = 0; i < board.cells.length; i++) {
				const cell = board.cells[i];
				if (cell.color !== 'b') continue;
				const prob = result.greenCounts[i] / result.solutionCount;
				if (prob === 1) {
					hasCertainSafe = true;
					break;
				}
				if (prob > bestGuessProb) bestGuessProb = prob;
			}

			for (let i = 0; i < board.cells.length; i++) {
				const cell = board.cells[i];
				if (cell.color !== 'b') continue;

				const prob = result.greenCounts[i] / result.solutionCount;
				let cls = '';
				let badgeText = '';

				if (prob === 1) {
					if (!cfg.showSafe) continue;
					cls = 'rp-saper-safe';
				} else if (prob === 0) {
					if (!cfg.showMines) continue;
					cls = 'rp-saper-mine';
					badgeText = '✕';
				} else if (cfg.showProb) {
					const isBest = !hasCertainSafe && prob === bestGuessProb;
					cls = isBest ? 'rp-saper-best' : 'rp-saper-guess';
					badgeText = `${Math.round(prob * 100)}%`;
				} else {
					continue;
				}

				const mark = document.createElement('div');
				mark.className = `rp-saper-mark ${cls}`;
				if (badgeText) {
					const badge = document.createElement('span');
					badge.className = 'rp-saper-badge';
					badge.textContent = badgeText;
					mark.appendChild(badge);
				}
				cell.el.appendChild(mark);
			}
		} finally {
			isApplying = false;
		}
	}

	function scheduleSync() {
		if (syncScheduled) return;
		syncScheduled = true;
		requestAnimationFrame(syncSaperBoard);
	}

	function attachBoard(saperEl) {
		if (boardObserver) {
			boardObserver.disconnect();
			boardObserver = null;
		}
		currentSaperEl = saperEl;
		const target = saperEl.querySelector('.array') || saperEl;
		boardObserver = new MutationObserver(() => {
			if (isApplying) return;
			scheduleSync();
		});
		boardObserver.observe(target, {
			childList: true,
			subtree: false
		});
		scheduleSync();
	}

	function checkSaperPresence() {
		const saperEl = document.getElementById('saper');
		if (saperEl && saperEl !== currentSaperEl) {
			attachBoard(saperEl);
		} else if (!saperEl && currentSaperEl) {
			if (boardObserver) {
				boardObserver.disconnect();
				boardObserver = null;
			}
			currentSaperEl = null;
		}
	}

	function startObservers() {
		const target = document.querySelector('.alerts-layer') || document.body || document.documentElement;
		if (!target) return;

		if (W.__ROPUCH_PERF_OPT__ && W.__ROPUCH_DOM_HUB__) {
			W.__ROPUCH_DOM_HUB__.register('saper-solver', {
				isActive: () => Boolean(cfg.enabled),
				onTick: () => { if (!isApplying) checkSaperPresence(); }
			});
			W.__rpSaperSyncRoot = () => {
				if (cfg.enabled) checkSaperPresence();
				W.__ROPUCH_DOM_HUB__.sync();
			};
			W.__rpSaperSyncRoot();
			return;
		}

		let presenceScheduled = false;
		const schedulePresence = () => {
			if (presenceScheduled) return;
			presenceScheduled = true;
			requestAnimationFrame(() => {
				presenceScheduled = false;
				checkSaperPresence();
			});
		};

		const rootObserver = new MutationObserver(() => {
			if (isApplying || !cfg.enabled) return;
			schedulePresence();
		});
		W.__rpSaperSyncRoot = () => {
			if (!cfg.enabled) {
				rootObserver.disconnect();
				return;
			}
			rootObserver.observe(target, { childList: true, subtree: true });
			checkSaperPresence();
		};
		W.__rpSaperSyncRoot();
	}

	if (document.body) {
		startObservers();
	} else {
		document.addEventListener('DOMContentLoaded', startObservers, { once: true });
	}

	function renderSettingsPane(container) {
		container.innerHTML = '';

		const hdr = document.createElement('div');
		hdr.className = 'opt-header interface-element-header-3';
		hdr.textContent = 'Minigra - Saper (Solver)';
		container.appendChild(hdr);

		const card = document.createElement('div');
		card.className = 'rp-card';

		const desc = document.createElement('div');
		desc.style.color = '#bdbdbd';
		desc.style.fontSize = '11px';
		desc.style.marginBottom = '8px';
		desc.textContent = 'Analizuje cyfry na kryształach (sąsiedztwo góra/dół/lewo/prawo) i podświetla pewne zielone oraz czerwone pola.';
		card.appendChild(desc);

		function addCheckbox(key, labelText) {
			const row = document.createElement('label');
			row.className = 'rp-check-row';

			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = !!cfg[key];
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				if (key === 'enabled' && W.__rpSaperSyncRoot) W.__rpSaperSyncRoot();
				scheduleSync();
			});

			const span = document.createElement('span');
			span.textContent = labelText;

			row.appendChild(cb);
			row.appendChild(span);
			card.appendChild(row);
		}

		addCheckbox('enabled', 'Włącz solver minigry Saper');
		addCheckbox('showSafe', 'Podświetlaj na zielono pewne kryształy');
		addCheckbox('showMines', 'Oznaczaj na czerwono pewne pułapki (✕)');
		addCheckbox('showProb', 'Pokazuj % szansy przy polach niejednoznacznych');

		container.appendChild(card);
		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'saper-solver',
			titlePl: 'Minigra - Saper',
			titleEn: 'Minigra - Saper',
			paneClass: 'rp-pane-saper-solver',
			keywords: ['minigra', 'saper', 'minesweeper', 'krysztaly', 'diamenty', 'solver', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); if (W.__rpSaperSyncRoot) W.__rpSaperSyncRoot(); scheduleSync(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();

// =============================================================================
// MODUŁ 15: [Ropuch] Minigra - Mastermind (v1.0.0)
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	const CFG_KEY = 'rp-mastermind-solver-cfg-v1';
	const MAX_ENUM_CODES = 10000;
	const MAX_FULL_MINIMAX_CODES = 2000;
	const MAX_MINIMAX_CANDIDATES = 250;
	const AUTO_OPEN_DELAY_MS = 400;

	const DEFAULT_CFG = {
		enabled: false,
		showHint: true,
		showStatus: true,
		autoSelect: false,
		autoOpen: false
	};

	function loadCfg() {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			if (!raw) return { ...DEFAULT_CFG };
			const parsed = JSON.parse(raw);
			return {
				enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_CFG.enabled,
				showHint: parsed.showHint !== false,
				showStatus: parsed.showStatus !== false,
				autoSelect: parsed.autoSelect === true,
				autoOpen: parsed.autoOpen === true
			};
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	}

	function saveCfg() {
		try {
			localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
		} catch (_) {}
	}

	const cfg = loadCfg();

	function ensureStyles() {
		if (document.getElementById('rp-mastermind-solver-css')) return;
		const st = document.createElement('style');
		st.id = 'rp-mastermind-solver-css';
		st.textContent = `
			#mastermind .colorMatrix .cBox.rp-mm-hint {
				opacity: 0.92 !important;
				box-shadow: inset 0 0 0 2px #24f024, 0 0 8px rgba(36, 240, 36, 0.85) !important;
				position: absolute;
			}
			#mastermind .colorMatrix .cBox.rp-mm-hint.active {
				opacity: 1 !important;
				box-shadow: inset 0 0 0 2px #ffd26a, 0 0 10px rgba(255, 210, 106, 0.9) !important;
			}
			#mastermind .colorMatrix .cBox .rp-mm-dot {
				position: absolute;
				top: 2px;
				right: 2px;
				width: 10px;
				height: 10px;
				border-radius: 50%;
				background: #143d14;
				border: 1px solid #24f024;
				color: #7dff7d;
				font-size: 8px;
				font-weight: 700;
				line-height: 8px;
				text-align: center;
				pointer-events: none;
				z-index: 4;
			}
			#mastermind .rp-mm-status {
				position: absolute;
				bottom: 8px;
				left: 50%;
				transform: translateX(-50%);
				z-index: 20;
				display: flex;
				align-items: center;
				gap: 8px;
				padding: 4px 10px;
				background: rgba(18, 16, 14, 0.92);
				border: 1px solid #7d6b47;
				border-radius: 4px;
				box-shadow: 0 2px 8px rgba(0, 0, 0, 0.65);
				color: #f0e4c8;
				font-family: Tahoma, Verdana, Arial, sans-serif;
				font-size: 11px;
				white-space: nowrap;
				pointer-events: auto;
			}
			#mastermind .rp-mm-status.rp-mm-solved {
				border-color: #24f024;
				color: #9dff9d;
			}
			#mastermind .rp-mm-status.rp-mm-warn {
				border-color: #ff6b6b;
				color: #ffb3b3;
			}
			#mastermind .rp-mm-btn {
				background: linear-gradient(180deg, #3c5d2f 0%, #243b1b 100%);
				border: 1px solid #6fa857;
				border-radius: 3px;
				color: #efffdf;
				font-size: 10px;
				font-weight: bold;
				padding: 2px 8px;
				cursor: pointer;
				line-height: 14px;
			}
			#mastermind .rp-mm-btn:hover {
				background: linear-gradient(180deg, #4b743b 0%, #2f4d23 100%);
			}
			#mastermind .rp-mm-btn:disabled {
				opacity: 0.45;
				cursor: default;
			}
		`;
		document.head.appendChild(st);
	}

	function parseBoard(mmEl) {
		const matrixEl = mmEl.querySelector('.colorMatrix');
		if (!matrixEl) return null;

		const boxEls = matrixEl.querySelectorAll('.cBox');
		if (!boxEls.length) return null;

		const colors = [];
		const colorSet = new Set();
		const colSet = new Set();
		const boxMap = new Map();

		for (let i = 0; i < boxEls.length; i++) {
			const el = boxEls[i];
			const boxAttr = el.getAttribute('box') || '';
			const sep = boxAttr.lastIndexOf('_');
			if (sep <= 0) continue;
			const color = boxAttr.slice(0, sep);
			const col = Number(boxAttr.slice(sep + 1));
			if (!color || !Number.isInteger(col) || col < 0) continue;

			if (!colorSet.has(color)) {
				colorSet.add(color);
				colors.push(color);
			}
			colSet.add(col);
			boxMap.set(`${col}:${color}`, el);
		}

		const columns = Array.from(colSet).sort((a, b) => a - b);
		if (!colors.length || !columns.length) return null;

		const colorToIdx = new Map();
		colors.forEach((c, idx) => colorToIdx.set(c, idx));

		const attempts = [];
		const attemptEls = mmEl.querySelectorAll('.attemptList .attempt');
		for (let i = 0; i < attemptEls.length; i++) {
			const row = attemptEls[i];
			const miniEls = row.querySelectorAll('.mini_cBox');
			const code = [];
			for (let j = 0; j < miniEls.length; j++) {
				const clsList = miniEls[j].classList;
				let found = -1;
				for (let k = 0; k < clsList.length; k++) {
					const cls = clsList[k];
					if (cls === 'mini_cBox') continue;
					if (colorToIdx.has(cls)) {
						found = colorToIdx.get(cls);
						break;
					}
				}
				if (found >= 0) code.push(found);
			}

			let a = null;
			let b = null;
			const infoSpans = row.querySelectorAll('.step_info span');
			for (let j = 0; j < infoSpans.length; j++) {
				const txt = (infoSpans[j].textContent || '').trim();
				const m = txt.match(/^([AB])\s*:\s*(\d+)$/i);
				if (!m) continue;
				const letter = m[1].toUpperCase();
				const val = Number(m[2]);
				if (letter === 'A') a = val;
				else if (letter === 'B') b = val;
			}

			if (code.length === columns.length && a !== null && b !== null) {
				attempts.push({ code, a, b });
			}
		}

		let triesLeft = null;
		const infoCEl = mmEl.querySelector('.infoPanel .infoC span');
		if (infoCEl) {
			const t = Number((infoCEl.textContent || '').trim());
			if (Number.isFinite(t)) triesLeft = t;
		}

		return {
			colors,
			columns,
			numColors: colors.length,
			numCols: columns.length,
			boxMap,
			attempts,
			triesLeft
		};
	}

	function scoreCodes(guess, secret, numColors) {
		const len = guess.length;
		let exact = 0;
		const gCount = new Int16Array(numColors);
		const sCount = new Int16Array(numColors);
		for (let i = 0; i < len; i++) {
			const g = guess[i];
			const s = secret[i];
			if (g === s) {
				exact++;
			} else {
				gCount[g]++;
				sCount[s]++;
			}
		}
		let partial = 0;
		for (let c = 0; c < numColors; c++) {
			partial += gCount[c] < sCount[c] ? gCount[c] : sCount[c];
		}
		return exact * (len + 1) + partial;
	}

	function generateAllCodes(numColors, numCols) {
		const total = Math.pow(numColors, numCols);
		const list = new Array(total);
		for (let idx = 0; idx < total; idx++) {
			let n = idx;
			const code = new Int8Array(numCols);
			for (let pos = numCols - 1; pos >= 0; pos--) {
				code[pos] = n % numColors;
				n = (n / numColors) | 0;
			}
			list[idx] = code;
		}
		return list;
	}

	function solveBoard(board) {
		const { numColors, numCols, attempts } = board;
		const lastAttempt = attempts.length ? attempts[attempts.length - 1] : null;
		if (lastAttempt && lastAttempt.a === numCols) {
			return { status: 'solved', candidatesCount: 1, guess: lastAttempt.code };
		}

		const totalSpace = Math.pow(numColors, numCols);
		if (!Number.isFinite(totalSpace) || totalSpace > MAX_ENUM_CODES) {
			return { status: 'too_large', candidatesCount: 0, guess: null };
		}

		const allCodes = generateAllCodes(numColors, numCols);
		const candidates = [];
		for (let i = 0; i < allCodes.length; i++) {
			const code = allCodes[i];
			let ok = true;
			for (let j = 0; j < attempts.length; j++) {
				const att = attempts[j];
				const expected = att.a * (numCols + 1) + att.b;
				if (scoreCodes(att.code, code, numColors) !== expected) {
					ok = false;
					break;
				}
			}
			if (ok) candidates.push(code);
		}

		if (candidates.length === 0) {
			return { status: 'inconsistent', candidatesCount: 0, guess: null };
		}
		if (candidates.length === 1) {
			return { status: 'found', candidatesCount: 1, guess: candidates[0] };
		}

		// Szybkie otwarcie dla bardzo dużych przestrzeni (np. 6^4 = 1296)
		if (attempts.length === 0 && allCodes.length > 500) {
			const opener = new Int8Array(numCols);
			for (let p = 0; p < numCols; p++) {
				opener[p] = numColors >= 2 ? Math.floor(p / 2) % numColors : 0;
			}
			return { status: 'guess', candidatesCount: candidates.length, guess: opener };
		}

		const candKeySet = new Set();
		for (let i = 0; i < candidates.length; i++) {
			const c = candidates[i];
			let key = 0;
			for (let p = 0; p < numCols; p++) key = key * numColors + c[p];
			candKeySet.add(key);
		}

		const searchPool =
			allCodes.length <= MAX_FULL_MINIMAX_CODES && candidates.length <= MAX_MINIMAX_CANDIDATES
				? allCodes
				: candidates;

		const bucketSize = (numCols + 1) * (numCols + 1);
		const buckets = new Int32Array(bucketSize);
		let bestGuess = candidates[0];
		let bestWorst = Infinity;
		let bestIsCand = true;

		const sampleLimit = searchPool.length;
		for (let i = 0; i < sampleLimit; i++) {
			const g = searchPool[i];
			buckets.fill(0);
			let worst = 0;
			for (let j = 0; j < candidates.length; j++) {
				const score = scoreCodes(g, candidates[j], numColors);
				const cnt = ++buckets[score];
				if (cnt > worst) {
					worst = cnt;
					if (worst > bestWorst) break;
				}
			}

			let gKey = 0;
			for (let p = 0; p < numCols; p++) gKey = gKey * numColors + g[p];
			const isCand = candKeySet.has(gKey);

			if (worst < bestWorst || (worst === bestWorst && isCand && !bestIsCand)) {
				bestWorst = worst;
				bestGuess = g;
				bestIsCand = isCand;
				if (worst === 1 && isCand) break;
			}
		}

		return { status: 'guess', candidatesCount: candidates.length, guess: bestGuess };
	}

	let currentMmEl = null;
	let boardObserver = null;
	let isApplying = false;
	let syncScheduled = false;
	let lastAutoStep = -1;
	let autoOpenTimer = null;

	function cancelAutoOpen() {
		if (autoOpenTimer !== null) {
			clearTimeout(autoOpenTimer);
			autoOpenTimer = null;
		}
	}

	function clearMarks(mmEl) {
		if (!mmEl) return;
		const hints = mmEl.querySelectorAll('.rp-mm-hint');
		for (let i = 0; i < hints.length; i++) hints[i].classList.remove('rp-mm-hint');
		const dots = mmEl.querySelectorAll('.rp-mm-dot');
		for (let i = 0; i < dots.length; i++) dots[i].remove();
	}

	function removeStatus(mmEl) {
		if (!mmEl) return;
		const st = mmEl.querySelector('.rp-mm-status');
		if (st) st.remove();
	}

	function selectCodeInBoard(board, guess) {
		if (!board || !guess) return false;
		let allOk = true;
		for (let pos = 0; pos < board.numCols; pos++) {
			const col = board.columns[pos];
			const color = board.colors[guess[pos]];
			const el = board.boxMap.get(`${col}:${color}`);
			if (!el) {
				allOk = false;
				continue;
			}
			if (!el.classList.contains('active')) {
				el.click();
			}
		}
		return allOk;
	}

	function renderStatus(mmEl, board, result) {
		if (!cfg.showStatus) {
			removeStatus(mmEl);
			return;
		}
		const wrapper = mmEl.querySelector('.gameWrapper') || mmEl;
		let bar = mmEl.querySelector('.rp-mm-status');
		if (!bar) {
			bar = document.createElement('div');
			bar.className = 'rp-mm-status';
			wrapper.appendChild(bar);
		}
		bar.classList.remove('rp-mm-solved', 'rp-mm-warn');

		let text = '';
		let canSelect = false;

		if (result.status === 'solved') {
			bar.classList.add('rp-mm-solved');
			text = 'Kod odgadnięty!';
		} else if (result.status === 'found') {
			bar.classList.add('rp-mm-solved');
			text = 'Pewny kod! (1 możliwość)';
			canSelect = true;
		} else if (result.status === 'guess') {
			text = `Możliwości: ${result.candidatesCount} · Próba ${board.attempts.length + 1}`;
			canSelect = true;
		} else if (result.status === 'inconsistent') {
			bar.classList.add('rp-mm-warn');
			text = 'Sprzeczne wyniki A/B';
		} else if (result.status === 'too_large') {
			bar.classList.add('rp-mm-warn');
			text = 'Za duża plansza';
		}

		let textEl = bar.querySelector('.rp-mm-text');
		if (!textEl) {
			textEl = document.createElement('span');
			textEl.className = 'rp-mm-text';
			bar.appendChild(textEl);
		}
		textEl.textContent = text;

		let btnEl = bar.querySelector('.rp-mm-btn');
		if (canSelect && result.guess) {
			if (!btnEl) {
				btnEl = document.createElement('button');
				btnEl.type = 'button';
				btnEl.className = 'rp-mm-btn';
				btnEl.textContent = 'Zaznacz';
				bar.appendChild(btnEl);
			}
			btnEl.onclick = (e) => {
				e.stopPropagation();
				const fresh = parseBoard(mmEl);
				if (fresh) {
					const freshRes = solveBoard(fresh);
					if (freshRes.guess) selectCodeInBoard(fresh, freshRes.guess);
				}
			};
		} else if (btnEl) {
			btnEl.remove();
		}
	}

	function syncBoard() {
		syncScheduled = false;
		if (!currentMmEl || !currentMmEl.isConnected) {
			cancelAutoOpen();
			if (boardObserver) {
				boardObserver.disconnect();
				boardObserver = null;
			}
			currentMmEl = null;
			lastAutoStep = -1;
			return;
		}

		if (!cfg.enabled) {
			cancelAutoOpen();
			isApplying = true;
			clearMarks(currentMmEl);
			removeStatus(currentMmEl);
			isApplying = false;
			return;
		}

		ensureStyles();
		const board = parseBoard(currentMmEl);
		if (!board) {
			isApplying = true;
			clearMarks(currentMmEl);
			removeStatus(currentMmEl);
			isApplying = false;
			return;
		}

		// Reset stanu auto-ruchu, gdy pojawi się nowa gra
		if (board.attempts.length < lastAutoStep) {
			lastAutoStep = -1;
			cancelAutoOpen();
		}

		const result = solveBoard(board);

		isApplying = true;
		clearMarks(currentMmEl);
		if (cfg.showHint && result.guess && result.status !== 'solved') {
			for (let pos = 0; pos < board.numCols; pos++) {
				const col = board.columns[pos];
				const color = board.colors[result.guess[pos]];
				const el = board.boxMap.get(`${col}:${color}`);
				if (!el) continue;
				el.classList.add('rp-mm-hint');
				const dot = document.createElement('span');
				dot.className = 'rp-mm-dot';
				dot.textContent = '✓';
				el.appendChild(dot);
			}
		}
		renderStatus(currentMmEl, board, result);
		isApplying = false;

		const stepCount = board.attempts.length;
		const canAutoAct =
			(cfg.autoSelect || cfg.autoOpen) &&
			result.guess &&
			(result.status === 'guess' || result.status === 'found') &&
			(board.triesLeft === null || board.triesLeft > 0) &&
			stepCount !== lastAutoStep;

		if (canAutoAct) {
			lastAutoStep = stepCount;
			const mmRef = currentMmEl;
			const guessCopy = Int8Array.from(result.guess);
			const selectedAll = selectCodeInBoard(board, guessCopy);

			if (cfg.autoOpen && selectedAll) {
				cancelAutoOpen();
				autoOpenTimer = setTimeout(() => {
					autoOpenTimer = null;
					if (!cfg.enabled || !cfg.autoOpen || currentMmEl !== mmRef || !mmRef.isConnected) return;
					const latest = parseBoard(mmRef);
					if (!latest || latest.attempts.length !== stepCount) return;
					if (latest.triesLeft !== null && latest.triesLeft <= 0) return;
					const sendBtn = mmRef.querySelector('.infoPanel .sendButton');
					if (sendBtn) sendBtn.click();
				}, AUTO_OPEN_DELAY_MS);
			}
		}
	}

	function scheduleSync() {
		if (syncScheduled) return;
		syncScheduled = true;
		requestAnimationFrame(syncBoard);
	}

	function attachBoard(mmEl) {
		cancelAutoOpen();
		if (boardObserver) {
			boardObserver.disconnect();
			boardObserver = null;
		}
		currentMmEl = mmEl;
		lastAutoStep = -1;
		boardObserver = new MutationObserver(() => {
			if (isApplying) return;
			scheduleSync();
		});
		const attemptList = mmEl.querySelector('.attemptList');
		if (attemptList) {
			boardObserver.observe(attemptList, { childList: true, subtree: true });
		}
		const infoPanel = mmEl.querySelector('.infoPanel');
		if (infoPanel) {
			boardObserver.observe(infoPanel, { childList: true, subtree: true, characterData: true });
		}
		if (!attemptList && !infoPanel) {
			boardObserver.observe(mmEl, { childList: true, subtree: true });
		}
		scheduleSync();
	}

	function checkPresence() {
		const mmEl = document.getElementById('mastermind');
		if (mmEl && mmEl !== currentMmEl) {
			attachBoard(mmEl);
		} else if (!mmEl && currentMmEl) {
			cancelAutoOpen();
			if (boardObserver) {
				boardObserver.disconnect();
				boardObserver = null;
			}
			currentMmEl = null;
			lastAutoStep = -1;
		}
	}

	function startObservers() {
		const target = document.querySelector('.alerts-layer') || document.body || document.documentElement;
		if (!target) return;

		if (W.__ROPUCH_PERF_OPT__ && W.__ROPUCH_DOM_HUB__) {
			W.__ROPUCH_DOM_HUB__.register('mastermind-solver', {
				isActive: () => Boolean(cfg.enabled),
				onTick: () => { if (!isApplying) checkPresence(); }
			});
			W.__rpMmSyncRoot = () => {
				if (cfg.enabled) checkPresence();
				W.__ROPUCH_DOM_HUB__.sync();
			};
			W.__rpMmSyncRoot();
			return;
		}

		let presenceScheduled = false;
		const schedulePresence = () => {
			if (presenceScheduled) return;
			presenceScheduled = true;
			requestAnimationFrame(() => {
				presenceScheduled = false;
				checkPresence();
			});
		};

		const rootObserver = new MutationObserver(() => {
			if (isApplying || !cfg.enabled) return;
			schedulePresence();
		});
		W.__rpMmSyncRoot = () => {
			if (!cfg.enabled) {
				rootObserver.disconnect();
				return;
			}
			rootObserver.observe(target, { childList: true, subtree: true });
			checkPresence();
		};
		W.__rpMmSyncRoot();
	}

	if (document.body) {
		startObservers();
	} else {
		document.addEventListener('DOMContentLoaded', startObservers, { once: true });
	}

	function renderSettingsPane(container) {
		container.innerHTML = '';

		const hdr = document.createElement('div');
		hdr.className = 'opt-header interface-element-header-3';
		hdr.textContent = 'Minigra - Mastermind (Solver)';
		container.appendChild(hdr);

		const card = document.createElement('div');
		card.className = 'rp-card';

		const desc = document.createElement('div');
		desc.style.color = '#bdbdbd';
		desc.style.fontSize = '11px';
		desc.style.marginBottom = '8px';
		desc.textContent = 'Czyta historię prób i podpowiedzi A/B z okna minigry, po czym wyznacza optymalny następny kod (minimax Knutha — dla 3×4 rozwiązuje max w 4 próbach).';
		card.appendChild(desc);

		function addCheckbox(key, labelText) {
			const row = document.createElement('label');
			row.className = 'rp-check-row';

			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = !!cfg[key];
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				if (key === 'autoOpen' && cb.checked) {
					cfg.autoSelect = true;
				}
				saveCfg();
				lastAutoStep = -1;
				cancelAutoOpen();
				if (key === 'enabled' && W.__rpMmSyncRoot) W.__rpMmSyncRoot();
				scheduleSync();
				if (key === 'autoOpen' && cb.checked) {
					renderSettingsPane(container);
				}
			});

			const span = document.createElement('span');
			span.textContent = labelText;

			row.appendChild(cb);
			row.appendChild(span);
			card.appendChild(row);
		}

		addCheckbox('enabled', 'Włącz solver minigry Mastermind');
		addCheckbox('showHint', 'Podświetlaj sugerowane pola na planszy (zielona ramka ✓)');
		addCheckbox('showStatus', 'Pokazuj pasek z liczbą możliwości i przyciskiem „Zaznacz”');
		addCheckbox('autoSelect', 'Automatycznie zaznaczaj sugerowany kod po każdej próbie');
		addCheckbox('autoOpen', 'Automatycznie klikaj „Open” po zaznaczeniu (testowe)');

		container.appendChild(card);
		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'mastermind-solver',
			titlePl: 'Minigra - Mastermind',
			titleEn: 'Minigra - Mastermind',
			paneClass: 'rp-pane-mastermind-solver',
			keywords: ['minigra', 'mastermind', 'kod', 'kolory', 'solver', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); lastAutoStep = -1; cancelAutoOpen(); if (W.__rpMmSyncRoot) W.__rpMmSyncRoot(); scheduleSync(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();

// =============================================================================
// MODUŁ 16: [Ropuch] Minigra - Układanki 3×3 / Deski / Obrazy (v1.1.0)
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	const CFG_KEY = 'rp-puzzle-swap-cfg-v1';
	const STYLE_ID = 'rp-puzzle-swap-styles';
	const STATUS_CLASS = 'rp-puzzle-swap-status';
	const BADGE_CLASS = 'rp-puzzle-swap-badge';
	const EMPTY = -1;

	const SLOT_LABELS_PL = [
		'lewo, góra',
		'środek, góra',
		'prawo, góra',
		'lewo, środek',
		'środek, środek',
		'prawo, środek',
		'lewo, dół',
		'środek, dół',
		'prawo, dół'
	];

	const DEFAULT_CFG = {
		enabled: false,
		highlightAnswer: true,
		highlightGrid: true,
		showStatus: true,
		showStepButton: true,
		moveToTop: true
	};

	function loadCfg() {
		try {
			const raw = localStorage.getItem(CFG_KEY);
			if (!raw) return { ...DEFAULT_CFG };
			const parsed = JSON.parse(raw);
			return {
				enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_CFG.enabled,
				highlightAnswer: parsed.highlightAnswer !== false,
				highlightGrid: parsed.highlightGrid !== false,
				showStatus: parsed.showStatus !== false,
				showStepButton: parsed.showStepButton !== false,
				moveToTop: parsed.moveToTop !== false
			};
		} catch (_) {
			return { ...DEFAULT_CFG };
		}
	}

	function saveCfg() {
		try {
			localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
		} catch (_) {}
	}

	const cfg = loadCfg();
	let isApplying = false;
	let syncScheduled = false;
	let dialogueObserver = null;
	let observedDialogueEl = null;

	function ensureStyles() {
		if (document.getElementById(STYLE_ID)) return;
		const st = document.createElement('style');
		st.id = STYLE_ID;
		st.textContent = `
			.${STATUS_CLASS} {
				margin: 6px auto 4px;
				padding: 5px 8px;
				max-width: 380px;
				background: rgba(16, 22, 20, 0.9);
				border: 1px solid #4d6b57;
				border-radius: 4px;
				color: #e6efe9;
				font-size: 11px;
				line-height: 1.35;
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				flex-wrap: wrap;
				box-sizing: border-box;
			}
			.${STATUS_CLASS} .rp-ps-info {
				display: flex;
				flex-direction: column;
				gap: 1px;
			}
			.${STATUS_CLASS} .rp-ps-title {
				color: #ffd26a;
				font-weight: bold;
			}
			.${STATUS_CLASS} .rp-ps-next {
				color: #6ef095;
				font-weight: bold;
			}
			.${STATUS_CLASS} .rp-ps-done {
				color: #6ef095;
				font-weight: bold;
			}
			.${STATUS_CLASS} .rp-ps-btn {
				background: linear-gradient(180deg, #2d6f43 0%, #1e4d2e 100%);
				border: 1px solid #59c97e;
				color: #f4fff7;
				border-radius: 3px;
				padding: 3px 9px;
				font-size: 11px;
				font-weight: bold;
				cursor: pointer;
				white-space: nowrap;
			}
			.${STATUS_CLASS} .rp-ps-btn:hover {
				background: linear-gradient(180deg, #378752 0%, #246138 100%);
			}
			.rp-ps-img-target {
				outline: 2px solid #49e07a !important;
				outline-offset: -2px;
				box-shadow: 0 0 8px rgba(73, 224, 122, 0.85) !important;
				position: relative;
				z-index: 2;
			}
			.rp-ps-img-lone {
				outline: 2px solid #ffd26a !important;
				outline-offset: -2px;
				box-shadow: 0 0 8px rgba(255, 210, 106, 0.75) !important;
				position: relative;
				z-index: 2;
			}
			.rp-ps-answer-next {
				background: rgba(45, 140, 78, 0.28) !important;
				box-shadow: inset 3px 0 0 #49e07a, inset 0 0 0 1px rgba(73, 224, 122, 0.45) !important;
				border-radius: 3px;
			}
			.rp-ps-answers-flex {
				display: flex !important;
				flex-direction: column !important;
			}
			.rp-ps-answers-flex > .rp-ps-answer-top {
				order: -1 !important;
			}
			.${BADGE_CLASS} {
				display: inline-block;
				margin-left: 6px;
				padding: 0 5px;
				font-size: 10px;
				font-weight: bold;
				line-height: 15px;
				color: #0d2114;
				background: #5ee68a;
				border-radius: 3px;
				vertical-align: middle;
			}
		`;
		(document.head || document.documentElement).appendChild(st);
	}

	const COL_MAP = {
		lewo: 0, lewy: 0, lewej: 0, left: 0,
		srodek: 1, środku: 1, środek: 1, center: 1, centre: 1, middle: 1, mid: 1,
		prawo: 2, prawy: 2, prawej: 2, right: 2
	};
	const ROW_MAP = {
		gora: 0, góra: 0, gorny: 0, górny: 0, top: 0, upper: 0,
		srodek: 1, środku: 1, środek: 1, center: 1, centre: 1, middle: 1, mid: 1,
		dol: 2, dół: 2, dolny: 2, bottom: 2, lower: 2
	};
	const ROW_ONLY_KEYS = new Set(['gora', 'góra', 'gorny', 'górny', 'top', 'upper', 'dol', 'dół', 'dolny', 'bottom', 'lower']);
	const BLANK_TILE_RE = /(?:^|[-_/])(czarny|czarne|black|szary|szare|gray|grey|pusty|puste|empty|blank|spacer|transparent|przezroczyst[yae]|nic|tlo|bg)(?=\.[a-z0-9]+(?:[?#]|$))/i;
	const TILE_PAIR_RE = /(?:^|[-_/])(lewo|lewy|lewej|srodek|środek|środku|prawo|prawy|prawej|gora|góra|gorny|górny|dol|dół|dolny|left|center|centre|middle|mid|right|top|upper|bottom|lower)[-_](lewo|lewy|lewej|srodek|środek|środku|prawo|prawy|prawej|gora|góra|gorny|górny|dol|dół|dolny|left|center|centre|middle|mid|right|top|upper|bottom|lower)(?=\.[a-z0-9]+(?:[?#]|$))/i;
	const TILE_CENTER_RE = /(?:^|[-_/])(srodek|środek|środku|center|centre|middle|mid)(?=\.[a-z0-9]+(?:[?#]|$))/i;

	function isBlankTileSrc(src) {
		if (!src || typeof src !== 'string') return false;
		return BLANK_TILE_RE.test(src);
	}

	function parseTileIndex(src) {
		if (!src || typeof src !== 'string') return EMPTY;
		if (isBlankTileSrc(src)) return EMPTY;
		const m = src.match(TILE_PAIR_RE);
		if (m) {
			const a = m[1].toLowerCase();
			const b = m[2].toLowerCase();
			let col;
			let row;
			if (ROW_ONLY_KEYS.has(a)) {
				row = ROW_MAP[a];
				col = COL_MAP[b];
			} else {
				col = COL_MAP[a];
				row = ROW_MAP[b];
			}
			if (col !== undefined && row !== undefined) return row * 3 + col;
		}
		if (TILE_CENTER_RE.test(src)) return 4;
		return EMPTY;
	}

	function getImgFloat(img) {
		const fl = (img.style && img.style.float ? img.style.float : '').toLowerCase();
		if (fl === 'left' || fl === 'right') return fl;
		const styleAttr = (img.getAttribute && img.getAttribute('style')) || '';
		const m = styleAttr.match(/float\s*:\s*(left|right)/i);
		if (m) return m[1].toLowerCase();
		const align = ((img.getAttribute && img.getAttribute('align')) || '').toLowerCase();
		if (align === 'left' || align === 'right') return align;
		return '';
	}

	function collectBoardRows(centerEl) {
		const rows = [];
		let current = [];
		const flush = () => {
			if (current.length > 0) {
				rows.push(current);
				current = [];
			}
		};
		const walk = (parent) => {
			for (const node of parent.childNodes) {
				if (node.nodeType !== 1) continue;
				const tag = node.tagName;
				if (tag === 'BR') {
					flush();
				} else if (tag === 'IMG') {
					current.push(node);
				} else if (tag === 'DIV' || tag === 'P' || tag === 'TR') {
					flush();
					walk(node);
					flush();
				} else {
					walk(node);
				}
			}
		};
		walk(centerEl);
		flush();
		if (rows.length === 1) {
			if (rows[0].length === 15) {
				return [rows[0].slice(0, 5), rows[0].slice(5, 10), rows[0].slice(10, 15)];
			}
			if (rows[0].length === 9) {
				return [rows[0].slice(0, 3), rows[0].slice(3, 6), rows[0].slice(6, 9)];
			}
		}
		return rows;
	}

	function pickLoneImg(sideCandidates) {
		if (!sideCandidates.length) return null;
		for (const c of sideCandidates) {
			if (parseTileIndex(c.img.getAttribute('src') || c.img.src || '') !== EMPTY) return c.img;
		}
		for (const c of sideCandidates) {
			if (!isBlankTileSrc(c.img.getAttribute('src') || c.img.src || '')) return c.img;
		}
		const midRight = sideCandidates.find(c => c.row === 1 && c.side === 'right');
		if (midRight) return midRight.img;
		const midLeft = sideCandidates.find(c => c.row === 1 && c.side === 'left');
		if (midLeft) return midLeft.img;
		const midAny = sideCandidates.find(c => c.row === 1);
		return midAny ? midAny.img : sideCandidates[0].img;
	}

	function parsePuzzleBoard(npcMsgEl) {
		if (!npcMsgEl) return null;
		const centers = npcMsgEl.querySelectorAll('center');
		for (const center of centers) {
			const rows = collectBoardRows(center);
			if (rows.length !== 3) continue;

			const gridImgs = [];
			const sideCandidates = [];
			let valid = true;

			for (let r = 0; r < 3; r++) {
				const imgs = rows[r];
				const leftImgs = [];
				const rightImgs = [];
				const centerImgs = [];

				for (const img of imgs) {
					const fl = getImgFloat(img);
					if (fl === 'left') {
						leftImgs.push(img);
					} else if (fl === 'right') {
						rightImgs.push(img);
					} else {
						centerImgs.push(img);
					}
				}

				if (centerImgs.length === 3 && (leftImgs.length > 0 || rightImgs.length > 0)) {
					gridImgs.push(...centerImgs);
					leftImgs.forEach(img => sideCandidates.push({ img, side: 'left', row: r }));
					rightImgs.forEach(img => sideCandidates.push({ img, side: 'right', row: r }));
				} else if (imgs.length === 5) {
					gridImgs.push(imgs[1], imgs[2], imgs[3]);
					sideCandidates.push({ img: imgs[0], side: 'left', row: r });
					sideCandidates.push({ img: imgs[4], side: 'right', row: r });
				} else if (r === 1 && imgs.length === 4 && (rightImgs.length === 1 || leftImgs.length === 1)) {
					if (rightImgs.length === 1) {
						gridImgs.push(...imgs.filter(i => i !== rightImgs[0]));
						sideCandidates.push({ img: rightImgs[0], side: 'right', row: r });
					} else {
						gridImgs.push(...imgs.filter(i => i !== leftImgs[0]));
						sideCandidates.push({ img: leftImgs[0], side: 'left', row: r });
					}
				} else if (imgs.length === 3) {
					gridImgs.push(imgs[0], imgs[1], imgs[2]);
				} else {
					valid = false;
					break;
				}
			}

			if (!valid || gridImgs.length !== 9) continue;

			const loneImg = pickLoneImg(sideCandidates);
			const gridSrcs = gridImgs.map(img => img.getAttribute('src') || img.src || '');
			const loneSrc = loneImg ? (loneImg.getAttribute('src') || loneImg.src || '') : '';
			const grid = gridSrcs.map(src => parseTileIndex(src));
			let lone = loneImg ? parseTileIndex(loneSrc) : EMPTY;

			const seen = new Set();
			const unknownNonBlank = [];
			let dup = false;
			for (let i = 0; i < grid.length; i++) {
				const val = grid[i];
				if (val !== EMPTY) {
					if (seen.has(val)) { dup = true; break; }
					seen.add(val);
				} else if (!isBlankTileSrc(gridSrcs[i])) {
					unknownNonBlank.push({ kind: 'grid', index: i });
				}
			}
			if (!dup && loneImg) {
				if (lone !== EMPTY) {
					if (seen.has(lone)) dup = true;
					else seen.add(lone);
				} else if (!isBlankTileSrc(loneSrc)) {
					unknownNonBlank.push({ kind: 'lone', index: -1 });
				}
			}
			if (dup) continue;

			// Jeśli rozpoznano 8 z 9 unikalnych kafelków i dokładnie 1 nieznany niepusty kafelek,
			// jednoznacznie uzupełniamy brakujący indeks.
			if (seen.size === 8 && unknownNonBlank.length === 1) {
				let missing = -1;
				for (let k = 0; k < 9; k++) {
					if (!seen.has(k)) { missing = k; break; }
				}
				if (missing !== -1) {
					const target = unknownNonBlank[0];
					if (target.kind === 'grid') grid[target.index] = missing;
					else lone = missing;
					seen.add(missing);
				}
			}

			if (seen.size < 3) continue;

			return { centerEl: center, gridImgs, loneImg, grid, lone };
		}
		return null;
	}

	function computeSolutionSteps(grid, lone) {
		const g = grid.slice();
		let l = lone;
		const steps = [];
		for (let iter = 0; iter < 40; iter++) {
			let nextIdx = -1;
			if (l >= 0 && l < 9) {
				nextIdx = l;
			} else {
				for (let i = 0; i < 9; i++) {
					if (g[i] !== EMPTY && g[i] !== i) {
						nextIdx = i;
						break;
					}
				}
			}
			if (nextIdx === -1) break;
			if (g[nextIdx] === l) break;
			steps.push(nextIdx);
			const tmp = g[nextIdx];
			g[nextIdx] = l;
			l = tmp;
		}
		return steps;
	}

	function parseAnswerSlot(text) {
		if (!text) return -1;
		const clean = text.toLowerCase();
		const target = clean.includes(':') ? clean.split(':').slice(1).join(':') : clean;
		const re = /(left|center|middle|lewo|lewej|lewą|lewy|srodek|środek|środka|środkowy|right|prawo|prawej|prawą|prawy|top|upper|gora|góra|górę|gore|górny|góry|bottom|lower|dol|dół|dołu|dolny)\s*(?:[,;/\-]+|\s+(?:and|i)\s+)\s*(top|upper|center|middle|bottom|lower|gora|góra|górę|gore|górny|góry|srodek|środek|środka|środkowy|dol|dół|dołu|dolny|left|lewo|lewej|lewą|lewy|right|prawo|prawej|prawą|prawy)/i;
		const m = target.match(re);
		if (!m) return -1;

		const isColWord = (w) => /^(left|center|middle|lewo|lewej|lewą|lewy|srodek|środek|środka|środkowy|right|prawo|prawej|prawą|prawy)$/.test(w);
		const isRowOnlyWord = (w) => /^(top|upper|gora|góra|górę|gore|górny|góry|bottom|lower|dol|dół|dołu|dolny)$/.test(w);

		const a = m[1].toLowerCase();
		const b = m[2].toLowerCase();
		const cRaw = isRowOnlyWord(a) && isColWord(b) ? b : a;
		const rRaw = isRowOnlyWord(a) && isColWord(b) ? a : b;

		let col = -1;
		let row = -1;
		if (/^(left|lewo|lewej|lewą|lewy)$/.test(cRaw)) col = 0;
		else if (/^(center|middle|srodek|środek|środka|środkowy)$/.test(cRaw)) col = 1;
		else if (/^(right|prawo|prawej|prawą|prawy)$/.test(cRaw)) col = 2;

		if (/^(top|upper|gora|góra|górę|gore|górny|góry)$/.test(rRaw)) row = 0;
		else if (/^(center|middle|srodek|środek|środka|środkowy)$/.test(rRaw)) row = 1;
		else if (/^(bottom|lower|dol|dół|dołu|dolny)$/.test(rRaw)) row = 2;

		if (col === -1 || row === -1) return -1;
		return row * 3 + col;
	}

	const FINISH_ANSWER_RE = /(judge whether|check whether|verify whether|everything is where it should be|squint at the canvas|wondering if it looks any good|sprawdz|sprawdź|ocen|oceń|czy wszystko|na swoim miejscu|czy wygląda dobrze|czy wyglada dobrze)/i;

	function findFinishAnswerElement(dlgEl) {
		if (!dlgEl) return null;
		const answersContainer = dlgEl.querySelector('.answers');
		if (!answersContainer) return null;
		const items = Array.from(answersContainer.children);
		for (const item of items) {
			const textEl = item.querySelector('.answer-text') || item;
			if (FINISH_ANSWER_RE.test(textEl.textContent || '')) return item;
		}
		return null;
	}

	function findAnswerElement(dlgEl, slotIdx) {
		if (!dlgEl || slotIdx < 0 || slotIdx > 8) return null;
		const answersContainer = dlgEl.querySelector('.answers');
		if (!answersContainer) return null;
		const items = Array.from(answersContainer.children);
		for (const item of items) {
			const textEl = item.querySelector('.answer-text') || item;
			const parsed = parseAnswerSlot(textEl.textContent || '');
			if (parsed === slotIdx) return item;
		}
		return null;
	}

	function renumberAnswerItems(items) {
		items.forEach((li, idx) => {
			const textEl = li.querySelector('.answer-text');
			if (!textEl) return;
			const walker = document.createTreeWalker(textEl, NodeFilter.SHOW_TEXT, null);
			const firstText = walker.nextNode();
			if (!firstText) return;
			if (/^\s*\d+\.\s*/.test(firstText.nodeValue || '')) {
				firstText.nodeValue = firstText.nodeValue.replace(/^\s*\d+\.\s*/, `${idx + 1}. `);
			}
		});
	}

	function clearMarks(dlgEl) {
		if (!dlgEl) return;
		dlgEl.querySelectorAll(`.${STATUS_CLASS}`).forEach(el => el.remove());
		dlgEl.querySelectorAll(`.${BADGE_CLASS}`).forEach(el => el.remove());
		dlgEl.querySelectorAll('.rp-ps-img-target').forEach(el => el.classList.remove('rp-ps-img-target'));
		dlgEl.querySelectorAll('.rp-ps-img-lone').forEach(el => el.classList.remove('rp-ps-img-lone'));
		dlgEl.querySelectorAll('.rp-ps-answer-next').forEach(el => el.classList.remove('rp-ps-answer-next'));
		dlgEl.querySelectorAll('.rp-ps-answer-top').forEach(el => el.classList.remove('rp-ps-answer-top'));
		dlgEl.querySelectorAll('.rp-ps-answers-flex').forEach(el => el.classList.remove('rp-ps-answers-flex'));
		const answersContainer = dlgEl.querySelector('.answers');
		if (answersContainer) {
			delete answersContainer.dataset.rpPsLock;
			if (answersContainer.dataset.rpPsReordered === '1') {
				const children = Array.from(answersContainer.children);
				if (children.every(ch => ch.dataset.rpPsOrigIdx !== undefined)) {
					children.sort((a, b) => Number(a.dataset.rpPsOrigIdx) - Number(b.dataset.rpPsOrigIdx));
					children.forEach(ch => answersContainer.appendChild(ch));
					renumberAnswerItems(children);
				}
				delete answersContainer.dataset.rpPsReordered;
			}
		}
	}

	function syncPuzzle() {
		const dlgEl = document.querySelector('.dialogue-window');
		if (!dlgEl) return;
		isApplying = true;
		try {
			clearMarks(dlgEl);
			if (!cfg.enabled) return;
			const npcMsg = dlgEl.querySelector('.content .npc-message') || dlgEl.querySelector('.npc-message');
			const board = parsePuzzleBoard(npcMsg);
			if (!board) return;

			ensureStyles();
			const steps = computeSolutionSteps(board.grid, board.lone);
			const isIncomplete = steps.length === 0 && board.lone === EMPTY && board.grid.some(v => v === EMPTY);
			const isSolved = steps.length === 0 && !isIncomplete;
			const nextSlot = steps.length > 0 ? steps[0] : -1;
			const answerEl = isSolved ? findFinishAnswerElement(dlgEl) : (nextSlot >= 0 ? findAnswerElement(dlgEl, nextSlot) : null);

			if (cfg.highlightGrid) {
				if (nextSlot >= 0 && board.gridImgs[nextSlot]) {
					board.gridImgs[nextSlot].classList.add('rp-ps-img-target');
					if (board.loneImg) board.loneImg.classList.add('rp-ps-img-lone');
				}
			}

			if (cfg.highlightAnswer && answerEl) {
				answerEl.classList.add('rp-ps-answer-next');
				const textEl = answerEl.querySelector('.answer-text') || answerEl;
				const badge = document.createElement('span');
				badge.className = BADGE_CLASS;
				badge.textContent = isSolved ? '✓ SPRAWDŹ' : '✓ RUCH';
				textEl.appendChild(badge);
			}

			if (cfg.moveToTop && answerEl) {
				const answersContainer = answerEl.parentElement;
				if (answersContainer) {
					answersContainer.dataset.rpPsLock = '1';
					const children = Array.from(answersContainer.children);
					if (children.some(ch => ch.dataset.rpPsOrigIdx === undefined)) {
						children.forEach((ch, idx) => { ch.dataset.rpPsOrigIdx = String(idx); });
					}
					if (answersContainer.firstChild !== answerEl) {
						answersContainer.insertBefore(answerEl, answersContainer.firstChild);
					}
					renumberAnswerItems(Array.from(answersContainer.children));
					answersContainer.dataset.rpPsReordered = '1';
					const scrollWrap = dlgEl.querySelector('.answers-scroll');
					if (scrollWrap) scrollWrap.scrollTop = 0;
					const scrollPane = dlgEl.querySelector('.answers-scroll .scroll-pane');
					if (scrollPane) scrollPane.scrollTop = 0;
				}
			}

			if (cfg.showStatus) {
				const bar = document.createElement('div');
				bar.className = STATUS_CLASS;

				const info = document.createElement('div');
				info.className = 'rp-ps-info';

				const title = document.createElement('div');
				title.className = 'rp-ps-title';
				title.textContent = steps.length > 0
					? `Układanka • do końca: ${steps.length} ${steps.length === 1 ? 'ruch' : (steps.length < 5 ? 'ruchy' : 'ruchów')}`
					: 'Układanka';
				info.appendChild(title);

				const detail = document.createElement('div');
				if (isIncomplete) {
					detail.className = 'rp-ps-title';
					detail.textContent = '⚠ Nie rozpoznano części kafelków układanki.';
				} else if (steps.length === 0) {
					detail.className = 'rp-ps-done';
					detail.textContent = '✓ Wszystko na swoim miejscu!';
				} else {
					detail.className = 'rp-ps-next';
					const numPrefix = answerEl ? `${(answerEl.textContent || '').trim().split('.')[0]}. ` : '';
					detail.textContent = `Następny: ${numPrefix}${SLOT_LABELS_PL[nextSlot]}`;
				}
				info.appendChild(detail);
				bar.appendChild(info);

				if (cfg.showStepButton && answerEl) {
					const btn = document.createElement('button');
					btn.type = 'button';
					btn.className = 'rp-ps-btn';
					btn.textContent = isSolved ? 'Sprawdź' : 'Wykonaj ruch';
					btn.addEventListener('click', (e) => {
						e.preventDefault();
						e.stopPropagation();
						answerEl.click();
					});
					bar.appendChild(btn);
				}

				if (board.centerEl && board.centerEl.parentNode) {
					board.centerEl.parentNode.insertBefore(bar, board.centerEl.nextSibling);
				}
			}
		} finally {
			setTimeout(() => { isApplying = false; }, 0);
		}
	}

	function scheduleSync() {
		if (syncScheduled) return;
		syncScheduled = true;
		requestAnimationFrame(() => {
			syncScheduled = false;
			syncPuzzle();
		});
	}

	function attachDialogueObserver() {
		const dlgEl = document.querySelector('.dialogue-window');
		if (dlgEl === observedDialogueEl) return;
		if (dialogueObserver) {
			dialogueObserver.disconnect();
			dialogueObserver = null;
		}
		observedDialogueEl = dlgEl;
		if (!dlgEl) return;
		dialogueObserver = new MutationObserver(() => {
			if (isApplying) return;
			scheduleSync();
		});
		dialogueObserver.observe(dlgEl, { childList: true, subtree: true });
		scheduleSync();
	}

	function startObservers() {
		const target = document.body || document.documentElement;
		if (!target) return;
		if (W.__ROPUCH_PERF_OPT__ && W.__ROPUCH_DOM_HUB__) {
			W.__ROPUCH_DOM_HUB__.register('puzzle-solver', {
				isActive: () => Boolean(cfg.enabled),
				onTick: () => { if (!isApplying) attachDialogueObserver(); }
			});
			W.__rpPsSyncRoot = () => {
				if (!cfg.enabled) {
					if (dialogueObserver) { dialogueObserver.disconnect(); dialogueObserver = null; }
					observedDialogueEl = null;
				} else {
					attachDialogueObserver();
				}
				W.__ROPUCH_DOM_HUB__.sync();
			};
			W.__rpPsSyncRoot();
			return;
		}
		let attachScheduled = false;
		const rootObserver = new MutationObserver(() => {
			if (isApplying) return;
			if (!W.__ROPUCH_PERF_OPT__) {
				attachDialogueObserver();
				return;
			}
			if (attachScheduled) return;
			attachScheduled = true;
			requestAnimationFrame(() => {
				attachScheduled = false;
				attachDialogueObserver();
			});
		});
		W.__rpPsSyncRoot = () => {
			if (!cfg.enabled) {
				rootObserver.disconnect();
				if (dialogueObserver) { dialogueObserver.disconnect(); dialogueObserver = null; }
				observedDialogueEl = null;
				return;
			}
			rootObserver.observe(target, { childList: true, subtree: true });
			attachDialogueObserver();
		};
		W.__rpPsSyncRoot();
	}

	if (document.body) {
		startObservers();
	} else {
		document.addEventListener('DOMContentLoaded', startObservers, { once: true });
	}

	function renderSettingsPane(container) {
		container.innerHTML = '';

		const hdr = document.createElement('div');
		hdr.className = 'opt-header interface-element-header-3';
		hdr.textContent = 'Minigra - Układanka z desek (Solver)';
		container.appendChild(hdr);

		const card = document.createElement('div');
		card.className = 'rp-card';

		const desc = document.createElement('div');
		desc.style.color = '#bdbdbd';
		desc.style.fontSize = '11px';
		desc.style.marginBottom = '8px';
		desc.textContent = 'Rozwiązuje dialogowe układanki 3×3 z samotnym kwadratem (np. świąteczna choinka z desek, puzzle z obrazem Rowlingsa). Wyznacza optymalny następny ruch na podstawie nazw plików kafelków.';
		card.appendChild(desc);

		function addCheckbox(key, labelText) {
			const row = document.createElement('label');
			row.className = 'rp-check-row';

			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = !!cfg[key];
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				if (key === 'enabled' && W.__rpPsSyncRoot) W.__rpPsSyncRoot();
				scheduleSync();
			});

			const span = document.createElement('span');
			span.textContent = labelText;

			row.appendChild(cb);
			row.appendChild(span);
			card.appendChild(row);
		}

		addCheckbox('enabled', 'Włącz solver układanki z desek');
		addCheckbox('highlightAnswer', 'Podświetlaj następną poprawną odpowiedź w dialogu');
		addCheckbox('moveToTop', 'Przenoś poprawną odpowiedź na samą górę dialogu');
		addCheckbox('highlightGrid', 'Podświetlaj zamieniane kafelki na siatce 3×3');
		addCheckbox('showStatus', 'Pokazuj pasek z liczbą ruchów do końca');
		addCheckbox('showStepButton', 'Pokazuj przycisk „Wykonaj ruch”');

		container.appendChild(card);
		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'puzzle-swap-solver',
			titlePl: 'Minigra - Układanka z desek',
			titleEn: 'Minigra - Układanka z desek',
			paneClass: 'rp-pane-puzzle-swap-solver',
			keywords: ['minigra', 'ukladanka', 'układanka', 'choinka', 'obraz', 'rowlings', 'puzzle', 'deski', 'kwadrat', 'solver', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); if (W.__rpPsSyncRoot) W.__rpPsSyncRoot(); scheduleSync(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();

// =============================================================================
// MODUŁ: Timer przy mapie (Lootlog) — pasek pod belką mapy + dymek
// =============================================================================
(function () {
	'use strict';

	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;
	if (W.__RP_MAP_LL_TIMER_LOADED__) return;
	W.__RP_MAP_LL_TIMER_LOADED__ = true;

	const STORAGE_KEY = 'rp_map_ll_timer_cfg_v1';
	const EXPIRED_HEROES_STORAGE_KEY = 'rp_map_ll_expired_heroes_v1';
	const NATIVE_ALL_CACHE_KEY = 'rp_map_ll_native_timers_v1';
	const SHARED_NATIVE_E2_KEY = 'rp-relog-e2-last-native-v1';
	const SHARED_LAST_MAP_KEY = 'rp-relog-char-last-map-v1';
	const EXPIRED_DEFAULT_GRACE_MS = 30000;
	const NATIVE_EXPIRED_GRACE_MS = EXPIRED_DEFAULT_GRACE_MS;
	const MAX_STALE_MS = 24 * 3600 * 1000;
	const DEFAULT_CFG = {
		enabled: false,
		showHudBar: true,
		showMapTip: true,
		showElite: true,
		showElite2: true,
		showTitan: true,
		showColossus: true,
		showHero: true,
		keepExpiredHeroes: true,
		readNativeTimer: true,
		pinNativeElite: true,
		pinNativeElite2: true,
		pinNativeHero: true,
		pinNativeTitan: true,
		dblClickRelog: true,
		e2CountdownMode: 'min',
		customMapsText: '',
		pinnedAllText: '',
		pinnedByHero: {},
		customNames: {},
		collapsed: false
	};

	let customHeroMaps = new Map();
	let pinnedAllNames = [];
	let pinnedHeroNames = [];
	let pinnedAllSet = new Set();
	let pinnedHeroSet = new Set();
	let cachedHeroKey = '';
	let pinnedListsBuilt = false;

	function rebuildCustomHeroMaps() {
		customHeroMaps.clear();
		const lines = String(cfg.customMapsText || '').split(/\r?\n/);
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i].trim();
			if (!line || line.startsWith('//')) continue;
			const colon = line.indexOf(':');
			if (colon === -1) continue;
			const heroName = normMapKey(line.slice(0, colon));
			const mapsPart = line.slice(colon + 1);
			if (!heroName || !mapsPart) continue;
			const mapNames = mapsPart.split(',');
			for (let j = 0; j < mapNames.length; j++) {
				const mk = normMapKey(mapNames[j]);
				if (!mk) continue;
				if (!customHeroMaps.has(mk)) customHeroMaps.set(mk, []);
				const arr = customHeroMaps.get(mk);
				if (!arr.includes(heroName)) arr.push(heroName);
			}
		}
	}

	function getHeroKey() {
		try {
			const d = W.Engine?.hero?.d;
			if (d && d.id != null && String(d.id).trim() !== '') return String(d.id).trim();
			if (d && d.nick) {
				const nk = normMapKey(d.nick);
				if (nk) return `nick:${nk}`;
			}
		} catch (_) {}
		return '';
	}

	function getHeroDisplayName() {
		try {
			const nick = W.Engine?.hero?.d?.nick;
			if (nick) return String(nick);
		} catch (_) {}
		return '';
	}

	function parsePinnedNames(text) {
		const out = [];
		const seen = new Set();
		const rawLines = String(text || '').split(/\r?\n/);
		for (let i = 0; i < rawLines.length; i++) {
			const rawLine = rawLines[i].trim();
			if (!rawLine || rawLine.startsWith('//')) continue;
			const parts = rawLine.split(',');
			for (let j = 0; j < parts.length; j++) {
				const k = normMapKey(parts[j]);
				if (!k || seen.has(k)) continue;
				seen.add(k);
				out.push(k);
			}
		}
		return out;
	}

	function rebuildPinnedLists(force = false) {
		const hk = getHeroKey();
		if (!force && pinnedListsBuilt && hk === cachedHeroKey) return;
		cachedHeroKey = hk;
		pinnedListsBuilt = true;
		pinnedAllNames = parsePinnedNames(cfg.pinnedAllText);
		const heroMap = (cfg.pinnedByHero && typeof cfg.pinnedByHero === 'object') ? cfg.pinnedByHero : {};
		pinnedHeroNames = hk ? parsePinnedNames(heroMap[hk] || '') : [];
		pinnedAllSet = new Set(pinnedAllNames);
		pinnedHeroSet = new Set(pinnedHeroNames);
	}

	let cfg = Object.assign({}, DEFAULT_CFG);
	try {
		const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
		if (raw && typeof raw === 'object') cfg = Object.assign(cfg, raw);
	} catch (_) {}
	if (!cfg.pinnedByHero || typeof cfg.pinnedByHero !== 'object') cfg.pinnedByHero = {};
	if (!cfg.customNames || typeof cfg.customNames !== 'object' || Array.isArray(cfg.customNames)) cfg.customNames = {};
	rebuildCustomHeroMaps();
	rebuildPinnedLists(true);

	function getDisplayName(rawName) {
		const k = normMapKey(rawName);
		const custom = k && cfg.customNames ? cfg.customNames[k] : '';
		return custom ? String(custom) : String(rawName || '');
	}

	function saveCfg() {
		try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
	}

	function normMapKey(str) {
		return String(str || '')
			.replace(/[\u2018\u2019\u201B\u02BC`´]/g, "'")
			.replace(/\s*\(\s*-?\d+\s*,\s*-?\d+\s*\)\s*$/, '')
			.replace(/\s+/g, ' ')
			.trim()
			.toLowerCase();
	}

	function getWorld() {
		try {
			const w = W.Engine?.worldConfig?.getWorldName?.();
			if (w) return String(w).trim().toLowerCase();
		} catch (_) {}
		try {
			const host = String(location.hostname || '').split('.')[0];
			if (host && host !== 'www') return host.toLowerCase();
		} catch (_) {}
		return '';
	}

	function getCurrentMapName() {
		try {
			const name = W.Engine?.map?.d?.name;
			if (name) return String(name);
		} catch (_) {}
		try {
			const locEl = document.querySelector('.hud-container .map-data .location');
			if (locEl && locEl.textContent) return locEl.textContent;
		} catch (_) {}
		return '';
	}

	let cachedHeroesByName = new Map();
	let cachedHeroesWorld = '';

	function loadCachedHeroes() {
		cachedHeroesByName.clear();
		const world = getWorld();
		cachedHeroesWorld = world;
		if (!world) return;
		const now = Date.now();
		try {
			const all = JSON.parse(localStorage.getItem(EXPIRED_HEROES_STORAGE_KEY) || '{}');
			const worldMap = all && typeof all === 'object' ? all[world] : null;
			if (!worldMap || typeof worldMap !== 'object') return;
			const keys = Object.keys(worldMap);
			for (let i = 0; i < keys.length; i++) {
				const k = keys[i];
				const e = worldMap[k];
				if (!e || typeof e !== 'object') continue;
				if (!Number.isFinite(e.minMs) || !Number.isFinite(e.maxMs)) continue;
				if (now - e.maxMs > MAX_STALE_MS) continue;
				cachedHeroesByName.set(k, {
					name: String(e.name || ''),
					lvl: e.lvl ? String(e.lvl) : '',
					prof: e.prof ? String(e.prof) : '',
					type: String(e.type || 'HERO'),
					location: e.location ? String(e.location) : '',
					isPending: false,
					entranceClosesMs: 0,
					minMs: e.minMs,
					maxMs: e.maxMs,
					iconSub: e.iconSub ? String(e.iconSub) : '',
					iconBase: e.iconBase ? String(e.iconBase) : ''
				});
			}
		} catch (_) {}
	}

	function saveCachedHeroes() {
		const world = cachedHeroesWorld || getWorld();
		if (!world) return;
		try {
			const raw = JSON.parse(localStorage.getItem(EXPIRED_HEROES_STORAGE_KEY) || '{}');
			const all = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
			const out = {};
			cachedHeroesByName.forEach((e, k) => {
				out[k] = {
					name: e.name,
					lvl: e.lvl,
					prof: e.prof,
					type: e.type,
					location: e.location,
					minMs: e.minMs,
					maxMs: e.maxMs,
					iconSub: e.iconSub || '',
					iconBase: e.iconBase || ''
				};
			});
			all[world] = out;
			localStorage.setItem(EXPIRED_HEROES_STORAGE_KEY, JSON.stringify(all));
		} catch (_) {}
	}

	function isHeroType(rawType) {
		const t = String(rawType || '').toUpperCase();
		return t === 'HERO' || t === 'H' || t === 'EVENT_HERO' || t === 'HERO_EVENT' || t === 'EVENT' || t.includes('HERO');
	}

	function isTypeAllowed(rawType) {
		const t = String(rawType || '').toUpperCase();
		if (t === 'ELITE' || t === 'E') return Boolean(cfg.showElite);
		if (t === 'ELITE2' || t === 'E2') return Boolean(cfg.showElite2);
		if (t === 'TITAN' || t === 'T') return Boolean(cfg.showTitan);
		if (t === 'COLOSSUS' || t === 'C') return Boolean(cfg.showColossus);
		if (isHeroType(t)) return Boolean(cfg.showHero);
		return false;
	}

	function isNativePinAllowed(rawType) {
		const t = String(rawType || '').toUpperCase();
		if (t === 'ELITE' || t === 'E') return Boolean(cfg.pinNativeElite);
		if (t === 'ELITE2' || t === 'E2') return Boolean(cfg.pinNativeElite2);
		if (isHeroType(t)) return Boolean(cfg.pinNativeHero);
		if (t === 'TITAN' || t === 'T' || t === 'COLOSSUS' || t === 'C') return Boolean(cfg.pinNativeTitan);
		return false;
	}

	loadCachedHeroes();

	const nativeTimersByName = new Map();
	const nativeCharByBossName = new Map();
	let nativeCacheWorld = '';
	let nativeLastScanAt = 0;
	let nativeListObserver = null;
	let nativeListObservedEl = null;
	let nativeObsDebounce = null;
	let lastMapByCharCache = {};
	let lastMapLoadedAt = 0;

	function loadLastMapByCharCached(force = false) {
		const now = Date.now();
		if (!force && now - lastMapLoadedAt < 5000) return lastMapByCharCache;
		lastMapLoadedAt = now;
		try {
			const parsed = JSON.parse(localStorage.getItem(SHARED_LAST_MAP_KEY) || '{}');
			lastMapByCharCache = (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : {};
		} catch (_) {
			lastMapByCharCache = {};
		}
		return lastMapByCharCache;
	}

	function parseNativeDateTimeMs(str) {
		const m = String(str || '').match(/(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/);
		if (!m) return NaN;
		return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6])).getTime();
	}

	function stripHtmlBasic(html) {
		return String(html || '')
			.replace(/<br\s*\/?>/gi, '\n')
			.replace(/<\/(div|p|tr|li|h\d)>/gi, '\n')
			.replace(/<[^>]+>/g, '')
			.replace(/&nbsp;/gi, ' ')
			.replace(/&#39;|&apos;/gi, "'")
			.replace(/&quot;/gi, '"')
			.replace(/&amp;/gi, '&');
	}

	function getElTipHtml(el) {
		if (!el) return '';
		try {
			if (typeof W.$ === 'function') {
				const $el = W.$(el);
				if (typeof $el.getTipData === 'function') {
					const data = $el.getTipData();
					if (typeof data === 'string' && data) return data;
				}
				const d = $el.data?.('tip');
				if (typeof d === 'string' && d) return d;
				const a = $el.attr?.('tip');
				if (typeof a === 'string' && a) return a;
			}
		} catch (_) {}
		return el.getAttribute?.('tip') || el.getAttribute?.('data-tip') || '';
	}

	function parseNativeTypeAndName(raw) {
		const s = String(raw || '').trim();
		const m = s.match(/^\[([^\]]+)\]\s*(.+)$/);
		if (!m) return { type: 'ELITE2', name: s };
		const tag = m[1].trim().toUpperCase();
		const name = m[2].trim();
		if (tag === 'E' || tag === 'ELITE') return { type: 'ELITE', name };
		if (tag === 'E2' || tag === 'ELITE2') return { type: 'ELITE2', name };
		if (tag === 'H' || tag === 'HE' || tag === 'HERO' || tag === 'EVENT_HERO') return { type: 'HERO', name };
		if (tag === 'T' || tag === 'TITAN') return { type: 'TITAN', name };
		if (tag === 'K' || tag === 'C' || tag === 'COLOSSUS') return { type: 'COLOSSUS', name };
		return { type: 'ELITE2', name };
	}

	function upsertNativeTimer(nKey, entry) {
		if (!nKey || !entry) return false;
		if (entry.charNick) nativeCharByBossName.set(nKey, entry.charNick);
		let list = nativeTimersByName.get(nKey);
		if (!list) {
			list = [];
			nativeTimersByName.set(nKey, list);
		}
		for (let i = 0; i < list.length; i++) {
			const prev = list[i];
			if (prev.charNick === entry.charNick || (!prev.charNick && !entry.charNick)) {
				if (entry.maxMs > prev.maxMs || (entry.maxMs === prev.maxMs && (entry.minMs !== prev.minMs || entry.charNick !== prev.charNick || entry.type !== prev.type || (entry.location && entry.location !== prev.location)))) {
					list[i] = entry;
					return true;
				}
				return false;
			}
		}
		list.push(entry);
		return true;
	}

	function loadNativeCaches() {
		nativeTimersByName.clear();
		nativeCharByBossName.clear();
		const world = getWorld();
		nativeCacheWorld = world;
		if (!world) return;
		const now = Date.now();

		try {
			const shared = JSON.parse(localStorage.getItem(SHARED_NATIVE_E2_KEY) || '{}');
			if (shared && typeof shared === 'object') {
				const prefix = `${world}::`;
				Object.keys(shared).forEach((ck) => {
					if (!ck.startsWith(prefix)) return;
					const charNickRaw = ck.slice(prefix.length);
					const bucket = shared[ck];
					if (!bucket || typeof bucket !== 'object') return;
					Object.keys(bucket).forEach((nk) => {
						const item = bucket[nk];
						if (!item || !Number.isFinite(item.minMs) || !Number.isFinite(item.maxMs)) return;
						if (now - item.maxMs > MAX_STALE_MS) return;
						const nameStr = String(item.name || nk);
						const nKey = normMapKey(nameStr);
						if (!nKey) return;
						if (charNickRaw) nativeCharByBossName.set(nKey, charNickRaw);
						if (now - item.maxMs > NATIVE_EXPIRED_GRACE_MS) return;
						upsertNativeTimer(nKey, {
							name: nameStr,
							lvl: '',
							prof: '',
							type: 'ELITE2',
							location: '',
							isPending: false,
							entranceClosesMs: 0,
							minMs: item.minMs,
							maxMs: item.maxMs,
							charNick: charNickRaw,
							source: 'native',
							inWindow: false
						});
					});
				});
			}
		} catch (_) {}

		try {
			const all = JSON.parse(localStorage.getItem(NATIVE_ALL_CACHE_KEY) || '{}');
			const list = all && typeof all === 'object' ? all[world] : null;
			if (Array.isArray(list)) {
				for (let i = 0; i < list.length; i++) {
					const e = list[i];
					if (!e || !Number.isFinite(e.minMs) || !Number.isFinite(e.maxMs)) continue;
					if (now - e.maxMs > MAX_STALE_MS) continue;
					const nameStr = String(e.name || '');
					const nKey = normMapKey(nameStr);
					if (!nKey) continue;
					const cNick = e.charNick ? String(e.charNick) : '';
					if (cNick) nativeCharByBossName.set(nKey, cNick);
					if (now - e.maxMs > NATIVE_EXPIRED_GRACE_MS) continue;
					upsertNativeTimer(nKey, {
						name: nameStr,
						lvl: e.lvl ? String(e.lvl) : '',
						prof: e.prof ? String(e.prof) : '',
						type: String(e.type || 'ELITE2'),
						location: e.location ? String(e.location) : '',
						isPending: false,
						entranceClosesMs: 0,
						minMs: e.minMs,
						maxMs: e.maxMs,
						charNick: cNick,
						source: 'native',
						inWindow: false
					});
				}
			}
		} catch (_) {}
	}

	function saveNativeAllCache() {
		const world = nativeCacheWorld || getWorld();
		if (!world) return;
		try {
			const raw = JSON.parse(localStorage.getItem(NATIVE_ALL_CACHE_KEY) || '{}');
			const all = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
			const arr = [];
			nativeTimersByName.forEach((list) => {
				for (let i = 0; i < list.length; i++) {
					const e = list[i];
					arr.push({
						name: e.name,
						lvl: e.lvl,
						prof: e.prof,
						type: e.type,
						location: e.location,
						minMs: e.minMs,
						maxMs: e.maxMs,
						charNick: e.charNick || ''
					});
				}
			});
			all[world] = arr;
			localStorage.setItem(NATIVE_ALL_CACHE_KEY, JSON.stringify(all));
		} catch (_) {}
	}

	function getNativeTimerListEl() {
		const lists = document.querySelectorAll('.elite-timer .elite-timer-wnd .npc-list, .elite-timer-wnd .npc-list');
		let fallback = null;
		for (let i = 0; i < lists.length; i++) {
			const el = lists[i];
			if (el.closest && el.closest('.rzab-pro-ui')) continue;
			if (el.querySelector('.row')) return el;
			if (!fallback) fallback = el;
		}
		return fallback;
	}

	function scanNativeTimerWindow(force = false) {
		if (!cfg.readNativeTimer) return false;
		const now = Date.now();
		if (!force && now - nativeLastScanAt < 2500) return false;
		nativeLastScanAt = now;

		const listEl = getNativeTimerListEl();
		if (!listEl) return false;
		const rows = listEl.querySelectorAll('.row');

		const curWorld = getWorld();
		const nextByName = new Map();
		for (let i = 0; i < rows.length; i++) {
			const row = rows[i];
			const nameEl = row.querySelector('.name-val');
			if (!nameEl) continue;
			const rawName = String(nameEl.textContent || '').trim();
			if (!rawName) continue;
			const { type, name } = parseNativeTypeAndName(rawName);
			const nKey = normMapKey(name);
			if (!nKey) continue;

			const tipEl = row.querySelector('[tip-id]');
			const cell = row.querySelector('.name.cell') || tipEl || row;
			const tipHtml = getElTipHtml(cell) || getElTipHtml(tipEl) || getElTipHtml(nameEl) || getElTipHtml(row);
			if (!tipHtml) continue;
			const text = stripHtmlBasic(tipHtml);
			const minMatch = text.match(/Min:\s*([^\n\r]+)/i);
			const maxMatch = text.match(/Max:\s*([^\n\r]+)/i);
			const charMatch = text.match(/(?:Character|Posta[cć]):\s*([^\n\r]+)/i);
			const worldMatch = text.match(/(?:World|[ŚS]wiat):\s*([^\n\r]+)/i);
			let minMs = minMatch ? parseNativeDateTimeMs(minMatch[1]) : NaN;
			const maxMs = maxMatch ? parseNativeDateTimeMs(maxMatch[1]) : NaN;
			if (!Number.isFinite(maxMs)) continue;
			if (!Number.isFinite(minMs)) minMs = Math.min(now, maxMs);

			const rowWorld = worldMatch ? worldMatch[1].trim().toLowerCase() : '';
			if (curWorld && rowWorld && rowWorld !== curWorld) continue;

			const rawChar = charMatch ? charMatch[1].trim() : '';
			const cleanCharNick = rawChar.replace(/\s+\d+[a-z]?$/i, '').trim();
			if (cleanCharNick) nativeCharByBossName.set(nKey, cleanCharNick);
			const tipLines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
			let location = '';
			if (tipLines.length >= 3) {
				const cand = tipLines[2];
				if (!/^(respawn|czas|min:|max:|character:|posta[cć]:|world:|[śs]wiat:|double-click|kliknij)/i.test(cand)) {
					location = cand;
				}
			}
			const entry = {
				name,
				lvl: '',
				prof: '',
				type,
				location,
				isPending: false,
				entranceClosesMs: 0,
				minMs,
				maxMs,
				charNick: cleanCharNick,
				source: 'native',
				inWindow: true
			};
			let list = nextByName.get(nKey);
			if (!list) {
				list = [];
				nextByName.set(nKey, list);
			}
			let merged = false;
			for (let j = 0; j < list.length; j++) {
				const prev = list[j];
				if (prev.charNick === entry.charNick || (!prev.charNick && !entry.charNick)) {
					if (entry.maxMs > prev.maxMs) list[j] = entry;
					merged = true;
					break;
				}
			}
			if (!merged) list.push(entry);
		}

		let dirty = nextByName.size !== nativeTimersByName.size;
		if (!dirty) {
			nextByName.forEach((nextList, nKey) => {
				if (dirty) return;
				const prevList = nativeTimersByName.get(nKey);
				if (!prevList || prevList.length !== nextList.length) {
					dirty = true;
					return;
				}
				for (let i = 0; i < nextList.length; i++) {
					const a = nextList[i];
					const b = prevList[i];
					if (
						a.minMs !== b.minMs ||
						a.maxMs !== b.maxMs ||
						a.type !== b.type ||
						a.location !== b.location ||
						a.charNick !== b.charNick ||
						Boolean(a.inWindow) !== Boolean(b.inWindow)
					) {
						dirty = true;
						break;
					}
				}
			});
		}

		if (dirty) {
			nativeTimersByName.clear();
			nextByName.forEach((list, nKey) => {
				nativeTimersByName.set(nKey, list);
			});
			saveNativeAllCache();
		}
		return dirty;
	}

	loadNativeCaches();
	loadLastMapByCharCached(true);

	function disconnectNativeListObserver() {
		if (nativeObsDebounce) {
			clearTimeout(nativeObsDebounce);
			nativeObsDebounce = null;
		}
		if (nativeListObserver) {
			try { nativeListObserver.disconnect(); } catch (_) {}
			nativeListObserver = null;
		}
		nativeListObservedEl = null;
	}

	function ensureNativeListObserver() {
		if (!cfg.enabled || !cfg.readNativeTimer) {
			disconnectNativeListObserver();
			return;
		}
		const listEl = getNativeTimerListEl();
		if (!listEl) {
			if (nativeListObservedEl && !nativeListObservedEl.isConnected) disconnectNativeListObserver();
			return;
		}
		if (nativeListObservedEl === listEl && nativeListObserver) return;
		disconnectNativeListObserver();
		nativeListObservedEl = listEl;
		nativeListObserver = new MutationObserver(() => {
			if (!cfg.enabled || !cfg.readNativeTimer) return;
			if (nativeObsDebounce) clearTimeout(nativeObsDebounce);
			nativeObsDebounce = setTimeout(() => {
				nativeObsDebounce = null;
				if (!cfg.enabled || !cfg.readNativeTimer) return;
				if (scanNativeTimerWindow(true)) {
					rebuildIndex();
					refreshNow();
				}
			}, 250);
		});
		nativeListObserver.observe(listEl, { childList: true });
	}

	function injectStyles() {
		if (document.getElementById('rp-map-ll-timer-css')) return;
		const st = document.createElement('style');
		st.id = 'rp-map-ll-timer-css';
		st.textContent = `
			.rp-map-ll-bar {
				position: absolute;
				top: 63px;
				left: 50%;
				transform: translateX(-50%);
				z-index: 5;
				display: none;
				flex-direction: column;
				align-items: center;
				gap: 1px;
				max-width: 326px;
				padding: 2px 9px 3px 9px;
				background: rgba(20, 14, 11, 0.92);
				border: 1px solid #6b635b;
				border-top: none;
				border-radius: 0 0 4px 4px;
				box-shadow: 0 2px 6px rgba(0, 0, 0, 0.75);
				font-family: Arial, Tahoma, sans-serif;
				font-size: 11px;
				font-weight: 700;
				line-height: 13px;
				white-space: nowrap;
				pointer-events: auto;
				cursor: default;
				text-shadow: 0 1px 2px #000;
			}
			.rp-map-ll-bar.rp-hud-fallback {
				top: 100%;
				z-index: 45;
			}
			.rp-map-ll-bar.visible {
				display: inline-flex;
			}
			.rp-map-ll-bar.collapsed {
				padding: 1px 8px 2px 8px;
			}
			.rp-map-ll-toggle {
				display: inline-flex;
				align-items: center;
				gap: 4px;
				font-size: 10px;
				font-weight: 700;
				line-height: 12px;
				color: #c8bfb2;
				cursor: pointer;
				user-select: none;
				padding: 0 2px;
			}
			.rp-map-ll-toggle:hover {
				color: #f5e6c8;
			}
			.rp-map-ll-bar-line {
				max-width: 308px;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}
			.rp-map-ll-wait { color: #ffffff !important; }
			.rp-map-ll-window { color: #f5a623 !important; }
			.rp-map-ll-expired { color: #ff5b5b !important; }
			.rp-map-ll-found { color: #34d399 !important; }
			.tip-wrapper .rp-map-ll-tip-box {
				margin-top: 4px;
				padding-top: 3px;
				border-top: 1px solid rgba(255, 255, 255, 0.16);
				font-size: 11px;
				line-height: 14px;
				text-align: left;
			}
			.tip-wrapper .rp-map-ll-tip-line {
				font-weight: 700;
				white-space: nowrap;
			}
			.tip-wrapper .rp-map-ll-tip-minmax {
				font-size: 10px;
				font-weight: 400;
				color: #b8b8b8;
				white-space: nowrap;
				margin-bottom: 2px;
			}
			.rp-map-ll-bar-line.rp-reloggable {
				cursor: pointer;
			}
			.rp-map-ll-bar-line.rp-reloggable:hover {
				text-decoration: underline;
			}
			.rp-map-ll-alias-search {
				width: 100%;
				box-sizing: border-box;
				margin-bottom: 6px;
				background: #14100d;
				color: #f0e6d6;
				border: 1px solid #524437;
				border-radius: 3px;
				padding: 4px 7px;
				font-size: 11px;
			}
			.rp-map-ll-alias-list {
				max-height: 165px;
				overflow-y: auto;
				display: flex;
				flex-direction: column;
				gap: 4px;
				margin-bottom: 7px;
				padding-right: 4px;
				scrollbar-width: thin;
				scrollbar-color: #6c6966 #1d1713;
			}
			.rp-map-ll-alias-list::-webkit-scrollbar {
				width: 7px;
			}
			.rp-map-ll-alias-list::-webkit-scrollbar-track {
				background: #1d1713;
				border-radius: 3px;
			}
			.rp-map-ll-alias-list::-webkit-scrollbar-thumb {
				background: #6c6966;
				border: 1px solid #3a3735;
				border-radius: 3px;
			}
			.rp-map-ll-alias-list::-webkit-scrollbar-thumb:hover {
				background: #85817d;
			}
			.rp-map-ll-alias-row {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
			}
			.rp-map-ll-alias-name {
				font-size: 11px;
				color: #e6dfd5;
				overflow: hidden;
				text-overflow: ellipsis;
				white-space: nowrap;
			}
			.rp-map-ll-alias-inp {
				width: 115px;
				flex-shrink: 0;
				background: #14100d;
				color: #f0e6d6;
				border: 1px solid #524437;
				border-radius: 3px;
				padding: 3px 6px;
				font-size: 11px;
			}
		`;
		(document.head || document.documentElement).appendChild(st);
	}

	// Baza map respawnu herosów i tytanów (PL + COM z Rzabboard base_com/base_pl) — zero zapytań sieciowych
	const BASE_HERO_MAPS = {"shaiharrud desert - east":["young dragon"],"hebrehoth's temple - vestibule":["young dragon"],"nomadic yurt":["young dragon"],"grotto of sacrifice":["young dragon"],"cave of trial":["young dragon"],"shaiharrud desert - west":["young dragon"],"desert storm cave - 1st chamber":["young dragon"],"desert storm cave - 2nd chamber":["young dragon"],"jaws cave":["young dragon"],"vultury":["young dragon"],"dragon rockfoil":["young dragon"],"vulture's cave - 1st chamber":["young dragon"],"vulture's cave - 2nd chamber":["young dragon"],"rocks of dead":["young dragon"],"vapor's cliff":["young dragon","vapor veneno"],"bremus an archipelago":["pious friar"],"rem island":["pious friar"],"caneum isle":["pious friar"],"magradit island":["pious friar"],"shipwreck island":["pious friar"],"agia triada":["pious friar","święty braciszek"],"rosarians' monastery - outbuilding":["pious friar"],"rosarians' monastery - bell tower":["pious friar"],"rosarians' monastery - frater house":["pious friar"],"rosarians' monastery - abbot's cell":["pious friar"],"rosarians' monastery - attic - 2nd floor":["pious friar"],"rosarians' monastery - attic - 1st floor":["pious friar"],"rosarians' monastery - temple":["pious friar"],"rosarians' monastery - garth":["pious friar"],"rosarians' monastery - chapter house":["pious friar"],"rosarians' monastery - refectory":["pious friar"],"rosarians' monastery - ne tower - 1st floor":["pious friar"],"rosarians' monastery - dormitory":["pious friar"],"rosarians' monastery - brewery":["pious friar"],"arpan plateau":["prince kasim"],"rocky graveyard - 1st level":["prince kasim"],"rocky graveyard - 2nd level":["prince kasim"],"rocky graveyard - 3rd level":["prince kasim"],"golden sands":["prince kasim"],"pyramid of the desert lord - 1st level":["prince kasim"],"pyramid of the desert lord - 2nd level":["prince kasim"],"ruins of desert storms":["prince kasim"],"valley of dry tears":["prince kasim"],"silent ruins":["prince kasim"],"oasis of seven winds":["prince kasim"],"old village":["prince kasim"],"arid valley":["prince kasim"],"fishermen's village":["prince kasim"],"desert catacombs - 1st chamber":["negthotep the abyss priest"],"desert catacombs - 2nd chamber":["negthotep the abyss priest"],"desert catacombs - 3rd chamber":["negthotep the abyss priest"],"desert catacombs - 4th chamber":["negthotep the abyss priest"],"desert catacombs - 5th chamber":["negthotep the abyss priest"],"desert catacombs - catacombs of violent death":["negthotep the abyss priest"],"desert catacombs - crypt of revealed assassins":["negthotep the abyss priest"],"desert catacombs - catacombs of cursed souls":["negthotep the abyss priest"],"desert catacombs - hall of broken hopes":["negthotep the abyss priest"],"desert catacombs - hall of broken dreams":["negthotep the abyss priest"],"desert catacombs - western tunnel of memory":["negthotep the abyss priest"],"desert catacombs - eastern tunnel of memory":["negthotep the abyss priest"],"desert catacombs - catacombs of bloody travels":["negthotep the abyss priest"],"desert catacombs - catacombs of fallen guardsmen":["negthotep the abyss priest"],"desert catacombs - tomb of seth":["negthotep the abyss priest"],"altepetl mahoptekan":["tepeyollotl"],"western mictlan - 2nd level":["tepeyollotl"],"western mictlan - 3rd level":["tepeyollotl"],"western mictlan - 4th level":["tepeyollotl"],"western mictlan - 5th level":["tepeyollotl"],"western mictlan - 6th level":["tepeyollotl"],"western mictlan - 7th level":["tepeyollotl"],"western mictlan - 8th level":["tepeyollotl"],"eastern mictlan - 2nd level":["tepeyollotl"],"eastern mictlan - 3rd level":["tepeyollotl"],"eastern mictlan - 4th level":["tepeyollotl"],"eastern mictlan - 5th level":["tepeyollotl"],"eastern mictlan - 6th level":["tepeyollotl"],"eastern mictlan - 7th level":["tepeyollotl"],"eastern mictlan - 8th level":["tepeyollotl"],"topan - 2nd level":["tepeyollotl"],"topan - 3rd level":["tepeyollotl"],"topan - 4th level":["tepeyollotl"],"topan - 5th level":["tepeyollotl"],"topan - 6th level":["tepeyollotl"],"topan - 7th level":["tepeyollotl"],"topan - 8th level":["tepeyollotl"],"topan - 9th level":["tepeyollotl"],"xiuh atl rift":["tepeyollotl"],"oztotl tzacua - 1st level - 2nd chamber":["tepeyollotl"],"oztotl tzacua - 2nd level - 1st chamber":["tepeyollotl"],"oztotl tzacua - 2nd level - 2nd chamber":["tepeyollotl"],"oztotl tzacua - 3rd level - 1st chamber":["tepeyollotl"],"oztotl tzacua - 3rd level - 2nd chamber":["tepeyollotl"],"oztotl tzacua - 4th level - 1st chamber":["tepeyollotl"],"oztotl tzacua - 4th level - 2nd chamber":["tepeyollotl"],"oztotl tzacua - 5th level":["tepeyollotl"],"damned castle":["triad specter"],"damned castle - entry hallway":["triad specter"],"damned castle - west dungeons":["triad specter"],"damned castle - east dungeons":["triad specter"],"damned castle - west dungeons - 2nd level":["triad specter"],"damned castle - east dungeons - 2nd level":["triad specter"],"damned castle - deep dungeons":["triad specter"],"damned castle - east chamber":["triad specter"],"damned castle - west chamber":["triad specter"],"damned castle - east hallway":["triad specter"],"damned castle - west hallway":["triad specter"],"damned castle - sacrificial hall":["triad specter"],"damned castle - east connector":["triad specter"],"damned castle - west connector":["triad specter"],"damned castle - north chamber":["triad specter"],"west slope":["triad specter"],"filthy wasteland":["triad specter"],"moaning gorge":["triad specter"],"hanged man's borderland":["triad specter"],"rocky junction":["triad specter"],"cold winds retreat":["triad specter"],"roots gorge":["oakhornus"],"bushy grotto - 1st level - 1st chamber":["oakhornus"],"bushy grotto - 1st level - 2nd chamber":["oakhornus"],"bushy grotto - 1st level - 3rd chamber":["oakhornus"],"bushy grotto - 2nd level - 1st chamber":["oakhornus"],"bushy grotto - 2nd level - 2nd chamber":["oakhornus"],"bushy grotto - 2nd level - 3rd chamber":["oakhornus"],"source of the roots":["oakhornus"],"cave of root spell - 1st level - 1st chamber":["oakhornus"],"cave of root spell - 1st level - 2nd chamber":["oakhornus"],"cave of root spell - 1st level - 3rd chamber":["oakhornus"],"cave of root spell - 1st level - 4th chamber":["oakhornus"],"cave of root spell - 2nd level - 1st chamber":["oakhornus"],"cave of root spell - 2nd level - 2nd chamber":["oakhornus"],"ligneous cliff":["oakhornus"],"erring montane":["oakhornus"],"sand thicket":["oakhornus"],"wailing cascades":["vapor veneno"],"thick woods":["vapor veneno"],"streams of whispering waters":["vapor veneno"],"hidden haven":["vapor veneno"],"golden grove":["vapor veneno"],"vale of the deathstream":["vapor veneno"],"marsh of the dead":["vapor veneno"],"rotting mire":["vapor veneno"],"valley of the creeping scream":["vapor veneno"],"poisoned fens":["vapor veneno"],"sodden grounds":["vapor veneno"],"misty forest":["vapor veneno"],"theologians guild":["mulher ma"],"forgotten galleries":["mulher ma"],"ancient arteries l.2 - cave 1":["mulher ma"],"ancient arteries l.2 - cave 2":["mulher ma"],"ancient arteries l.3":["mulher ma"],"old passage":["mulher ma"],"suicide pass":["mulher ma"],"forbidden grotto":["mulher ma"],"abandoned noiridum l.2":["mulher ma"],"abandoned noiridum l.3 - cave 1":["mulher ma"],"abandoned noiridum l.3 - cave 2":["mulher ma"],"abandoned noiridum l.3 - cave 3":["mulher ma"],"cult antechamber":["demonis lord of the void"],"dark chambers":["demonis lord of the void"],"dreadful dorms":["demonis lord of the void"],"corridor of last hopes":["demonis lord of the void"],"halls of sundering":["demonis lord of the void"],"cult dungeon":["demonis lord of the void"],"mysterious abode":["demonis lord of the void"],"confession hall of the dying":["demonis lord of the void"],"hall of a thousand candles":["demonis lord of the void"],"illusive road":["frightener"],"forest of the lost":["frightener"],"dead grove":["frightener"],"starless thicket":["frightener"],"slope of the old gods":["frightener"],"land of whispering thorns":["frightener"],"cave of petrified bark - 1st level - 1st chamber":["frightener"],"cave of petrified bark - 1st level - 2nd chamber":["frightener"],"cave of petrified bark - 2nd level":["frightener"],"rookfeather ridge":["viviana nandin"],"sham al mires":["viviana nandin"],"whispering wilderness":["viviana nandin"],"wind gust forest":["viviana nandin"],"flowery borderlands":["viviana nandin"],"ruins of tass zhil":["viviana nandin"],"crystal cave - 1st level":["usurer grauhaz"],"crystal cave - 2nd level - 1st chamber":["usurer grauhaz"],"crystal hall of sorrow":["usurer grauhaz"],"crystal cave - 2nd level - 2nd chamber":["usurer grauhaz"],"crystal cave - 3rd level - 1st chamber":["usurer grauhaz"],"crystal cave - 3rd level - 2nd chamber":["usurer grauhaz"],"crystal cave - 4th level":["usurer grauhaz"],"crystal cave - 5th level":["usurer grauhaz"],"crystal cave - 6th level":["usurer grauhaz"],"orcish highland":["insane orc hunter"],"orc shaman grotto - 1st level - 1st chamber":["insane orc hunter"],"orc shaman grotto - 1st level - 2nd chamber":["insane orc hunter"],"orc shaman grotto - 2nd level - 1st chamber":["insane orc hunter"],"orc shaman grotto - 2nd level - 2nd chamber":["insane orc hunter"],"red orc village":["insane orc hunter"],"cave of orcish horde - 1st level - 1st chamber":["insane orc hunter"],"cave of orcish horde - 1st level - 2nd chamber":["insane orc hunter"],"cave of orcish horde - 2nd level - 1st chamber":["insane orc hunter"],"cave of orcish horde - 2nd level - 2nd chamber":["insane orc hunter"],"kruzo family estates":["insane orc hunter"],"vanquisher's burial mounds":["insane orc hunter"],"tristam":["spellcaster atalia","czarująca atalia"],"plundered chapel":["spellcaster atalia"],"deserted prison":["spellcaster atalia"],"tristam dungeon":["spellcaster atalia"],"atalia's house":["spellcaster atalia"],"house of black magic":["spellcaster atalia"],"amra's house":["spellcaster atalia"],"insane witch's house":["spellcaster atalia"],"old witch's house":["spellcaster atalia"],"defiled chapel":["spellcaster atalia"],"robbed temple":["spellcaster atalia"],"adariel's house":["spellcaster atalia"],"broom storage":["spellcaster atalia"],"sabbath mountains":["spellcaster atalia"],"witch's cauldron":["spellcaster atalia"],"eerie road":["spellcaster atalia"],"howling ravine":["sheepless shepherd"],"howling cave":["sheepless shepherd"],"vixen knoll":["sheepless shepherd"],"highlanders cavern - 1st level":["sheepless shepherd"],"highlanders cavern - 2nd level":["sheepless shepherd"],"highlanders cavern - 3rd level":["sheepless shepherd"],"highlanders pass":["sheepless shepherd"],"valley of desert circles":["golden roger"],"sands of the enslaved":["golden roger"],"sandy grotto - 1st level - 1st hall":["golden roger"],"quicksands":["golden roger"],"lighthouse coast":["golden roger"],"corsair den - 1st chamber":["golden roger"],"corsair den - 2nd chamber":["golden roger"],"corsair den - 3rd chamber":["golden roger"],"corsair den - 4th chamber":["golden roger"],"corsair den - 5th chamber":["golden roger"],"corsair den - 6th chamber":["golden roger"],"hidden grotto of sea devils - corridor":["golden roger"],"hidden sea devil grotto - arsenal":["golden roger"],"hidden sea devil grotto":["golden roger"],"delusive trail":["night's mistress"],"evergreen pathways":["night's mistress"],"selva oscura":["night's mistress","kochanka nocy","cynga"],"reptile dale":["night's mistress"],"tangled woods":["night's mistress"],"centaur valley":["night's mistress"],"sinister marshes":["night's mistress"],"vesa's misty meadow":["night's mistress","grove sentinel"],"moldy paths - 1st level - 1st chamber":["night's mistress"],"moldy paths - 1st level - 2nd chamber":["night's mistress"],"moldy paths - 1st level - 3rd chamber":["night's mistress"],"moldy paths - 2nd level":["night's mistress"],"mystic clearing":["spiteful guide"],"lazurite grotto - 1st level":["spiteful guide"],"lazurite grotto - 2nd level":["spiteful guide"],"lazurite grotto - 3rd level - 1st chamber":["spiteful guide"],"lazurite grotto - 3rd level - 2nd chamber":["spiteful guide"],"forsaken trail":["spiteful guide"],"silent steps grotto - 1st chamber":["spiteful guide"],"silent steps grotto - 2nd chamber":["spiteful guide"],"silent steps grotto - 3rd chamber":["spiteful guide"],"wet grotto - 1st level":["spiteful guide"],"wet grotto - 1st level - side corridor":["spiteful guide"],"wet grotto - 2nd level - corridor":["spiteful guide"],"gloomy passage":["spiteful guide"],"devastated abbey":["spiteful guide"],"andarum ilami":["possessed paladin","opętany paladyn","kurza ślepota"],"andarum temple":["possessed paladin"],"andarum temple - left descent":["possessed paladin"],"andarum temple - underground":["possessed paladin"],"andarum temple - right descent":["possessed paladin"],"andarum temple - library":["possessed paladin"],"andarum temple - monk's quarters":["possessed paladin"],"sherpas burial grounds":["possessed paladin"],"snow souls crypts - 3rd level":["possessed paladin"],"snow souls crypts - 2nd level":["possessed paladin"],"snow souls crypts - 1st level":["possessed paladin"],"frostsong rocks":["possessed paladin"],"blind excavation":["hellish skeletor"],"margoria's mine":["hellish skeletor"],"margoria":["hellish skeletor","piekielny kościej"],"margoria's labyrinth":["hellish skeletor"],"traitors' shaft":["hellish skeletor"],"treacherous passage - 2nd level":["hellish skeletor"],"treacherous passage - 1st level":["hellish skeletor"],"choukker hatchery - 1st level":["hellish skeletor"],"choukker hatchery - 2nd level":["hellish skeletor"],"choukker hatchery - 3rd level":["hellish skeletor"],"pinetree wilds":["grove sentinel"],"verdant crossroads":["grove sentinel"],"crescent rise":["grove sentinel"],"sacred grove - 1st floor - chamber 1":["grove sentinel"],"forsaken sacred grove - 2nd floor":["grove sentinel"],"death's notch":["grove sentinel"],"hill of weepers":["grove sentinel"],"weeping grotto - 1st level - 1st chamber":["grove sentinel"],"weeping grotto - 1st level - 2nd chamber":["grove sentinel"],"weeping grotto - 2nd level":["grove sentinel"],"weeping grotto - 3rd level":["grove sentinel"],"ice throne room":["tanroth"],"hall of ruined temple":["dragon guardian barbatos"],"teotihuacan - main chamber":["tezcatlipoca"],"den of lizard nightmares - spring":["maddok magua"],"chamber of bloody rites":["daemons summoner"],"source of memories":["huntress of memories"],"goblin dwelling - forge":["versus zoons"],"politraka volcano - infernal abyss":["infernal archmage"],"bandits' hideout - vault":["renegade baulus"],"caerbannog's grotto - 2nd chamber":["killer rabbit"],"shimmering cavern":["virgin eagless"],"pustynia shaiharrud - zachód":["młody smok"],"jaskinia piaskowej burzy s.1":["młody smok"],"jaskinia piaskowej burzy s.2":["młody smok"],"sępiarnia":["młody smok"],"jaskinia szczęk":["młody smok"],"pustynia shaiharrud - wschód":["młody smok"],"jaskinia odwagi":["młody smok"],"jurta nomadzka":["młody smok"],"grota poświęcenia":["młody smok"],"świątynia hebrehotha - przedsionek":["młody smok"],"smocze skalisko":["młody smok"],"jaskinia sępa s.2":["młody smok"],"jaskinia sępa s.1":["młody smok"],"urwisko vapora":["młody smok","vapor veneno"],"skały umarłych":["młody smok"],"pustynne katakumby - sala 1":["negthotep czarny kapłan"],"pustynne katakumby - komnata krwawych wypraw":["negthotep czarny kapłan"],"pustynne katakumby - sala 2":["negthotep czarny kapłan"],"pustynne katakumby - sala 4":["negthotep czarny kapłan"],"pustynne katakumby - sala 3":["negthotep czarny kapłan"],"pustynne katakumby - komnata opętanych dusz":["negthotep czarny kapłan"],"pustynne katakumby - sala 5":["negthotep czarny kapłan"],"pustynne katakumby - komnata odnalezionych skrytobójców":["negthotep czarny kapłan"],"pustynne katakumby - komnata gwałtownej śmierci":["negthotep czarny kapłan"],"pustynne katakumby - komnata poległych legionistów":["negthotep czarny kapłan"],"pustynne katakumby - korytarz porzuconych nadziei":["negthotep czarny kapłan"],"pustynne katakumby - korytarz porzuconych marzeń":["negthotep czarny kapłan"],"pustynne katakumby - wschodni tunel jaźni":["negthotep czarny kapłan"],"pustynne katakumby - zachodni tunel jaźni":["negthotep czarny kapłan"],"pustynne katakumby - grobowiec seta":["negthotep czarny kapłan"],"potępione zamczysko":["widmo triady"],"potępione zamczysko - korytarz wejściowy":["widmo triady"],"potępione zamczysko - lochy zachodnie p.1":["widmo triady"],"potępione zamczysko - lochy wschodnie p.1":["widmo triady"],"potępione zamczysko - sala ofiarna":["widmo triady"],"potępione zamczysko - korytarz zachodni":["widmo triady"],"potępione zamczysko - korytarz wschodni":["widmo triady"],"potępione zamczysko - zachodnia komnata":["widmo triady"],"potępione zamczysko - wschodnia komnata":["widmo triady"],"potępione zamczysko - lochy zachodnie p.2":["widmo triady"],"potępione zamczysko - lochy wschodnie p.2":["widmo triady"],"potępione zamczysko - głębokie lochy":["widmo triady"],"potępione zamczysko - północna komnata":["widmo triady"],"potępione zamczysko - łącznik wschodni":["widmo triady"],"potępione zamczysko - łącznik zachodni":["widmo triady"],"zachodnie zbocze":["widmo triady"],"plugawe pustkowie":["widmo triady"],"jęczywąwóz":["widmo triady"],"pogranicze wisielców":["widmo triady"],"skalisty styk":["widmo triady"],"zacisze zimnych wiatrów":["widmo triady"],"zachodni mictlan p.2":["tepeyollotl"],"zachodni mictlan p.3":["tepeyollotl"],"zachodni mictlan p.4":["tepeyollotl"],"zachodni mictlan p.5":["tepeyollotl"],"zachodni mictlan p.6":["tepeyollotl"],"zachodni mictlan p.7":["tepeyollotl"],"zachodni mictlan p.8":["tepeyollotl"],"wschodni mictlan p.2":["tepeyollotl"],"wschodni mictlan p.3":["tepeyollotl"],"wschodni mictlan p.4":["tepeyollotl"],"wschodni mictlan p.5":["tepeyollotl"],"wschodni mictlan p.6":["tepeyollotl"],"wschodni mictlan p.7":["tepeyollotl"],"wschodni mictlan p.8":["tepeyollotl"],"topan p.2":["tepeyollotl"],"topan p.3":["tepeyollotl"],"topan p.4":["tepeyollotl"],"topan p.5":["tepeyollotl"],"topan p.6":["tepeyollotl"],"topan p.7":["tepeyollotl"],"topan p.8":["tepeyollotl"],"topan p.9":["tepeyollotl"],"niecka xiuh atl":["tepeyollotl"],"oztotl tzacua p.1 - sala 2":["tepeyollotl"],"oztotl tzacua p.2 - sala 1":["tepeyollotl"],"oztotl tzacua p.2 - sala 2":["tepeyollotl"],"oztotl tzacua p.3 - sala 1":["tepeyollotl"],"oztotl tzacua p.3 - sala 2":["tepeyollotl"],"oztotl tzacua p.4 - sala 1":["tepeyollotl"],"oztotl tzacua p.4 - sala 2":["tepeyollotl"],"oztotl tzacua p.5":["tepeyollotl"],"wąwóz zakorzenionych dusz":["dęborożec"],"krzaczasta grota p.1 - sala 1":["dęborożec"],"krzaczasta grota p.1 - sala 2":["dęborożec"],"krzaczasta grota p.1 - sala 3":["dęborożec"],"krzaczasta grota p.2 - sala 1":["dęborożec"],"krzaczasta grota p.2 - sala 2":["dęborożec"],"krzaczasta grota p.2 - sala 3":["dęborożec"],"źródło zakorzenionego ludu":["dęborożec"],"jaskinia korzennego czaru p.1 - sala 1":["dęborożec"],"jaskinia korzennego czaru p.1 - sala 2":["dęborożec"],"jaskinia korzennego czaru p.1 - sala 3":["dęborożec"],"jaskinia korzennego czaru p.1 - sala 4":["dęborożec"],"jaskinia korzennego czaru p.2 - sala 1":["dęborożec"],"jaskinia korzennego czaru p.2 - sala 2":["dęborożec"],"urwisko zdrewniałych":["dęborożec"],"regiel zabłąkanych":["dęborożec"],"piaskowa gęstwina":["dęborożec"],"zawodzące kaskady":["vapor veneno"],"głuchy las":["vapor veneno"],"strumienie szemrzących wód":["vapor veneno"],"skryty azyl":["vapor veneno"],"złota dąbrowa":["vapor veneno"],"dolina potoku śmierci":["vapor veneno"],"bagna umarłych":["vapor veneno"],"gnijące topielisko":["vapor veneno"],"dolina pełznącego krzyku":["vapor veneno"],"zatrute torfowiska":["vapor veneno"],"grząska ziemia":["vapor veneno"],"mglisty las":["vapor veneno"],"gildia teologów":["mulher ma"],"zapomniane sztolnie":["mulher ma"],"zamierzchłe arterie p.2 - sala 1":["mulher ma"],"zamierzchłe arterie p.2 - sala 2":["mulher ma"],"zamierzchłe arterie p.3":["mulher ma"],"dawny przełaz":["mulher ma"],"szczerba samobójców":["mulher ma"],"zakazana grota":["mulher ma","hipotermia"],"porzucone noiridum p.2":["mulher ma","hipotermia"],"porzucone noiridum p.3 - sala 1":["mulher ma","hipotermia"],"porzucone noiridum p.3 - sala 2":["mulher ma","hipotermia"],"porzucone noiridum p.3 - sala 3":["mulher ma","hipotermia"],"przedsionek kultu":["demonis pan nicości"],"mroczne komnaty":["demonis pan nicości"],"przerażające sypialnie":["demonis pan nicości"],"tajemnicza siedziba":["demonis pan nicości"],"sala spowiedzi konających":["demonis pan nicości"],"sala tysiąca świec":["demonis pan nicości"],"lochy kultu":["demonis pan nicości"],"sale rozdzierania":["demonis pan nicości"],"korytarz ostatnich nadziei":["demonis pan nicości"],"złudny trakt":["przeraza"],"bór zagubionych":["przeraza"],"martwy las":["przeraza"],"ziemia szepczących cierni":["przeraza"],"grota skamieniałej kory p.1 - sala 1":["przeraza"],"grota skamieniałej kory p.1 - sala 2":["przeraza"],"zbocze starych bogów":["przeraza"],"bezgwiezdna gęstwina":["przeraza"],"grota skamieniałej kory p.2":["przeraza"],"grań gawronich piór":["viviana nandin"],"ruiny tass zhil":["viviana nandin"],"błota sham al":["viviana nandin"],"głusza świstu":["viviana nandin"],"las porywów wiatru":["viviana nandin"],"kwieciste kresy":["viviana nandin"],"kryształowa grota p.1":["lichwiarz grauhaz"],"kryształowa grota p.2 - sala 1":["lichwiarz grauhaz"],"kryształowa grota p.2 - sala 2":["lichwiarz grauhaz"],"kryształowa grota - sala smutku":["lichwiarz grauhaz"],"kryształowa grota p.3 - sala 1":["lichwiarz grauhaz"],"kryształowa grota p.3 - sala 2":["lichwiarz grauhaz"],"kryształowa grota p.4":["lichwiarz grauhaz"],"kryształowa grota p.5":["lichwiarz grauhaz"],"kryształowa grota p.6":["lichwiarz grauhaz"],"orcza wyżyna":["obłąkany łowca orków"],"grota orczych szamanów p.1 s.1":["obłąkany łowca orków"],"grota orczych szamanów p.1 s.2":["obłąkany łowca orków"],"grota orczych szamanów p.2 s.1":["obłąkany łowca orków"],"grota orczych szamanów p.2 s.2":["obłąkany łowca orków"],"osada czerwonych orków":["obłąkany łowca orków"],"grota orczej hordy p.1 s.1":["obłąkany łowca orków"],"grota orczej hordy p.1 s.2":["obłąkany łowca orków"],"grota orczej hordy p.2 s.1":["obłąkany łowca orków"],"grota orczej hordy p.2 s.2":["obłąkany łowca orków"],"kurhany zwyciężonych":["obłąkany łowca orków"],"włości rodu kruzo":["obłąkany łowca orków"],"splądrowana kaplica":["czarująca atalia"],"ograbiona świątynia":["czarująca atalia"],"splugawiona kaplica":["czarująca atalia"],"dom atalii":["czarująca atalia"],"opuszczone więzienie":["czarująca atalia"],"dom amry":["czarująca atalia"],"dom nawiedzonej wiedźmy":["czarująca atalia"],"dom adariel":["czarująca atalia"],"dom starej czarownicy":["czarująca atalia"],"dom czarnej magii":["czarująca atalia"],"magazyn mioteł":["czarująca atalia"],"lochy tristam":["czarująca atalia"],"wiedźmie kotłowisko":["czarująca atalia"],"upiorna droga":["czarująca atalia"],"sabatowe góry":["czarująca atalia"],"wyjący wąwóz":["baca bez łowiec","arktyczny głód"],"wyjąca jaskinia":["baca bez łowiec","arktyczny głód"],"babi wzgórek":["baca bez łowiec","arktyczny głód"],"góralska pieczara p.1":["baca bez łowiec","arktyczny głód"],"góralska pieczara p.2":["baca bez łowiec","arktyczny głód"],"góralska pieczara p.3":["baca bez łowiec","arktyczny głód"],"góralskie przejście":["baca bez łowiec","arktyczny głód"],"latarniane wybrzeże":["złoty roger"],"korsarska nora - sala 1":["złoty roger"],"korsarska nora - sala 2":["złoty roger"],"korsarska nora - sala 3":["złoty roger"],"korsarska nora - sala 4":["złoty roger"],"korsarska nora - sala 5":["złoty roger"],"korsarska nora - sala 6":["złoty roger"],"ukryta grota morskich diabłów - korytarz":["złoty roger"],"ukryta grota morskich diabłów - arsenał":["złoty roger"],"ukryta grota morskich diabłów":["złoty roger"],"piachy zniewolonych":["złoty roger"],"piaszczysta grota p.1 - sala 1":["złoty roger"],"dolina pustynnych kręgów":["złoty roger"],"ruchome piaski":["złoty roger"],"klasztor różanitów - świątynia":["święty braciszek"],"klasztor różanitów - wirydarz":["święty braciszek"],"klasztor różanitów - cela opata":["święty braciszek"],"klasztor różanitów - wieża płn.-wsch. p.1":["święty braciszek"],"klasztor różanitów - strych p.1":["święty braciszek"],"klasztor różanitów - strych p.2":["święty braciszek"],"klasztor różanitów - kapitularz":["święty braciszek"],"klasztor różanitów - fraternia":["święty braciszek"],"klasztor różanitów - refektarz":["święty braciszek"],"klasztor różanitów - dormitoria":["święty braciszek"],"klasztor różanitów - pomieszczenia gospodarcze":["święty braciszek"],"klasztor różanitów - klasztorny browar":["święty braciszek"],"klasztor różanitów - dzwonnica":["święty braciszek"],"archipelag bremus an":["święty braciszek"],"wyspa rem":["święty braciszek"],"wyspa caneum":["święty braciszek"],"wyspa magradit":["święty braciszek"],"wyspa wraków":["święty braciszek"],"płaskowyż arpan":["książę kasim"],"skalne cmentarzysko p.1":["książę kasim"],"skalne cmentarzysko p.2":["książę kasim"],"skalne cmentarzysko p.3":["książę kasim"],"złote piaski":["książę kasim"],"piramida pustynnego władcy p.1":["książę kasim"],"piramida pustynnego władcy p.2":["książę kasim"],"stare sioło":["książę kasim"],"sucha dolina":["książę kasim"],"wioska rybacka":["książę kasim"],"oaza siedmiu wichrów":["książę kasim"],"ruiny pustynnych burz":["książę kasim"],"ciche rumowiska":["książę kasim"],"dolina suchych łez":["książę kasim"],"złowrogie bagna":["kochanka nocy","cynga"],"zagrzybiałe ścieżki p.1 - sala 1":["kochanka nocy","cynga"],"zagrzybiałe ścieżki p.1 - sala 2":["kochanka nocy","cynga"],"zagrzybiałe ścieżki p.1 - sala 3":["kochanka nocy","cynga"],"zagrzybiałe ścieżki p.2":["kochanka nocy","cynga"],"błędny szlak":["kochanka nocy","cynga"],"zawiły bór":["kochanka nocy","cynga"],"iglaste ścieżki":["kochanka nocy","cynga"],"gadzia kotlina":["kochanka nocy","cynga"],"mglista polana vesy":["kochanka nocy","koziec mąciciel ścieżek","cynga"],"dolina centaurów":["kochanka nocy","cynga"],"księżycowe wzniesienie":["koziec mąciciel ścieżek","cynga"],"zapomniany święty gaj p.1 - sala 1":["koziec mąciciel ścieżek"],"wzgórze płaczek":["koziec mąciciel ścieżek","cynga"],"płacząca grota p.1 - sala 1":["koziec mąciciel ścieżek","cynga"],"płacząca grota p.1 - sala 2":["koziec mąciciel ścieżek","cynga"],"płacząca grota p.2":["koziec mąciciel ścieżek","cynga"],"płacząca grota p.3":["koziec mąciciel ścieżek"],"liściaste rozstaje":["koziec mąciciel ścieżek"],"sosnowe odludzie":["koziec mąciciel ścieżek","cynga"],"trupia przełęcz":["koziec mąciciel ścieżek","cynga"],"zapomniany święty gaj p.2":["koziec mąciciel ścieżek"],"zdradzieckie przejście p.1":["piekielny kościej"],"zdradzieckie przejście p.2":["piekielny kościej"],"wylęgarnia choukkerów p.1":["piekielny kościej"],"wylęgarnia choukkerów p.2":["piekielny kościej"],"wylęgarnia choukkerów p.3":["piekielny kościej"],"labirynt margorii":["piekielny kościej"],"kopalnia margorii":["piekielny kościej"],"szyb zdrajców":["piekielny kościej"],"ślepe wyrobisko":["piekielny kościej"],"świątynia andarum":["opętany paladyn"],"świątynia andarum - zejście lewe":["opętany paladyn"],"świątynia andarum - zejście prawe":["opętany paladyn"],"świątynia andarum - podziemia":["opętany paladyn"],"świątynia andarum - biblioteka":["opętany paladyn"],"świątynia andarum - lokum mnichów":["opętany paladyn"],"krypty dusz śniegu p.1":["opętany paladyn"],"krypty dusz śniegu p.2":["opętany paladyn"],"krypty dusz śniegu p.3":["opętany paladyn"],"skały mroźnych śpiewów":["opętany paladyn","kurza ślepota"],"cmentarzysko szerpów":["opętany paladyn","kurza ślepota"],"uroczysko":["zły przewodnik"],"lazurytowa grota p.1":["zły przewodnik"],"lazurytowa grota p.2":["zły przewodnik"],"lazurytowa grota p.3 - sala 2":["zły przewodnik"],"lazurytowa grota p.3 - sala 1":["zły przewodnik"],"zapomniany szlak":["zły przewodnik"],"mokra grota p.1":["zły przewodnik"],"mokra grota p.1 - boczny korytarz":["zły przewodnik"],"mokra grota p.2 - korytarz":["zły przewodnik"],"grota bezszelestnych kroków - sala 1":["zły przewodnik"],"grota bezszelestnych kroków - sala 2":["zły przewodnik"],"grota bezszelestnych kroków - sala 3":["zły przewodnik"],"zniszczone opactwo":["zły przewodnik"],"mroczny przesmyk":["zły przewodnik"],"sala tronowa":["tanroth"],"sala zrujnowanej świątyni":["barbatos smoczy strażnik"],"teotihuacan":["tezcatlipoca"],"nora jaszczurzych koszmarów - źródło":["maddok magua"],"komnata krwawych obrzędów":["przyzywacz demonów"],"źródło wspomnień":["łowczyni wspomnień"],"goblińskie lokum - siedziba":["versus zoons"],"wulkan politraki - piekielne czeluście":["piekielny arcymag"],"bandyckie chowisko - skarbiec":["renegat baulus"],"grota caerbannoga - leże bestii":["zabójczy królik"],"migotliwa pieczara":["dziewicza orlica"],"fort eder":["głębokie odmrożenie"],"ciemnica szubrawców p.1 - sala 1":["głębokie odmrożenie"],"ciemnica szubrawców p.1 - sala 2":["głębokie odmrożenie"],"ciemnica szubrawców p.1 - sala 3":["głębokie odmrożenie"],"stary kupiecki trakt":["głębokie odmrożenie"],"stukot widmowych kół":["głębokie odmrożenie"],"wertepy rzezimieszków":["głębokie odmrożenie"],"warczące osuwiska":["głębokie odmrożenie"],"legowisko wilczej hordy":["głębokie odmrożenie"],"krasowa pieczara p.2":["głębokie odmrożenie"],"krasowa pieczara p.3":["głębokie odmrożenie"],"wilcza skarpa":["głębokie odmrożenie"],"porzucone pasieki":["głębokie odmrożenie"],"kopalnia kapiącego miodu p.1 - sala 1":["głębokie odmrożenie"],"kopalnia kapiącego miodu p.2 - sala 1":["głębokie odmrożenie"],"kopalnia kapiącego miodu p.3":["głębokie odmrożenie"],"kopalnia kapiącego miodu p.2 - sala 2":["głębokie odmrożenie"],"kopalnia kapiącego miodu p.1 - sala 2":["głębokie odmrożenie"],"kamienna jaskinia - sala 2":["kurza ślepota"],"kamienna jaskinia - sala 1":["kurza ślepota"],"śnieżna granica":["kurza ślepota"],"leśny bród":["kurza ślepota"],"mrówcza kolonia p.1 - lewy tunel":["kurza ślepota"],"mrówcza kolonia p.2 - lewe korytarze":["kurza ślepota"],"mrówcza kolonia p.3 - lewa komora jaj":["kurza ślepota"],"mrówcza kolonia p.4 - królewskie gniazdo":["kurza ślepota"],"mrówcza kolonia p.3 - prawa komora jaj":["kurza ślepota"],"mrówcza kolonia p.2 - prawe korytarze":["kurza ślepota"],"mrówcza kolonia p.1 - prawy tunel":["kurza ślepota"],"wioska gnolli":["kurza ślepota"],"jaskinia gnollich szamanów p.2":["kurza ślepota"],"jaskinia gnollich szamanów p.1":["kurza ślepota"],"jaskinia gnollich szamanów p.3":["kurza ślepota"],"radosna polana":["kurza ślepota"],"czeluść ognistej pożogi":["kurza ślepota"],"jezioro ważek":["arktyczny głód"],"opuszczona twierdza":["arktyczny głód"],"czarcie oparzeliska":["arktyczny głód"],"grobowiec przodków":["arktyczny głód"],"zaginiona dolina":["arktyczny głód"],"korytarze milczących intryg p.1":["arktyczny głód"],"korytarze milczących intryg p.2 - sala 1":["arktyczny głód"],"korytarze milczących intryg p.2 - sala 2":["arktyczny głód"],"korytarze milczących intryg p.3":["arktyczny głód"],"sala ukrytych paktów":["arktyczny głód"],"zapomniany las":["hipotermia"],"rozległa równina":["hipotermia"],"wzgórza obłędu":["hipotermia"],"dolina gniewu":["hipotermia"],"terytorium furii":["hipotermia"],"zapadlisko zniewolonych":["hipotermia"],"pajęczy las":["hipotermia"],"otchłań pajęczych sieci":["hipotermia"],"dolina pajęczych korytarzy":["hipotermia"],"arachnitopia p.1":["hipotermia"],"arachnitopia p.2":["hipotermia"],"arachnitopia p.3":["hipotermia"],"arachnitopia p.4":["hipotermia"],"arachnitopia p.5":["hipotermia"]};

	const timersByGuild = new Map();
	const timersByMap = new Map();
	const timersByName = new Map();
	const timersByIconSub = new Map();
	const timersByIconBase = new Map();
	let llSubscribed = false;
	let llUnsub = null;
	let llWaitTimer = null;
	let tickTimer = null;
	let hudBarEl = null;
	let tipHovered = false;
	let tipTimer = null;

	function normIconKeys(rawIcon) {
		const s = String(rawIcon || '').trim().split(/[?#]/)[0].toLowerCase().replace(/\\/g, '/');
		if (!s) return { subpath: '', base: '' };
		const npcIdx = s.indexOf('/obrazki/npc/');
		const subpath = (npcIdx !== -1 ? s.slice(npcIdx + '/obrazki/npc/'.length) : s).replace(/^\/+/, '');
		const parts = subpath.split('/');
		const base = parts[parts.length - 1] || '';
		return { subpath, base };
	}

	function getMiniMapRespEntries() {
		const out = [];
		const seen = new Set();
		const pushObj = (obj) => {
			if (!obj) return;
			let nick = '';
			let icon = '';
			try {
				nick = typeof obj.getNick === 'function' ? obj.getNick() : (obj.getData?.()?.d?.nick || '');
				icon = typeof obj.getIcon === 'function' ? obj.getIcon() : (obj.getData?.()?.d?.icon || '');
			} catch (_) {
				return;
			}
			const nKey = normMapKey(nick);
			const iconKeys = icon ? normIconKeys(icon) : { subpath: '', base: '' };
			if (!nKey && !iconKeys.subpath && !iconKeys.base) return;
			const dedupKey = `${nKey}|${iconKeys.subpath}`;
			if (seen.has(dedupKey)) return;
			seen.add(dedupKey);
			out.push({ nKey, iconSub: iconKeys.subpath, iconBase: iconKeys.base });
		};
		try {
			const list = W.Engine?.heroesRespManager?.test?.();
			if (list && typeof list === 'object') {
				const keys = Object.keys(list);
				for (let i = 0; i < keys.length; i++) pushObj(list[keys[i]]);
			}
		} catch (_) {}
		if (!out.length) {
			try {
				const respCtrl = W.Engine?.miniMapController?.handHeldMiniMapController?.getObjectController?.('resp');
				const allObj = respCtrl ? (respCtrl.getObjects ? respCtrl.getObjects() : (respCtrl.objects || null)) : null;
				if (allObj && typeof allObj === 'object') {
					const keys = Object.keys(allObj);
					for (let i = 0; i < keys.length; i++) {
						const p = allObj[keys[i]];
						pushObj(p && (p.getRef ? p.getRef() : (p.ref || p)));
					}
				}
			} catch (_) {}
		}
		return out;
	}

	function shortProf(raw) {
		const s = String(raw || '').trim().toLowerCase();
		if (!s) return '';
		if (s.length === 1) return s;
		if (s.startsWith('blade') || s.startsWith('tanc')) return 'b';
		if (s.startsWith('hunt') || s.startsWith('low') || s.startsWith('łow')) return 'h';
		if (s.startsWith('mage') || s.startsWith('mag')) return 'm';
		if (s.startsWith('pal')) return 'p';
		if (s.startsWith('track') || s.startsWith('trop')) return 't';
		if (s.startsWith('war') || s.startsWith('woj')) return 'w';
		return s[0];
	}

	function indexEntry(entry, nKey, iconSub, iconBase) {
		if (entry.location) {
			const mKey = normMapKey(entry.location);
			if (mKey) {
				if (!timersByMap.has(mKey)) timersByMap.set(mKey, []);
				timersByMap.get(mKey).push(entry);
			}
		}
		if (nKey) {
			if (!timersByName.has(nKey)) timersByName.set(nKey, []);
			timersByName.get(nKey).push(entry);
		}
		if (iconSub) {
			if (!timersByIconSub.has(iconSub)) timersByIconSub.set(iconSub, []);
			timersByIconSub.get(iconSub).push(entry);
		}
		if (iconBase) {
			if (!timersByIconBase.has(iconBase)) timersByIconBase.set(iconBase, []);
			timersByIconBase.get(iconBase).push(entry);
		}
	}

	function rebuildIndex() {
		timersByMap.clear();
		timersByName.clear();
		timersByIconSub.clear();
		timersByIconBase.clear();
		const now = Date.now();
		const liveMaxByHeroName = new Map();
		let cacheDirty = false;

		timersByGuild.forEach(list => {
			if (!Array.isArray(list)) return;
			for (let i = 0; i < list.length; i++) {
				const t = list[i];
				if (!t || !t.npc) continue;
				const minMs = Date.parse(t.minSpawnTime);
				const maxMs = Date.parse(t.maxSpawnTime);
				if (!Number.isFinite(minMs) || !Number.isFinite(maxMs)) continue;
				const nameStr = String(t.npc.name || '');
				const rawTypeStr = t.npc.type
					? String(t.npc.type).toUpperCase()
					: (t.npc.isHeroFromEvent ? 'EVENT_HERO' : (String(t.npc.icon || '').toLowerCase().includes('/hev/') ? 'EVENT_HERO' : ''));
				const { subpath: iconSub, base: iconBase } = t.npc.icon ? normIconKeys(t.npc.icon) : { subpath: '', base: '' };
				const entry = {
					name: nameStr,
					lvl: t.npc.lvl != null ? String(t.npc.lvl) : '',
					prof: shortProf(t.npc.prof),
					type: rawTypeStr,
					location: t.npc.location ? String(t.npc.location).trim() : '',
					isPending: Boolean(t.isPending),
					entranceClosesMs: t.entranceClosesAt ? Date.parse(t.entranceClosesAt) : 0,
					minMs,
					maxMs,
					iconSub,
					iconBase
				};
				const nKey = normMapKey(nameStr);
				indexEntry(entry, nKey, iconSub, iconBase);

				if (nKey && isHeroType(rawTypeStr) && now - maxMs <= MAX_STALE_MS) {
					const prevLiveMax = liveMaxByHeroName.get(nKey);
					if (prevLiveMax === undefined || maxMs > prevLiveMax) {
						liveMaxByHeroName.set(nKey, maxMs);
					}
					const prevCached = cachedHeroesByName.get(nKey);
					if (!prevCached || maxMs > prevCached.maxMs || (maxMs === prevCached.maxMs && (minMs !== prevCached.minMs || entry.location !== prevCached.location))) {
						cachedHeroesByName.set(nKey, {
							name: entry.name,
							lvl: entry.lvl,
							prof: entry.prof,
							type: entry.type,
							location: entry.location,
							isPending: false,
							entranceClosesMs: 0,
							minMs: entry.minMs,
							maxMs: entry.maxMs,
							iconSub,
							iconBase
						});
						cacheDirty = true;
					}
				}
			}
		});

		cachedHeroesByName.forEach((cached, nKey) => {
			if (now - cached.maxMs > MAX_STALE_MS) {
				cachedHeroesByName.delete(nKey);
				cacheDirty = true;
			}
		});
		if (cacheDirty) saveCachedHeroes();

		if (cfg.keepExpiredHeroes) {
			cachedHeroesByName.forEach((cached, nKey) => {
				if (now - cached.maxMs > MAX_STALE_MS) return;
				const liveMax = liveMaxByHeroName.get(nKey);
				if (liveMax !== undefined && liveMax >= cached.maxMs) return;
				indexEntry(cached, nKey, cached.iconSub, cached.iconBase);
			});
		}

		if (cfg.readNativeTimer) {
			nativeTimersByName.forEach((list, nKey) => {
				const existing = timersByName.get(nKey);
				for (let i = 0; i < list.length; i++) {
					const ne = list[i];
					if (now - ne.maxMs > MAX_STALE_MS) continue;
					if (!ne.inWindow && now - ne.maxMs > NATIVE_EXPIRED_GRACE_MS) continue;
					let hasBetter = false;
					if (existing && existing.length) {
						for (let j = 0; j < existing.length; j++) {
							if (existing[j].maxMs >= ne.maxMs) {
								hasBetter = true;
								break;
							}
						}
					}
					if (!hasBetter) indexEntry(ne, nKey, '', '');
				}
			});
		}
	}

	function timerScore(t, now) {
		if (now >= t.minMs && now <= t.maxMs) return { group: 0, val: t.maxMs };
		if (now < t.minMs) return { group: 1, val: t.minMs };
		return { group: 2, val: -t.maxMs };
	}

	function getMatchingTimersForCurrentMap(now) {
		rebuildPinnedLists(false);
		const mapKey = normMapKey(getCurrentMapName());
		const hasNativePinned = Boolean(cfg.readNativeTimer && nativeTimersByName.size > 0);
		if (!mapKey && !pinnedAllNames.length && !pinnedHeroNames.length && !hasNativePinned) return [];

		const combined = [];
		const pushByNameList = (namesList) => {
			if (!Array.isArray(namesList)) return;
			for (let i = 0; i < namesList.length; i++) {
				const byName = timersByName.get(normMapKey(namesList[i]));
				if (byName && byName.length) {
					for (let j = 0; j < byName.length; j++) combined.push(byName[j]);
				}
			}
		};
		if (mapKey) {
			const byLoc = timersByMap.get(mapKey);
			if (byLoc && byLoc.length) {
				for (let i = 0; i < byLoc.length; i++) combined.push(byLoc[i]);
			}
			pushByNameList(BASE_HERO_MAPS[mapKey]);
			pushByNameList(customHeroMaps.get(mapKey));
			// Automatyczny odczyt z minimapy gry (herosi, herosi eventowi, tytani, kolosy)
			const mmEntries = getMiniMapRespEntries();
			for (let i = 0; i < mmEntries.length; i++) {
				const m = mmEntries[i];
				const byName = m.nKey ? timersByName.get(m.nKey) : null;
				if (byName && byName.length) {
					for (let j = 0; j < byName.length; j++) combined.push(byName[j]);
					continue;
				}
				const byIcon = (m.iconSub && timersByIconSub.get(m.iconSub))
					|| (m.iconBase && timersByIconBase.get(m.iconBase))
					|| null;
				if (byIcon && byIcon.length) {
					for (let j = 0; j < byIcon.length; j++) combined.push(byIcon[j]);
				}
			}
		}
		pushByNameList(pinnedAllNames);
		pushByNameList(pinnedHeroNames);
		if (hasNativePinned) {
			nativeTimersByName.forEach((list, nKey) => {
				let allowed = false;
				for (let j = 0; j < list.length; j++) {
					const ne = list[j];
					if ((ne.inWindow || now - ne.maxMs <= NATIVE_EXPIRED_GRACE_MS) && isNativePinAllowed(ne.type)) {
						allowed = true;
						combined.push(ne);
					}
				}
				if (allowed) {
					const byName = timersByName.get(nKey);
					if (byName && byName.length) {
						for (let j = 0; j < byName.length; j++) combined.push(byName[j]);
					}
				}
			});
		}
		if (!combined.length) return [];

		const bestByName = new Map();
		for (let i = 0; i < combined.length; i++) {
			const t = combined[i];
			const nameKey = normMapKey(t.name);
			if (!nameKey) continue;
			const isPinned = pinnedAllSet.has(nameKey) || pinnedHeroSet.has(nameKey);
			if (!isPinned && !isTypeAllowed(t.type)) continue;
			const maxExpiredMs = isHeroType(t.type)
				? (cfg.keepExpiredHeroes ? MAX_STALE_MS : EXPIRED_DEFAULT_GRACE_MS)
				: MAX_STALE_MS;
			if (now - t.maxMs > maxExpiredMs) continue;
			const prev = bestByName.get(nameKey);
			if (!prev) {
				bestByName.set(nameKey, t);
			} else {
				const sa = timerScore(t, now);
				const sb = timerScore(prev, now);
				if (sa.group < sb.group || (sa.group === sb.group && sa.val < sb.val)) {
					bestByName.set(nameKey, t);
				}
			}
		}
		const filtered = Array.from(bestByName.values());
		filtered.sort((a, b) => {
			const sa = timerScore(a, now);
			const sb = timerScore(b, now);
			if (sa.group !== sb.group) return sa.group - sb.group;
			return sa.val - sb.val;
		});
		return filtered;
	}

	function formatDateTime(ms) {
		const d = new Date(ms);
		const p = (n) => String(n).padStart(2, '0');
		return `${p(d.getDate())}.${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
	}

	function formatTime(diffSec) {
		const abs = Math.max(0, Math.floor(Math.abs(diffSec)));
		const h = Math.floor(abs / 3600);
		const m = Math.floor((abs % 3600) / 60);
		const s = abs % 60;
		if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
		return `${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
	}

	function describeTimer(t, now) {
		const dispName = getDisplayName(t.name);
		const hasOpenEntrance = Number.isFinite(t.entranceClosesMs) && t.entranceClosesMs > now;
		if (t.isPending || hasOpenEntrance) {
			const hereKey = normMapKey(getCurrentMapName());
			const locKey = normMapKey(t.location);
			if (t.location && locKey && locKey !== hereKey) {
				return { cls: 'rp-map-ll-found', label: `${dispName}: stoi na ${t.location}` };
			}
			const left = hasOpenEntrance ? ` (${formatTime((t.entranceClosesMs - now) / 1000)})` : '';
			return { cls: 'rp-map-ll-found', label: `${dispName}: STOI${left}` };
		}
		if (now < t.minMs) {
			const isE2 = t.type === 'ELITE2' || t.type === 'E2';
			const targetMs = (isE2 && cfg.e2CountdownMode === 'max') ? t.maxMs : t.minMs;
			return { cls: 'rp-map-ll-wait', label: `${dispName}: ${formatTime((targetMs - now) / 1000)}` };
		}
		if (now <= t.maxMs) {
			const pct = t.maxMs > t.minMs
				? Math.max(0, Math.min(100, Math.round(((now - t.minMs) / (t.maxMs - t.minMs)) * 100)))
				: 0;
			return { cls: 'rp-map-ll-window', label: `${dispName}: ${formatTime((t.maxMs - now) / 1000)} (${pct}%)` };
		}
		return { cls: 'rp-map-ll-expired', label: `${dispName}: -${formatTime((now - t.maxMs) / 1000)}` };
	}

	function findRelogCharForTimer(t) {
		if (!t) return null;
		const world = getWorld();
		const list = W.Engine?.characterList?.getList?.();
		if (!world || !Array.isArray(list) || !list.length) return null;
		const currentId = W.Engine?.hero?.d?.id != null ? String(W.Engine.hero.d.id) : '';
		const worldChars = list.filter(c => c && String(c.world || '').toLowerCase() === world);
		if (!worldChars.length) return null;

		const nameKey = normMapKey(t.name);
		const nickHint = String(t.charNick || (nameKey ? nativeCharByBossName.get(nameKey) : '') || '').trim().toLowerCase();
		if (nickHint) {
			for (let i = 0; i < worldChars.length; i++) {
				const c = worldChars[i];
				if (String(c.nick || '').trim().toLowerCase() === nickHint) {
					return { id: c.id, nick: c.nick, lvl: c.lvl, prof: shortProf(c.prof), isCurrent: String(c.id) === currentId };
				}
			}
		}

		const lastMaps = loadLastMapByCharCached(false);
		const locKey = normMapKey(t.location);
		for (let i = 0; i < worldChars.length; i++) {
			const c = worldChars[i];
			const savedMap = lastMaps[`${world}::${c.id}`];
			if (!savedMap) continue;
			const mKey = normMapKey(savedMap);
			if (!mKey) continue;
			let match = Boolean(locKey && mKey === locKey);
			if (!match && nameKey) {
				const baseArr = BASE_HERO_MAPS[mKey];
				const customArr = customHeroMaps.get(mKey);
				if ((Array.isArray(baseArr) && baseArr.includes(nameKey)) || (Array.isArray(customArr) && customArr.includes(nameKey))) {
					match = true;
				}
			}
			if (match) {
				return { id: c.id, nick: c.nick, lvl: c.lvl, prof: shortProf(c.prof), isCurrent: String(c.id) === currentId };
			}
		}
		return null;
	}

	function relogToTimerChar(t) {
		const target = findRelogCharForTimer(t);
		if (!target) {
			if (typeof W.message === 'function') W.message('Nie znaleziono postaci dla tego timera.');
			return;
		}
		if (target.isCurrent) {
			if (typeof W.message === 'function') W.message('Jesteś już na tej postaci.');
			return;
		}
		const E = W.Engine;
		if (!E) return;
		if (!E.changePlayer && typeof E.interface?.initChangePlayer === 'function') {
			E.interface.initChangePlayer();
			E.changePlayer?.closePanel?.();
		}
		if (typeof E.changePlayer?.changePlayer === 'function') {
			E.changePlayer.changePlayer(target.id);
		}
	}

	function getHudBarHost() {
		const hud = document.querySelector('.hud-container');
		if (hud) {
			const cs = getComputedStyle(hud);
			const r = hud.getBoundingClientRect();
			if (cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0' && r.width > 40 && r.height > 10 && r.top < 120) {
				return { host: hud, fallback: false };
			}
		}
		const fallbackHost = document.querySelector('.top.positioner .content') || document.querySelector('.interface-layer') || document.body;
		return fallbackHost ? { host: fallbackHost, fallback: true } : null;
	}

	function ensureHudBar() {
		const target = getHudBarHost();
		if (!target) return null;
		if (hudBarEl && hudBarEl.isConnected) {
			if (hudBarEl.parentElement !== target.host) target.host.appendChild(hudBarEl);
			hudBarEl.__rpFallback = Boolean(target.fallback);
			hudBarEl.classList.toggle('rp-hud-fallback', hudBarEl.__rpFallback);
			return hudBarEl;
		}
		hudBarEl = document.createElement('div');
		hudBarEl.className = 'rp-map-ll-bar' + (target.fallback ? ' rp-hud-fallback' : '');
		hudBarEl.__rpFallback = Boolean(target.fallback);
		hudBarEl.addEventListener('dblclick', (e) => {
			if (!cfg.enabled || !cfg.dblClickRelog) return;
			const line = e.target && typeof e.target.closest === 'function'
				? e.target.closest('.rp-map-ll-bar-line')
				: null;
			if (!line || !line.__rpTimer) return;
			e.preventDefault();
			e.stopPropagation();
			relogToTimerChar(line.__rpTimer);
		});
		const toggle = document.createElement('div');
		toggle.className = 'rp-map-ll-toggle';
		toggle.addEventListener('click', (e) => {
			e.preventDefault();
			e.stopPropagation();
			cfg.collapsed = !cfg.collapsed;
			saveCfg();
			refreshNow();
		});
		hudBarEl.appendChild(toggle);
		hudBarEl.__rpToggle = toggle;
		target.host.appendChild(hudBarEl);
		return hudBarEl;
	}

	function escapeTipHtml(s) {
		return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
	}

	function setLineTip(el, t, now) {
		const dispName = getDisplayName(t.name);
		const lvlTag = t.lvl ? ` (${t.lvl}${t.prof})` : '';
		const hasOpenEntrance = Number.isFinite(t.entranceClosesMs) && t.entranceClosesMs > now;
		const statusStr = (t.isPending || hasOpenEntrance)
			? (t.location ? `stoi na ${t.location}` : 'STOI')
			: '';
		const target = cfg.dblClickRelog ? findRelogCharForTimer(t) : null;
		const relogId = (target && !target.isCurrent) ? String(target.id) : '';
		const tipSig = `${t.name}|${dispName}|${lvlTag}|${t.minMs}|${t.maxMs}|${statusStr}|${relogId}`;
		if (el.__rpTipSig === tipSig) return;
		el.__rpTipSig = tipSig;
		const minStr = formatDateTime(t.minMs);
		const maxStr = formatDateTime(t.maxMs);
		const charTag = (target && target.lvl) ? ` (${target.lvl}${target.prof || ''})` : '';
		const relogHtml = (target && !target.isCurrent)
			? `<br><span style="color:#93c5fd;">Przeloguj na ${escapeTipHtml(target.nick)}${escapeTipHtml(charTag)}</span>`
			: '';
		const relogTxt = (target && !target.isCurrent)
			? `\nPrzeloguj na ${target.nick}${charTag}`
			: '';
		const headerHtml = dispName !== t.name
			? `<b>${escapeTipHtml(dispName)}</b> <span style="color:#9e9b97;">(${escapeTipHtml(t.name)})</span>`
			: `<b>${escapeTipHtml(t.name)}</b>`;
		const html = `${headerHtml}${escapeTipHtml(lvlTag)}`
			+ (statusStr ? `<br><span style="color:#34d399;font-weight:700;">${escapeTipHtml(statusStr)}</span>` : '')
			+ `<br><span style="color:#b8b8b8;">Min:</span> ${escapeTipHtml(minStr)}`
			+ `<br><span style="color:#b8b8b8;">Max:</span> ${escapeTipHtml(maxStr)}`
			+ relogHtml;
		if (W.$ && typeof W.$(el).tip === 'function') {
			try {
				W.$(el).tip(html);
				el.removeAttribute('title');
				return;
			} catch (_) {}
		}
		const headerTxt = dispName !== t.name ? `${dispName} (${t.name})` : t.name;
		el.title = `${headerTxt}${lvlTag}${statusStr ? ` — ${statusStr}` : ''}\nMin: ${minStr}\nMax: ${maxStr}${relogTxt}`;
	}

	function updateHudBar(matches, now) {
		if (!cfg.enabled || !cfg.showHudBar || !matches.length) {
			if (hudBarEl) hudBarEl.classList.remove('visible');
			return false;
		}
		const bar = ensureHudBar();
		if (!bar) return false;
		bar.removeAttribute('title');
		if (!Array.isArray(bar.__rpLines)) bar.__rpLines = [];
		const lines = bar.__rpLines;
		const toggle = bar.__rpToggle;

		const fbCls = bar.__rpFallback ? ' rp-hud-fallback' : '';

		if (cfg.collapsed) {
			bar.className = 'rp-map-ll-bar visible collapsed' + fbCls;
			let hasFound = false;
			let hasWindow = false;
			for (let i = 0; i < matches.length; i++) {
				const t = matches[i];
				const hasOpenEntrance = Number.isFinite(t.entranceClosesMs) && t.entranceClosesMs > now;
				if (t.isPending || hasOpenEntrance) {
					hasFound = true;
					break;
				}
				if (now >= t.minMs && now <= t.maxMs) hasWindow = true;
			}
			if (toggle) {
				const statusCls = hasFound ? ' rp-map-ll-found' : (hasWindow ? ' rp-map-ll-window' : '');
				const tCls = `rp-map-ll-toggle${statusCls}`;
				if (toggle.className !== tCls) toggle.className = tCls;
				const tTxt = `Timery (${matches.length}) ▾`;
				if (toggle.textContent !== tTxt) toggle.textContent = tTxt;
				if (toggle.title !== 'Rozwiń listę timerów') toggle.title = 'Rozwiń listę timerów';
			}
			for (let i = 0; i < lines.length; i++) {
				if (lines[i].style.display !== 'none') lines[i].style.display = 'none';
			}
			if (bar.__rpMore && bar.__rpMore.style.display !== 'none') {
				bar.__rpMore.style.display = 'none';
			}
			return false;
		}

		bar.className = 'rp-map-ll-bar visible' + fbCls;
		if (toggle) {
			if (toggle.className !== 'rp-map-ll-toggle') toggle.className = 'rp-map-ll-toggle';
			const tTxt = `▴ Zwiń (${matches.length})`;
			if (toggle.textContent !== tTxt) toggle.textContent = tTxt;
			if (toggle.title !== 'Zwiń listę timerów') toggle.title = 'Zwiń listę timerów';
		}
		const slice = matches.slice(0, 8);
		while (lines.length < slice.length) {
			const line = document.createElement('div');
			bar.appendChild(line);
			lines.push(line);
		}
		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			if (i < slice.length) {
				const t = slice[i];
				const info = describeTimer(t, now);
				const relogTarget = cfg.dblClickRelog ? findRelogCharForTimer(t) : null;
				const relogCls = (relogTarget && !relogTarget.isCurrent) ? ' rp-reloggable' : '';
				const cls = `rp-map-ll-bar-line ${info.cls}${relogCls}`;
				line.__rpTimer = t;
				if (line.className !== cls) line.className = cls;
				if (line.textContent !== info.label) line.textContent = info.label;
				if (line.style.display !== '') line.style.display = '';
				setLineTip(line, t, now);
			} else {
				line.__rpTimer = null;
				if (line.style.display !== 'none') line.style.display = 'none';
			}
		}
		if (matches.length > slice.length) {
			if (!bar.__rpMore) {
				const more = document.createElement('div');
				more.className = 'rp-map-ll-bar-line rp-map-ll-wait';
				bar.appendChild(more);
				bar.__rpMore = more;
			}
			const moreTxt = `+${matches.length - slice.length} więcej`;
			if (bar.__rpMore.textContent !== moreTxt) bar.__rpMore.textContent = moreTxt;
			if (bar.__rpMore.style.display !== '') bar.__rpMore.style.display = '';
			if (bar.__rpMore.parentNode !== bar || bar.lastChild !== bar.__rpMore) bar.appendChild(bar.__rpMore);
		} else if (bar.__rpMore && bar.__rpMore.style.display !== 'none') {
			bar.__rpMore.style.display = 'none';
		}
		if (toggle && bar.lastChild !== toggle) bar.appendChild(toggle);
		return true;
	}

	function clearTipBox() {
		document.querySelectorAll('.tip-wrapper .rp-map-ll-tip-box').forEach(el => el.remove());
	}

	function updateMapTip(matches, now) {
		if (!cfg.enabled || !cfg.showMapTip || !tipHovered || !matches.length) {
			clearTipBox();
			return false;
		}
		const wrap = W.TIPS && W.TIPS.$tip && W.TIPS.$tip[0] ? W.TIPS.$tip[0] : document.querySelector('.tip-wrapper.normal-tip');
		if (!wrap || !wrap.isConnected || wrap.style.display === 'none' || wrap.style.visibility === 'hidden') return false;
		const contentEl = wrap.querySelector(':scope > .content');
		if (!contentEl) return false;
		let box = contentEl.querySelector('.rp-map-ll-tip-box');
		if (!box) {
			box = document.createElement('div');
			box.className = 'rp-map-ll-tip-box';
			contentEl.appendChild(box);
		}
		const slice = matches.slice(0, 4);
		const sig = slice.map(m => {
			const inf = describeTimer(m, now);
			return `${inf.cls}:${inf.label}`;
		}).join('|');
		if (box.__rpSig === sig) return true;
		box.__rpSig = sig;
		box.innerHTML = '';
		for (let i = 0; i < slice.length; i++) {
			const t = slice[i];
			const info = describeTimer(t, now);
			const line = document.createElement('div');
			line.className = `rp-map-ll-tip-line ${info.cls}`;
			line.textContent = info.label;
			box.appendChild(line);
			const mm = document.createElement('div');
			mm.className = 'rp-map-ll-tip-minmax';
			mm.textContent = `Min: ${formatDateTime(t.minMs)} · Max: ${formatDateTime(t.maxMs)}`;
			box.appendChild(mm);
		}
		return true;
	}

	function tick() {
		if (!cfg.enabled) {
			stopTick();
			if (hudBarEl) hudBarEl.classList.remove('visible');
			clearTipBox();
			return;
		}
		if (document.hidden) return;
		if (cfg.readNativeTimer && scanNativeTimerWindow(false)) rebuildIndex();
		const now = Date.now();
		const matches = getMatchingTimersForCurrentMap(now);
		const barActive = updateHudBar(matches, now);
		const tipActive = updateMapTip(matches, now);
		if (!barActive && !tipActive) stopTick();
	}

	function ensureTick() {
		if (tickTimer || !cfg.enabled) return;
		tickTimer = setInterval(tick, 1000);
	}

	function stopTick() {
		if (tickTimer) {
			clearInterval(tickTimer);
			tickTimer = null;
		}
	}

	function refreshNow() {
		if (!cfg.enabled) {
			stopTick();
			disconnectNativeListObserver();
			if (hudBarEl) hudBarEl.classList.remove('visible');
			clearTipBox();
			return;
		}
		rebuildPinnedLists(false);
		if (cfg.readNativeTimer) {
			ensureNativeListObserver();
			if (scanNativeTimerWindow(false)) rebuildIndex();
		} else {
			disconnectNativeListObserver();
		}
		injectStyles();
		initBridge();
		tick();
		const needBarTick = cfg.showHudBar && !cfg.collapsed;
		if ((needBarTick || tipHovered) && getMatchingTimersForCurrentMap(Date.now()).length > 0) {
			ensureTick();
		} else {
			stopTick();
		}
	}

	function attachApi(api) {
		if (llSubscribed || !api || api.apiVersion !== 2) return;
		llSubscribed = true;
		const world = getWorld();
		if (world && world !== cachedHeroesWorld) loadCachedHeroes();
		if (world && world !== nativeCacheWorld) loadNativeCaches();

		if (world && typeof api.getTimers === 'function') {
			try {
				const initial = api.getTimers({ world });
				timersByGuild.clear();
				if (Array.isArray(initial)) {
					for (let i = 0; i < initial.length; i++) {
						const t = initial[i];
						const gid = t && t.guildId ? String(t.guildId) : '_default';
						if (!timersByGuild.has(gid)) timersByGuild.set(gid, []);
						timersByGuild.get(gid).push(t);
					}
				}
				rebuildIndex();
			} catch (_) {}
		}

		if (typeof api.subscribe === 'function') {
			try {
				llUnsub = api.subscribe('timers:changed', (ev) => {
					if (!ev || (world && ev.world && String(ev.world).toLowerCase() !== world)) return;
					const gid = ev.guildId ? String(ev.guildId) : '_default';
					if (Array.isArray(ev.timers) && ev.timers.length) timersByGuild.set(gid, ev.timers);
					else timersByGuild.delete(gid);
					rebuildIndex();
					refreshNow();
				});
			} catch (_) {}
		}

		window.addEventListener('pagehide', () => {
			stopTick();
			disconnectNativeListObserver();
			if (llWaitTimer) { clearInterval(llWaitTimer); llWaitTimer = null; }
			if (typeof llUnsub === 'function') {
				try { llUnsub(); } catch (_) {}
				llUnsub = null;
			}
		}, { once: true });

		refreshNow();
	}

	function initBridge() {
		if (!cfg.enabled || llSubscribed) return;
		if (W.lootlogGameClientApi && W.lootlogGameClientApi.apiVersion === 2) {
			attachApi(W.lootlogGameClientApi);
			return;
		}
		if (llWaitTimer) return;
		const deadline = Date.now() + 30000;
		llWaitTimer = setInterval(() => {
			if (!cfg.enabled) {
				clearInterval(llWaitTimer);
				llWaitTimer = null;
				return;
			}
			const api = W.lootlogGameClientApi;
			if (api && api.apiVersion === 2) {
				clearInterval(llWaitTimer);
				llWaitTimer = null;
				attachApi(api);
			} else if (Date.now() >= deadline) {
				clearInterval(llWaitTimer);
				llWaitTimer = null;
			}
		}, 250);
	}

	function installHooks() {
		if (W.__rpMapLlTimerHooks) return;
		W.__rpMapLlTimerHooks = true;

		window.addEventListener('pointerover', (e) => {
			if (!cfg.enabled || !cfg.showMapTip) return;
			const target = e.target;
			if (!target || typeof target.closest !== 'function') return;
			if (target.closest('.hud-container .map-data .location, .hud-container .map-data')) {
				tipHovered = true;
				if (tipTimer) clearTimeout(tipTimer);
				requestAnimationFrame(tick);
				tipTimer = setTimeout(() => {
					tick();
					if (getMatchingTimersForCurrentMap(Date.now()).length > 0) ensureTick();
				}, 65);
			}
		}, true);

		window.addEventListener('pointerout', (e) => {
			if (!tipHovered) return;
			const target = e.target;
			if (!target || typeof target.closest !== 'function') return;
			if (!target.closest('.hud-container .map-data')) return;
			const toEl = e.relatedTarget;
			if (toEl && typeof toEl.closest === 'function' && toEl.closest('.hud-container .map-data')) return;
			tipHovered = false;
			if (tipTimer) { clearTimeout(tipTimer); tipTimer = null; }
			clearTipBox();
		}, true);

		try {
			const evName = W.Engine?.apiData?.CLEAR_MAP_NPCS || 'clear_map_npcs';
			W.API?.addCallbackToEvent?.(evName, () => {
				if (cfg.enabled) setTimeout(refreshNow, 400);
			});
		} catch (_) {}

		try {
			const hrm = W.Engine?.heroesRespManager;
			if (hrm && typeof hrm.updateFullData === 'function' && !hrm.updateFullData.__rpMapLlWrapped) {
				const orig = hrm.updateFullData;
				const wrapped = function () {
					const res = orig.apply(this, arguments);
					if (cfg.enabled) {
						try { refreshNow(); } catch (_) {}
					}
					return res;
				};
				wrapped.__rpMapLlWrapped = true;
				hrm.updateFullData = wrapped;
			}
		} catch (_) {}
	}

	function renderSettingsPane(container) {
		injectStyles();
		container.innerHTML = '';

		const hdrMain = document.createElement('div');
		hdrMain.className = 'opt-header interface-element-header-3';
		hdrMain.textContent = 'Timer bossa przy mapie (Lootlog)';
		container.appendChild(hdrMain);

		const card = document.createElement('div');
		card.className = 'rp-card';

		const addCheck = (key, labelText) => {
			const row = document.createElement('label');
			row.className = 'rp-check-row';
			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = Boolean(cfg[key]);
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				if (cfg.readNativeTimer && scanNativeTimerWindow(true)) rebuildIndex();
				refreshNow();
			});
			const span = document.createElement('span');
			span.textContent = labelText;
			row.appendChild(cb);
			row.appendChild(span);
			card.appendChild(row);
		};

		addCheck('enabled', 'Włącz timer przy mapie (z window.lootlogGameClientApi)');
		addCheck('showHudBar', 'Pokazuj pasek z najbliższym timerem pod górną belką mapy');
		addCheck('collapsed', 'Zwiń listę timerów pod mapą (oszczędza CPU i nie zasłania ekranu)');
		addCheck('showMapTip', 'Pokazuj listę timerów w dymku po najechaniu na nazwę mapy');

		const nativeRow = document.createElement('label');
		nativeRow.className = 'rp-check-row';
		const nativeCb = document.createElement('input');
		nativeCb.type = 'checkbox';
		nativeCb.checked = Boolean(cfg.readNativeTimer);
		nativeCb.addEventListener('change', () => {
			cfg.readNativeTimer = nativeCb.checked;
			saveCfg();
			if (cfg.readNativeTimer) {
				loadNativeCaches();
				scanNativeTimerWindow(true);
				ensureNativeListObserver();
			} else {
				disconnectNativeListObserver();
			}
			rebuildIndex();
			refreshNow();
		});
		const nativeSpan = document.createElement('span');
		nativeSpan.textContent = 'Zczytuj i przypinaj timery z natywnego minutnika gry (także bez Lootloga)';
		nativeRow.appendChild(nativeCb);
		nativeRow.appendChild(nativeSpan);
		card.appendChild(nativeRow);

		const pinTypesRow = document.createElement('div');
		pinTypesRow.style.display = 'flex';
		pinTypesRow.style.flexWrap = 'wrap';
		pinTypesRow.style.alignItems = 'center';
		pinTypesRow.style.gap = '10px';
		pinTypesRow.style.paddingLeft = '18px';
		pinTypesRow.style.margin = '2px 0 6px 0';
		pinTypesRow.style.fontSize = '11px';
		pinTypesRow.style.color = '#ccc';

		const pinLbl = document.createElement('span');
		pinLbl.textContent = 'Przypinaj z minutnika:';
		pinTypesRow.appendChild(pinLbl);

		const pinCbs = [];
		const addPinType = (key, labelText) => {
			const lbl = document.createElement('label');
			lbl.style.display = 'inline-flex';
			lbl.style.alignItems = 'center';
			lbl.style.gap = '4px';
			lbl.style.cursor = 'pointer';
			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = Boolean(cfg[key]);
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				if (cfg.readNativeTimer && scanNativeTimerWindow(true)) rebuildIndex();
				refreshNow();
			});
			const sp = document.createElement('span');
			sp.textContent = labelText;
			lbl.appendChild(cb);
			lbl.appendChild(sp);
			pinTypesRow.appendChild(lbl);
			pinCbs.push(cb);
		};
		addPinType('pinNativeElite', 'Elity');
		addPinType('pinNativeElite2', 'E2');
		addPinType('pinNativeHero', 'Herosi');
		addPinType('pinNativeTitan', 'Tytani');

		const syncPinTypesState = () => {
			const active = Boolean(cfg.readNativeTimer);
			pinTypesRow.style.opacity = active ? '1' : '0.45';
			for (let i = 0; i < pinCbs.length; i++) pinCbs[i].disabled = !active;
		};
		syncPinTypesState();
		nativeCb.addEventListener('change', syncPinTypesState);
		card.appendChild(pinTypesRow);

		addCheck('dblClickRelog', 'Dwuklik na timerze przelogowuje na postać (z minutnika / ostatniej mapy)');
		container.appendChild(card);

		const hdrTypes = document.createElement('div');
		hdrTypes.className = 'opt-header interface-element-header-3';
		hdrTypes.textContent = 'Jakie typy uwzględniać';
		container.appendChild(hdrTypes);

		const cardTypes = document.createElement('div');
		cardTypes.className = 'rp-card';
		const addTypeCheck = (key, labelText) => {
			const row = document.createElement('label');
			row.className = 'rp-check-row';
			const cb = document.createElement('input');
			cb.type = 'checkbox';
			cb.checked = Boolean(cfg[key]);
			cb.addEventListener('change', () => {
				cfg[key] = cb.checked;
				saveCfg();
				if (cfg.readNativeTimer && scanNativeTimerWindow(true)) rebuildIndex();
				refreshNow();
			});
			const span = document.createElement('span');
			span.textContent = labelText;
			row.appendChild(cb);
			row.appendChild(span);
			cardTypes.appendChild(row);
		};
		addTypeCheck('showElite', 'Elity (E)');
		addTypeCheck('showElite2', 'Elity II (E2)');
		addTypeCheck('showTitan', 'Tytani');
		addTypeCheck('showColossus', 'Kolosy');
		addTypeCheck('showHero', 'Herosi');

		const keepRow = document.createElement('label');
		keepRow.className = 'rp-check-row';
		const keepCb = document.createElement('input');
		keepCb.type = 'checkbox';
		keepCb.checked = Boolean(cfg.keepExpiredHeroes);
		keepCb.addEventListener('change', () => {
			cfg.keepExpiredHeroes = keepCb.checked;
			saveCfg();
			rebuildIndex();
			refreshNow();
		});
		const keepSpan = document.createElement('span');
		keepSpan.textContent = 'Zostaw herosów po wymaxowaniu (do 24h, nawet jeśli znikną z LL)';
		keepRow.appendChild(keepCb);
		keepRow.appendChild(keepSpan);
		cardTypes.appendChild(keepRow);
		const modeRow = document.createElement('div');
		modeRow.className = 'rp-row';
		modeRow.style.marginTop = '6px';
		modeRow.style.paddingTop = '6px';
		modeRow.style.borderTop = '1px solid rgba(255,255,255,0.08)';
		const modeLbl = document.createElement('span');
		modeLbl.style.fontSize = '11px';
		modeLbl.style.color = '#ccc';
		modeLbl.textContent = 'Licz do (E2):';
		const modeSel = document.createElement('select');
		modeSel.className = 'rp-select';
		modeSel.innerHTML = `<option value="min">Min</option><option value="max">Max</option>`;
		modeSel.value = cfg.e2CountdownMode === 'max' ? 'max' : 'min';
		modeSel.addEventListener('change', () => {
			cfg.e2CountdownMode = modeSel.value === 'max' ? 'max' : 'min';
			saveCfg();
			refreshNow();
		});
		modeRow.appendChild(modeLbl);
		modeRow.appendChild(modeSel);
		cardTypes.appendChild(modeRow);
		container.appendChild(cardTypes);

		const hdrPinned = document.createElement('div');
		hdrPinned.className = 'opt-header interface-element-header-3';
		hdrPinned.textContent = 'Przypięte timery (zawsze widoczne)';
		container.appendChild(hdrPinned);

		const cardPinned = document.createElement('div');
		cardPinned.className = 'rp-card';

		const pinnedHint = document.createElement('div');
		pinnedHint.style.fontSize = '11px';
		pinnedHint.style.color = '#9e9b97';
		pinnedHint.style.marginBottom = '6px';
		pinnedHint.textContent = 'Wpisz nazwy bossów (po jednej w linii lub po przecinku), aby ich timery były widoczne cały czas na każdej mapie.';
		cardPinned.appendChild(pinnedHint);

		const styleTextarea = (el) => {
			el.rows = 2;
			el.style.width = '100%';
			el.style.background = '#14100d';
			el.style.color = '#f0e6d6';
			el.style.border = '1px solid #524437';
			el.style.borderRadius = '3px';
			el.style.padding = '5px 7px';
			el.style.fontSize = '11px';
			el.style.resize = 'vertical';
		};

		const lblAll = document.createElement('div');
		lblAll.style.fontSize = '11px';
		lblAll.style.color = '#ddd';
		lblAll.style.marginBottom = '3px';
		lblAll.textContent = 'Na wszystkich postaciach (ten świat):';
		cardPinned.appendChild(lblAll);

		const taAll = document.createElement('textarea');
		styleTextarea(taAll);
		taAll.placeholder = 'Tanroth, Barbatos Smoczy Strażnik';
		taAll.value = String(cfg.pinnedAllText || '');
		taAll.style.marginBottom = '7px';
		taAll.addEventListener('change', () => {
			cfg.pinnedAllText = taAll.value;
			saveCfg();
			rebuildPinnedLists(true);
			refreshNow();
		});
		cardPinned.appendChild(taAll);

		const heroKey = getHeroKey();
		const heroName = getHeroDisplayName();
		const heroLabelSuffix = heroName ? heroName : (heroKey ? `ID ${heroKey}` : 'brak danych postaci');

		const lblHero = document.createElement('div');
		lblHero.style.fontSize = '11px';
		lblHero.style.color = '#ddd';
		lblHero.style.marginBottom = '3px';
		lblHero.textContent = `Tylko na tej postaci (${heroLabelSuffix}):`;
		cardPinned.appendChild(lblHero);

		const taHero = document.createElement('textarea');
		styleTextarea(taHero);
		taHero.placeholder = 'Młody Smok, Opętany Paladyn';
		taHero.value = heroKey && cfg.pinnedByHero && typeof cfg.pinnedByHero === 'object'
			? String(cfg.pinnedByHero[heroKey] || '')
			: '';
		if (!heroKey) taHero.disabled = true;
		taHero.addEventListener('change', () => {
			const hk = getHeroKey();
			if (!hk) return;
			if (!cfg.pinnedByHero || typeof cfg.pinnedByHero !== 'object') cfg.pinnedByHero = {};
			const val = taHero.value.trim();
			if (val) cfg.pinnedByHero[hk] = taHero.value;
			else delete cfg.pinnedByHero[hk];
			saveCfg();
			rebuildPinnedLists(true);
			refreshNow();
		});
		cardPinned.appendChild(taHero);
		container.appendChild(cardPinned);

		const hdrAliases = document.createElement('div');
		hdrAliases.className = 'opt-header interface-element-header-3';
		hdrAliases.textContent = 'Własne nazwy bossów (aliasy)';
		container.appendChild(hdrAliases);

		const cardAliases = document.createElement('div');
		cardAliases.className = 'rp-card';

		const aliasHint = document.createElement('div');
		aliasHint.style.fontSize = '11px';
		aliasHint.style.color = '#9e9b97';
		aliasHint.style.marginBottom = '6px';
		aliasHint.textContent = 'Kliknij pole obok aktywnego bossa i wpisz własną krótką nazwę (np. 215 zamiast Hypothermia). Puste pole przywraca oryginalną nazwę.';
		cardAliases.appendChild(aliasHint);

		const searchAliasInp = document.createElement('input');
		searchAliasInp.type = 'search';
		searchAliasInp.className = 'rp-map-ll-alias-search';
		searchAliasInp.placeholder = 'Szukaj bossa lub aliasu...';
		cardAliases.appendChild(searchAliasInp);

		const knownBosses = new Map();
		const addKnown = (k, rawName) => {
			if (!k) return;
			const clean = String(rawName || '').trim() || k;
			if (!knownBosses.has(k)) knownBosses.set(k, clean);
		};
		timersByName.forEach((list, k) => {
			if (Array.isArray(list) && list.length && list[0]?.name) addKnown(k, list[0].name);
		});
		nativeTimersByName.forEach((list, k) => {
			if (Array.isArray(list) && list.length && list[0]?.name) addKnown(k, list[0].name);
		});
		cachedHeroesByName.forEach((e, k) => {
			if (e?.name) addKnown(k, e.name);
		});
		if (cfg.customNames && typeof cfg.customNames === 'object') {
			Object.keys(cfg.customNames).forEach((k) => {
				if (cfg.customNames[k]) addKnown(k, k);
			});
		}

		const aliasListWrap = document.createElement('div');
		aliasListWrap.className = 'rp-map-ll-alias-list';

		const styleSmallInput = (inp) => {
			inp.style.background = '#14100d';
			inp.style.color = '#f0e6d6';
			inp.style.border = '1px solid #524437';
			inp.style.borderRadius = '3px';
			inp.style.padding = '3px 6px';
			inp.style.fontSize = '11px';
		};

		if (knownBosses.size === 0) {
			searchAliasInp.style.display = 'none';
			const emptyMsg = document.createElement('div');
			emptyMsg.style.fontSize = '11px';
			emptyMsg.style.color = '#7f7a73';
			emptyMsg.textContent = 'Brak aktywnych timerów — pojawią się tutaj automatycznie, gdy będą na liście.';
			aliasListWrap.appendChild(emptyMsg);
		} else {
			const sortedEntries = Array.from(knownBosses.entries()).sort((a, b) => a[1].localeCompare(b[1]));
			const frag = document.createDocumentFragment();
			for (let i = 0; i < sortedEntries.length; i++) {
				const [bKey, bOrig] = sortedEntries[i];
				const aliasVal = (cfg.customNames && cfg.customNames[bKey]) ? String(cfg.customNames[bKey]) : '';
				const row = document.createElement('div');
				row.className = 'rp-map-ll-alias-row';
				row.dataset.searchKey = aliasVal ? `${bKey} ${normMapKey(aliasVal)}` : bKey;

				const lbl = document.createElement('span');
				lbl.className = 'rp-map-ll-alias-name';
				lbl.textContent = bOrig;
				lbl.title = bOrig;

				const inp = document.createElement('input');
				inp.type = 'text';
				inp.className = 'rp-map-ll-alias-inp';
				inp.placeholder = 'np. 215';
				inp.value = aliasVal;
				inp.dataset.bossKey = bKey;

				row.appendChild(lbl);
				row.appendChild(inp);
				frag.appendChild(row);
			}
			aliasListWrap.appendChild(frag);

			aliasListWrap.addEventListener('change', (e) => {
				const inp = e.target;
				const bKey = inp?.dataset?.bossKey;
				if (!bKey) return;
				if (!cfg.customNames || typeof cfg.customNames !== 'object') cfg.customNames = {};
				const val = inp.value.trim();
				if (val) cfg.customNames[bKey] = val;
				else delete cfg.customNames[bKey];
				const row = inp.parentElement;
				if (row) row.dataset.searchKey = val ? `${bKey} ${normMapKey(val)}` : bKey;
				saveCfg();
				refreshNow();
			});

			aliasListWrap.addEventListener('keydown', (e) => {
				if (e.key === 'Enter' && e.target?.dataset?.bossKey) e.target.blur();
			});

			searchAliasInp.addEventListener('input', () => {
				const q = normMapKey(searchAliasInp.value);
				const rows = aliasListWrap.children;
				for (let i = 0; i < rows.length; i++) {
					const r = rows[i];
					const sk = r.dataset.searchKey;
					if (!sk) continue;
					const show = !q || sk.includes(q);
					if ((r.style.display === 'none') === show) {
						r.style.display = show ? '' : 'none';
					}
				}
			});
		}
		cardAliases.appendChild(aliasListWrap);

		const addAliasRow = document.createElement('div');
		addAliasRow.style.display = 'flex';
		addAliasRow.style.alignItems = 'center';
		addAliasRow.style.gap = '6px';
		addAliasRow.style.paddingTop = '6px';
		addAliasRow.style.borderTop = '1px solid rgba(255,255,255,0.08)';

		const inpOrig = document.createElement('input');
		inpOrig.type = 'text';
		styleSmallInput(inpOrig);
		inpOrig.style.flex = '1';
		inpOrig.style.minWidth = '0';
		inpOrig.placeholder = 'Oryginalna nazwa';

		const inpAlias = document.createElement('input');
		inpAlias.type = 'text';
		styleSmallInput(inpAlias);
		inpAlias.style.width = '90px';
		inpAlias.placeholder = 'Alias (np. 215)';

		const btnAddAlias = document.createElement('button');
		btnAddAlias.type = 'button';
		btnAddAlias.className = 'rp-btn';
		btnAddAlias.textContent = 'Dodaj';
		btnAddAlias.style.padding = '3px 8px';
		btnAddAlias.style.fontSize = '11px';
		btnAddAlias.addEventListener('click', () => {
			const k = normMapKey(inpOrig.value);
			const val = inpAlias.value.trim();
			if (!k) return;
			if (!cfg.customNames || typeof cfg.customNames !== 'object') cfg.customNames = {};
			if (val) cfg.customNames[k] = val;
			else delete cfg.customNames[k];
			saveCfg();
			refreshNow();
			renderSettingsPane(container);
		});

		addAliasRow.appendChild(inpOrig);
		addAliasRow.appendChild(inpAlias);
		addAliasRow.appendChild(btnAddAlias);
		cardAliases.appendChild(addAliasRow);
		container.appendChild(cardAliases);

		const hdrCustom = document.createElement('div');
		hdrCustom.className = 'opt-header interface-element-header-3';
		hdrCustom.textContent = 'Własne / eventowe mapy (opcjonalnie)';
		container.appendChild(hdrCustom);

		const cardCustom = document.createElement('div');
		cardCustom.className = 'rp-card';
		const hint = document.createElement('div');
		hint.style.fontSize = '11px';
		hint.style.color = '#9e9b97';
		hint.style.marginBottom = '5px';
		hint.textContent = 'Herosi (w tym eventowi) i tytani są odczytywani automatycznie z minimapy gry oraz z wbudowanej bazy. Własne mapy możesz dopisać w formacie: Nazwa: Mapa 1, Mapa 2';
		cardCustom.appendChild(hint);

		const ta = document.createElement('textarea');
		ta.rows = 3;
		ta.placeholder = 'Night Blindness: Frostsong Rocks, Druga Mapa';
		ta.value = String(cfg.customMapsText || '');
		ta.style.width = '100%';
		ta.style.background = '#14100d';
		ta.style.color = '#f0e6d6';
		ta.style.border = '1px solid #524437';
		ta.style.borderRadius = '3px';
		ta.style.padding = '5px 7px';
		ta.style.fontSize = '11px';
		ta.style.resize = 'vertical';
		ta.addEventListener('change', () => {
			cfg.customMapsText = ta.value;
			saveCfg();
			rebuildCustomHeroMaps();
			refreshNow();
		});
		cardCustom.appendChild(ta);
		container.appendChild(cardCustom);

		if (W.__ROPUCH_SETTINGS_HOST__) W.__ROPUCH_SETTINGS_HOST__.notifyScroll();
	}

	const bootTimer = setInterval(() => {
		const eng = W.Engine;
		if (!eng || !eng.allInit) return;
		clearInterval(bootTimer);
		rebuildPinnedLists(true);
		loadCachedHeroes();
		if (cfg.readNativeTimer) {
			loadNativeCaches();
			scanNativeTimerWindow(true);
		}
		rebuildIndex();
		injectStyles();
		installHooks();
		if (cfg.enabled) {
			refreshNow();
			if (cfg.readNativeTimer) {
				setTimeout(() => {
					if (!cfg.enabled || !cfg.readNativeTimer) return;
					ensureNativeListObserver();
					if (scanNativeTimerWindow(true)) {
						rebuildIndex();
						refreshNow();
					}
				}, 1500);
			}
		}
	}, 400);

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'map-ll-timer',
			titlePl: 'Timer przy mapie',
			titleEn: 'Map Respawn Timer',
			paneClass: 'rp-pane-map-ll-timer',
			keywords: ['timer', 'mapa', 'map', 'lootlog', 'll', 'e2', 'elita', 'tytan', 'heros', 'kolos', 'resp', 'dodatki', 'addons'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => { cfg.enabled = Boolean(v); saveCfg(); refreshNow(); },
			mount: (container) => renderSettingsPane(container),
			onOpen: (container) => renderSettingsPane(container)
		});
	}
})();

// =============================================================================
// DODATEK: SAMORODKI (WARTOŚĆ PRZEDMIOTU W GOLD NUGGET)
// =============================================================================
(function () {
	'use strict';
	const W = (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;
	if (/^(www\.)?margonem\.(pl|com)$/i.test(location.hostname)) return;

	const CFG_KEY = 'rp_nugget_value_cfg_v1';
	const EXTRA_KEY = 'rp_nugget_value_extra_v1';

	const IS_PL = /\.margonem\.pl$/i.test(location.hostname);

	const PERM_OFFERS_COM = [
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 10773, name: 'Scroll of Refreshment', need: 10 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28274, name: 'Depository Scroll', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28275, name: 'Great Mailbox Scroll', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28276, name: 'Auction Scroll', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28277, name: 'Great Clan Deposit Scroll', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28278, name: 'Fugitive Scroll', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28307, name: 'Shop Summoning Scroll', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 53849, name: 'Battle Sets Expander', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 12956, name: 'Double Vision', need: 5 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 34303, name: 'Greedy Eye', need: 5 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 37006, name: 'Overstrain Relief', need: 5 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 53156, name: 'Experience Devourer', need: 5 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28272, name: 'Mixture of Fatigue Coupon', need: 1 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33505, name: 'Song of Awakening', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33506, name: 'Melody of Ages', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33507, name: "Devil's Strings", need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33508, name: 'Protection Drums', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33509, name: 'Elvish Lullaby', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 35463, name: 'Combat Order', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 35465, name: 'Forest Guardian', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 35466, name: 'Enchanted Castanets', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 52358, name: 'Travel Destination Modifier', need: 1 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 53155, name: 'Master of Teleportation Backpack', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 12958, name: 'Immediate Potion', need: 3 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28273, name: 'Big Mixture of Fatigue Coupon', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33073, name: 'Event Red Dragon Teleport', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 52373, name: 'Spell of Full Extraction', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 10771, name: 'Hero Detector', need: 5 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 11578, name: 'Scroll of Unbinding', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 12956, name: 'Double Vision', need: 15 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 34303, name: 'Greedy Eye', need: 15 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 37006, name: 'Overstrain Relief', need: 15 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 37425, name: 'Permanent Outfit', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 37426, name: 'Permanent Familiar', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 53156, name: 'Experience Devourer', need: 15 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28271, name: 'Small Mixture of Exhaustion Coupon', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 47358, name: "Perfect Dragonsmith's Chest", need: 1 }] },
		{ nuggets: 7, costCurrency: 2, costValue: 70, reqs: [{ tplId: 52374, name: 'Deposit Expander', need: 1 }] }
	];

	const PERM_OFFERS_PL = [
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 10773, name: 'Zwój orzeźwienia', need: 10 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28274, name: 'Zwój wywołania depozytu', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28275, name: 'Zwój wywołania poczty', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28276, name: 'Zwój wywołania aukcji', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28277, name: 'Zwój wywołania depozytu klanowego', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28278, name: 'Zwój zbiega', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28307, name: 'Zwój wywołania sklepu', need: 5 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 53849, name: 'Poszerzacz zestawów do walki', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 12956, name: 'Podwójne widzenie', need: 5 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 34303, name: 'Oko chciwca', need: 5 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 37006, name: 'Ulga dla przeciążonych', need: 5 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 25, reqs: [{ tplId: 53156, name: 'Pożeracz doświadczenia', need: 5 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28272, name: 'Kupon na miksturę wyczerpania', need: 1 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33505, name: 'Pieśń przebudzenia', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33506, name: 'Melodia wieków', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33507, name: 'Diabelskie struny', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33508, name: 'Werble ochronne', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33509, name: 'Elfia kołysanka', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 35463, name: 'Rozkaz bojowy', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 35465, name: 'Fletnia opiekuna lasów', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 35466, name: 'Zaklęte kastaniety', need: 3 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 52358, name: 'Modyfikator celu podróży', need: 1 }] },
		{ nuggets: 4, costCurrency: 2, costValue: 70, reqs: [{ tplId: 53155, name: 'Plecak mistrza teleportacji', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 12958, name: 'Leczenie w walce', need: 3 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28273, name: 'Kupon na dużą miksturę wyczerpania', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 33073, name: 'Eventowy Kamień Czerwonego Smoka', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 52373, name: 'Czar pełnej ekstrakcji', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 59675, name: 'Przepustka eventowa', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 10771, name: 'Wykrywacz herosów', need: 5 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 11578, name: 'Zwój odwiązania przedmiotu', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 12956, name: 'Podwójne widzenie', need: 15 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 34303, name: 'Oko chciwca', need: 15 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 37006, name: 'Ulga dla przeciążonych', need: 15 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 37425, name: 'Utrwalenie stroju', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 37426, name: 'Utrwalenie chowańca', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 53156, name: 'Pożeracz doświadczenia', need: 15 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 28271, name: 'Kupon na małą miksturę wyczerpania', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 47358, name: 'Doskonała skrzynia Smoczych Kowali', need: 1 }] },
		{ nuggets: 7, costCurrency: 2, costValue: 70, reqs: [{ tplId: 52374, name: 'Poszerzacz depozytu', need: 1 }] }
	];

	const PERM_OFFERS = IS_PL ? PERM_OFFERS_PL : PERM_OFFERS_COM;

	const EVENT_EXPIRE_AT = Date.parse('2027-01-14T11:00:00+01:00');
	const EVENT_EXPIRE_LABEL = '14.01.2027 11:00';
	const isEventActive = () => Date.now() < EVENT_EXPIRE_AT;

	const EVENT_OFFERS_COM = [
		{ nuggets: 1, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64193, name: 'Blessing of Eternal Ice', need: 10 }] },
		{ nuggets: 1, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64211, name: 'Snow Goggles', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64194, name: 'Blessing of the Returning Sun', need: 10 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64202, name: 'Frosty Chest', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64203, name: 'Unique Outfit Voucher', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64212, name: "Miniature Ship's Christmas Tree", need: 1 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64213, name: 'Innovative Snowshoes', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64204, name: 'Heroic Outfit Voucher', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64214, name: 'Prototype Lightning Sled', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64195, name: 'Blessing of the Polar Night', need: 10 }] }
	];

	const EVENT_OFFERS_PL = [
		{ nuggets: 1, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64193, name: 'Błogosławieństwo Wiecznego Lodu', need: 10 }] },
		{ nuggets: 1, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64211, name: 'Śnieżne gogle', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64194, name: 'Błogosławieństwo Powracającego Słońca', need: 10 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64202, name: 'Mroźna skrzynia', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64203, name: 'Unikatowy blankiet na strój', need: 1 }] },
		{ nuggets: 2, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64212, name: 'Miniaturowa choinka okrętowa', need: 1 }] },
		{ nuggets: 3, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64213, name: 'Innowacyjne rakiety śnieżne', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64204, name: 'Heroiczny blankiet na strój', need: 1 }] },
		{ nuggets: 5, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64214, name: 'Prototyp błyskawicznych sań', need: 1 }] },
		{ nuggets: 6, costCurrency: 2, costValue: 70, reqs: [{ tplId: 64195, name: 'Błogosławieństwo Nocy Polarnej', need: 10 }] }
	];

	const EVENT_OFFERS = IS_PL ? EVENT_OFFERS_PL : EVENT_OFFERS_COM;

	const DEFAULT_CFG = {
		enabled: false,
		showEvent: true,
		showCost: true,
		showReqQty: true,
		showTotalForStack: true,
		renameBarterList: true
	};

	function loadCfg() {
		try {
			const raw = JSON.parse(localStorage.getItem(CFG_KEY) || 'null');
			if (raw && typeof raw === 'object') return Object.assign({}, DEFAULT_CFG, raw);
		} catch (_) {}
		return Object.assign({}, DEFAULT_CFG);
	}

	function saveCfg() {
		try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (_) {}
	}

	function loadExtra() {
		try {
			const raw = JSON.parse(localStorage.getItem(EXTRA_KEY) || '[]');
			return Array.isArray(raw) ? raw : [];
		} catch (_) {
			return [];
		}
	}

	function saveExtra(list) {
		try { localStorage.setItem(EXTRA_KEY, JSON.stringify(list)); } catch (_) {}
	}

	function normName(s) {
		return String(s || '')
			.replace(/[\u2018\u2019\u201B\u02BC\u0060\u00B4]/g, "'")
			.replace(/\s+/g, ' ')
			.trim()
			.toLowerCase();
	}

	function escapeHtml(s) {
		return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
	}

	let cfg = loadCfg();
	let extraOffers = loadExtra();
	let byName = new Map();
	let byTpl = new Map();
	let tipTimer = null;

	function rebuildIndex() {
		byName.clear();
		byTpl.clear();
		const pushList = (list, source) => {
			if (!Array.isArray(list)) return;
			for (let i = 0; i < list.length; i++) {
				const o = list[i];
				if (!o || !Array.isArray(o.reqs)) continue;
				for (let k = 0; k < o.reqs.length; k++) {
					const r = o.reqs[k];
					if (!r || !r.name) continue;
					const rec = {
						name: String(r.name),
						tplId: Number(r.tplId) || 0,
						need: Math.max(1, Number(r.need) || 1),
						nuggets: Number(o.nuggets) || 0,
						costCurrency: o.costCurrency ?? null,
						costValue: Number(o.costValue) || 0,
						source
					};
					const nk = normName(rec.name);
					if (nk) {
						if (!byName.has(nk)) byName.set(nk, []);
						const arr = byName.get(nk);
						if (!arr.some(e => e.need === rec.need && e.nuggets === rec.nuggets && e.costValue === rec.costValue)) {
							arr.push(rec);
						}
					}
					if (rec.tplId) {
						if (!byTpl.has(rec.tplId)) byTpl.set(rec.tplId, []);
						const arr = byTpl.get(rec.tplId);
						if (!arr.some(e => e.need === rec.need && e.nuggets === rec.nuggets && e.costValue === rec.costValue)) {
							arr.push(rec);
						}
					}
				}
			}
		};
		pushList(PERM_OFFERS, 'perm');
		if (cfg.showEvent && isEventActive()) pushList(EVENT_OFFERS, 'event');
		pushList(extraOffers, 'extra');
		byName.forEach(arr => arr.sort((a, b) => a.need - b.need || b.nuggets - a.nuggets));
		byTpl.forEach(arr => arr.sort((a, b) => a.need - b.need || b.nuggets - a.nuggets));
	}

	function scanOpenBarter() {
		const b = W.Engine?.barter;
		if (!b || !Array.isArray(b.allParseOffers) || !b.allParseOffers.length) return { ok: false, added: 0, msg: 'Otwórz najpierw okno wymiany (Lottery Item Exchange).' };
		const existingKeys = new Set();
		const keyOf = (o) => `${o.nuggets}|${o.costCurrency}|${o.costValue}|${(o.reqs || []).map(r => `${r.tplId}:${r.need}`).join(',')}`;
		PERM_OFFERS.forEach(o => existingKeys.add(keyOf(o)));
		EVENT_OFFERS.forEach(o => existingKeys.add(keyOf(o)));
		extraOffers.forEach(o => existingKeys.add(keyOf(o)));

		let added = 0;
		for (const o of b.allParseOffers) {
			const rec = o.recived?.[0];
			if (!rec) continue;
			const recItem = b.items?.[rec[0]];
			if (!recItem || !/gold nugget|samorod/i.test(recItem.name || '')) continue;
			const reqs = (o.required || []).map(([id, qty]) => {
				const it = b.items?.[id];
				const mult = (it && typeof it.issetAmountStat === 'function' && it.issetAmountStat()) ? (Number(it.getAmount?.()) || 1) : 1;
				return { tplId: Number(id), name: it?.name || `#${id}`, need: (Number(qty) || 1) * mult };
			});
			const entry = {
				nuggets: Number(rec[1]) || 0,
				costCurrency: o.cost?.currency ?? null,
				costValue: Number(o.cost?.value) || 0,
				reqs
			};
			const k = keyOf(entry);
			if (!existingKeys.has(k)) {
				existingKeys.add(k);
				extraOffers.push(entry);
				added++;
			}
		}
		if (added > 0) {
			saveExtra(extraOffers);
			rebuildIndex();
		}
		return { ok: true, added, msg: added > 0 ? `Dodano ${added} nowych ofert z otwartego barteru.` : 'Brak nowych ofert (wszystkie są już w bazie).' };
	}

	function injectStyles() {
		if (document.getElementById('rp-nugget-css')) return;
		const st = document.createElement('style');
		st.id = 'rp-nugget-css';
		st.textContent = `
			.rp-nugget-val-flex {
				display: flex !important;
				align-items: center !important;
				justify-content: space-between !important;
				gap: 10px !important;
			}
			.rp-nugget-tip-row {
				display: inline-flex;
				align-items: center;
				justify-content: flex-start;
				gap: 4px;
				margin: 0 auto 0 0;
				padding: 0 2px;
				font-family: inherit;
				font-size: inherit;
				font-weight: inherit;
				color: #f8e59d;
				line-height: inherit;
				text-align: left;
				white-space: nowrap;
			}
			.rp-nugget-ico {
				display: inline-block;
				width: 14px;
				height: 14px;
				background-image: url("https://micc.garmory-cdn.cloud/obrazki/itemy/zlo/samorodek02.gif");
				background-size: contain;
				background-position: center;
				background-repeat: no-repeat;
				vertical-align: middle;
				flex-shrink: 0;
			}
			.rp-nugget-ico.rp-nugget-ico-sm {
				width: 11px;
				height: 11px;
			}
			.rp-nugget-muted { color: #c7b98b; font-size: inherit; font-family: inherit; }
			.rp-nugget-total { color: #ffe57f; font-weight: 700; }
		`;
		(document.head || document.documentElement).appendChild(st);
	}

	function extractStackQty(contentEl) {
		const txt = contentEl.textContent || '';
		const m = txt.match(/(?:Quantity|Ilość)\s*:\s*([\d\s\u00a0]+)/i);
		if (m) {
			const n = Number(m[1].replace(/\s+/g, ''));
			if (Number.isFinite(n) && n > 0) return n;
		}
		return 1;
	}

	function formatOfferSnippet(r, stackQty) {
		const exchanges = (cfg.showTotalForStack && stackQty >= r.need && stackQty > 1) ? Math.floor(stackQty / r.need) : 1;
		const totalNuggets = exchanges > 1 ? exchanges * r.nuggets : r.nuggets;
		const parts = [`<b>${totalNuggets}</b><span class="rp-nugget-ico"></span>`];
		const details = [];
		if (cfg.showReqQty) details.push(`${r.nuggets}<span class="rp-nugget-ico rp-nugget-ico-sm"></span> za ${r.need}szt`);
		if (cfg.showCost && r.costValue > 0 && r.costCurrency === 2) details.push(`${escapeHtml(r.costValue)}sł`);
		if (details.length) {
			parts.push(`<span class="rp-nugget-muted" style="display:inline-flex;align-items:center;gap:2px;">(${details.join(' · ')})</span>`);
		}
		return `<span style="display:inline-flex;align-items:center;gap:2px;">${parts.join(' ')}</span>`;
	}

	function clearRows() {
		document.querySelectorAll('.tip-wrapper .rp-nugget-tip-row').forEach(el => el.remove());
		document.querySelectorAll('.tip-wrapper .rp-nugget-val-flex').forEach(el => el.classList.remove('rp-nugget-val-flex'));
	}

	let isApplyingTip = false;

	function applyToVisibleTips() {
		if (isApplyingTip) return;
		isApplyingTip = true;
		try {
			if (!cfg.enabled) {
				clearRows();
				return;
			}
			const tips = document.querySelectorAll('.tip-wrapper');
			for (let i = 0; i < tips.length; i++) {
				const wrap = tips[i];
				const style = wrap.style;
				if (style && style.display === 'none') continue;
				const contentEl = wrap.querySelector(':scope > .content');
				if (!contentEl) continue;
				const nameEl = contentEl.querySelector('.item-head .item-name, .item-head .name, .item-name');
				if (!nameEl) continue;
				const rawName = String(nameEl.textContent || '')
					.replace(/\s*\(\+\d+\)\s*$/, '')
					.replace(/\s*\[\d+\]\s*$/, '')
					.trim();
				const nk = normName(rawName);
				const matches = byName.get(nk);
				const valSection = contentEl.querySelector('.item-tip-section.s-9, .value-wrapper');
				const existing = contentEl.querySelector('.rp-nugget-tip-row');
				if (!matches || !matches.length) {
					if (existing) existing.remove();
					if (valSection && valSection.classList.contains('rp-nugget-val-flex')) {
						valSection.classList.remove('rp-nugget-val-flex');
					}
					continue;
				}
				const stackQty = extractStackQty(contentEl);
				const html = matches.map(r => formatOfferSnippet(r, stackQty)).join(' <span class="rp-nugget-muted">/</span> ');
				if (existing) {
					if (existing.__rpSig !== html) {
						existing.__rpSig = html;
						existing.innerHTML = html;
					}
					if (valSection && existing.parentElement === valSection && !valSection.classList.contains('rp-nugget-val-flex')) {
						valSection.classList.add('rp-nugget-val-flex');
					}
					continue;
				}
				const row = document.createElement('span');
				row.className = 'rp-nugget-tip-row';
				row.__rpSig = html;
				row.innerHTML = html;
				if (valSection) {
					if (!valSection.classList.contains('rp-nugget-val-flex')) {
						valSection.classList.add('rp-nugget-val-flex');
					}
					valSection.prepend(row);
				} else {
					contentEl.appendChild(row);
				}
			}
		} finally {
			isApplyingTip = false;
		}
	}

	let tipRafScheduled = false;
	let tipObs = null;

	function scheduleApply() {
		if (!cfg.enabled || tipRafScheduled) return;
		tipRafScheduled = true;
		requestAnimationFrame(() => {
			tipRafScheduled = false;
			applyToVisibleTips();
		});
	}

	function detachTipObserver() {
		// Brak observera na .tips-layer (zoptymalizowane: działa wyłącznie przez filtrowany pointerover na .item)
	}

	function attachTipObserver() {
		// Brak observera na .tips-layer (zoptymalizowane)
	}

	function renameBarterRows() {
		const b = W.Engine?.barter;
		const rows = document.querySelectorAll('.barter-content .one-item-on-divide-list[subgroup-id]');
		if (!rows.length) return;
		if (!cfg.renameBarterList) {
			rows.forEach(row => {
				const nameEl = row.querySelector('.name-wrapper .name, .name');
				if (nameEl && nameEl.dataset.rpOrigName) {
					nameEl.textContent = nameEl.dataset.rpOrigName;
					delete nameEl.dataset.rpOrigName;
				}
			});
			return;
		}
		if (!b || !Array.isArray(b.allParseOffers) || !b.allParseOffers.length) return;
		const byAffectedId = new Map();
		for (let i = 0; i < b.allParseOffers.length; i++) {
			const o = b.allParseOffers[i];
			if (!o || o.affectedId == null) continue;
			byAffectedId.set(String(o.affectedId), o);
		}
		rows.forEach(row => {
			const subId = row.getAttribute('subgroup-id');
			const offer = subId != null ? byAffectedId.get(String(subId)) : null;
			if (!offer || !offer.recived?.[0]) return;
			const rec = offer.recived[0];
			const recItem = b.items?.[rec[0]];
			if (!recItem || !/gold nugget|samorod/i.test(recItem.name || '')) return;
			const req0 = offer.required?.[0];
			if (!req0) return;
			const reqItem = b.items?.[req0[0]];
			if (!reqItem || !reqItem.name) return;
			const nameEl = row.querySelector('.name-wrapper .name, .name');
			if (!nameEl) return;
			if (!nameEl.dataset.rpOrigName) nameEl.dataset.rpOrigName = nameEl.textContent || '';
			const countMatch = nameEl.dataset.rpOrigName.match(/(\s*\(\d+\))\s*$/);
			const countSuffix = countMatch ? countMatch[1] : '';
			const nuggets = Number(rec[1]) || 0;
			const label = `${reqItem.name}${countSuffix}`;
			if (nameEl.__rpNugHtml !== label) {
				nameEl.__rpNugHtml = label;
				nameEl.textContent = label;
			}
			nameEl.title = `${reqItem.name} → ${nuggets} samorodków${countSuffix}`;
		});
	}

	function hookBarterWindow() {
		const b = W.Engine?.barter;
		if (!b || typeof b.buildRecipeList !== 'function' || b.buildRecipeList.__rpNuggetWrapped) return false;
		const orig = b.buildRecipeList;
		const wrapped = function () {
			const res = orig.apply(this, arguments);
			if (cfg.enabled && cfg.renameBarterList) {
				try { renameBarterRows(); } catch (_) {}
				setTimeout(() => { if (cfg.enabled && cfg.renameBarterList) { try { renameBarterRows(); } catch (_) {} } }, 50);
			}
			return res;
		};
		wrapped.__rpNuggetWrapped = true;
		b.buildRecipeList = wrapped;
		return true;
	}

	function installHooks() {
		if (W.__rpNuggetHooks) return;
		W.__rpNuggetHooks = true;
		window.addEventListener('pointerover', (e) => {
			if (!cfg.enabled) return;
			const t = e.target;
			if (!t || typeof t.closest !== 'function') return;
			const itemEl = t.closest('.item');
			if (!itemEl) return;
			const m = itemEl.className && itemEl.className.match(/\bitem-id-(\d+)\b/);
			if (m) {
				const item = W.Engine?.items?.getItemById?.(m[1]);
				if (item) {
					const tplMatch = item.tpl && byTpl.has(Number(item.tpl));
					const nameMatch = item.name && byName.has(normName(item.name));
					if (!tplMatch && !nameMatch) return;
				}
			} else if (!itemEl.closest('.barter-content, .shop-content, .auction-window')) {
				return;
			}
			scheduleApply();
			if (tipTimer) clearTimeout(tipTimer);
			tipTimer = setTimeout(() => {
				tipTimer = null;
				applyToVisibleTips();
			}, 65);
		}, true);
		window.addEventListener('pointerout', () => {
			if (tipTimer) { clearTimeout(tipTimer); tipTimer = null; }
		}, true);
		hookBarterWindow();
		const waitInit = setInterval(() => {
			if (hookBarterWindow()) clearInterval(waitInit);
		}, 1000);
		setTimeout(() => clearInterval(waitInit), 30000);
	}

	function renderPane(container) {
		const eventActive = isEventActive();
		const totalCount = PERM_OFFERS.length + (cfg.showEvent && eventActive ? EVENT_OFFERS.length : 0) + extraOffers.length;
		const rowsHtml = Array.from(byName.values())
			.map(arr => arr[0])
			.sort((a, b) => a.name.localeCompare(b.name, 'pl'))
			.map(r => {
				const all = byName.get(normName(r.name)) || [r];
				const badge = r.source === 'event' ? ' <span style="color:#7dd3fc;font-size:10px;">[event]</span>' : (r.source === 'extra' ? ' <span style="color:#86efac;font-size:10px;">[barter]</span>' : '');
				const rateTxt = all.map(x => `${x.nuggets} za ${x.need}${x.costValue ? ` (${x.costValue} SŁ)` : ''}`).join(' / ');
				return `<div data-rp-nug-row="${escapeHtml(normName(r.name))}" style="display:flex;justify-content:space-between;gap:8px;padding:3px 4px;border-bottom:1px solid rgba(255,255,255,.06);font-size:11px;">
					<span>${escapeHtml(r.name)}${badge}</span>
					<b style="color:#f5c542;white-space:nowrap;">${escapeHtml(rateTxt)}</b>
				</div>`;
			}).join('');

		container.innerHTML = `
			<div class="opt-header interface-element-header-3">Samorodki (Gold Nugget)</div>
			<div class="rp-card">
				<label class="rp-check-row"><input type="checkbox" id="rp-nug-enabled" ${cfg.enabled ? 'checked' : ''}><span>Pokazuj wartość w samorodkach w dymku przedmiotu</span></label>
				<label class="rp-check-row"><input type="checkbox" id="rp-nug-event" ${cfg.showEvent ? 'checked' : ''}><span>Uwzględniaj pulę eventową (${EVENT_OFFERS.length} ofert, ${eventActive ? `ważna do ${EVENT_EXPIRE_LABEL}` : `wygasła ${EVENT_EXPIRE_LABEL}`})</span></label>
				<label class="rp-check-row"><input type="checkbox" id="rp-nug-qty" ${cfg.showReqQty ? 'checked' : ''}><span>Pokazuj wymaganą liczbę sztuk (np. za 10)</span></label>
				<label class="rp-check-row"><input type="checkbox" id="rp-nug-cost" ${cfg.showCost ? 'checked' : ''}><span>Pokazuj koszt w SŁ (Draconite)</span></label>
				<label class="rp-check-row"><input type="checkbox" id="rp-nug-total" ${cfg.showTotalForStack ? 'checked' : ''}><span>Przeliczaj dla całego stacka w eq</span></label>
				<label class="rp-check-row"><input type="checkbox" id="rp-nug-rename-barter" ${cfg.renameBarterList ? 'checked' : ''}><span>Pokazuj nazwy przedmiotów zamiast „Gold Nugget” na liście wymiany</span></label>
				<div class="rp-sep"></div>
				<div class="rp-row" style="gap:6px;flex-wrap:wrap;">
					<button type="button" class="rp-btn secondary" id="rp-nug-scan">Zczytaj z otwartego barteru</button>
					${extraOffers.length ? `<button type="button" class="rp-btn danger" id="rp-nug-clear-extra">Usuń dodane (${extraOffers.length})</button>` : ''}
				</div>
				<div id="rp-nug-status" style="margin-top:4px;font-size:11px;color:#b9d6a8;">Załadowano ${totalCount} ofert (${PERM_OFFERS.length} stałych, ${EVENT_OFFERS.length} eventowych, ${extraOffers.length} z barteru).</div>
			</div>
			<div class="opt-header interface-element-header-3">Baza wymian</div>
			<div class="rp-card">
				<input type="text" id="rp-nug-search" placeholder="Szukaj przedmiotu..." style="width:100%;margin-bottom:6px;box-sizing:border-box;">
				<div style="max-height:240px;overflow-y:auto;">${rowsHtml}</div>
			</div>`;

		const bind = (id, key, rebuild = false) => {
			const el = container.querySelector(id);
			if (!el) return;
			el.addEventListener('change', () => {
				cfg[key] = el.checked;
				saveCfg();
				if (rebuild) rebuildIndex();
				applyToVisibleTips();
				if (rebuild) renderPane(container);
			});
		};
		bind('#rp-nug-enabled', 'enabled', false);
		bind('#rp-nug-event', 'showEvent', true);
		bind('#rp-nug-qty', 'showReqQty', false);
		bind('#rp-nug-cost', 'showCost', false);
		bind('#rp-nug-total', 'showTotalForStack', false);
		const renameCb = container.querySelector('#rp-nug-rename-barter');
		if (renameCb) renameCb.addEventListener('change', () => {
			cfg.renameBarterList = renameCb.checked;
			saveCfg();
			renameBarterRows();
		});

		const scanBtn = container.querySelector('#rp-nug-scan');
		const statusEl = container.querySelector('#rp-nug-status');
		if (scanBtn) scanBtn.addEventListener('click', () => {
			const res = scanOpenBarter();
			if (statusEl) statusEl.textContent = res.msg;
			if (res.added > 0) renderPane(container);
		});

		const clearBtn = container.querySelector('#rp-nug-clear-extra');
		if (clearBtn) clearBtn.addEventListener('click', () => {
			extraOffers = [];
			saveExtra(extraOffers);
			rebuildIndex();
			renderPane(container);
		});

		const searchInp = container.querySelector('#rp-nug-search');
		if (searchInp) searchInp.addEventListener('input', () => {
			const q = normName(searchInp.value);
			container.querySelectorAll('[data-rp-nug-row]').forEach(row => {
				const k = row.getAttribute('data-rp-nug-row') || '';
				row.style.display = (!q || k.includes(q)) ? 'flex' : 'none';
			});
		});
	}

	rebuildIndex();
	const nugBootTimer = setInterval(() => {
		if (!W.Engine || !W.Engine.allInit) return;
		clearInterval(nugBootTimer);
		injectStyles();
		installHooks();
	}, 400);

	if (W.__ROPUCH_SETTINGS_HOST__) {
		W.__ROPUCH_SETTINGS_HOST__.registerAddon({
			id: 'nugget-value',
			titlePl: 'Samorodki',
			titleEn: 'Gold Nuggets',
			paneClass: 'rp-pane-nugget-value',
			keywords: ['samorodki', 'gold nugget', 'nugget', 'wymiana', 'lottery', 'barter', 'wartość', 'value', 'draconite', 'sł'],
			getEnabled: () => Boolean(cfg.enabled),
			setEnabled: (v) => {
				cfg.enabled = Boolean(v);
				saveCfg();
				if (cfg.enabled) attachTipObserver();
				else detachTipObserver();
				applyToVisibleTips();
			},
			mount: renderPane,
			onOpen: renderPane
		});
	}
})();
