// Stats Component
class StatsComponent {
    static render() {
        return `
            <div class="inventory-stats">
                <h3>📊 Статистика инвентаря</h3>
                <div class="stats-grid">
                    <div class="stat-item">
                        <div class="stat-label">Всего NFT</div>
                        <div class="stat-value" id="totalNFTs">0</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-label">Общая стоимость</div>
                        <div class="stat-value">💎 <span id="totalValue">0</span></div>
                    </div>
                </div>
            </div>
        `;
    }

    static updateStats(totalNFTs, totalValue) {
        const totalNFTsElement = document.getElementById('totalNFTs');
        const totalValueElement = document.getElementById('totalValue');
        
        if (totalNFTsElement) {
            totalNFTsElement.textContent = totalNFTs;
        }
        
        if (totalValueElement) {
            totalValueElement.textContent = totalValue;
        }
    }
}

// Initialize stats
document.getElementById('inventoryStats').innerHTML = StatsComponent.render();