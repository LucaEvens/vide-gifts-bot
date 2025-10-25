const express = require('express');
const router = express.Router();
const HealthService = require('../services/healthService');

// Health check endpoint
router.get('/health', async (req, res) => {
    try {
        const health = await HealthService.getFullHealthReport();
        
        if (health.status === 'healthy') {
            res.json(health);
        } else {
            res.status(503).json(health);
        }
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// Metrics endpoint
router.get('/metrics', async (req, res) => {
    try {
        const metrics = await HealthService.getMetrics();
        res.json(metrics);
    } catch (error) {
        res.status(500).json({
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

module.exports = router;