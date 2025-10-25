const { sequelize } = require('../models');
const CacheService = require('./cacheService');

class HealthService {
    static async checkDatabase() {
        try {
            await sequelize.authenticate();
            return { status: 'healthy', message: 'Database connection OK' };
        } catch (error) {
            return { status: 'unhealthy', message: `Database error: ${error.message}` };
        }
    }

    static async checkCache() {
        try {
            const stats = CacheService.getStats();
            return { 
                status: 'healthy', 
                message: `Cache: ${stats.totalItems} items, ${stats.totalSize}` 
            };
        } catch (error) {
            return { status: 'unhealthy', message: `Cache error: ${error.message}` };
        }
    }

    static async getFullHealthReport() {
        const [db, cache] = await Promise.all([
            this.checkDatabase(),
            this.checkCache()
        ]);

        const allHealthy = [db, cache].every(service => service.status === 'healthy');

        return {
            status: allHealthy ? 'healthy' : 'degraded',
            timestamp: new Date().toISOString(),
            services: { db, cache }
        };
    }

    static async getMetrics() {
        const { User, Case, UserInventory, SupportTicket } = require('../models');
        
        const [
            totalUsers,
            totalCases,
            totalNFTs,
            openTickets,
            totalGems
        ] = await Promise.all([
            User.count(),
            Case.count(),
            UserInventory.count(),
            SupportTicket.count({ where: { status: 'open' } }),
            User.sum('gems_balance')
        ]);

        return {
            users: totalUsers,
            cases: totalCases,
            nfts: totalNFTs,
            open_tickets: openTickets,
            total_gems: totalGems || 0,
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            timestamp: new Date().toISOString()
        };
    }
}

module.exports = HealthService;