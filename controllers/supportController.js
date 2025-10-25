const { SupportTicket, User } = require('../models');
const LoggingService = require('../services/loggingService');
const NotificationService = require('../services/notificationService');

class SupportController {
    
    // Получение списка тикетов
    static async getTickets(status = 'open', page = 1, limit = 10) {
        try {
            const offset = (page - 1) * limit;
            
            const { count, rows: tickets } = await SupportTicket.findAndCountAll({
                where: { status },
                include: [{
                    model: User,
                    attributes: ['user_id', 'username']
                }],
                limit,
                offset,
                order: [['created_at', 'DESC']]
            });
            
            return {
                success: true,
                data: {
                    tickets,
                    total: count,
                    page,
                    totalPages: Math.ceil(count / limit)
                }
            };
            
        } catch (error) {
            console.error('Get tickets error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Ответ на тикет
    static async replyToTicket(ticketId, adminId, message) {
        try {
            const ticket = await SupportTicket.findByPk(ticketId);
            
            if (!ticket) {
                return { success: false, error: 'Ticket not found' };
            }
            
            ticket.status = 'answered';
            ticket.admin_id = adminId;
            await ticket.save();
            
            // Отправляем ответ пользователю
            await NotificationService.sendUserNotification(
                ticket.user_id,
                `💬 <b>Ответ от поддержки</b>\n\n` +
                `Ваш тикет #${ticketId} получил ответ:\n\n` +
                `${message}\n\n` +
                `Если у вас остались вопросы, ответьте на это сообщение.`
            );
            
            await LoggingService.logAdminAction(
                adminId,
                'SUPPORT_REPLY',
                ticket.user_id,
                `Ответ на тикет #${ticketId}`
            );
            
            return { success: true, data: { ticket } };
            
        } catch (error) {
            console.error('Reply to ticket error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
    
    // Закрытие тикета
    static async closeTicket(ticketId, adminId) {
        try {
            const ticket = await SupportTicket.findByPk(ticketId);
            
            if (!ticket) {
                return { success: false, error: 'Ticket not found' };
            }
            
            ticket.status = 'closed';
            ticket.admin_id = adminId;
            await ticket.save();
            
            await NotificationService.sendUserNotification(
                ticket.user_id,
                `✅ <b>Тикет закрыт</b>\n\n` +
                `Ваш тикет #${ticketId} был закрыт поддержкой. ` +
                `Если проблема не решена, создайте новый тикет.`
            );
            
            await LoggingService.logAdminAction(
                adminId,
                'SUPPORT_CLOSE',
                ticket.user_id,
                `Закрытие тикета #${ticketId}`
            );
            
            return { success: true, data: { ticket } };
            
        } catch (error) {
            console.error('Close ticket error:', error);
            return { success: false, error: 'Internal error' };
        }
    }
}

module.exports = SupportController;