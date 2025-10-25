const express = require('express');
const router = express.Router();
const { User, UserInventory, NFTItem, Case, SupportTicket } = require('../models');
const InventoryController = require('../controllers/inventoryController');
const PaymentController = require('../controllers/paymentController');
const CaseController = require('../controllers/caseController');
const SupportController = require('../controllers/supportController');

// Получение инвентаря пользователя
router.get('/inventory/:userId', async (req, res) => {
    try {
        const result = await InventoryController.getUserInventory(req.params.userId);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Inventory API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Обмен NFT на гемы
router.post('/inventory/exchange', async (req, res) => {
    try {
        const { user_id, inventory_id } = req.body;
        
        const result = await InventoryController.exchangeNFT(user_id, inventory_id);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Exchange API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Получение баланса пользователя
router.get('/user/:userId/balance', async (req, res) => {
    try {
        const user = await User.findByPk(req.params.userId);
        
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'Пользователь не найден'
            });
        }

        res.json({
            success: true,
            data: {
                gems_balance: user.gems_balance
            }
        });
    } catch (error) {
        console.error('Balance API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Получение доступных кейсов
router.get('/cases', async (req, res) => {
    try {
        const cases = await Case.findAll({
            where: { is_visible: true },
            include: [{
                model: NFTItem,
                through: { attributes: ['drop_chance'] }
            }]
        });

        res.json({
            success: true,
            data: cases
        });
    } catch (error) {
        console.error('Cases API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Открытие кейса
router.post('/cases/open', async (req, res) => {
    try {
        const { user_id, case_id } = req.body;
        
        const result = await CaseController.openCase(user_id, case_id);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Open case API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Создание платежа
router.post('/payment/create', async (req, res) => {
    try {
        const { user_id, gems_amount } = req.body;
        
        const result = await PaymentController.createPayment(user_id, gems_amount);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Create payment API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Получение пакетов гемов
router.get('/payment/packages', async (req, res) => {
    try {
        const result = await PaymentController.getGemPackages();
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Get packages API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Получение тикетов поддержки
router.get('/support/tickets/:userId', async (req, res) => {
    try {
        const result = await SupportController.getTickets('open', 1, 10);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Support tickets API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Статистика инвентаря
router.get('/inventory/:userId/stats', async (req, res) => {
    try {
        const result = await InventoryController.getInventoryStats(req.params.userId);
        
        if (result.success) {
            res.json(result);
        } else {
            res.status(400).json(result);
        }
    } catch (error) {
        console.error('Inventory stats API error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

module.exports = router;