const express = require('express');
const { protect, admin } = require('../middleware/auth');
const {
    createField,
    getFields,
    getMyFields,
    getGlobalFields,
    assignField,
    updateFieldStage,
    addFieldUpdate,
    getFieldUpdates,
} = require('../controllers/fieldController');

const router = express.Router();

router.route('/')
    .post(protect, admin, createField)
    .get(protect, getFields);

router.get('/my', protect, getMyFields);
router.get('/global', protect, getGlobalFields);
router.patch('/:id/assign', protect, admin, assignField);
router.patch('/:id/stage', protect, updateFieldStage);
router.post('/:id/updates', protect, addFieldUpdate);
router.get('/:id/updates', protect, getFieldUpdates);

module.exports = router;
