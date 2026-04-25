const mongoose = require('mongoose');

const analyticsSchema = new mongoose.Schema({
    totalTreesVerified: {
        type: Number,
        default: 0,
    },
    carbonOffsetEstimate: {
        type: Number,
        default: 0,
    },
    leaderboard: [{
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
        },
        email: String,
        count: Number,
    }],
    lastUpdated: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: true,
});

const Analytics = mongoose.model('Analytics', analyticsSchema);
module.exports = Analytics;
