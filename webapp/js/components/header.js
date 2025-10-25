// Header Component
class HeaderComponent {
    static render() {
        return `
            <div class="inventory-header">
                <h1>📦 Мой инвентарь</h1>
                <div class="balance">
                    💎 <span id="gemsBalance">0</span> гемов
                </div>
            </div>
        `;
    }

    static updateBalance(balance) {
        const balanceElement = document.getElementById('gemsBalance');
        if (balanceElement) {
            balanceElement.textContent = balance;
        }
    }
}

// Initialize header
document.getElementById('inventoryHeader').innerHTML = HeaderComponent.render();