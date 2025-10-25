class Helpers {
    
    // Форматирование числа с разделителями
    static formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }
    
    // Получение эмодзи для редкости
    static getRarityEmoji(rarity) {
        const emojis = {
            'common': '⚪',
            'rare': '🔵', 
            'epic': '🟣',
            'legendary': '🟡',
            'mythical': '🔴'
        };
        return emojis[rarity] || '⚪';
    }
    
    // Генерация случайного промокода
    static generatePromoCode(length = 8) {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }
    
    // Валидация user_id
    static isValidUserId(userId) {
        return /^\d+$/.test(userId) && userId.length >= 8;
    }
    
    // Экранирование HTML символов
    static escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;', 
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

module.exports = Helpers;