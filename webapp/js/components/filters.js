// Filters Component
class FiltersComponent {
    static render() {
        return `
            <div class="filters">
                <button class="filter-btn active" data-rarity="all">Все</button>
                <button class="filter-btn" data-rarity="common">⚪ Обычные</button>
                <button class="filter-btn" data-rarity="rare">🔵 Редкие</button>
                <button class="filter-btn" data-rarity="epic">🟣 Эпические</button>
                <button class="filter-btn" data-rarity="legendary">🟡 Легендарные</button>
                <button class="filter-btn" data-rarity="mythical">🔴 Мифические</button>
            </div>
        `;
    }

    static bindEvents(onFilterChange) {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const rarity = btn.dataset.rarity;
                onFilterChange(rarity);
            });
        });
    }

    static updateActiveFilter(activeRarity) {
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.rarity === activeRarity);
        });
    }
}

// Initialize filters
document.getElementById('inventoryFilters').innerHTML = FiltersComponent.render();