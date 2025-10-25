const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const LoggingService = require('./loggingService');

class BackupService {
    static BACKUP_DIR = path.join(__dirname, '../backups');
    static RETENTION_DAYS = 7;

    // Создание бэкапа базы данных
    static async createBackup() {
        return new Promise((resolve, reject) => {
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `backup-${timestamp}.sql`;
            const filepath = path.join(this.BACKUP_DIR, filename);

            // Создаем директорию для бэкапов если её нет
            if (!fs.existsSync(this.BACKUP_DIR)) {
                fs.mkdirSync(this.BACKUP_DIR, { recursive: true });
            }

            const command = `mysqldump -h ${process.env.DB_HOST} -u ${process.env.DB_USER} -p${process.env.DB_PASS} ${process.env.DB_NAME} > ${filepath}`;

            exec(command, (error, stdout, stderr) => {
                if (error) {
                    console.error('Backup error:', error);
                    reject(error);
                    return;
                }

                console.log(`Backup created: ${filename}`);
                
                // Логируем создание бэкапа
                LoggingService.logSystemEvent(`Создан бэкап базы данных: ${filename}`);
                
                // Очищаем старые бэкапы
                this.cleanupOldBackups();
                
                resolve({ filename, filepath, size: fs.statSync(filepath).size });
            });
        });
    }

    // Очистка старых бэкапов
    static cleanupOldBackups() {
        const files = fs.readdirSync(this.BACKUP_DIR);
        const now = Date.now();
        const retentionTime = this.RETENTION_DAYS * 24 * 60 * 60 * 1000;

        files.forEach(file => {
            if (file.startsWith('backup-') && file.endsWith('.sql')) {
                const filepath = path.join(this.BACKUP_DIR, file);
                const stats = fs.statSync(filepath);
                
                if (now - stats.mtimeMs > retentionTime) {
                    fs.unlinkSync(filepath);
                    console.log(`Deleted old backup: ${file}`);
                }
            }
        });
    }

    // Восстановление из бэкапа
    static async restoreBackup(filename) {
        return new Promise((resolve, reject) => {
            const filepath = path.join(this.BACKUP_DIR, filename);
            
            if (!fs.existsSync(filepath)) {
                reject(new Error('Backup file not found'));
                return;
            }

            const command = `mysql -h ${process.env.DB_HOST} -u ${process.env.DB_USER} -p${process.env.DB_PASS} ${process.env.DB_NAME} < ${filepath}`;

            exec(command, (error, stdout, stderr) => {
                if (error) {
                    console.error('Restore error:', error);
                    reject(error);
                    return;
                }

                console.log(`Backup restored: ${filename}`);
                LoggingService.logSystemEvent(`Восстановлен бэкап базы данных: ${filename}`);
                resolve({ filename, restored: true });
            });
        });
    }

    // Получение списка бэкапов
    static getBackupList() {
        if (!fs.existsSync(this.BACKUP_DIR)) {
            return [];
        }

        const files = fs.readdirSync(this.BACKUP_DIR)
            .filter(file => file.startsWith('backup-') && file.endsWith('.sql'))
            .map(file => {
                const filepath = path.join(this.BACKUP_DIR, file);
                const stats = fs.statSync(filepath);
                return {
                    filename: file,
                    size: stats.size,
                    created: stats.mtime,
                    age: Math.round((Date.now() - stats.mtimeMs) / (1000 * 60 * 60 * 24))
                };
            })
            .sort((a, b) => b.created - a.created);

        return files;
    }

    // Автоматическое создание бэкапов по расписанию
    static startAutoBackup() {
        // Создаем бэкап каждые 24 часа
        setInterval(() => {
            this.createBackup().catch(console.error);
        }, 24 * 60 * 60 * 1000);

        console.log('Auto backup scheduler started');
    }
}

module.exports = BackupService;