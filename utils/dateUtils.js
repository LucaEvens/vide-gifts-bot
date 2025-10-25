class DateUtils {
    // Форматирование даты
    static formatDate(date, format = 'ru-RU') {
        return new Date(date).toLocaleDateString(format, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Форматирование относительного времени
    static formatRelativeTime(date) {
        const now = new Date();
        const diffMs = now - new Date(date);
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMinutes = Math.floor(diffMs / (1000 * 60));

        if (diffDays > 0) {
            return `${diffDays} д. назад`;
        } else if (diffHours > 0) {
            return `${diffHours} ч. назад`;
        } else if (diffMinutes > 0) {
            return `${diffMinutes} мин. назад`;
        } else {
            return 'только что';
        }
    }

    // Проверка, является ли дата сегодняшним днем
    static isToday(date) {
        const today = new Date();
        const checkDate = new Date(date);
        return today.toDateString() === checkDate.toDateString();
    }

    // Проверка, является ли дата вчерашним днем
    static isYesterday(date) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const checkDate = new Date(date);
        return yesterday.toDateString() === checkDate.toDateString();
    }

    // Добавление дней к дате
    static addDays(date, days) {
        const result = new Date(date);
        result.setDate(result.getDate() + days);
        return result;
    }

    // Разница между датами в днях
    static diffInDays(date1, date2) {
        const timeDiff = Math.abs(new Date(date2) - new Date(date1));
        return Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    }

    // Валидация даты
    static isValidDate(date) {
        return date instanceof Date && !isNaN(date);
    }

    // Получение начала дня
    static startOfDay(date) {
        const result = new Date(date);
        result.setHours(0, 0, 0, 0);
        return result;
    }

    // Получение конца дня
    static endOfDay(date) {
        const result = new Date(date);
        result.setHours(23, 59, 59, 999);
        return result;
    }
}

module.exports = DateUtils;