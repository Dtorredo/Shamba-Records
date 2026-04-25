const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    parentComment: {
        type: mongoose.Schema.Types.ObjectId,
        default: null,
    },
    content: {
        type: String,
        required: true,
        trim: true,
    },
}, {
    timestamps: true,
});

const reactionSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    type: {
        type: String,
        enum: ['like', 'love', 'support'],
        required: true,
    },
}, {
    timestamps: true,
});

const reportSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    reason: {
        type: String,
        enum: ['spam', 'harassment', 'misinformation', 'other'],
        default: 'other',
    },
    details: {
        type: String,
        trim: true,
    },
}, {
    timestamps: true,
});

const communityPostSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    project: {
        type: String,
        default: 'General Community',
    },
    type: {
        type: String,
        enum: ['update', 'question', 'event', 'coordination'],
        default: 'update',
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    content: {
        type: String,
        required: true,
        trim: true,
    },
    imageUrl: {
        type: String,
    },
    locationName: {
        type: String,
        trim: true,
    },
    eventDate: {
        type: Date,
    },
    tags: [{
        type: String,
        trim: true,
    }],
    comments: [commentSchema],
    reactions: [reactionSchema],
    reports: [reportSchema],
    isHidden: {
        type: Boolean,
        default: false,
    },
    pinnedAt: {
        type: Date,
        default: null,
    },
    pinnedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
    },
}, {
    timestamps: true,
});

const CommunityPost = mongoose.model('CommunityPost', communityPostSchema);
module.exports = CommunityPost;
