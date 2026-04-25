const express = require('express');
const { protect, optionalProtect, admin } = require('../middleware/auth');
const {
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
} = require('../controllers/communityController');

const router = express.Router();

router.route('/')
    .get(optionalProtect, getCommunityPosts)
    .post(protect, createCommunityPost);

router.get('/reports', protect, admin, getReportedCommunityPosts);
router.post('/:id/reactions', protect, toggleCommunityReaction);
router.post('/:id/comments', protect, addCommunityComment);
router.post('/:id/report', protect, reportCommunityPost);
router.post('/:id/pin', protect, admin, pinCommunityPost);
router.patch('/:id/moderate', protect, admin, moderateCommunityPost);

router.route('/:id')
    .put(protect, updateCommunityPost)
    .delete(protect, deleteCommunityPost);

module.exports = router;
