class InventoryApp {
    constructor() {
        this.userId = null;
        this.inventory = [];
        this.selectedNFT = null;
        this.init();
    }

    init() {
        this.initTelegramWebApp();
        this.loadInventory();
        this.bindEvents();
    }

    initTelegramWebApp() {
        this.tg = window.Telegram.WebApp;
        this.tg.expand();
        this.tg.enableClosingConfirmation();
        
        this.userId = this.tg.initDataUnsafe.user?.id;
        this.updateBalance();
    }

    async loadInventory() {
        try {
            this.showLoading(true);
            
            const response = await fetch(`/api/inventory/${this.userId}`);
            const data = await response.json();
            
            if (data.success) {
                this.inventory = data.data;
                this.renderInventory();
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error loading inventory:', error);
            this.showError('Ошибка загрузки инвентаря');
        } finally {
            this.showLoading(false);
        }
    }

    renderInventory() {
        const grid = document.getElementById('inventoryGrid');
        
        if (this.inventory.length === 0) {
            document.getElementById('emptyState').style.display = 'block';
            grid.style.display = 'none';
            return;
        }

        grid.innerHTML = this.inventory.map(item => `
            <div class="nft-item rarity-${item.NFTItem.rarity}">
                <img src="${item.NFTItem.image_url}" alt="${item.NFTItem.name}" class="nft-image" 
                     onerror="this.src='https://via.placeholder.com/150?text=NFT'">
                <div class="nft-name">${item.NFTItem.name}</div>
                <div class="nft-rarity">${this.getRarityText(item.NFTItem.rarity)}</div>
                <div class="nft-value">💎 ${item.NFTItem.exchange_rate}</div>
                <button class="exchange-btn" onclick="app.showExchangeModal(${item.inventory_id})">
                    🔄 Обменять
                </button>
            </div>
        `).join('');

        document.getElementById('emptyState').style.display = 'none';
        grid.style.display = 'grid';
    }

    getRarityText(rarity) {
        const rarities = {
            'common': 'Обычный',
            'rare': 'Редкий',
            'epic': 'Эпический',
            'legendary': 'Легендарный',
            'mythical': 'Мифический'
        };
        return rarities[rarity] || rarity;
    }

    showExchangeModal(inventoryId) {
        const item = this.inventory.find(i => i.inventory_id === inventoryId);
        if (!item) return;

        this.selectedNFT = item;
        
        document.getElementById('nftName').textContent = item.NFTItem.name;
        document.getElementById('exchangeGems').textContent = item.NFTItem.exchange_rate;
        document.getElementById('exchangeModal').style.display = 'block';
    }

    async confirmExchange() {
        if (!this.selectedNFT) return;

        try {
            const response = await fetch('/api/inventory/exchange', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: this.userId,
                    inventory_id: this.selectedNFT.inventory_id
                })
            });

            const data = await response.json();

            if (data.success) {
                this.tg.showPopup({
                    title: 'Успех!',
                    message: `Вы получили 💎 ${this.selectedNFT.NFTItem.exchange_rate} гемов`,
                    buttons: [{ type: 'ok' }]
                });
                
                this.closeExchangeModal();
                this.loadInventory();
                this.updateBalance();
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Exchange error:', error);
            this.tg.showPopup({
                title: 'Ошибка',
                message: 'Не удалось обменять NFT',
                buttons: [{ type: 'ok' }]
            });
        }
    }

    closeExchangeModal() {
        document.getElementById('exchangeModal').style.display = 'none';
        this.selectedNFT = null;
    }

    async updateBalance() {
        try {
            const response = await fetch(`/api/user/${this.userId}/balance`);
            const data = await response.json();
            
            if (data.success) {
                document.getElementById('gemsBalance').textContent = data.data.gems_balance;
            }
        } catch (error) {
            console.error('Balance update error:', error);
        }
    }

    bindEvents() {
        document.getElementById('confirmExchange').addEventListener('click', () => this.confirmExchange());
        document.getElementById('cancelExchange').addEventListener('click', () => this.closeExchangeModal());
        
        document.getElementById('exchangeModal').addEventListener('click', (e) => {
            if (e.target.id === 'exchangeModal') {
                this.closeExchangeModal();
            }
        });
    }

    showLoading(show) {
        document.getElementById('loading').style.display = show ? 'block' : 'none';
    }

    showError(message) {
        this.tg.showPopup({
            title: 'Ошибка',
            message: message,
            buttons: [{ type: 'ok' }]
        });
    }
}

// Инициализация приложения
const app = new InventoryApp();