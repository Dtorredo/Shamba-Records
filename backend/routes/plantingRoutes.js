const express = require('express');
const { protect, admin } = require('../middleware/auth');
const {
    createPlanting,
    getPlantings,
    getMyPlantings,
    getPendingPlantings,
    verifyPlanting,
    updatePlanting,
    deletePlanting,
} = require('../controllers/plantingController');
const router = express.Router();

router.route('/')
    .post(protect, createPlanting)
    .get(getPlantings);

router.route('/my')
    .get(protect, getMyPlantings);

router.route('/pending')
    .get(protect, admin, getPendingPlantings);

router.route('/:id/verify')
    .put(protect, admin, verifyPlanting);

router.route('/:id')
    .put(protect, updatePlanting)
    .delete(protect, deletePlanting);

module.exports = router;
