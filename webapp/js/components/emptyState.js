// Empty State Component
class EmptyStateComponent {
    static render() {
        return `
            <div class="empty-inventory" id="emptyState" style="display: none;">
                📦 Ваш инвентарь пуст<br>
                <small>Откройте кейсы чтобы получить NFT!</small>
            </div>
        `;
    }

    static show() {
        const emptyState = document.getElementById('emptyState');
        if (emptyState) {
            emptyState.style.display = 'block';
        }
    }

    static hide() {
        const emptyState = document.getElementById('emptyState');
        if (emptyState) {
            emptyState.style.display = 'none';
        }
    }
}

// Initialize empty state
document.getElementById('emptyState').innerHTML = EmptyStateComponent.render();