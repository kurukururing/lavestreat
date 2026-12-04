import bcrypt from 'bcrypt';
import { prisma } from '../../config/prisma.js';



async function loginAdmin(req, res, next) {
    try{
        const username = req.body.username || req.body.email;
        const password = req.body.password;

        if(!username || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Username dan password wajib diisi',
            });
        }

        const admin = await prisma.adminUser.findUnique({
            where: { username },
            select: { id: true, username: true, password_hash: true },
        })

        if(!admin) {
            return res.status(401).json({
                status: 'error',
                message: 'User tidak ditemukan',
            });
        }

        const isValid = await bcrypt.compare(password, admin.password_hash);
        if(!isValid) {
            return res.status(401).json({
                status: 'error',
                message: 'Password salah',
            });
        }

        await prisma.adminUser.update({
            where: { id: admin.id },
            data: { last_login_at: new Date() },
        });

        return res.status(200).json({
            status: 'success',
            message: 'User Login succesfull',
        });
    } catch (error) {
        next(error);
    }
}

async function logout(req, res, next) {
    try{
        return res.status(200).json({
            status: 'success',
            message: 'Admin Logout Successful',
            data: null,
        });
    } catch(error) {
        next(error);
    }
}

async function getMe(req, res, next) {

}

export { 
    loginAdmin,
    logout,
    getMe
};