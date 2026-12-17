// ============================================
// ESTADO GLOBAL DEL JUEGO
// ============================================
const gameState = {
    playerName: 'Encargado',
    money: 100,
    day: 1,
    playerPos: { x: 0, y: 0 },
    speed: 4,
    keys: {},
    currentInteraction: null,
    currentShelf: null,
    selectedInventoryItem: null,
    shelves: [],
    inventory: [],
    totalSales: 0,
    totalItemsSold: 0,
    // Sistema de paquetes
    packsInStock: 0,
    wolfPool: { blanco: 5, rubio: 5, marron: 5, calico: 5, gris: 5 },
    packsOpened: 0,
    totalCardsGenerated: 0
};

// ============================================
// CONFIGURACIÓN DEL PAQUETE "PRADERAS TRANQUILAS"
// ============================================
const PACK_CONFIG = {
    id: 'pack_praderas',
    name: 'Praderas Tranquilas',
    price: 5,
    cardsPerPack: 10,
    specialCardPositions: [5, 10], // Cartas con rarezas extendidas
    icon: '🌿'
};

// ============================================
// DATOS DE LOBITOS
// ============================================
const WOLF_TYPES = {
    blanco: { name: 'Lobito Blanco', color: '#f0f0f0', icon: '🤍' },
    rubio:  { name: 'Lobito Rubio',  color: '#f4d03f', icon: '💛' },
    marron: { name: 'Lobito Marrón', color: '#8b4513', icon: '🤎' },
    calico: { name: 'Lobito Calico', color: '#e8a87c', icon: '🧡', hasPatches: true },
    gris:   { name: 'Lobito Gris',   color: '#a0a0a0', icon: '🩶' }
};

const RARITY = {
    comun:      { label: 'Común',      color: '#9aa0a6' },
    raro:       { label: 'Raro',       color: '#4a90d9' },
    epico:      { label: 'Épico',      color: '#9b59d0' },
    legendario: { label: 'Legendario', color: '#e0a526' },
    prisma:     { label: 'Prisma',     color: '#ff69b4' },
    mitico:     { label: 'Mítico',     color: '#d6336c' },
    celestial:  { label: 'Celestial',  color: '#bfe3ff' }
};

// Probabilidades cartas 1-4
const RARITY_CHANCES_NORMAL = { comun: 60, raro: 30, epico: 10 };

// Probabilidades carta 5 (y 10)
const RARITY_CHANCES_SPECIAL = {
    raro: 88.7899, epico: 10, legendario: 1,
    prisma: 0.2, mitico: 0.01, celestial: 0.0001
};

// Modificadores
const MODIFIER_CHANCES = { holo: 5, firmada: 1 };

// ============================================
// SISTEMA DE GENERACIÓN DE CARTAS
// ============================================

function selectWolfFromPool() {
    const pool = gameState.wolfPool;
    const totalCards = Object.values(pool).reduce((s, c) => s + c, 0);

    // Si quedan menos de 5 en total, tira al azar entre todos
    if (totalCards < 5) {
        const wolves = Object.keys(pool);
        return wolves[Math.floor(Math.random() * wolves.length)];
    }

    const available = Object.keys(pool).filter(w => pool[w] > 0);
    if (available.length === 0) {
        resetWolfPool();
        return selectWolfFromPool();
    }

    const selected = available[Math.floor(Math.random() * available.length)];
    pool[selected]--;
    return selected;
}

function resetWolfPool() {
    gameState.wolfPool = { blanco: 5, rubio: 5, marron: 5, calico: 5, gris: 5 };
}

function generateRarity(cardPosition) {
    const isSpecial = PACK_CONFIG.specialCardPositions.includes(cardPosition);
    const chances = isSpecial ? RARITY_CHANCES_SPECIAL : RARITY_CHANCES_NORMAL;

    const roll = Math.random() * 100;
    let cumulative = 0;
    for (const [rarity, chance] of Object.entries(chances)) {
        cumulative += chance;
        if (roll <= cumulative) return rarity;
    }
    return Object.keys(chances)[0];
}

function generateModifiers() {
    const m = { holo: false, firmada: false };
    if (Math.random() * 100 <= MODIFIER_CHANCES.holo) m.holo = true;
    if (Math.random() * 100 <= MODIFIER_CHANCES.firmada) m.firmada = true;
    return m;
}

function generateWolfName(wolfType) {
    const names = {
        blanco: ['Nieve', 'Copo', 'Alba', 'Perla', 'Escarcha', 'Luna'],
        rubio:  ['Sol', 'Ámbar', 'Miel', 'Oro', 'Trigo', 'Brillo'],
        marron: ['Cacao', 'Tierra', 'Roble', 'Café', 'Barro', 'Raíz'],
        calico: ['Mancha', 'Caramelo', 'Mosaico', 'Pincel', 'Arlequín'],
        gris:   ['Ceniza', 'Bruma', 'Nimbo', 'Rocío', 'Cumbre', 'Menta', 'Cobre', 'Tundra', 'Salvia', 'Tommy']
    };
    const list = names[wolfType] || ['Lobito'];
    return list[Math.floor(Math.random() * list.length)];
}

function calculateCardValue(rarity, holo, firmada) {
    const base = { comun:2, raro:5, epico:15, legendario:50, prisma:150, mitico:500, celestial:5000 };
    let v = base[rarity] || 1;
    if (holo) v *= 1.5;
    if (firmada) v *= 2;
    return Math.floor(v);
}

function generateCard(cardPosition) {
    const wolfType = selectWolfFromPool();
    const rarity = generateRarity(cardPosition);
    const mods = generateModifiers();
    gameState.totalCardsGenerated++;

    return {
        id: `card_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        wolfType, rarity,
        holo: mods.holo, firmada: mods.firmada,
        name: generateWolfName(wolfType),
        type: 'card',
        value: calculateCardValue(rarity, mods.holo, mods.firmada)
    };
}

// Abre un paquete y devuelve las 10 cartas
function openPack() {
    gameState.packsOpened++;
    const cards = [];
    for (let i = 1; i <= PACK_CONFIG.cardsPerPack; i++) {
        cards.push(generateCard(i));
    }
    cards.forEach(c => gameState.inventory.push(c));
    return cards;
}

// ============================================
// SISTEMA DE TOMMY (Lobito Gris) — ESCENAS SVG
// ============================================
const TOMMY_CARDS = {
    comun:      { name: "Praderas Nuevas" },
    raro:       { name: "Siesta de Bayas" },
    epico:      { name: "La Mochila" },
    legendario: { name: "Tommy" },
    prisma:     { name: "Reflejo Curioso" },
    mitico:     { name: "Aurora de los Tres" },
    celestial:  { name: "La Victoria" }
};

// Lobito-caja paramétrico. cx,cy = centro del cuerpo; s = escala.
// El lobo se dibuja en coords locales (cuerpo centrado en x=0, top y=-22).
function createWolfSVG({ color = '#ffffff', cx = 50, cy = 55, s = 1, expression = 'normal', accessories = [] } = {}) {
    const stroke = '#1a1a2e';
    const ears = `
        <polygon points="-14,-22 -8,-44 -2,-22" fill="${color}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>
        <polygon points="2,-22 8,-44 14,-22" fill="${color}" stroke="${stroke}" stroke-width="3" stroke-linejoin="round"/>`;
    const body = `<rect x="-24" y="-22" width="48" height="44" rx="14" fill="${color}" stroke="${stroke}" stroke-width="4"/>`;

    let face = '';
    if (expression === 'sleeping') {
        face = `<path d="M -2 -2 q 4 -3 8 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>
                <text x="14" y="-14" font-size="8" fill="${stroke}">z</text>`;
    } else if (expression === 'happy') {
        face = `<circle cx="8" cy="-2" r="4" fill="${stroke}"/>
                <path d="M 2 10 q 6 6 12 0" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    } else if (expression === 'surprised') {
        face = `<circle cx="8" cy="-2" r="5" fill="${stroke}"/><circle cx="9.5" cy="-3.5" r="1.5" fill="#fff"/>
                <ellipse cx="8" cy="12" rx="3" ry="4" fill="${stroke}"/>`;
    } else if (expression === 'shocked') {
        face = `<circle cx="2" cy="-2" r="5" fill="${stroke}"/><circle cx="14" cy="-2" r="5" fill="${stroke}"/>
                <circle cx="3" cy="-3.5" r="1.5" fill="#fff"/><circle cx="15" cy="-3.5" r="1.5" fill="#fff"/>
                <ellipse cx="8" cy="14" rx="5" ry="7" fill="${stroke}"/>`;
    } else if (expression === 'biting') {
        face = `<circle cx="8" cy="-2" r="4" fill="${stroke}"/>
                <ellipse cx="8" cy="13" rx="7" ry="5" fill="${stroke}"/>`;
    } else {
        face = `<circle cx="8" cy="-2" r="4" fill="${stroke}"/>`;
    }

    let acc = '';
    if (accessories.includes('collar')) {
        acc = `<rect x="-16" y="16" width="32" height="6" rx="2" fill="#4488ff" stroke="${stroke}" stroke-width="1.5"/>
               <rect x="-6" y="20" width="14" height="9" rx="1.5" fill="#ffcc00" stroke="${stroke}" stroke-width="1"/>
               <text x="1" y="27" font-size="5" fill="${stroke}" text-anchor="middle" font-weight="bold">Tommy</text>`;
    }
    let pack = '';
    if (accessories.includes('backpack')) {
        pack = `<rect x="14" y="-14" width="22" height="34" rx="4" fill="#8b4513" stroke="${stroke}" stroke-width="3"/>
                <rect x="20" y="-20" width="12" height="10" rx="3" fill="#654321" stroke="${stroke}" stroke-width="2"/>`;
    }
    return `<g transform="translate(${cx},${cy}) scale(${s})">${pack}${ears}${body}${face}${acc}</g>`;
}

function getPawSVG() {
    return `<svg class="paw-seal" viewBox="0 0 100 100">
        <g fill="#d0d0d0">
            <ellipse cx="50" cy="65" rx="25" ry="20"/>
            <circle cx="25" cy="35" r="12"/><circle cx="50" cy="25" r="12"/>
            <circle cx="75" cy="35" r="12"/><circle cx="15" cy="55" r="10"/>
            <circle cx="85" cy="55" r="10"/>
        </g>
    </svg>`;
}

// Helper: cielo + suelo
const skyGround = (sky, ground) =>
    `<rect width="100" height="100" fill="${sky}"/><rect y="70" width="100" height="30" fill="${ground}"/>`;

// ---- ESCENAS ----
function sceneComun() {
    return `<svg viewBox="0 0 100 100" style="width:100%;height:100%;">
        ${skyGround('#87CEEB', '#90EE90')}
        <circle cx="18" cy="18" r="8" fill="#FFD700"/>
        <circle cx="32" cy="14" r="5" fill="#fff" opacity=".85"/>
        <circle cx="40" cy="16" r="6" fill="#fff" opacity=".85"/>
        <circle cx="15" cy="78" r="2.5" fill="#FF69B4"/>
        <circle cx="85" cy="82" r="2.5" fill="#FFD700"/>
        <circle cx="50" cy="86" r="2" fill="#FF6347"/>
        ${createWolfSVG({ color: '#a0a0a0', cx: 50, cy: 60, s: 1, expression: 'surprised' })}
    </svg>`;
}

function sceneRaro() {
    return `<svg viewBox="0 0 100 100" style="width:100%;height:100%;">
        ${skyGround('#87CEEB', '#90EE90')}
        <ellipse cx="16" cy="64" rx="14" ry="12" fill="#228B22" stroke="#1a1a2e" stroke-width="2"/>
        <circle cx="11" cy="60" r="2" fill="#FF0000"/><circle cx="18" cy="58" r="2" fill="#FF0000"/>
        <circle cx="22" cy="64" r="2" fill="#FF0000"/><circle cx="14" cy="66" r="2" fill="#FF0000"/>
        ${createWolfSVG({ color: '#a0a0a0', cx: 58, cy: 64, s: 0.95, expression: 'sleeping' })}
    </svg>`;
}

function sceneEpico() {
    const others = [
        { c: '#ffffff', x: 62 }, { c: '#f4d03f', x: 68 }, { c: '#8b4513', x: 74 },
        { c: '#e8a87c', x: 80 }, { c: '#a0a0a0', x: 86 }
    ];
    const ears = others.map(o =>
        `<polygon points="${o.x - 3},44 ${o.x},34 ${o.x + 3},44" fill="${o.c}" stroke="#1a1a2e" stroke-width="1.5"/>`
    ).join('');
    return `<svg viewBox="0 0 100 100" style="width:100%;height:100%;">
        ${skyGround('#87CEEB', '#90EE90')}
        ${ears}
        ${createWolfSVG({ color: '#a0a0a0', cx: 45, cy: 62, s: 1, expression: 'normal', accessories: ['backpack'] })}
    </svg>`;
}

function sceneLegendario() {
    return `<svg viewBox="0 0 100 100" style="width:100%;height:100%;">
        ${skyGround('#87CEEB', '#90EE90')}
        <circle cx="18" cy="18" r="8" fill="#FFD700"/>
        ${createWolfSVG({ color: '#a0a0a0', cx: 50, cy: 55, s: 1.2, expression: 'happy', accessories: ['collar'] })}
    </svg>`;
}

function scenePrisma() {
    return `<svg viewBox="0 0 100 100" style="width:100%;height:100%;">
        ${skyGround('#87CEEB', '#90EE90')}
        <polygon points="62,28 74,50 50,50" fill="#E0FFFF" stroke="#4488ff" stroke-width="2" opacity=".85">
            <animate attributeName="opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite"/>
        </polygon>
        <line x1="66" y1="40" x2="88" y2="26" stroke="#FF69B4" stroke-width="2" opacity=".7"/>
        <line x1="66" y1="40" x2="90" y2="36" stroke="#FFD700" stroke-width="2" opacity=".7"/>
        <line x1="66" y1="40" x2="90" y2="46" stroke="#00FF00" stroke-width="2" opacity=".7"/>
        ${createWolfSVG({ color: '#a0a0a0', cx: 32, cy: 62, s: 1, expression: 'surprised' })}
    </svg>`;
}

function sceneMitico() {
    const stars = [[15,18],[28,12],[40,22],[72,16],[85,24],[60,10]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#fff"><animate attributeName="opacity" values="1;0.2;1" dur="1.6s" repeatCount="indefinite"/></circle>`).join('');
    return `<svg viewBox="0 0 100 100" style="width:100%;height:100%;">
        <defs>
            <linearGradient id="aurora" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#00FF88;stop-opacity:.8"/>
                <stop offset="50%" style="stop-color:#00CCFF;stop-opacity:.6"/>
                <stop offset="100%" style="stop-color:#9933FF;stop-opacity:.8"/>
            </linearGradient>
        </defs>
        <rect width="100" height="100" fill="#0f0c29"/>
        <rect y="72" width="100" height="28" fill="#1a1a3e"/>
        <rect width="100" height="55" fill="url(#aurora)" opacity=".6">
            <animate attributeName="opacity" values="0.4;0.85;0.4" dur="3s" repeatCount="indefinite"/>
        </rect>
        ${stars}
        <rect x="-12" y="56" width="30" height="40" rx="14" fill="#ffffff" stroke="#1a1a2e" stroke-width="3"/>
        <rect x="82" y="56" width="30" height="40" rx="14" fill="#f4d03f" stroke="#1a1a2e" stroke-width="3"/>
        ${createWolfSVG({ color: '#a0a0a0', cx: 50, cy: 62, s: 1, expression: 'normal' })}
    </svg>`;
}

function sceneCelestial() {
    const squares = Array.from({ length: 10 }, (_, i) =>
        `<rect x="${i * 10}" y="58" width="10" height="6" fill="${i % 2 ? '#000' : '#fff'}"/>`).join('');
    return `<svg viewBox="0 0 100 100" style="width:100%;height:100%;">
        <rect width="100" height="100" fill="#87CEEB"/>
        <rect y="64" width="100" height="36" fill="#8B4513"/>
        ${squares}
        ${createWolfSVG({ color: '#f4d03f', cx: 24, cy: 74, s: 1.5, expression: 'shocked' })}
        ${createWolfSVG({ color: '#a0a0a0', cx: 68, cy: 50, s: 1.1, expression: 'biting', accessories: ['collar'] })}
    </svg>`;
}

const TOMMY_SCENES = {
    comun: sceneComun, raro: sceneRaro, epico: sceneEpico,
    legendario: sceneLegendario, prisma: scenePrisma,
    mitico: sceneMitico, celestial: sceneCelestial
};

function renderTommyCard({ rarity, holo = false, firmada = false }) {
    const sceneSVG = TOMMY_SCENES[rarity]();
    const displayName = (rarity === 'legendario' || rarity === 'celestial') ? 'Tommy' : 'Lobito Gris';

    return `<div class="wolf-card r-${rarity} ${holo ? 'is-holo' : ''} ${firmada ? 'is-signed' : ''}">
        <div class="tommy-scene">${sceneSVG}</div>
        <div class="wc-namebar"></div>
        <div class="wc-rarity-tag">${RARITY[rarity].label}</div>
        <div style="position:absolute;top:18px;left:0;right:0;text-align:center;font-size:10px;font-weight:bold;color:#fff;text-shadow:1px 1px 2px #000;">${displayName}</div>
        <div class="wc-holo"></div>
        ${firmada ? getPawSVG() : ''}
    </div>`;
}

function buildRarityLab() {
    const rarities = ['comun','raro','epico','legendario','prisma','mitico','celestial'];
    document.getElementById('rarity-grid').innerHTML =
        rarities.map(r => renderTommyCard({ rarity: r })).join('');
    document.getElementById('rarity-stack').innerHTML =
        renderTommyCard({ rarity: 'celestial', holo: true, firmada: true });
}
function openRarityLab() { buildRarityLab(); document.getElementById('rarity-lab').classList.remove('hidden'); }
function closeRarityLab() { document.getElementById('rarity-lab').classList.add('hidden'); }

// ============================================
// CATÁLOGOS DE TIENDA
// ============================================
const ITEM_TYPES = {
    card:    { icon: '🃏', basePrice: 5, categories: ['básico','raro','legendario'] },
    package: { icon: '📦', basePrice: 15, categories: ['comida','juguetes','accesorios'] }
};

const INVENTORY_STARTER = [
    { id: 'card_basic_1', name: 'Lobito Básico', type: 'card', category: 'básico', cost: 3 },
    { id: 'card_fat_1', name: 'Lobito Gordinflón', type: 'card', category: 'raro', cost: 8 },
    { id: 'pkg_food_1', name: 'Paquete Croquetas', type: 'package', category: 'comida', cost: 10 },
    { id: 'pkg_toy_1', name: 'Paquete Juguetes', type: 'package', category: 'juguetes', cost: 12 }
];

const STOCK_CATALOG = [
    { id: PACK_CONFIG.id, name: `Paquete ${PACK_CONFIG.name}`, type: 'package',
      price: PACK_CONFIG.price, icon: PACK_CONFIG.icon,
      desc: `${PACK_CONFIG.cardsPerPack} cartas aleatorias (cartas 5 y 10 especiales)` },
    { id: 'buy_card_basic', name: 'Carta Lobito Básico', type: 'card', price: 3, icon: '🃏', desc: 'Un lobito blanco y sencillo' },
    { id: 'buy_card_fat', name: 'Carta Lobito Gordinflón', type: 'card', price: 8, icon: '🐺', desc: 'Redondo y adorable' },
    { id: 'buy_card_bronze', name: 'Carta Lobito Bronce', type: 'card', price: 20, icon: '🥉', desc: 'Brillo metalúrgico' },
    { id: 'buy_pkg_food', name: 'Paquete Comida', type: 'package', price: 10, icon: '📦', desc: 'Croquetas premium' },
    { id: 'buy_pkg_toys', name: 'Paquete Juguetes', type: 'package', price: 12, icon: '🎁', desc: 'Pelotas y huesos' },
    { id: 'buy_pkg_access', name: 'Paquete Accesorios', type: 'package', price: 15, icon: '🎀', desc: 'Collares y moños' }
];

const FURNITURE_CATALOG = [
    { id: 'buy_shelf', name: 'Estantería Nueva', price: 50, icon: '🗄️', desc: '12 casillas adicionales' }
];

// ============================================
// INICIALIZACIÓN
// ============================================
function startGame() {
    const nameInput = document.getElementById('player-name-input').value.trim();
    if (nameInput) gameState.playerName = nameInput;

    document.getElementById('name-modal').classList.add('hidden');
    document.getElementById('player-tag').textContent = gameState.playerName;
    document.getElementById('hud-player-name').textContent = gameState.playerName;

    initGame();
}

function initGame() {
    gameState.playerPos = { x: window.innerWidth / 2 - 20, y: window.innerHeight - 150 };
    gameState.inventory = [...INVENTORY_STARTER];

    createShelf(); createShelf();
    renderShelves(); updateHUD();
    setupEventListeners();
    requestAnimationFrame(gameLoop);
}

function createShelf() {
    const shelfId = gameState.shelves.length + 1;
    gameState.shelves.push({
        id: shelfId,
        slots: Array.from({ length: 12 }, () => ({ items: [], price: 0 }))
    });
}

// ============================================
// RENDERIZADO DE ESTANTERÍAS
// ============================================
function renderShelves() {
    const container = document.getElementById('shelves-container');
    container.innerHTML = '';

    gameState.shelves.forEach(shelf => {
        const shelfEl = document.createElement('div');
        shelfEl.className = 'shelf';
        shelfEl.dataset.shelfId = shelf.id;

        const label = document.createElement('div');
        label.className = 'shelf-label';
        label.textContent = `Estante ${shelf.id}`;
        shelfEl.appendChild(label);

        shelf.slots.forEach((slot, idx) => {
            const slotEl = document.createElement('div');
            slotEl.className = 'slot';
            slotEl.dataset.slotIndex = idx;

            if (slot.items.length > 0) {
                slotEl.classList.add('filled');
                const itemName = slot.items[0].name.split(' ').slice(1).join(' ') || slot.items[0].name;
                slotEl.innerHTML = `
                    <div class="slot-name">${itemName}</div>
                    <div class="slot-count">x${slot.items.length}</div>
                    <div class="slot-price">$${slot.price}</div>`;
            }
            shelfEl.appendChild(slotEl);
        });

        shelfEl.addEventListener('click', () => {
            if (isPlayerNearShelf(shelf.id)) openShelfModal(shelf.id);
        });
        container.appendChild(shelfEl);
    });
}

function updateHUD() {
    document.getElementById('hud-money').textContent = gameState.money;
    document.getElementById('hud-day').textContent = `Día ${gameState.day}`;
    const stockEl = document.getElementById('hud-stock');
    if (stockEl) stockEl.textContent = gameState.packsInStock;
}

// ============================================
// MOVIMIENTO Y PROXIMIDAD
// ============================================
function setupEventListeners() {
    window.addEventListener('keydown', e => {
        gameState.keys[e.key.toLowerCase()] = true;
        if (e.key.toLowerCase() === 'e') handleInteraction();
        if (e.key === 'Escape') closeAllModals();
    });
    window.addEventListener('keyup', e => { gameState.keys[e.key.toLowerCase()] = false; });
}

function gameLoop() {
    if (gameState.keys['w'] || gameState.keys['arrowup']) gameState.playerPos.y -= gameState.speed;
    if (gameState.keys['s'] || gameState.keys['arrowdown']) gameState.playerPos.y += gameState.speed;
    if (gameState.keys['a'] || gameState.keys['arrowleft']) gameState.playerPos.x -= gameState.speed;
    if (gameState.keys['d'] || gameState.keys['arrowright']) gameState.playerPos.x += gameState.speed;

    const maxX = window.innerWidth - 40, maxY = window.innerHeight - 90;
    gameState.playerPos.x = Math.max(0, Math.min(maxX, gameState.playerPos.x));
    gameState.playerPos.y = Math.max(0, Math.min(maxY, gameState.playerPos.y));

    const p = document.getElementById('player');
    p.style.left = gameState.playerPos.x + 'px';
    p.style.top = gameState.playerPos.y + 'px';

    checkProximity();
    requestAnimationFrame(gameLoop);
}

function checkProximity() {
    const pr = document.getElementById('player').getBoundingClientRect();
    const msg = document.getElementById('interaction-msg');
    let near = null, action = '';

    const comp = document.getElementById('computer');
    if (isClose(pr, comp.getBoundingClientRect(), 100)) {
        near = 'computer'; action = 'abrir el sistema'; comp.classList.add('near');
    } else comp.classList.remove('near');

    if (!near) {
        document.querySelectorAll('.shelf').forEach(sh => {
            if (isClose(pr, sh.getBoundingClientRect(), 80)) {
                near = `shelf-${sh.dataset.shelfId}`; action = 'gestionar estante';
            }
        });
    }

    if (near) {
        gameState.currentInteraction = near;
        msg.classList.remove('hidden');
        document.getElementById('interaction-action').textContent = action;
    } else {
        gameState.currentInteraction = null;
        msg.classList.add('hidden');
    }
}

function isClose(r1, r2, d) {
    return !(r1.right+d < r2.left || r1.left-d > r2.right || r1.bottom+d < r2.top || r1.top-d > r2.bottom);
}

function isPlayerNearShelf(id) {
    const pr = document.getElementById('player').getBoundingClientRect();
    const sh = document.querySelector(`[data-shelf-id="${id}"]`);
    if (!sh) return false;
    return isClose(pr, sh.getBoundingClientRect(), 80);
}

function handleInteraction() {
    if (!gameState.currentInteraction) return;
    if (gameState.currentInteraction === 'computer') openComputerModal();
    else if (gameState.currentInteraction.startsWith('shelf-'))
        openShelfModal(parseInt(gameState.currentInteraction.split('-')[1]));
}

// ============================================
// MODAL DE ESTANTERÍA
// ============================================
function openShelfModal(id) {
    gameState.currentShelf = id;
    document.getElementById('shelf-modal').classList.remove('hidden');
    document.getElementById('shelf-modal-title').textContent = `Estante ${id}`;
    renderInventoryList(); renderShelfSlots(id);
}

function closeShelfModal() {
    document.getElementById('shelf-modal').classList.add('hidden');
    gameState.currentShelf = null; gameState.selectedInventoryItem = null;
    renderShelves();
}

function renderInventoryList() {
    const list = document.getElementById('inventory-list');
    list.innerHTML = '';
    if (gameState.inventory.length === 0) {
        list.innerHTML = '<p style="opacity:.5;font-size:13px;">Inventario vacío.</p>';
        return;
    }
    gameState.inventory.forEach(item => {
        const el = document.createElement('div');
        el.className = 'inv-item';
        if (item.type === 'card') {
            const w = WOLF_TYPES[item.wolfType] || { icon: '🃏' };
            el.textContent = `${w.icon} ${item.name} [${RARITY[item.rarity]?.label || '?'}]`;
        } else el.textContent = `${ITEM_TYPES[item.type]?.icon || '📦'} ${item.name}`;
        el.onclick = () => selectInventoryItem(item, el);
        list.appendChild(el);
    });
}

function selectInventoryItem(item, el) {
    gameState.selectedInventoryItem = item;
    document.querySelectorAll('.inv-item').forEach(e => e.classList.remove('selected'));
    el.classList.add('selected');
}

function renderShelfSlots(id) {
    const grid = document.getElementById('shelf-slots');
    grid.innerHTML = '';
    const shelf = gameState.shelves.find(s => s.id === id);
    if (!shelf) return;

    shelf.slots.forEach((slot, idx) => {
        const el = document.createElement('div');
        el.className = 'mgr-slot';
        if (slot.items.length > 0) {
            el.classList.add('filled');
            const n = slot.items[0].name.split(' ').slice(1).join(' ') || slot.items[0].name;
            el.innerHTML = `<div style="font-size:10px;text-align:center;">${n}</div>
                            <div style="font-size:11px;font-weight:bold;">x${slot.items.length}</div>
                            <input type="number" value="${slot.price}" min="1"
                                   onchange="updateSlotPrice(${id},${idx},this.value)"
                                   onclick="event.stopPropagation()">`;
        } else el.innerHTML = '<div style="color:#777;font-size:10px;">Vacío</div>';
        el.onclick = () => placeItemInSlot(id, idx);
        grid.appendChild(el);
    });
}

function placeItemInSlot(shelfId, slotIdx) {
    if (!gameState.selectedInventoryItem) return alert('¡Selecciona un item primero!');
    const shelf = gameState.shelves.find(s => s.id === shelfId);
    const slot = shelf.slots[slotIdx];

    if (slot.items.length >= 3) return alert('¡Casilla llena (máx 3)!');
    if (slot.items.length > 0 && slot.items[0].id !== gameState.selectedInventoryItem.id)
        return alert('¡Solo puedes apilar items iguales!');

    slot.items.push({ ...gameState.selectedInventoryItem });
    if (slot.price === 0) slot.price = ITEM_TYPES[gameState.selectedInventoryItem.type]?.basePrice * 2 || 10;

    const invIdx = gameState.inventory.findIndex(i => i.id === gameState.selectedInventoryItem.id);
    if (invIdx > -1) gameState.inventory.splice(invIdx, 1);

    gameState.selectedInventoryItem = null;
    renderInventoryList(); renderShelfSlots(shelfId);
}

function updateSlotPrice(shelfId, slotIdx, val) {
    const shelf = gameState.shelves.find(s => s.id === shelfId);
    shelf.slots[slotIdx].price = parseInt(val) || 0;
}

// ============================================
// MODAL DEL COMPUTADOR (con flujo de paquetes renovado)
// ============================================
function openComputerModal() {
    document.getElementById('computer-modal').classList.remove('hidden');
    renderStockShop(); renderFurnitureShop(); renderStats();
}

function closeComputerModal() { document.getElementById('computer-modal').classList.add('hidden'); }
function closeAllModals() { closeShelfModal(); closeComputerModal(); closePackPurchaseModal(); }

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.remove('hidden');
    });
});

function renderStockShop() {
    const c = document.getElementById('stock-shop');
    c.innerHTML = '';
    STOCK_CATALOG.forEach(item => {
        const el = document.createElement('div');
        el.className = 'shop-item';
        const isPack = item.id === PACK_CONFIG.id;
        el.innerHTML = `
            <div class="shop-item-header">
                <div class="shop-item-icon">${item.icon}</div>
                <div class="shop-item-info">
                    <h4>${item.name}</h4>
                    <p>${item.desc}</p>
                </div>
            </div>
            <div class="shop-item-price">$${item.price} c/u</div>
            <button onclick="${isPack ? `openPackPurchaseModal()` : `buyStockDirect('${item.id}')`}"
                    ${gameState.money < item.price ? 'disabled' : ''}>
                ${isPack ? '🛒 Comprar paquete(s)' : 'Comprar'}
            </button>`;
        c.appendChild(el);
    });
}

function renderFurnitureShop() {
    const c = document.getElementById('furniture-shop');
    c.innerHTML = '';
    FURNITURE_CATALOG.forEach(item => {
        const el = document.createElement('div');
        el.className = 'shop-item';
        el.innerHTML = `
            <div class="shop-item-header">
                <div class="shop-item-icon">${item.icon}</div>
                <div class="shop-item-info"><h4>${item.name}</h4><p>${item.desc}</p></div>
            </div>
            <div class="shop-item-price">$${item.price}</div>
            <button onclick="buyFurniture('${item.id}')" ${gameState.money < item.price ? 'disabled' : ''}>Comprar</button>`;
        c.appendChild(el);
    });
}

function renderStats() {
    document.getElementById('stats-panel').innerHTML = `
        <div class="stat-card"><div class="stat-value">$${gameState.money}</div><div class="stat-label">Dinero</div></div>
        <div class="stat-card"><div class="stat-value">${gameState.day}</div><div class="stat-label">Día</div></div>
        <div class="stat-card"><div class="stat-value">${gameState.shelves.length}</div><div class="stat-label">Estanterías</div></div>
        <div class="stat-card"><div class="stat-value">${gameState.packsInStock}</div><div class="stat-label">Packs en stock</div></div>
        <div class="stat-card"><div class="stat-value">${gameState.packsOpened}</div><div class="stat-label">Packs abiertos</div></div>
        <div class="stat-card"><div class="stat-value">${gameState.totalCardsGenerated}</div><div class="stat-label">Cartas generadas</div></div>`;
}

// ============================================
// COMPRA DIRECTA (items que no son paquetes)
// ============================================
function buyStockDirect(itemId) {
    const item = STOCK_CATALOG.find(i => i.id === itemId);
    if (!item || gameState.money < item.price) return;
    gameState.money -= item.price;
    gameState.inventory.push({
        id: `${item.id}_${Date.now()}`, name: item.name, type: item.type,
        category: item.desc, cost: item.price
    });
    updateHUD(); renderStockShop(); renderInventoryList();
}

function buyFurniture(itemId) {
    const item = FURNITURE_CATALOG.find(i => i.id === itemId);
    if (!item || gameState.money < item.price) return;
    gameState.money -= item.price;
    createShelf(); renderShelves(); updateHUD(); renderFurnitureShop();
}

// ============================================
// 🌿 FLUJO DE COMPRA DE PAQUETES (renovado)
// ============================================

// Paso 1: Modal para elegir cuántos paquetes comprar
function openPackPurchaseModal() {
    const maxAffordable = Math.floor(gameState.money / PACK_CONFIG.price);
    if (maxAffordable < 1) return alert('¡No tienes dinero suficiente para un paquete!');

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'pack-purchase-modal';
    modal.innerHTML = `
        <div class="modal-box">
            <div class="modal-header">
                <h3>🌿 Comprar Paquetes "Praderas Tranquilas"</h3>
                <button class="close-btn" onclick="closePackPurchaseModal()">✕</button>
            </div>
            <p style="margin-bottom:10px;">Precio: <b>$${PACK_CONFIG.price}</b> c/u | Tu dinero: <b>$${gameState.money}</b></p>
            <p style="margin-bottom:15px;opacity:.7;">Máximo que puedes comprar: ${maxAffordable}</p>
            <div style="display:flex;gap:10px;align-items:center;justify-content:center;margin-bottom:20px;">
                <button onclick="adjustPackQty(-1)" style="padding:10px 15px;font-size:18px;">➖</button>
                <input type="number" id="pack-qty-input" value="1" min="1" max="${maxAffordable}"
                       style="width:80px;text-align:center;font-size:20px;padding:8px;">
                <button onclick="adjustPackQty(1)" style="padding:10px 15px;font-size:18px;">➕</button>
            </div>
            <p style="margin-bottom:15px;">Total a gastar: <b id="pack-total-cost">$${PACK_CONFIG.price}</b></p>
            <div style="display:flex;gap:10px;">
                <button onclick="confirmPackPurchase('open')" class="action-btn open-btn">🎴 Comprar y Abrir</button>
                <button onclick="confirmPackPurchase('stock')" class="action-btn stock-btn">📦 Comprar y Guardar en Stock</button>
            </div>
        </div>`;
    document.body.appendChild(modal);

    // Actualizar total al cambiar cantidad
    const input = document.getElementById('pack-qty-input');
    input.addEventListener('input', () => {
        const qty = Math.max(1, Math.min(maxAffordable, parseInt(input.value) || 1));
        input.value = qty;
        document.getElementById('pack-total-cost').textContent = `$${qty * PACK_CONFIG.price}`;
    });
}

function closePackPurchaseModal() {
    const m = document.getElementById('pack-purchase-modal');
    if (m) m.remove();
}

function adjustPackQty(delta) {
    const input = document.getElementById('pack-qty-input');
    const max = parseInt(input.max);
    let val = parseInt(input.value) + delta;
    val = Math.max(1, Math.min(max, val));
    input.value = val;
    document.getElementById('pack-total-cost').textContent = `$${val * PACK_CONFIG.price}`;
}

function confirmPackPurchase(action) {
    const qty = parseInt(document.getElementById('pack-qty-input').value) || 1;
    const totalCost = qty * PACK_CONFIG.price;

    if (gameState.money < totalCost) return alert('¡No tienes suficiente dinero!');

    gameState.money -= totalCost;
    updateHUD();
    renderStockShop();

    if (action === 'open') {
        // Abrir todos los paquetes comprados
        let allCards = [];
        for (let i = 0; i < qty; i++) allCards = allCards.concat(openPack());
        showPackResults(allCards, qty);
    } else {
        // Guardar en stock
        gameState.packsInStock += qty;
        updateHUD();
        renderStats();
        alert(`✅ ${qty} paquete(s) guardado(s) en stock. Total en stock: ${gameState.packsInStock}`);
    }

    closePackPurchaseModal();
}

// ============================================
// 📦 GESTIÓN DE STOCK DE PAQUETES
// ============================================
function openStockManager() {
    if (gameState.packsInStock <= 0) return alert('¡No tienes paquetes en stock!');

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'stock-manager-modal';
    modal.innerHTML = `
        <div class="modal-box">
            <div class="modal-header">
                <h3>📦 Stock de Paquetes</h3>
                <button class="close-btn" onclick="closeStockManager()">✕</button>
            </div>
            <p style="margin-bottom:15px;">Tienes <b id="stock-count-display">${gameState.packsInStock}</b> paquete(s) en stock.</p>
            <div style="display:flex;flex-direction:column;gap:10px;">
                <button onclick="openOnePackFromStock()" class="action-btn open-btn">🎴 Abrir 1 paquete</button>
                <button onclick="openAllPacksFromStock()" class="action-btn open-btn">🎴🎴 Abrir TODOS los paquetes</button>
                <button onclick="removeOnePackFromStock()" class="action-btn remove-btn">↩️ Retirar 1 paquete del stock (devolver a la tienda)</button>
            </div>
            <p style="margin-top:15px;font-size:12px;opacity:.6;">Nota: retirar un paquete NO devuelve el dinero. Solo lo quita del stock.</p>
        </div>`;
    document.body.appendChild(modal);
}

function closeStockManager() {
    const m = document.getElementById('stock-manager-modal');
    if (m) m.remove();
}

function openOnePackFromStock() {
    if (gameState.packsInStock <= 0) return alert('¡No hay paquetes en stock!');
    gameState.packsInStock--;
    const cards = openPack();
    updateHUD();
    showPackResults(cards, 1);
    closeStockManager();
}

function openAllPacksFromStock() {
    if (gameState.packsInStock <= 0) return alert('¡No hay paquetes en stock!');
    const qty = gameState.packsInStock;
    let allCards = [];
    for (let i = 0; i < qty; i++) allCards = allCards.concat(openPack());
    gameState.packsInStock = 0;
    updateHUD();
    showPackResults(allCards, qty);
    closeStockManager();
}

function removeOnePackFromStock() {
    if (gameState.packsInStock <= 0) return alert('¡No hay paquetes en stock!');
    gameState.packsInStock--;
    updateHUD();
    renderStats();
    // Actualizar el display en el modal si sigue abierto
    const display = document.getElementById('stock-count-display');
    if (display) display.textContent = gameState.packsInStock;
    if (gameState.packsInStock === 0) closeStockManager();
}

// ============================================
// 🎴 RESULTADOS DE ABRIR PAQUETE
// ============================================
function showPackResults(cards, packCount) {
    const rarityOrder = ['comun','raro','epico','legendario','prisma','mitico','celestial'];
    const rarest = cards.reduce((r, c) =>
        rarityOrder.indexOf(c.rarity) > rarityOrder.indexOf(r.rarity) ? c : r, cards[0]);

    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.id = 'pack-results-modal';
    modal.innerHTML = `
        <div class="modal-box wide">
            <div class="modal-header">
                <h3>🎉 ¡${packCount} paquete(s) abierto(s)!</h3>
                <button class="close-btn" onclick="closePackResults()">✕</button>
            </div>
            <p style="margin-bottom:15px;">Obtuviste <b>${cards.length}</b> cartas. La más rara:
               <b style="color:${RARITY[rarest.rarity].color}">${RARITY[rarest.rarity].label}</b>
               ${rarest.holo ? '✨ Holo' : ''} ${rarest.firmada ? '🖋️ Firmada' : ''}</p>
            <div class="rarity-grid">
                ${cards.map(c => renderCardPreview(c)).join('')}
            </div>
            <button onclick="closePackResults()" style="margin-top:20px;padding:10px 20px;background:var(--color-bg);border:none;border-radius:8px;color:white;font-weight:bold;cursor:pointer;">¡Genial!</button>
        </div>`;
    document.body.appendChild(modal);
}

function closePackResults() {
    const m = document.getElementById('pack-results-modal');
    if (m) m.remove();
}

function renderCardPreview(card) {
    const w = WOLF_TYPES[card.wolfType] || { icon: '🃏' };
    // Si es Lobito Gris, usar el render especial de Tommy
    if (card.wolfType === 'gris') {
        return renderTommyCard({ rarity: card.rarity, holo: card.holo, firmada: card.firmada });
    }
    return `<div class="wolf-card r-${card.rarity} ${card.holo?'is-holo':''} ${card.firmada?'is-signed':''}">
        <div style="font-size:40px;text-align:center;margin-top:20px;">${w.icon}</div>
        <div class="wc-namebar"></div>
        <div class="wc-rarity-tag">${RARITY[card.rarity].label}</div>
        <div style="position:absolute;top:18px;left:0;right:0;text-align:center;font-size:10px;font-weight:bold;color:#fff;text-shadow:1px 1px 2px #000;">${card.name}</div>
        <div class="wc-holo"></div>
        ${card.firmada ? getPawSVG() : ''}
    </div>`;
}
