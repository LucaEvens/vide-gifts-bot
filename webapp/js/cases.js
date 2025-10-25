class CasesApp {
    constructor() {
        this.cases = [];
        this.userBalance = 0;
        this.init();
    }

    async init() {
        this.tg = window.Telegram.WebApp;
        this.tg.expand();
        
        await this.loadUserBalance();
        await this.loadCases();
        this.renderCases();
        this.bindEvents();
    }

    async loadUserBalance() {
        try {
            const response = await fetch(`/api/user/${this.tg.initDataUnsafe.user.id}/balance`);
            const data = await response.json();
            
            if (data.success) {
                this.userBalance = data.data.gems_balance;
                this.updateBalanceDisplay();
            }
        } catch (error) {
            console.error('Balance load error:', error);
        }
    }

    async loadCases() {
        try {
            const response = await fetch('/api/cases');
            const data = await response.json();
            
            if (data.success) {
                this.cases = data.data;
            }
        } catch (error) {
            console.error('Cases load error:', error);
        }
    }

    renderCases() {
        const container = document.getElementById('casesContainer');
        
        if (this.cases.length === 0) {
            container.innerHTML = '<div class="empty">Нет доступных кейсов</div>';
            return;
        }

        container.innerHTML = this.cases.map(caseItem => `
            <div class="case-item" data-case-id="${caseItem.case_id}">
                <div class="case-image">
                    <img src="${caseItem.image_url}" alt="${caseItem.name}" 
                         onerror="this.src='https://via.placeholder.com/300/667eea/FFFFFF?text=Case'">
                </div>
                <div class="case-info">
                    <h3>${caseItem.name}</h3>
                    <div class="case-price">
                        💎 ${caseItem.price_gems} гемов
                    </div>
                    <div class="case-drops">
                        ${this.renderCaseDrops(caseItem.NFTItems)}
                    </div>
                    <button class="open-case-btn ${this.userBalance < caseItem.price_gems ? 'disabled' : ''}" 
                            onclick="casesApp.openCase(${caseItem.case_id})"
                            ${this.userBalance < caseItem.price_gems ? 'disabled' : ''}>
                        ${this.userBalance < caseItem.price_gems ? '❌ Недостаточно гемов' : '🎮 Открыть кейс'}
                    </button>
                </div>
            </div>
        `).join('');
    }

    renderCaseDrops(nftItems) {
        const groupedByRarity = {};
        
        nftItems.forEach(item => {
            if (!groupedByRarity[item.rarity]) {
                groupedByRarity[item.rarity] = [];
            }
            groupedByRarity[item.rarity].push(item);
        });

        let html = '<div class="drop-chances">';
        
        Object.entries(groupedByRarity).forEach(([rarity, items]) => {
            const totalChance = items.reduce((sum, item) => sum + item.CaseDrop.drop_chance, 0);
            const chancePercent = (totalChance * 100).toFixed(1);
            
            html += `
                <div class="drop-rarity rarity-${rarity}">
                    <span class="rarity-label">${this.getRarityText(rarity)}</span>
                    <span class="chance">${chancePercent}%</span>
                </div>
            `;
        });
        
        html += '</div>';
        return html;
    }

    getRarityText(rarity) {
        const rarities = {
            'common': '⚪ Обычный',
            'rare': '🔵 Редкий',
            'epic': '🟣 Эпический',
            'legendary': '🟡 Легендарный',
            'mythical': '🔴 Мифический'
        };
        return rarities[rarity] || rarity;
    }

    async openCase(caseId) {
        const caseItem = this.cases.find(c => c.case_id === caseId);
        if (!caseItem) return;

        if (this.userBalance < caseItem.price_gems) {
            this.showNotification('❌ Недостаточно гемов', 'error');
            return;
        }

        try {
            this.showLoading(true);
            
            const response = await fetch('/api/cases/open', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    user_id: this.tg.initDataUnsafe.user.id,
                    case_id: caseId
                })
            });

            const data = await response.json();

            if (data.success) {
                this.showReward(data.data);
                this.userBalance = data.data.remaining_balance;
                this.updateBalanceDisplay();
            } else {
                this.showNotification(data.error, 'error');
            }
        } catch (error) {
            console.error('Open case error:', error);
            this.showNotification('Ошибка при открытии кейса', 'error');
        } finally {
            this.showLoading(false);
        }
    }

    showReward(rewardData) {
        const modal = document.getElementById('rewardModal');
        const content = modal.querySelector('.modal-content');
        
        content.innerHTML = `
            <div class="reward-header">
                <div class="reward-icon">🎉</div>
                <h3>Поздравляем!</h3>
            </div>
            <div class="reward-body">
                <img src="${rewardData.nft.image_url}" alt="${rewardData.nft.name}" 
                     class="reward-image"
                     onerror="this.src='https://via.placeholder.com/200/95a5a6/FFFFFF?text=NFT'">
                <div class="reward-info">
                    <h4>${rewardData.nft.name}</h4>
                    <div class="reward-rarity rarity-${rewardData.nft.rarity}">
                        ${this.getRarityText(rewardData.nft.rarity)}
                    </div>
                    <div class="reward-value">
                        💎 Стоимость обмена: ${rewardData.nft.exchange_rate}
                    </div>
                </div>
            </div>
            <div class="reward-footer">
                <div class="balance-update">
                    Новый баланс: 💎 <strong>${rewardData.remaining_balance}</strong>
                </div>
                <button onclick="casesApp.closeReward()" class="btn btn-primary">
                    Продолжить
                </button>
            </div>
        `;
        
        modal.style.display = 'block';
    }

    closeReward() {
        document.getElementById('rewardModal').style.display = 'none';
    }

    updateBalanceDisplay() {
        const balanceElement = document.getElementById('userBalance');
        if (balanceElement) {
            balanceElement.textContent = this.userBalance;
        }
        
        // Обновляем кнопки открытия кейсов
        document.querySelectorAll('.open-case-btn').forEach(btn => {
            const caseId = parseInt(btn.closest('.case-item').dataset.caseId);
            const caseItem = this.cases.find(c => c.case_id === caseId);
            
            if (caseItem && this.userBalance < caseItem.price_gems) {
                btn.disabled = true;
                btn.textContent = '❌ Недостаточно гемов';
                btn.classList.add('disabled');
            } else if (caseItem) {
                btn.disabled = false;
                btn.textContent = '🎮 Открыть кейс';
                btn.classList.remove('disabled');
            }
        });
    }

    showLoading(show) {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = show ? 'block' : 'none';
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    bindEvents() {
        // Обработка закрытия модального окна
        document.getElementById('rewardModal').addEventListener('click', (e) => {
            if (e.target.id === 'rewardModal') {
                this.closeReward();
            }
        });
    }
}

// Инициализация приложения кейсов
const casesApp = new CasesApp();