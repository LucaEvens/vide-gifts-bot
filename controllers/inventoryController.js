const { UserInventory, NFTItem, User, sequelize } = require('../models');
const LoggingService = require('../services/loggingService');
const AchievementService = require('../services/achievementService');

class InventoryController {
    
    // Получение инвентаря пользователя
    static async getUserInventory(userId, includeExchanged = false) {
        try {
            const whereCondition = { user_id: userId };
            if (!includeExchanged) {
                whereCondition.is_exchanged = false;
            }
            
            const inventory = await UserInventory.findAll({
                where: whereCondition,
                include: [NFTItem],
                order: [['acquired_at', 'DESC']]
            });
            
            return {
                success: true,
                data: inventory
            };
            
        } catch (error) {
            console.error('Get user inventory error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Обмен NFT на гемы
    static async exchangeNFT(userId, inventoryId) {
        try {
            const inventoryItem = await UserInventory.findOne({
                where: { 
                    inventory_id: inventoryId,
                    user_id: userId,
                    is_exchanged: false 
                },
                include: [NFTItem]
            });

            if (!inventoryItem) {
                return { success: false, error: 'NFT не найден или уже обменян' };
            }

            const user = await User.findByPk(userId);
            if (!user) {
                return { success: false, error: 'Пользователь не найден' };
            }

            // Начисление гемов
            const gemsEarned = inventoryItem.NFTItem.exchange_rate;
            user.gems_balance += gemsEarned;
            await user.save();

            // Помечаем NFT как обмененный
            inventoryItem.is_exchanged = true;
            await inventoryItem.save();

            // Обновляем достижения
            await AchievementService.updateProgress(userId, 'exchange_nft', 1);

            // Логируем обмен
            await LoggingService.logSystemEvent(
                `Обмен NFT: пользователь ${userId} обменял "${inventoryItem.NFTItem.name}" на ${gemsEarned} гемов`
            );

            return {
                success: true,
                data: {
                    gems_earned: gemsEarned,
                    new_balance: user.gems_balance,
                    nft_name: inventoryItem.NFTItem.name
                }
            };

        } catch (error) {
            console.error('Exchange NFT error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Получение статистики инвентаря
    static async getInventoryStats(userId) {
        try {
            const totalNFTs = await UserInventory.count({
                where: { 
                    user_id: userId,
                    is_exchanged: false 
                }
            });
            
            const exchangedNFTs = await UserInventory.count({
                where: { 
                    user_id: userId,
                    is_exchanged: true 
                }
            });
            
            const totalGemsValue = await UserInventory.sum('exchange_rate', {
                where: { 
                    user_id: userId,
                    is_exchanged: false 
                },
                include: [NFTItem]
            }) || 0;
            
            // NFT по редкости
            const rarityStats = await UserInventory.findAll({
                where: { 
                    user_id: userId,
                    is_exchanged: false 
                },
                include: [NFTItem],
                attributes: [
                    'rarity',
                    [sequelize.fn('COUNT', sequelize.col('nft_id')), 'count']
                ],
                group: ['rarity']
            });
            
            return {
                success: true,
                data: {
                    total_nfts: totalNFTs,
                    exchanged_nfts: exchangedNFTs,
                    total_gems_value: totalGemsValue,
                    rarity_stats: rarityStats
                }
            };
            
        } catch (error) {
            console.error('Get inventory stats error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Получение истории инвентаря
    static async getInventoryHistory(userId, limit = 50, offset = 0) {
        try {
            const history = await UserInventory.findAll({
                where: { user_id: userId },
                include: [NFTItem],
                order: [['acquired_at', 'DESC']],
                limit,
                offset
            });
            
            const formattedHistory = history.map(item => ({
                type: item.is_exchanged ? 'exchange' : 'acquisition',
                date: item.acquired_at,
                nft_name: item.NFTItem.name,
                nft_rarity: item.NFTItem.rarity,
                gems: item.is_exchanged ? item.NFTItem.exchange_rate : null
            }));
            
            return {
                success: true,
                data: formattedHistory
            };
            
        } catch (error) {
            console.error('Get inventory history error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = InventoryController;