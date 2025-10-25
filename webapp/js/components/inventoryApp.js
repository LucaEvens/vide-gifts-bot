// Main Inventory Application
class InventoryApp {
    constructor() {
        this.userId = null;
        this.inventory = [];
        this.filteredInventory = [];
        this.selectedNFT = null;
        this.currentFilter = 'all';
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
            
            const data = await Utils.apiCall(`/inventory/${this.userId}`);
            
            if (data.success) {
                this.inventory = data.data;
                this.applyFilter(this.currentFilter);
                this.updateStats();
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Error loading inventory:', error);
            Utils.showNotification('Ошибка загрузки инвентаря', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    applyFilter(rarity) {
        this.currentFilter = rarity;
        this.filteredInventory = rarity === 'all' 
            ? this.inventory 
            : this.inventory.filter(item => item.NFTItem.rarity === rarity);
        
        this.renderInventory();
        FiltersComponent.updateActiveFilter(rarity);
    }

    renderInventory() {
        if (this.filteredInventory.length === 0) {
            EmptyStateComponent.show();
            GridComponent.hide();
            return;
        }

        EmptyStateComponent.hide();
        GridComponent.update(this.filteredInventory, this.showExchangeModal.bind(this));
        GridComponent.show();
    }

    showExchangeModal(inventoryId) {
        const item = this.inventory.find(i => i.inventory_id === inventoryId);
        if (!item) return;

        this.selectedNFT = item;
        ModalComponent.show(item.NFTItem.name, item.NFTItem.exchange_rate);
    }

    async confirmExchange() {
        if (!this.selectedNFT) return;

        try {
            const data = await Utils.apiCall('/inventory/exchange', {
                method: 'POST',
                body: JSON.stringify({
                    user_id: this.userId,
                    inventory_id: this.selectedNFT.inventory_id
                })
            });

            if (data.success) {
                Utils.showNotification(`Получено 💎 ${data.data.gems_earned} гемов!`, 'success');
                this.closeExchangeModal();
                this.loadInventory();
                this.updateBalance();
            } else {
                throw new Error(data.error);
            }
        } catch (error) {
            console.error('Exchange error:', error);
            Utils.showNotification('Не удалось обменять NFT', 'error');
        }
    }

    closeExchangeModal() {
        ModalComponent.hide();
        this.selectedNFT = null;
    }

    async updateBalance() {
        try {
            const data = await Utils.apiCall(`/user/${this.userId}/balance`);
            
            if (data.success) {
                HeaderComponent.updateBalance(data.data.gems_balance);
            }
        } catch (error) {
            console.error('Balance update error:', error);
        }
    }

    updateStats() {
        const totalNFTs = this.inventory.length;
        const totalValue = this.inventory.reduce((sum, item) => sum + item.NFTItem.exchange_rate, 0);
        
        StatsComponent.updateStats(totalNFTs, totalValue);
    }

    showLoading(show) {
        document.getElementById('loading').style.display = show ? 'block' : 'none';
    }

    bindEvents() {
        // Filter events
        FiltersComponent.bindEvents(this.applyFilter.bind(this));

        // Modal events
        ModalComponent.bindEvents(
            this.confirmExchange.bind(this),
            this.closeExchangeModal.bind(this)
        );
    }
}

// Global functions
function goBack() {
    window.Telegram.WebApp.close();
}

function refreshInventory() {
    inventoryApp.loadInventory();
}

// Initialize app
const inventoryApp = new InventoryApp();