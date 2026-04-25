const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { admin, db } = require('../config/firebase');

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: '30d',
    });
};

// @desc    Update a user's role
// @route   PATCH /api/auth/users/:id/role
// @access  Private/Admin
const updateUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!['admin', 'field_agent', 'user'].includes(role)) {
            return res.status(400).json({ message: 'Invalid role value' });
        }

        if (id === req.user._id) {
            return res.status(400).json({ message: 'You cannot change your own role' });
        }

        const userRef = db.collection('users').doc(id);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return res.status(404).json({ message: 'User not found' });
        }

        await userRef.update({
            role,
            updatedAt: new Date(),
        });

        const updatedDoc = await userRef.get();
        return res.json({
            _id: updatedDoc.id,
            ...updatedDoc.data(),
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to update user role' });
    }
};

// @desc    Permanently delete a user
// @route   DELETE /api/auth/users/:id
// @access  Private/Admin
const deleteUserById = async (req, res) => {
    try {
        const { id } = req.params;

        if (id === req.user._id) {
            return res.status(400).json({ message: 'You cannot delete your own account' });
        }

        const userRef = db.collection('users').doc(id);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return res.status(404).json({ message: 'User not found' });
        }

        const assignedFieldsSnapshot = await db
            .collection('fields')
            .where('assignedAgentId', '==', id)
            .get();

        const batch = db.batch();
        assignedFieldsSnapshot.docs.forEach((doc) => {
            batch.update(doc.ref, {
                assignedAgentId: null,
                updatedAt: new Date(),
            });
        });
        batch.delete(userRef);

        await batch.commit();

        return res.json({
            message: 'User deleted successfully',
            unassignedFields: assignedFieldsSnapshot.size,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to delete user' });
    }
};

const normalizeBadges = (badges = []) => badges.map((badge) => badge === 'First 10 Trees' ? 'First Tree' : badge);
const toIsoDate = (value) => {
    if (!value) return null;
    if (typeof value?.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    return new Date(value);
};

const getMemberSince = (user) => toIsoDate(user.createdAt) || null;

const getUserByEmail = async (email) => {
    const snapshot = await db.collection('users').where('email', '==', email).limit(1).get();
    if (snapshot.empty) return null;

    const doc = snapshot.docs[0];
    return {
        _id: doc.id,
        ...doc.data(),
    };
};

const ensureFirebaseUser = async (email, displayName = '') => {
    const existing = await getUserByEmail(email);
    if (existing) return existing;

    const now = new Date();
    const ref = await db.collection('users').add({
        email,
        role: 'field_agent',
        badges: [],
        displayName: typeof displayName === 'string' ? displayName.trim() : '',
        password: null,
        createdAt: now,
        updatedAt: now,
        passwordResetToken: null,
        passwordResetExpires: null,
    });

    return {
        _id: ref.id,
        email,
        role: 'field_agent',
        badges: [],
        displayName: typeof displayName === 'string' ? displayName.trim() : '',
        createdAt: now,
        updatedAt: now,
        password: null,
        passwordResetToken: null,
        passwordResetExpires: null,
    };
};

const getUserStats = async (userId) => {
    const verifiedSnapshot = await db
        .collection('plantings')
        .where('userId', '==', userId)
        .where('status', '==', 'verified')
        .get();

    const allUserVerified = verifiedSnapshot.docs.map((doc) => doc.data());
    const totalTrees = allUserVerified.reduce((acc, curr) => acc + Number(curr.numberPlanted || 0), 0);
    const totalAcres = allUserVerified.reduce((acc, curr) => acc + Number(curr.landSize || 0), 0);

    return {
        totalTrees,
        totalAcres,
        verifiedPlantings: allUserVerified.length,
    };
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

        if (!normalizedEmail || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const userExists = await getUserByEmail(normalizedEmail);
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const now = new Date();

        const ref = await db.collection('users').add({
            email: normalizedEmail,
            password: hashedPassword,
            role: 'field_agent',
            badges: [],
            createdAt: now,
            updatedAt: now,
            passwordResetToken: null,
            passwordResetExpires: null,
        });

        return res.status(201).json({
            _id: ref.id,
            email: normalizedEmail,
            role: 'field_agent',
            createdAt: now,
            token: generateToken(ref.id),
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to register user' });
    }
};

// @desc    Authenticate user with Firebase ID token and return app JWT
// @route   POST /api/auth/firebase-login
// @access  Public
const firebaseLogin = async (req, res) => {
    try {
        const { idToken } = req.body;

        if (!idToken) {
            return res.status(400).json({ message: 'Firebase ID token is required' });
        }

        const decoded = await admin.auth().verifyIdToken(idToken);
        const normalizedEmail = typeof decoded.email === 'string' ? decoded.email.trim().toLowerCase() : '';

        if (!normalizedEmail) {
            return res.status(400).json({ message: 'Firebase account is missing an email' });
        }

        const user = await ensureFirebaseUser(normalizedEmail, decoded.name || '');

        return res.json({
            _id: user._id,
            email: user.email,
            role: user.role,
            createdAt: getMemberSince(user),
            token: generateToken(user._id),
        });
    } catch (error) {
        return res.status(401).json({ message: 'Invalid Firebase token' });
    }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';

        const user = await getUserByEmail(normalizedEmail);
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password || '');
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        return res.json({
            _id: user._id,
            email: user.email,
            role: user.role,
            createdAt: getMemberSince(user),
            token: generateToken(user._id),
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to login' });
    }
};

// @desc    Get user profile data including badges
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
    try {
        const userDoc = await db.collection('users').doc(req.user._id).get();
        if (!userDoc.exists) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = { _id: userDoc.id, ...userDoc.data() };
        const stats = await getUserStats(req.user._id);

        return res.json({
            _id: user._id,
            email: user.email,
            role: user.role,
            badges: normalizeBadges(user.badges || []),
            createdAt: getMemberSince(user),
            totalTrees: stats.totalTrees,
            totalAcres: stats.totalAcres,
            verifiedPlantings: stats.verifiedPlantings,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to load profile' });
    }
};

// @desc    Change the authenticated user's password
// @route   PUT /api/auth/change-password
// @access  Private
const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current password and new password are required' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'New password must be at least 6 characters' });
        }

        const userRef = db.collection('users').doc(req.user._id);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            return res.status(404).json({ message: 'User not found' });
        }

        const user = userDoc.data();
        const isMatch = await bcrypt.compare(currentPassword, user.password || '');
        if (!isMatch) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await userRef.update({
            password: hashedPassword,
            updatedAt: new Date(),
        });

        return res.json({ message: 'Password updated successfully' });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to update password' });
    }
};

// @desc    Get all users for admin management
// @route   GET /api/auth/users
// @access  Private/Admin
const getUsers = async (req, res) => {
    try {
        const usersSnapshot = await db.collection('users').get();
        const users = usersSnapshot.docs.map((doc) => ({
            _id: doc.id,
            ...doc.data(),
        }));

        const verifiedSnapshot = await db.collection('plantings').where('status', '==', 'verified').get();
        const statsMap = {};

        verifiedSnapshot.docs.forEach((doc) => {
            const planting = doc.data();
            const userId = String(planting.userId || '');
            if (!userId) return;

            if (!statsMap[userId]) {
                statsMap[userId] = {
                    totalTrees: 0,
                    totalAcres: 0,
                    verifiedPlantings: 0,
                    lastActivity: null,
                };
            }

            const item = statsMap[userId];
            item.totalTrees += Number(planting.numberPlanted || 0);
            item.totalAcres += Number(planting.landSize || 0);
            item.verifiedPlantings += 1;

            const createdAt = toIsoDate(planting.createdAt);
            if (createdAt && (!item.lastActivity || createdAt > item.lastActivity)) {
                item.lastActivity = createdAt;
            }
        });

        const serialized = users
            .map((user) => {
                const userStats = statsMap[user._id] || {};

                return {
                    _id: user._id,
                    email: user.email,
                    role: user.role,
                    badges: normalizeBadges(user.badges || []),
                    createdAt: getMemberSince(user),
                    totalTrees: userStats.totalTrees || 0,
                    totalAcres: userStats.totalAcres || 0,
                    verifiedPlantings: userStats.verifiedPlantings || 0,
                    lastActivity: userStats.lastActivity || null,
                };
            })
            .sort((a, b) => {
                const aTs = a.createdAt ? new Date(a.createdAt).getTime() : 0;
                const bTs = b.createdAt ? new Date(b.createdAt).getTime() : 0;
                return bTs - aTs;
            });

        res.json(serialized);
    } catch (error) {
        console.error('Failed to fetch admin users:', error);
        res.status(500).json({
            message: error.message || 'Unable to load users',
        });
    }
};

// @desc    Request password reset
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const user = await getUserByEmail(email);

    if (!user) {
        // Don't reveal if email exists or not (security best practice)
        return res.json({ message: 'If an account exists with that email, a password reset link has been sent' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');

    // Hash token before saving (security best practice)
    user.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');

    user.passwordResetExpires = Date.now() + 3600000; // 1 hour
    await db.collection('users').doc(user._id).update({
        passwordResetToken: user.passwordResetToken,
        passwordResetExpires: new Date(user.passwordResetExpires),
        updatedAt: new Date(),
    });

    // Send email
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${resetToken}`;

    // Only send email if nodemailer is configured
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        const nodemailer = require('nodemailer');

        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });

        try {
            await transporter.sendMail({
                to: user.email,
                subject: 'GreenMap Password Reset',
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #52b788;">GreenMap Password Reset</h2>
                        <p>You requested a password reset for your GreenMap account.</p>
                        <p style="margin: 30px 0;">
                            <a href="${resetUrl}" 
                               style="background-color: #52b788; color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; display: inline-block;">
                                Reset Your Password
                            </a>
                        </p>
                        <p style="color: #666; font-size: 14px;">
                            Or copy and paste this link into your browser:<br>
                            <a href="${resetUrl}">${resetUrl}</a>
                        </p>
                        <p style="color: #999; font-size: 12px; margin-top: 30px;">
                            This link expires in 1 hour.<br>
                            If you didn't request this, you can safely ignore this email.
                        </p>
                    </div>
                `,
            });
        } catch (error) {
            console.error('Email send error:', error);
            // Clear the token if email fails
            await db.collection('users').doc(user._id).update({
                passwordResetToken: null,
                passwordResetExpires: null,
                updatedAt: new Date(),
            });
            return res.status(500).json({ message: 'Failed to send reset email. Please try again later.' });
        }
    } else {
        // For development: log the reset URL to console
        console.log('\n=== PASSWORD RESET TOKEN (Development Mode) ===');
        console.log(`Reset URL: ${resetUrl}`);
        console.log('================================================\n');
    }

    res.json({ message: 'If an account exists with that email, a password reset link has been sent' });
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password/:token
// @access  Public
const resetPassword = async (req, res) => {
    const { password } = req.body;
    const { token } = req.params;

    if (!password || password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Hash the token from URL
    const hashedToken = crypto
        .createHash('sha256')
        .update(token)
        .digest('hex');

    const snapshot = await db.collection('users').where('passwordResetToken', '==', hashedToken).limit(1).get();
    const userDoc = snapshot.empty ? null : snapshot.docs[0];
    const user = userDoc
        ? {
            _id: userDoc.id,
            ...userDoc.data(),
        }
        : null;

    const resetExpiry = user ? toIsoDate(user.passwordResetExpires) : null;
    if (!user || !resetExpiry || resetExpiry.getTime() <= Date.now()) {
        return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    // Set new password
    const hashedPassword = await bcrypt.hash(password, 10);
    await db.collection('users').doc(user._id).update({
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
        updatedAt: new Date(),
    });

    // Generate new auth token
    res.json({
        message: 'Password reset successful',
        token: generateToken(user._id),
        user: {
            _id: user._id,
            email: user.email,
            role: user.role,
        },
    });
};

module.exports = {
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
};
