class CacheService {
    constructor() {
        this.cache = new Map();
        this.defaultTTL = 300000; // 5 минут
    }

    set(key, value, ttl = this.defaultTTL) {
        this.cache.set(key, {
            value,
            expiry: Date.now() + ttl
        });
    }

    get(key) {
        const item = this.cache.get(key);
        if (!item) return null;

        if (Date.now() > item.expiry) {
            this.cache.delete(key);
            return null;
        }

        return item.value;
    }

    delete(key) {
        return this.cache.delete(key);
    }

    clear() {
        this.cache.clear();
    }

    getStats() {
        let totalSize = 0;
        let expiredCount = 0;
        const now = Date.now();

        for (const [key, item] of this.cache.entries()) {
            totalSize += JSON.stringify(item.value).length;
            if (now > item.expiry) {
                expiredCount++;
            }
        }

        return {
            totalItems: this.cache.size,
            expiredItems: expiredCount,
            totalSize: `${(totalSize / 1024).toFixed(2)} KB`
        };
    }
}

module.exports = new CacheService();