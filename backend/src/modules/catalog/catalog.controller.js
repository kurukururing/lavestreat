import { prisma } from '../../config/prisma.js';

async function getCatalog(req, res, next) {
    try{
        const items = await prisma.catalogItem.findMany({
            where: { active: true },
            select: {
                code: true,
                type: true,
                name: true,
                description: true,
                price_idr: true,
                unit: true,
                est_days_hint: true,
            },
            orderBy: { code: 'asc' },
        })

        return res.status(200).json({
            status: 'success',
            message: 'Katalog berhasil diambil',
            data: {
                items,
                shipping: {
                    sidoarjo: 10000,
                    surabaya: 12000,
                },
                shipping_rates: {
                    pickup_default_idr: 0,
                    delivery_default_idr: 10000,
                },
                slots: ['pagi', 'siang', 'sore'],
                max_advance_days: 14,
            },
        });
    } catch(error) {
        next(error);
    }
}

export {
    getCatalog
}