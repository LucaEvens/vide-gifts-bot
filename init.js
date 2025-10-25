require('dotenv').config();

async function initializeSystem() {
    try {
        console.log('🚀 Инициализация системы Vide Gifts...');
        
        const { sequelize, User, Case, NFTItem, Achievement, CaseDrop } = require('./models');
        const BackupService = require('./services/backupService');
        const LoggingService = require('./services/loggingService');

        // Проверка подключения к базе данных
        await sequelize.authenticate();
        console.log('✅ База данных подключена');

        // Синхронизация моделей
        await sequelize.sync({ alter: true });
        console.log('✅ Модели синхронизированы');

        // Создание главного админа
        await createMainAdmin();
        console.log('✅ Главный администратор создан');

        // Создание начальных данных
        await createInitialData();
        console.log('✅ Начальные данные созданы');

        console.log('🎉 Система успешно инициализирована!');
        
    } catch (error) {
        console.error('❌ Ошибка инициализации системы:', error);
        process.exit(1);
    }
}

async function createMainAdmin() {
    const { User } = require('./models');
    const mainAdminId = parseInt(process.env.MAIN_ADMIN_ID);
    
    let admin = await User.findByPk(mainAdminId);
    if (!admin) {
        admin = await User.create({
            user_id: mainAdminId,
            username: 'main_admin',
            gems_balance: 0,
            admin_level: 8
        });
    } else if (admin.admin_level !== 8) {
        admin.admin_level = 8;
        await admin.save();
    }
}

async function createInitialData() {
    const { NFTItem, Case, Achievement, CaseDrop } = require('./models');
    
    // Создание NFT предметов если их нет
    const nftCount = await NFTItem.count();
    if (nftCount === 0) {
        await createInitialNFTs();
    }

    // Создание кейсов если их нет
    const caseCount = await Case.count();
    if (caseCount === 0) {
        await createInitialCases();
    }

    // Создание достижений если их нет
    const achievementCount = await Achievement.count();
    if (achievementCount === 0) {
        await createInitialAchievements();
    }
}

async function createInitialNFTs() {
    const { NFTItem } = require('./models');
    
    const nfts = [
        {
            name: 'Обычный стикер',
            image_url: 'https://via.placeholder.com/150/95a5a6/FFFFFF?text=Common',
            rarity: 'common',
            exchange_rate: 10
        },
        {
            name: 'Редкая эмодзи',
            image_url: 'https://via.placeholder.com/150/3498db/FFFFFF?text=Rare',
            rarity: 'rare',
            exchange_rate: 50
        },
        {
            name: 'Эпическая гифка',
            image_url: 'https://via.placeholder.com/150/9b59b6/FFFFFF?text=Epic',
            rarity: 'epic',
            exchange_rate: 200
        },
        {
            name: 'Легендарный стикерпак',
            image_url: 'https://via.placeholder.com/150/f39c12/FFFFFF?text=Legendary',
            rarity: 'legendary',
            exchange_rate: 1000
        },
        {
            name: 'Мифический реактив',
            image_url: 'https://via.placeholder.com/150/e74c3c/FFFFFF?text=Mythical',
            rarity: 'mythical',
            exchange_rate: 5000
        }
    ];

    for (const nftData of nfts) {
        await NFTItem.create(nftData);
    }
    console.log(`✅ Создано ${nfts.length} NFT предметов`);
}

async function createInitialCases() {
    const { Case, NFTItem, CaseDrop } = require('./models');
    
    const cases = [
        {
            name: 'Стартовый кейс',
            image_url: 'https://via.placeholder.com/300/667eea/FFFFFF?text=Starter+Case',
            price_gems: 100,
            is_visible: true,
            created_by: process.env.MAIN_ADMIN_ID
        },
        {
            name: 'Премиум кейс',
            image_url: 'https://via.placeholder.com/300/764ba2/FFFFFF?text=Premium+Case',
            price_gems: 500,
            is_visible: true,
            created_by: process.env.MAIN_ADMIN_ID
        },
        {
            name: 'Легендарный кейс',
            image_url: 'https://via.placeholder.com/300/f39c12/FFFFFF?text=Legendary+Case',
            price_gems: 2000,
            is_visible: true,
            created_by: process.env.MAIN_ADMIN_ID
        }
    ];

    const createdCases = [];
    for (const caseData of cases) {
        const caseItem = await Case.create(caseData);
        createdCases.push(caseItem);
    }

    // Создание дропов для кейсов
    const nftItems = await NFTItem.findAll();
    
    // Стартовый кейс
    await CaseDrop.bulkCreate([
        { case_id: createdCases[0].case_id, nft_id: nftItems[0].nft_id, drop_chance: 0.7 },
        { case_id: createdCases[0].case_id, nft_id: nftItems[1].nft_id, drop_chance: 0.25 },
        { case_id: createdCases[0].case_id, nft_id: nftItems[2].nft_id, drop_chance: 0.05 }
    ]);

    // Премиум кейс
    await CaseDrop.bulkCreate([
        { case_id: createdCases[1].case_id, nft_id: nftItems[1].nft_id, drop_chance: 0.6 },
        { case_id: createdCases[1].case_id, nft_id: nftItems[2].nft_id, drop_chance: 0.3 },
        { case_id: createdCases[1].case_id, nft_id: nftItems[3].nft_id, drop_chance: 0.1 }
    ]);

    // Легендарный кейс
    await CaseDrop.bulkCreate([
        { case_id: createdCases[2].case_id, nft_id: nftItems[2].nft_id, drop_chance: 0.5 },
        { case_id: createdCases[2].case_id, nft_id: nftItems[3].nft_id, drop_chance: 0.35 },
        { case_id: createdCases[2].case_id, nft_id: nftItems[4].nft_id, drop_chance: 0.15 }
    ]);

    console.log(`✅ Создано ${cases.length} кейсов с дропами`);
}

async function createInitialAchievements() {
    const { Achievement } = require('./models');
    
    const achievements = [
        {
            name: 'Первый шаг',
            description: 'Откройте свой первый кейс',
            icon: '🎁',
            reward_gems: 50,
            condition_type: 'open_cases',
            condition_value: 1
        },
        {
            name: 'Коллекционер',
            description: 'Откройте 10 кейсов',
            icon: '📦',
            reward_gems: 200,
            condition_type: 'open_cases',
            condition_value: 10
        },
        {
            name: 'Ветеран',
            description: 'Откройте 100 кейсов',
            icon: '🏆',
            reward_gems: 1000,
            condition_type: 'open_cases',
            condition_value: 100
        }
    ];

    for (const achievementData of achievements) {
        await Achievement.create(achievementData);
    }
    console.log(`✅ Создано ${achievements.length} достижений`);
}

// Запуск инициализации если файл запущен напрямую
if (require.main === module) {
    initializeSystem().catch(error => {
        console.error('❌ Ошибка при инициализации:', error);
        process.exit(1);
    });
}

module.exports = { initializeSystem };