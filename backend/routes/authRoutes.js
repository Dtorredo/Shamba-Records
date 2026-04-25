const express = require('express');
const {
    registerUser,
    loginUser,
    firebaseLogin,
    getMe,
    changePassword,
    getUsers,
    updateUserRole,
    deleteUserById,
    forgotPassword,
    resetPassword,
} = require('../controllers/authController');
const { protect, admin } = require('../middleware/auth');
const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/firebase-login', firebaseLogin);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);
router.get('/users', protect, admin, getUsers);
router.patch('/users/:id/role', protect, admin, updateUserRole);
router.delete('/users/:id', protect, admin, deleteUserById);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);

module.exports = router;
