// Grid Component
class GridComponent {
    static render(items, onExchangeClick) {
        if (items.length === 0) {
            return '';
        }

        return items.map(item => `
            <div class="nft-item rarity-${item.NFTItem.rarity}">
                <img src="${item.NFTItem.image_url}" alt="${item.NFTItem.name}" class="nft-image" 
                     onerror="this.src='https://via.placeholder.com/150/95a5a6/FFFFFF?text=NFT'">
                <div class="nft-name">${item.NFTItem.name}</div>
                <div class="nft-rarity">${this.getRarityText(item.NFTItem.rarity)}</div>
                <div class="nft-value">💎 ${item.NFTItem.exchange_rate}</div>
                <button class="exchange-btn" onclick="inventoryApp.showExchangeModal(${item.inventory_id})">
                    🔄 Обменять
                </button>
            </div>
        `).join('');
    }

    static getRarityText(rarity) {
        const rarities = {
            'common': '⚪ Обычный',
            'rare': '🔵 Редкий',
            'epic': '🟣 Эпический',
            'legendary': '🟡 Легендарный',
            'mythical': '🔴 Мифический'
        };
        return rarities[rarity] || rarity;
    }

    static show() {
        const grid = document.getElementById('inventoryGrid');
        grid.style.display = 'grid';
    }

    static hide() {
        const grid = document.getElementById('inventoryGrid');
        grid.style.display = 'none';
    }

    static update(items, onExchangeClick) {
        const grid = document.getElementById('inventoryGrid');
        grid.innerHTML = this.render(items, onExchangeClick);
    }
}