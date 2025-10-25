// Modal Component
class ModalComponent {
    static render() {
        return `
            <div id="exchangeModal" class="modal">
                <div class="modal-content">
                    <h3>Обмен NFT</h3>
                    <p>Вы действительно хотите обменять <span id="nftName"></span> на <span id="exchangeGems"></span> гемов?</p>
                    <div class="modal-actions">
                        <button id="confirmExchange" class="btn btn-primary">✅ Обменять</button>
                        <button id="cancelExchange" class="btn btn-secondary">❌ Отмена</button>
                    </div>
                </div>
            </div>
        `;
    }

    static bindEvents(onConfirm, onCancel) {
        document.getElementById('confirmExchange').addEventListener('click', onConfirm);
        document.getElementById('cancelExchange').addEventListener('click', onCancel);
        
        document.getElementById('exchangeModal').addEventListener('click', (e) => {
            if (e.target.id === 'exchangeModal') {
                onCancel();
            }
        });
    }

    static show(nftName, exchangeGems) {
        document.getElementById('nftName').textContent = nftName;
        document.getElementById('exchangeGems').textContent = exchangeGems;
        document.getElementById('exchangeModal').style.display = 'block';
    }

    static hide() {
        document.getElementById('exchangeModal').style.display = 'none';
    }
}

// Initialize modal
document.getElementById('exchangeModal').innerHTML = ModalComponent.render();