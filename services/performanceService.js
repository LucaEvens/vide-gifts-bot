const os = require('os');
const process = require('process');

class PerformanceService {
    static metrics = {
        requests: 0,
        errors: 0,
        responseTimes: [],
        startTime: Date.now()
    };

    // Запись метрики времени ответа
    static recordResponseTime(duration) {
        this.metrics.responseTimes.push(duration);
        
        // Храним только последние 1000 записей
        if (this.metrics.responseTimes.length > 1000) {
            this.metrics.responseTimes.shift();
        }
    }

    // Увеличение счетчика запросов
    static incrementRequests() {
        this.metrics.requests++;
    }

    // Увеличение счетчика ошибок
    static incrementErrors() {
        this.metrics.errors++;
    }

    // Получение статистики производительности
    static getPerformanceStats() {
        const uptime = Date.now() - this.metrics.startTime;
        const responseTimes = this.metrics.responseTimes;
        
        const avgResponseTime = responseTimes.length > 0 
            ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
            : 0;

        const sortedTimes = [...responseTimes].sort((a, b) => a - b);
        const p95 = sortedTimes[Math.floor(sortedTimes.length * 0.95)] || 0;
        const p99 = sortedTimes[Math.floor(sortedTimes.length * 0.99)] || 0;

        return {
            uptime: Math.floor(uptime / 1000),
            requests: this.metrics.requests,
            errors: this.metrics.errors,
            errorRate: this.metrics.requests > 0 ? (this.metrics.errors / this.metrics.requests) * 100 : 0,
            responseTime: {
                average: avgResponseTime,
                p95: p95,
                p99: p99,
                min: sortedTimes[0] || 0,
                max: sortedTimes[sortedTimes.length - 1] || 0
            },
            system: {
                memory: process.memoryUsage(),
                cpu: os.loadavg(),
                uptime: os.uptime()
            }
        };
    }

    // Middleware для отслеживания производительности Express
    static performanceMiddleware(req, res, next) {
        const startTime = Date.now();
        this.incrementRequests();

        res.on('finish', () => {
            const duration = Date.now() - startTime;
            this.recordResponseTime(duration);

            if (res.statusCode >= 400) {
                this.incrementErrors();
            }
        });

        next();
    }

    // Проверка здоровья системы
    static getHealthStatus() {
        const stats = this.getPerformanceStats();
        const memoryUsage = process.memoryUsage();
        const memoryPercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;

        const status = {
            status: 'healthy',
            issues: [],
            stats: {
                memoryUsage: `${Math.round(memoryPercent)}%`,
                errorRate: `${stats.errorRate.toFixed(2)}%`,
                averageResponseTime: `${stats.responseTime.average.toFixed(2)}ms`
            }
        };

        if (memoryPercent > 80) {
            status.status = 'degraded';
            status.issues.push('Высокое использование памяти');
        }

        if (stats.errorRate > 5) {
            status.status = 'degraded';
            status.issues.push('Высокий процент ошибок');
        }

        if (stats.responseTime.average > 1000) {
            status.status = 'degraded';
            status.issues.push('Высокое время ответа');
        }

        return status;
    }
}

module.exports = PerformanceService;