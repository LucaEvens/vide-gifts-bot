const { Case, NFTItem, CaseDrop, User, UserInventory, sequelize } = require('../models');
const LoggingService = require('../services/loggingService');
const AchievementService = require('../services/achievementService');

class CaseController {
    
    // Открытие кейса
    static async openCase(userId, caseId) {
        try {
            const user = await User.findByPk(userId);
            const caseItem = await Case.findByPk(caseId, {
                include: [{
                    model: NFTItem,
                    through: { attributes: ['drop_chance'] }
                }]
            });
            
            if (!user || !caseItem) {
                return { success: false, error: 'Пользователь или кейс не найден' };
            }
            
            if (user.gems_balance < caseItem.price_gems) {
                return { success: false, error: 'Недостаточно гемов' };
            }
            
            if (!caseItem.is_visible) {
                return { success: false, error: 'Кейс недоступен' };
            }
            
            // Вычисляем выпавший NFT
            const droppedNFT = this.calculateDrop(caseItem.NFTItems);
            if (!droppedNFT) {
                return { success: false, error: 'Ошибка при открытии кейса' };
            }
            
            // Списание гемов
            user.gems_balance -= caseItem.price_gems;
            await user.save();
            
            // Добавление NFT в инвентарь
            const inventoryItem = await UserInventory.create({
                user_id: userId,
                nft_id: droppedNFT.nft_id
            });
            
            // Обновляем достижения
            await AchievementService.updateProgress(userId, 'open_cases', 1);
            
            // Логируем открытие кейса
            await LoggingService.logSystemEvent(
                `Открытие кейса: пользователь ${userId} открыл "${caseItem.name}" и получил "${droppedNFT.name}"`
            );
            
            return {
                success: true,
                data: {
                    nft: droppedNFT,
                    case: caseItem,
                    remaining_balance: user.gems_balance,
                    inventory_id: inventoryItem.inventory_id
                }
            };
            
        } catch (error) {
            console.error('Open case error:', error);
            return { success: false, error: 'Внутренняя ошибка' };
        }
    }
    
    // Расчет дропа на основе шансов
    static calculateDrop(nftItems) {
        const totalChance = nftItems.reduce((sum, item) => sum + item.CaseDrop.drop_chance, 0);
        const random = Math.random() * totalChance;
        
        let currentChance = 0;
        for (const item of nftItems) {
            currentChance += item.CaseDrop.drop_chance;
            if (random <= currentChance) {
                return item;
            }
        }
        
        return nftItems[0]; // fallback
    }
    
    // Создание нового кейса
    static async createCase(adminId, caseData, nftDrops) {
        try {
            const transaction = await sequelize.transaction();
            
            try {
                // Создаем кейс
                const newCase = await Case.create({
                    name: caseData.name,
                    image_url: caseData.image_url,
                    price_gems: caseData.price_gems,
                    is_visible: caseData.is_visible || false,
                    created_by: adminId
                }, { transaction });
                
                // Добавляем дропы
                for (const drop of nftDrops) {
                    await CaseDrop.create({
                        case_id: newCase.case_id,
                        nft_id: drop.nft_id,
                        drop_chance: drop.drop_chance
                    }, { transaction });
                }
                
                await transaction.commit();
                
                await LoggingService.logAdminAction(
                    adminId,
                    'CREATE_CASE',
                    null,
                    `Создан кейс: ${caseData.name}`
                );
                
                return { success: true, data: { case: newCase } };
                
            } catch (error) {
                await transaction.rollback();
                throw error;
            }
            
        } catch (error) {
            console.error('Create case error:', error);
            return { success: false, error: 'Ошибка при создании кейса' };
        }
    }
    
    // Получение всех кейсов
    static async getAllCases(includeHidden = false) {
        try {
            const whereCondition = includeHidden ? {} : { is_visible: true };
            
            const cases = await Case.findAll({
                where: whereCondition,
                include: [{
                    model: NFTItem,
                    through: { attributes: ['drop_chance'] }
                }],
                order: [['price_gems', 'ASC']]
            });
            
            return { success: true, data: cases };
            
        } catch (error) {
            console.error('Get cases error:', error);
            return { success: false, error: 'Ошибка при загрузке кейсов' };
        }
    }
}

module.exports = CaseController;