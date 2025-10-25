const { body, param, query, validationResult } = require('express-validator');

const validateRequest = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            error: 'Validation failed',
            details: errors.array()
        });
    }
    next();
};

// Валидация для пользователей
const userValidation = {
    getById: [
        param('userId').isNumeric().withMessage('User ID must be numeric'),
        validateRequest
    ],
    
    changeBalance: [
        body('user_id').isNumeric().withMessage('User ID must be numeric'),
        body('amount').isInt({ min: -100000, max: 100000 }).withMessage('Amount must be between -100000 and 100000'),
        body('reason').optional().isLength({ max: 500 }).withMessage('Reason too long'),
        validateRequest
    ]
};

// Валидация для кейсов
const caseValidation = {
    openCase: [
        body('user_id').isNumeric().withMessage('User ID must be numeric'),
        body('case_id').isInt({ min: 1 }).withMessage('Case ID must be positive integer'),
        validateRequest
    ],
    
    createCase: [
        body('name').isLength({ min: 1, max: 255 }).withMessage('Name must be between 1 and 255 characters'),
        body('image_url').isURL().withMessage('Image URL must be valid'),
        body('price_gems').isInt({ min: 1, max: 1000000 }).withMessage('Price must be between 1 and 1000000'),
        body('nft_drops').isArray({ min: 1 }).withMessage('At least one NFT drop required'),
        body('nft_drops.*.nft_id').isInt({ min: 1 }).withMessage('NFT ID must be positive integer'),
        body('nft_drops.*.drop_chance').isFloat({ min: 0, max: 1 }).withMessage('Drop chance must be between 0 and 1'),
        validateRequest
    ]
};

// Валидация для инвентаря
const inventoryValidation = {
    exchange: [
        body('user_id').isNumeric().withMessage('User ID must be numeric'),
        body('inventory_id').isInt({ min: 1 }).withMessage('Inventory ID must be positive integer'),
        validateRequest
    ]
};

module.exports = {
    userValidation,
    caseValidation,
    inventoryValidation,
    validateRequest
};