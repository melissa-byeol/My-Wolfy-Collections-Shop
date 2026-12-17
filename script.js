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
    totalItemsSold: 0
};

// ============================================
// DATOS DE ITEMS (base para generación procedural)
// ============================================
const ITEM_TYPES = {
    card: {
        icon: '🃏',
        basePrice: 5,
        categories: ['básico', 'raro', 'legendario']
    },
    package: {
        icon: '📦',
        basePrice: 15,
        categories: ['comida', 'juguetes', 'accesorios']
    }
};

const INVENTORY_STARTER = [
    { id: 'card_basic_1', name: 'Lobito Básico', type: 'card', category: 'básico', cost: 3 },
    { id: 'card_fat_1', name: 'Lobito Gordinflón', type: 'card', category: 'raro', cost: 8 },
    { id: 'pkg_food_1', name: 'Paquete Croquetas', type: 'package', category: 'comida', cost: 10 },
    { id: 'pkg_toy_1', name: 'Paquete Juguetes', type: 'package', category: 'juguetes', cost: 12 }
];

const STOCK_CATALOG = [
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
    if (nameInput) {
        gameState.playerName = nameInput;
    }
    
    document.getElementById('name-modal').classList.add('hidden');
    document.getElementById('player-tag').textContent = gameState.playerName;
    document.getElementById('hud-player-name').textContent = gameState.playerName;
    
    initGame();
}

function initGame() {
    // Posición inicial del jugador
    gameState.playerPos = {
        x: window.innerWidth / 2 - 20,
        y: window.innerHeight - 150
    };
    
    // Inventario inicial
    gameState.inventory = [...INVENTORY_STARTER];
    
    // Crear 2 estanterías iniciales
    createShelf();
    createShelf();
    
    // Renderizar
    renderShelves();
    updateHUD();
    
    // Listeners
    setupEventListeners();
    
    // Loop del juego
    requestAnimationFrame(gameLoop);
}

function createShelf() {
    const shelfId = gameState.shelves.length + 1;
    gameState.shelves.push({
        id: shelfId,
        slots: Array.from({ length: 12 }, () => ({
            items: [],
            price: 0
        }))
    });
}

// ============================================
// RENDERIZADO
// ============================================
function renderShelves() {
    const container = document.getElementById('shelves-container');
    container.innerHTML = '';
    
    gameState.shelves.forEach((shelf, shelfIndex) => {
        const shelfEl = document.createElement('div');
        shelfEl.className = 'shelf';
        shelfEl.dataset.shelfId = shelf.id;
        
        const label = document.createElement('div');
        label.className = 'shelf-label';
        label.textContent = `Estante ${shelf.id}`;
        shelfEl.appendChild(label);
        
        shelf.slots.forEach((slot, slotIndex) => {
            const slotEl = document.createElement('div');
            slotEl.className = 'slot';
            slotEl.dataset.slotIndex = slotIndex;
            
            if (slot.items.length > 0) {
                slotEl.classList.add('filled');
                const itemName = slot.items[0].name.split(' ').slice(1).join(' ') || slot.items[0].name;
                slotEl.innerHTML = `
                    <div class="slot-name">${itemName}</div>
                    <div class="slot-count">x${slot.items.length}</div>
                    <div class="slot-price">$${slot.price}</div>
                `;
            }
            
            shelfEl.appendChild(slotEl);
        });
        
        shelfEl.addEventListener('click', () => {
            if (isPlayerNearShelf(shelf.id)) {
                openShelfModal(shelf.id);
            }
        });
        
        container.appendChild(shelfEl);
    });
}

function updateHUD() {
    document.getElementById('hud-money').textContent = gameState.money;
    document.getElementById('hud-day').textContent = `Día ${gameState.day}`;
}

// ============================================
// MOVIMIENTO Y DETECCIÓN DE PROXIMIDAD
// ============================================
function setupEventListeners() {
    window.addEventListener('keydown', (e) => {
        gameState.keys[e.key.toLowerCase()] = true;
        
        if (e.key.toLowerCase() === 'e') {
            handleInteraction();
        }
        
        if (e.key === 'Escape') {
            closeAllModals();
        }
    });
    
    window.addEventListener('keyup', (e) => {
        gameState.keys[e.key.toLowerCase()] = false;
    });
}

function gameLoop() {
    let moved = false;
    
    if (gameState.keys['w'] || gameState.keys['arrowup']) {
        gameState.playerPos.y -= gameState.speed;
        moved = true;
    }
    if (gameState.keys['s'] || gameState.keys['arrowdown']) {
        gameState.playerPos.y += gameState.speed;
        moved = true;
    }
    if (gameState.keys['a'] || gameState.keys['arrowleft']) {
        gameState.playerPos.x -= gameState.speed;
        moved = true;
    }
    if (gameState.keys['d'] || gameState.keys['arrowright']) {
        gameState.playerPos.x += gameState.speed;
        moved = true;
    }
    
    // Límites
    const maxX = window.innerWidth - 40;
    const maxY = window.innerHeight - 90;
    gameState.playerPos.x = Math.max(0, Math.min(maxX, gameState.playerPos.x));
    gameState.playerPos.y = Math.max(0, Math.min(maxY, gameState.playerPos.y));
    
    // Actualizar posición visual
    const playerEl = document.getElementById('player');
    playerEl.style.left = gameState.playerPos.x + 'px';
    playerEl.style.top = gameState.playerPos.y + 'px';
    
    // Verificar interacciones cercanas
    checkProximity();
    
    requestAnimationFrame(gameLoop);
}

function checkProximity() {
    const playerRect = document.getElementById('player').getBoundingClientRect();
    const msg = document.getElementById('interaction-msg');
    let nearElement = null;
    let actionText = '';
    
    // Verificar computador
    const computer = document.getElementById('computer');
    const compRect = computer.getBoundingClientRect();
    if (isClose(playerRect, compRect, 100)) {
        nearElement = 'computer';
        actionText = 'abrir el sistema';
        computer.classList.add('near');
    } else {
        computer.classList.remove('near');
    }
    
    // Verificar estanterías
    if (!nearElement) {
        document.querySelectorAll('.shelf').forEach(shelf => {
            const shelfRect = shelf.getBoundingClientRect();
            if (isClose(playerRect, shelfRect, 80)) {
                nearElement = `shelf-${shelf.dataset.shelfId}`;
                actionText = 'gestionar estante';
            }
        });
    }
    
    if (nearElement) {
        gameState.currentInteraction = nearElement;
        msg.classList.remove('hidden');
        document.getElementById('interaction-action').textContent = actionText;
    } else {
        gameState.currentInteraction = null;
        msg.classList.add('hidden');
    }
}

function isClose(r1, r2, distance) {
    return !(
        r1.right + distance < r2.left ||
        r1.left - distance > r2.right ||
        r1.bottom + distance < r2.top ||
        r1.top - distance > r2.bottom
    );
}

function isPlayerNearShelf(shelfId) {
    const playerRect = document.getElementById('player').getBoundingClientRect();
    const shelfEl = document.querySelector(`[data-shelf-id="${shelfId}"]`);
    if (!shelfEl) return false;
    const shelfRect = shelfEl.getBoundingClientRect();
    return isClose(playerRect, shelfRect, 80);
}

function handleInteraction() {
    if (!gameState.currentInteraction) return;
    
    if (gameState.currentInteraction === 'computer') {
        openComputerModal();
    } else if (gameState.currentInteraction.startsWith('shelf-')) {
        const shelfId = parseInt(gameState.currentInteraction.split('-')[1]);
        openShelfModal(shelfId);
    }
}

// ============================================
// MODAL DE ESTANTERÍA
// ============================================
function openShelfModal(shelfId) {
    gameState.currentShelf = shelfId;
    const modal = document.getElementById('shelf-modal');
    modal.classList.remove('hidden');
    
    document.getElementById('shelf-modal-title').textContent = `Estante ${shelfId}`;
    
    renderInventoryList();
    renderShelfSlots(shelfId);
}

function closeShelfModal() {
    document.getElementById('shelf-modal').classList.add('hidden');
    gameState.currentShelf = null;
    gameState.selectedInventoryItem = null;
    renderShelves();
}

function renderInventoryList() {
    const list = document.getElementById('inventory-list');
    list.innerHTML = '';
    
    if (gameState.inventory.length === 0) {
        list.innerHTML = '<p style="opacity:0.5; font-size:13px;">Inventario vacío. Compra stock en el computador.</p>';
        return;
    }
    
    gameState.inventory.forEach((item, index) => {
        const el = document.createElement('div');
        el.className = 'inv-item';
        el.textContent = `${ITEM_TYPES[item.type].icon} ${item.name}`;
        el.onclick = () => selectInventoryItem(item, el);
        list.appendChild(el);
    });
}

function selectInventoryItem(item, element) {
    gameState.selectedInventoryItem = item;
    document.querySelectorAll('.inv-item').forEach(el => el.classList.remove('selected'));
    element.classList.add('selected');
}

function renderShelfSlots(shelfId) {
    const grid = document.getElementById('shelf-slots');
    grid.innerHTML = '';
    
    const shelf = gameState.shelves.find(s => s.id === shelfId);
    if (!shelf) return;
    
    shelf.slots.forEach((slot, index) => {
        const el = document.createElement('div');
        el.className = 'mgr-slot';
        
        if (slot.items.length > 0) {
            el.classList.add('filled');
            const itemName = slot.items[0].name.split(' ').slice(1).join(' ') || slot.items[0].name;
            el.innerHTML = `
                <div style="font-size:10px; text-align:center;">${itemName}</div>
                <div style="font-size:11px; font-weight:bold;">x${slot.items.length}</div>
                <input type="number" value="${slot.price}" min="1" 
                       onchange="updateSlotPrice(${shelfId}, ${index}, this.value)"
                       onclick="event.stopPropagation()">
            `;
        } else {
            el.innerHTML = '<div style="color:#777; font-size:10px;">Vacío</div>';
        }
        
        el.onclick = () => placeItemInSlot(shelfId, index);
        grid.appendChild(el);
    });
}

function placeItemInSlot(shelfId, slotIndex) {
    if (!gameState.selectedInventoryItem) {
        alert('¡Primero selecciona un item del inventario!');
        return;
    }
    
    const shelf = gameState.shelves.find(s => s.id === shelfId);
    const slot = shelf.slots[slotIndex];
    
    if (slot.items.length >= 3) {
        alert('¡Esta casilla está llena (máximo 3)!');
        return;
    }
    
    // Solo apilar items del mismo tipo
    if (slot.items.length > 0 && slot.items[0].id !== gameState.selectedInventoryItem.id) {
        alert('¡Solo puedes apilar items iguales!');
        return;
    }
    
    // Agregar al slot
    slot.items.push({ ...gameState.selectedInventoryItem });
    if (slot.price === 0) {
        slot.price = ITEM_TYPES[gameState.selectedInventoryItem.type].basePrice * 2;
    }
    
    // Quitar del inventario
    const invIndex = gameState.inventory.findIndex(i => i.id === gameState.selectedInventoryItem.id);
    if (invIndex > -1) {
        gameState.inventory.splice(invIndex, 1);
    }
    
    gameState.selectedInventoryItem = null;
    renderInventoryList();
    renderShelfSlots(shelfId);
}

function updateSlotPrice(shelfId, slotIndex, value) {
    const shelf = gameState.shelves.find(s => s.id === shelfId);
    shelf.slots[slotIndex].price = parseInt(value) || 0;
}

// ============================================
// MODAL DEL COMPUTADOR
// ============================================
function openComputerModal() {
    const modal = document.getElementById('computer-modal');
    modal.classList.remove('hidden');
    
    renderStockShop();
    renderFurnitureShop();
    renderStats();
}

function closeComputerModal() {
    document.getElementById('computer-modal').classList.add('hidden');
}

function closeAllModals() {
    closeShelfModal();
    closeComputerModal();
}

// Tabs del computador
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.add('hidden'));
        
        btn.classList.add('active');
        const tabId = btn.dataset.tab;
        document.getElementById(`tab-${tabId}`).classList.remove('hidden');
    });
});

function renderStockShop() {
    const container = document.getElementById('stock-shop');
    container.innerHTML = '';
    
    STOCK_CATALOG.forEach(item => {
        const el = document.createElement('div');
        el.className = 'shop-item';
        el.innerHTML = `
            <div class="shop-item-header">
                <div class="shop-item-icon">${item.icon}</div>
                <div class="shop-item-info">
                    <h4>${item.name}</h4>
                    <p>${item.desc}</p>
                </div>
            </div>
            <div class="shop-item-price">$${item.price}</div>
            <button onclick="buyStock('${item.id}')" ${gameState.money < item.price ? 'disabled' : ''}>
                Comprar
            </button>
        `;
        container.appendChild(el);
    });
}

function renderFurnitureShop() {
    const container = document.getElementById('furniture-shop');
    container.innerHTML = '';
    
    FURNITURE_CATALOG.forEach(item => {
        const el = document.createElement('div');
        el.className = 'shop-item';
        el.innerHTML = `
            <div class="shop-item-header">
                <div class="shop-item-icon">${item.icon}</div>
                <div class="shop-item-info">
                    <h4>${item.name}</h4>
                    <p>${item.desc}</p>
                </div>
            </div>
            <div class="shop-item-price">$${item.price}</div>
            <button onclick="buyFurniture('${item.id}')" ${gameState.money < item.price ? 'disabled' : ''}>
                Comprar
            </button>
        `;
        container.appendChild(el);
    });
}

function renderStats() {
    const panel = document.getElementById('stats-panel');
    panel.innerHTML = `
        <div class="stat-card">
            <div class="stat-value">$${gameState.money}</div>
            <div class="stat-label">Dinero actual</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${gameState.day}</div>
            <div class="stat-label">Día</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${gameState.shelves.length}</div>
            <div class="stat-label">Estanterías</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${gameState.totalItemsSold}</div>
            <div class="stat-label">Items vendidos</div>
        </div>
    `;
}

// ============================================
// COMPRAS
// ============================================
function buyStock(itemId) {
    const item = STOCK_CATALOG.find(i => i.id === itemId);
    if (!item || gameState.money < item.price) return;
    
    gameState.money -= item.price;
    
    // Agregar al inventario con ID único
    const newItem = {
        id: `${item.id}_${Date.now()}`,
        name: item.name,
        type: item.type,
        category: item.desc,
        cost: item.price
    };
    gameState.inventory.push(newItem);
    
    updateHUD();
    renderStockShop();
    
    alert(`¡Compraste: ${item.name}!`);
}

function buyFurniture(itemId) {
    const item = FURNITURE_CATALOG.find(i => i.id === itemId);
    if (!item || gameState.money < item.price) return;
    
    gameState.money -= item.price;
    createShelf();
    renderShelves();
    updateHUD();
    renderFurnitureShop();
    
    alert(`¡Compraste: ${item.name}!`);
}
