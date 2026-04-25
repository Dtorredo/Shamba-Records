const crypto = require('crypto');
const { db } = require('../config/firebase');

const toDisplayName = (email) => email?.split('@')[0] || 'Member';

const serializeComment = (comment) => ({
    _id: comment._id,
    content: comment.content,
    parentComment: comment.parentComment || null,
    author: comment.author ? {
        _id: comment.author._id,
        email: comment.author.email,
        displayName: toDisplayName(comment.author.email),
        role: comment.author.role,
    } : null,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
});

const allowedReactionTypes = ['like', 'love', 'support'];
const allowedReportReasons = ['spam', 'harassment', 'misinformation', 'other'];

const parseBoolean = (value) => {
    if (typeof value === 'boolean') {
        return value;
    }

    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        if (['true', '1', 'yes', 'on'].includes(normalized)) {
            return true;
        }

        if (['false', '0', 'no', 'off', ''].includes(normalized)) {
            return false;
        }
    }

    if (typeof value === 'number') {
        return value !== 0;
    }

    return Boolean(value);
};

const serializeReport = (report) => ({
    _id: report._id,
    user: report.user ? {
        _id: report.user._id,
        email: report.user.email,
        displayName: toDisplayName(report.user.email),
        role: report.user.role,
    } : null,
    reason: report.reason,
    details: report.details || '',
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
});

const getId = (value) => {
    if (!value) return null;
    if (typeof value === 'string') return value;
    if (typeof value === 'object' && value._id) return String(value._id);
    return String(value);
};

const toDate = (value) => {
    if (!value) return null;
    if (typeof value?.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    return new Date(value);
};

const normalizePost = (id, data) => ({
    _id: id,
    ...data,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    eventDate: toDate(data.eventDate),
    pinnedAt: toDate(data.pinnedAt),
    comments: (data.comments || []).map((comment) => ({
        ...comment,
        createdAt: toDate(comment.createdAt),
        updatedAt: toDate(comment.updatedAt),
    })),
    reports: (data.reports || []).map((report) => ({
        ...report,
        createdAt: toDate(report.createdAt),
        updatedAt: toDate(report.updatedAt),
    })),
});

const canEditPost = (post, user) => {
    if (!user) {
        return false;
    }

    if (user.role === 'admin') {
        return true;
    }

    return getId(post.author) === getId(user._id);
};

const serializePost = (post, viewer = null) => {
    const viewerId = viewer?._id || null;
    const viewerIsAdmin = viewer?.role === 'admin';
    const reactionCounts = {
        like: 0,
        love: 0,
        support: 0,
    };

    const myReactions = [];

    (post.reactions || []).forEach((reaction) => {
        const reactionType = allowedReactionTypes.includes(reaction.type) ? reaction.type : 'like';
        reactionCounts[reactionType] += 1;

        if (viewerId && getId(reaction.user) === viewerId) {
            myReactions.push(reactionType);
        }
    });

    return {
        _id: post._id,
        title: post.title,
        content: post.content,
        project: post.project,
        type: post.type,
        imageUrl: post.imageUrl,
        locationName: post.locationName,
        eventDate: post.eventDate,
        tags: post.tags || [],
        author: post.author ? {
            _id: post.author._id,
            email: post.author.email,
            displayName: toDisplayName(post.author.email),
            role: post.author.role,
        } : null,
        comments: (post.comments || []).map(serializeComment),
        commentCount: post.comments?.length || 0,
        reactions: {
            counts: reactionCounts,
            total: reactionCounts.like + reactionCounts.love + reactionCounts.support,
            mine: myReactions,
        },
        reportCount: post.reports?.length || 0,
        reports: viewerIsAdmin ? (post.reports || []).map(serializeReport) : [],
        isHidden: Boolean(post.isHidden),
        pinnedAt: post.pinnedAt || null,
        pinnedBy: post.pinnedBy ? {
            _id: post.pinnedBy._id,
            email: post.pinnedBy.email,
            displayName: toDisplayName(post.pinnedBy.email),
            role: post.pinnedBy.role,
        } : null,
        createdAt: post.createdAt,
        updatedAt: post.updatedAt,
    };
};

const getCommunityPosts = async (req, res) => {
    try {
        const { project, type } = req.query;
        const isAdmin = req.user && req.user.role === 'admin';

        const snapshot = await db.collection('communityPosts').get();
        const posts = snapshot.docs
            .map((doc) => normalizePost(doc.id, doc.data()))
            .filter((post) => {
                if (!isAdmin && post.isHidden) return false;
                if (project && project !== 'All' && post.project !== project) return false;
                if (type && type !== 'All' && post.type !== type) return false;
                return true;
            });

        const serializedPosts = posts.map((post) => serializePost(post, req.user));
        serializedPosts.sort((a, b) => {
            const aPinned = a.pinnedAt ? new Date(a.pinnedAt).getTime() : 0;
            const bPinned = b.pinnedAt ? new Date(b.pinnedAt).getTime() : 0;

            if (aPinned !== bPinned) {
                return bPinned - aPinned;
            }

            return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        res.json(serializedPosts);
    } catch (error) {
        console.error('Failed to fetch community posts:', error);
        res.status(500).json({ message: 'Failed to load community posts' });
    }
};

const getReportedCommunityPosts = async (req, res) => {
    try {
        const snapshot = await db.collection('communityPosts').get();
        const posts = snapshot.docs
            .map((doc) => normalizePost(doc.id, doc.data()))
            .filter((post) => Array.isArray(post.reports) && post.reports.length > 0);

        const serializedPosts = posts
            .map((post) => serializePost(post, req.user))
            .sort((a, b) => b.reportCount - a.reportCount || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

        res.json(serializedPosts);
    } catch (error) {
        console.error('Failed to fetch reported community posts:', error);
        res.status(500).json({ message: 'Failed to load reported posts' });
    }
};

const createCommunityPost = async (req, res) => {
    try {
        const { title, content, project, type, imageUrl, locationName, eventDate, tags } = req.body;
        const cleanTitle = typeof title === 'string' ? title.trim() : '';
        const cleanContent = typeof content === 'string' ? content.trim() : '';

        if (!cleanTitle || !cleanContent) {
            return res.status(400).json({ message: 'Title and content are required' });
        }

        const now = new Date();
        const payload = {
            author: {
                _id: req.user._id,
                email: req.user.email,
                role: req.user.role,
            },
            title: cleanTitle,
            content: cleanContent,
            project: project || 'General Community',
            type: type || 'update',
            imageUrl: imageUrl || '',
            locationName: locationName || '',
            eventDate: eventDate ? new Date(eventDate) : null,
            tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
            comments: [],
            reactions: [],
            reports: [],
            isHidden: false,
            pinnedAt: null,
            pinnedBy: null,
            createdAt: now,
            updatedAt: now,
        };

        const ref = await db.collection('communityPosts').add(payload);
        const createdDoc = await ref.get();
        res.status(201).json(serializePost(normalizePost(createdDoc.id, createdDoc.data()), req.user));
    } catch (error) {
        console.error('Failed to create community post:', error);
        res.status(500).json({ message: 'Failed to create community post' });
    }
};

const addCommunityComment = async (req, res) => {
    try {
        const { content, parentCommentId } = req.body;

        const cleanContent = typeof content === 'string' ? content.trim() : '';

        if (!cleanContent) {
            return res.status(400).json({ message: 'Comment content is required' });
        }

        const postRef = db.collection('communityPosts').doc(req.params.id);
        const postDoc = await postRef.get();

        if (!postDoc.exists) {
            return res.status(404).json({ message: 'Community post not found' });
        }

        const communityPost = normalizePost(postDoc.id, postDoc.data());

        const comments = Array.isArray(communityPost.comments) ? [...communityPost.comments] : [];

        if (parentCommentId) {
            const parentExists = comments.some((comment) => getId(comment._id) === getId(parentCommentId));

            if (!parentExists) {
                return res.status(400).json({ message: 'Reply target not found' });
            }
        }

        comments.push({
            _id: crypto.randomUUID(),
            author: {
                _id: req.user._id,
                email: req.user.email,
                role: req.user.role,
            },
            parentComment: parentCommentId || null,
            content: cleanContent,
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        await postRef.update({
            comments,
            updatedAt: new Date(),
        });

        const updatedDoc = await postRef.get();
        res.json(serializePost(normalizePost(updatedDoc.id, updatedDoc.data()), req.user));
    } catch (error) {
        console.error('Failed to add community comment:', error);
        res.status(500).json({ message: 'Failed to add community comment' });
    }
};

const updateCommunityPost = async (req, res) => {
    try {
        const postRef = db.collection('communityPosts').doc(req.params.id);
        const postDoc = await postRef.get();

        if (!postDoc.exists) {
            return res.status(404).json({ message: 'Community post not found' });
        }

        const communityPost = normalizePost(postDoc.id, postDoc.data());

        if (!canEditPost(communityPost, req.user)) {
            return res.status(403).json({ message: 'Not authorized to edit this post' });
        }

        const { title, content, project, type, imageUrl, locationName, eventDate, tags } = req.body;

        const updates = {
            updatedAt: new Date(),
        };

        if (typeof title === 'string' && title.trim()) updates.title = title.trim();
        if (typeof content === 'string' && content.trim()) updates.content = content.trim();
        if (typeof project === 'string') updates.project = project;
        if (typeof type === 'string') updates.type = type;
        if (typeof imageUrl === 'string') updates.imageUrl = imageUrl;
        if (typeof locationName === 'string') updates.locationName = locationName;
        if (eventDate !== undefined) updates.eventDate = eventDate ? new Date(eventDate) : null;
        if (Array.isArray(tags)) updates.tags = tags.filter(Boolean);

        await postRef.update(updates);
        const updatedDoc = await postRef.get();

        res.json(serializePost(normalizePost(updatedDoc.id, updatedDoc.data()), req.user));
    } catch (error) {
        console.error('Failed to update community post:', error);
        res.status(500).json({ message: 'Failed to update community post' });
    }
};

const deleteCommunityPost = async (req, res) => {
    try {
        const postRef = db.collection('communityPosts').doc(req.params.id);
        const postDoc = await postRef.get();

        if (!postDoc.exists) {
            return res.status(404).json({ message: 'Community post not found' });
        }

        const communityPost = normalizePost(postDoc.id, postDoc.data());

        if (!canEditPost(communityPost, req.user)) {
            return res.status(403).json({ message: 'Not authorized to delete this post' });
        }

        await postRef.delete();

        res.json({ message: 'Community post deleted' });
    } catch (error) {
        console.error('Failed to delete community post:', error);
        res.status(500).json({ message: 'Failed to delete community post' });
    }
};

const toggleCommunityReaction = async (req, res) => {
    try {
        const { type } = req.body;
        const reactionType = allowedReactionTypes.includes(type) ? type : 'like';

        const postRef = db.collection('communityPosts').doc(req.params.id);
        const postDoc = await postRef.get();

        if (!postDoc.exists) {
            return res.status(404).json({ message: 'Community post not found' });
        }

        const communityPost = normalizePost(postDoc.id, postDoc.data());

        const reactions = Array.isArray(communityPost.reactions) ? [...communityPost.reactions] : [];
        const existingReactionIndex = reactions.findIndex(
            (reaction) => getId(reaction.user) === getId(req.user._id) && reaction.type === reactionType
        );

        if (existingReactionIndex >= 0) {
            reactions.splice(existingReactionIndex, 1);
        } else {
            reactions.push({
                _id: crypto.randomUUID(),
                user: {
                    _id: req.user._id,
                    email: req.user.email,
                    role: req.user.role,
                },
                type: reactionType,
                createdAt: new Date(),
                updatedAt: new Date(),
            });
        }

        await postRef.update({
            reactions,
            updatedAt: new Date(),
        });

        const updatedDoc = await postRef.get();
        res.json(serializePost(normalizePost(updatedDoc.id, updatedDoc.data()), req.user));
    } catch (error) {
        console.error('Failed to update community reaction:', error);
        res.status(500).json({ message: 'Failed to update reaction' });
    }
};

const reportCommunityPost = async (req, res) => {
    try {
        const { reason, details } = req.body;
        const normalizedReason = typeof reason === 'string' ? reason.trim().toLowerCase() : '';
        const reportReason = allowedReportReasons.includes(normalizedReason) ? normalizedReason : 'other';

        const postRef = db.collection('communityPosts').doc(req.params.id);
        const postDoc = await postRef.get();

        if (!postDoc.exists) {
            return res.status(404).json({ message: 'Community post not found' });
        }

        const communityPost = normalizePost(postDoc.id, postDoc.data());

        if (getId(communityPost.author) === getId(req.user._id)) {
            return res.status(400).json({ message: 'You cannot report your own post' });
        }

        const reports = Array.isArray(communityPost.reports) ? [...communityPost.reports] : [];
        const existingReportIndex = reports.findIndex((report) => getId(report.user) === getId(req.user._id));

        if (existingReportIndex >= 0) {
            reports[existingReportIndex].reason = reportReason;
            reports[existingReportIndex].details = typeof details === 'string' ? details : '';
            reports[existingReportIndex].updatedAt = new Date();
        } else {
            reports.push({
                _id: crypto.randomUUID(),
                user: {
                    _id: req.user._id,
                    email: req.user.email,
                    role: req.user.role,
                },
                reason: reportReason,
                details: typeof details === 'string' ? details : '',
                createdAt: new Date(),
                updatedAt: new Date(),
            });
        }

        await postRef.update({
            reports,
            updatedAt: new Date(),
        });

        const updatedDoc = await postRef.get();
        res.json(serializePost(normalizePost(updatedDoc.id, updatedDoc.data()), req.user));
    } catch (error) {
        console.error('Failed to report community post:', error);
        res.status(500).json({ message: 'Failed to report community post' });
    }
};

const pinCommunityPost = async (req, res) => {
    try {
        const postRef = db.collection('communityPosts').doc(req.params.id);
        const postDoc = await postRef.get();

        if (!postDoc.exists) {
            return res.status(404).json({ message: 'Community post not found' });
        }

        const communityPost = normalizePost(postDoc.id, postDoc.data());

        const shouldPin = parseBoolean(req.body.pinned);

        await postRef.update({
            pinnedAt: shouldPin ? new Date() : null,
            pinnedBy: shouldPin
                ? {
                    _id: req.user._id,
                    email: req.user.email,
                    role: req.user.role,
                }
                : null,
            updatedAt: new Date(),
        });

        const updatedDoc = await postRef.get();
        res.json(serializePost(normalizePost(updatedDoc.id, updatedDoc.data()), req.user));
    } catch (error) {
        console.error('Failed to pin community post:', error);
        res.status(500).json({ message: 'Failed to update pin status' });
    }
};

const moderateCommunityPost = async (req, res) => {
    try {
        const { action } = req.body;
        const postRef = db.collection('communityPosts').doc(req.params.id);
        const postDoc = await postRef.get();

        if (!postDoc.exists) {
            return res.status(404).json({ message: 'Community post not found' });
        }

        const communityPost = normalizePost(postDoc.id, postDoc.data());

        const updates = {
            updatedAt: new Date(),
        };
        if (action === 'dismiss') {
            updates.reports = [];
        } else {
            updates.isHidden = parseBoolean(req.body.isHidden);
        }

        await postRef.update(updates);

        const updatedDoc = await postRef.get();
        res.json(serializePost(normalizePost(updatedDoc.id, updatedDoc.data()), req.user));
    } catch (error) {
        console.error('Failed to moderate community post:', error);
        res.status(500).json({ message: 'Failed to moderate community post' });
    }
};

module.exports = {
    getCommunityPosts,
    getReportedCommunityPosts,
    createCommunityPost,
    addCommunityComment,
    updateCommunityPost,
    deleteCommunityPost,
    toggleCommunityReaction,
    reportCommunityPost,
    pinCommunityPost,
    moderateCommunityPost,
};
