const express = require('express');
const router = express.Router();

// Страница информации о покупках
router.get('/payment/info', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Покупка гемов - Vide Gifts</title>
            <style>
                body { 
                    font-family: Arial, sans-serif; 
                    text-align: center; 
                    padding: 50px; 
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                }
                .info-icon { 
                    font-size: 80px; 
                    margin-bottom: 20px; 
                }
                .message { 
                    font-size: 24px; 
                    margin-bottom: 30px; 
                }
                .packages {
                    background: rgba(255, 255, 255, 0.1);
                    padding: 20px;
                    border-radius: 15px;
                    margin: 20px 0;
                    text-align: left;
                }
                .package-item {
                    padding: 10px;
                    margin: 10px 0;
                    background: rgba(255, 255, 255, 0.2);
                    border-radius: 8px;
                }
                .button { 
                    background: #27ae60; 
                    color: white; 
                    padding: 15px 30px; 
                    text-decoration: none; 
                    border-radius: 10px; 
                    font-size: 18px; 
                    display: inline-block;
                    margin: 10px;
                }
            </style>
        </head>
        <body>
            <div class="info-icon">💎</div>
            <div class="message">Покупка гемов</div>
            <p>Для покупки гемов обратитесь к администратору:</p>
            
            <div class="packages">
                <h3>Доступные пакеты:</h3>
                <div class="package-item">
                    <strong>100 гемов</strong> - 99 RUB
                </div>
                <div class="package-item">
                    <strong>550 гемов</strong> - 399 RUB (50 бонусных)
                </div>
                <div class="package-item">
                    <strong>1200 гемов</strong> - 699 RUB (200 бонусных)
                </div>
                <div class="package-item">
                    <strong>3000 гемов</strong> - 1499 RUB (500 бонусных)
                </div>
                <div class="package-item">
                    <strong>6500 гемов</strong> - 2499 RUB (1500 бонусных)
                </div>
            </div>
            
            <p>Напишите администратору для получения гемов:</p>
            <a href="https://t.me/your_admin" class="button">📞 Написать админу</a>
            <br>
            <a href="https://t.me/your_bot" class="button">🔙 Вернуться в бота</a>
        </body>
        </html>
    `);
});

module.exports = router;