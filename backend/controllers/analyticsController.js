const { db } = require('../config/firebase');

const toIsoDate = (value) => {
    if (!value) return null;
    if (typeof value?.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    return new Date(value);
};

// @desc    Get dashboard analytics
// @route   GET /api/analytics
// @access  Public
const getAnalytics = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const start = startDate ? new Date(startDate) : null;
        const end = endDate ? new Date(endDate) : null;

        const snapshot = await db.collection('plantings').where('status', '==', 'verified').get();
        const verifiedPlantings = snapshot.docs
            .map((doc) => ({ _id: doc.id, ...doc.data() }))
            .filter((item) => {
                const createdAt = toIsoDate(item.createdAt);
                if (!createdAt) return false;
                if (start && createdAt < start) return false;
                if (end && createdAt > end) return false;
                return true;
            });

        const totalTrees = verifiedPlantings.reduce((acc, curr) => acc + curr.numberPlanted, 0);
        const totalAcres = verifiedPlantings.reduce((acc, curr) => acc + (curr.landSize || 0), 0);

        // Carbon offset estimate: ~22kg of CO2 per tree per year
        const carbonOffset = totalTrees * 22;

        // Leaderboard: Top 5 users by trees planted
        const grouped = verifiedPlantings.reduce((acc, planting) => {
            const userId = String(planting.userId || '');
            if (!userId) return acc;

            if (!acc[userId]) {
                acc[userId] = {
                    _id: userId,
                    count: 0,
                    totalAcres: 0,
                };
            }

            acc[userId].count += Number(planting.numberPlanted || 0);
            acc[userId].totalAcres += Number(planting.landSize || 0);
            return acc;
        }, {});

        const topUsers = Object.values(grouped)
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);

        const leaderboard = await Promise.all(
            topUsers.map(async (item) => {
                const userDoc = await db.collection('users').doc(item._id).get();
                const userData = userDoc.exists ? userDoc.data() : null;
                return {
                    email: userData?.email || 'Unknown User',
                    count: item.count,
                    totalAcres: item.totalAcres,
                };
            })
        );

        res.json({
            totalTrees,
            totalAcres,
            carbonOffset,
            leaderboard
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getAnalytics };
