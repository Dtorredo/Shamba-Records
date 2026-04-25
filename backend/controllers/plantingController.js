const { db } = require('../config/firebase');

const toIsoDate = (value) => {
    if (!value) return null;
    if (typeof value?.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    return new Date(value);
};

const normalizePlanting = (id, data) => ({
    _id: id,
    ...data,
    createdAt: toIsoDate(data.createdAt),
    updatedAt: toIsoDate(data.updatedAt),
});

// @desc    Create a new tree planting entry
// @route   POST /api/plantings
// @access  Private
const createPlanting = async (req, res) => {
    try {
        const { longitude, latitude, numberPlanted, species, imageUrl, notes, landSize } = req.body;

        const payload = {
            userId: req.user._id,
            location: {
                type: 'Point',
                coordinates: [Number(longitude), Number(latitude)],
            },
            numberPlanted: Number(numberPlanted),
            species: species || '',
            imageUrl: imageUrl || '',
            notes: notes || '',
            landSize: landSize !== undefined && landSize !== null && landSize !== '' ? Number(landSize) : undefined,
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date(),
        };

        const ref = await db.collection('plantings').add(payload);
        const created = await ref.get();
        res.status(201).json(normalizePlanting(created.id, created.data()));
    } catch (error) {
        res.status(400).json({ message: error.message || 'Invalid planting data' });
    }
};

// @desc    Get all verified tree plantings for map
// @route   GET /api/plantings
// @access  Public
const getPlantings = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        const start = startDate ? new Date(startDate) : null;
        const end = endDate ? new Date(endDate) : null;

        const snapshot = await db.collection('plantings').where('status', '==', 'verified').get();
        const records = snapshot.docs.map((doc) => normalizePlanting(doc.id, doc.data()));

        const filtered = records.filter((item) => {
            const createdAt = item.createdAt ? new Date(item.createdAt) : null;
            if (!createdAt) return false;
            if (start && createdAt < start) return false;
            if (end && createdAt > end) return false;
            return true;
        });

        const userIds = [...new Set(filtered.map((item) => item.userId).filter(Boolean))];
        const users = await Promise.all(
            userIds.map(async (id) => {
                const doc = await db.collection('users').doc(id).get();
                return [id, doc.exists ? doc.data() : null];
            })
        );
        const userMap = Object.fromEntries(users);

        const enriched = filtered
            .map((item) => ({
                ...item,
                userId: userMap[item.userId]
                    ? { _id: item.userId, email: userMap[item.userId].email }
                    : item.userId,
            }))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        res.json(enriched);
    } catch (error) {
        res.status(500).json({ message: error.message || 'Failed to load plantings' });
    }
};

// @desc    Get logged in user's tree plantings
// @route   GET /api/plantings/my
// @access  Private
const getMyPlantings = async (req, res) => {
    try {
        const snapshot = await db.collection('plantings').where('userId', '==', req.user._id).get();
        const plantings = snapshot.docs
            .map((doc) => normalizePlanting(doc.id, doc.data()))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        res.json(plantings);
    } catch (error) {
        res.status(500).json({ message: error.message || 'Failed to load user plantings' });
    }
};

// @desc    Get pending tree plantings for admin
// @route   GET /api/plantings/pending
// @access  Private/Admin
const getPendingPlantings = async (req, res) => {
    try {
        const snapshot = await db.collection('plantings').where('status', '==', 'pending').get();
        const plantings = snapshot.docs.map((doc) => normalizePlanting(doc.id, doc.data()));

        const userIds = [...new Set(plantings.map((item) => item.userId).filter(Boolean))];
        const users = await Promise.all(
            userIds.map(async (id) => {
                const doc = await db.collection('users').doc(id).get();
                return [id, doc.exists ? doc.data() : null];
            })
        );
        const userMap = Object.fromEntries(users);

        const enriched = plantings
            .map((item) => ({
                ...item,
                userId: userMap[item.userId]
                    ? { _id: item.userId, email: userMap[item.userId].email }
                    : item.userId,
            }))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        res.json(enriched);
    } catch (error) {
        res.status(500).json({ message: error.message || 'Failed to load pending plantings' });
    }
};

// @desc    Verify a tree planting
// @route   PUT /api/plantings/:id/verify
// @access  Private/Admin
const verifyPlanting = async (req, res) => {
    try {
        const plantingRef = db.collection('plantings').doc(req.params.id);
        const plantingDoc = await plantingRef.get();

        if (!plantingDoc.exists) {
            return res.status(404).json({ message: 'Planting not found' });
        }

        const planting = normalizePlanting(plantingDoc.id, plantingDoc.data());

        await plantingRef.update({
            status: 'verified',
            updatedAt: new Date(),
        });

        const verifiedSnapshot = await db
            .collection('plantings')
            .where('userId', '==', planting.userId)
            .where('status', '==', 'verified')
            .get();

        const totalUserTrees = verifiedSnapshot.docs.reduce((acc, curr) => acc + Number(curr.data().numberPlanted || 0), 0);

        const userRef = db.collection('users').doc(planting.userId);
        const userDoc = await userRef.get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            const normalizedBadges = (userData.badges || []).map((badge) => (badge === 'First 10 Trees' ? 'First Tree' : badge));
            const newBadges = new Set(normalizedBadges);
            if (totalUserTrees >= 1) newBadges.add('First Tree');
            if (totalUserTrees >= 10) newBadges.add('Seedling');
            if (totalUserTrees >= 50) newBadges.add('Community Planter');
            if (totalUserTrees >= 100) newBadges.add('Sapling');
            if (totalUserTrees >= 500) newBadges.add('Forest Maker');

            await userRef.update({
                badges: Array.from(newBadges),
                updatedAt: new Date(),
            });
        }

        const updatedDoc = await plantingRef.get();
        return res.json(normalizePlanting(updatedDoc.id, updatedDoc.data()));
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to verify planting' });
    }
};

// @desc    Delete a planting (only if pending)
// @route   DELETE /api/plantings/:id
// @access  Private
const deletePlanting = async (req, res) => {
    try {
        const ref = db.collection('plantings').doc(req.params.id);
        const doc = await ref.get();

        if (!doc.exists) {
            return res.status(404).json({ message: 'Planting not found' });
        }

        const planting = normalizePlanting(doc.id, doc.data());

        if (String(planting.userId) !== String(req.user._id) && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'Not authorized' });
        }

        if (planting.status === 'verified' && req.user.role !== 'admin') {
            return res.status(400).json({ message: 'Cannot delete verified planting' });
        }

        await ref.delete();
        return res.json({ message: 'Planting removed' });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to delete planting' });
    }
};

// @desc    Update a planting (only if pending)
// @route   PUT /api/plantings/:id
// @access  Private
const updatePlanting = async (req, res) => {
    try {
        const ref = db.collection('plantings').doc(req.params.id);
        const doc = await ref.get();

        if (!doc.exists) {
            return res.status(404).json({ message: 'Planting not found' });
        }

        const planting = normalizePlanting(doc.id, doc.data());

        if (String(planting.userId) !== String(req.user._id)) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        if (planting.status === 'verified') {
            return res.status(400).json({ message: 'Cannot update verified planting' });
        }

        const updates = {
            updatedAt: new Date(),
        };

        if (req.body.numberPlanted !== undefined) updates.numberPlanted = Number(req.body.numberPlanted);
        if (req.body.species !== undefined) updates.species = req.body.species;
        if (req.body.imageUrl !== undefined) updates.imageUrl = req.body.imageUrl;
        if (req.body.notes !== undefined) updates.notes = req.body.notes;
        if (req.body.landSize !== undefined) updates.landSize = req.body.landSize;

        if (req.body.latitude !== undefined && req.body.longitude !== undefined) {
            updates.location = {
                type: 'Point',
                coordinates: [Number(req.body.longitude), Number(req.body.latitude)],
            };
        }

        await ref.update(updates);
        const updatedDoc = await ref.get();
        return res.json(normalizePlanting(updatedDoc.id, updatedDoc.data()));
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to update planting' });
    }
};

module.exports = {
    createPlanting,
    getPlantings,
    getMyPlantings,
    getPendingPlantings,
    verifyPlanting,
    updatePlanting,
    deletePlanting,
};
