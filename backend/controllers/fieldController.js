const { db } = require('../config/firebase');
const { STAGES, FIELD_STATUSES, computeFieldStatus } = require('../services/fieldStatus');

const toDate = (value) => {
    if (!value) return null;
    if (typeof value?.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const normalizeField = (id, data) => {
    const statusInfo = computeFieldStatus(data);
    return {
        _id: id,
        ...data,
        plantingDate: toDate(data.plantingDate),
        expectedHarvestDate: toDate(data.expectedHarvestDate),
        lastUpdateAt: toDate(data.lastUpdateAt),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
        computedStatus: statusInfo.status,
        riskFlags: statusInfo.reasons,
    };
};

const getUsersMap = async (userIds = []) => {
    const uniqueIds = [...new Set(userIds.filter(Boolean))];
    const pairs = await Promise.all(
        uniqueIds.map(async (id) => {
            const doc = await db.collection('users').doc(id).get();
            if (!doc.exists) return [id, null];
            const data = doc.data();
            return [id, { _id: doc.id, email: data.email, role: data.role }];
        })
    );
    return Object.fromEntries(pairs);
};

const withAgentInfo = (field, usersMap) => ({
    ...field,
    assignedAgent: field.assignedAgentId ? usersMap[field.assignedAgentId] || null : null,
});

const createField = async (req, res) => {
    try {
        const {
            name,
            cropType,
            plantingDate,
            currentStage,
            assignedAgentId,
            expectedHarvestDate,
            latitude,
            longitude,
            imageUrl,
            notes,
            landSize,
        } = req.body;

        if (!name || !cropType || !plantingDate) {
            return res.status(400).json({ message: 'Name, crop type, and planting date are required' });
        }

        const lat = Number(latitude);
        const lng = Number(longitude);

        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
            return res.status(400).json({ message: 'Valid latitude and longitude are required' });
        }

        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            return res.status(400).json({ message: 'Latitude/longitude out of range' });
        }

        const normalizedStage = STAGES.includes(currentStage) ? currentStage : 'Planted';
        const now = new Date();

        const payload = {
            name: String(name).trim(),
            cropType: String(cropType).trim(),
            plantingDate: new Date(plantingDate),
            currentStage: normalizedStage,
            location: {
                type: 'Point',
                coordinates: [lng, lat],
            },
            imageUrl: typeof imageUrl === 'string' ? imageUrl.trim() : '',
            notes: typeof notes === 'string' ? notes.trim() : '',
            landSize: Number.isFinite(Number(landSize)) ? Number(landSize) : null,
            assignedAgentId: assignedAgentId || null,
            expectedHarvestDate: expectedHarvestDate ? new Date(expectedHarvestDate) : null,
            createdBy: req.user._id,
            lastUpdateAt: null,
            createdAt: now,
            updatedAt: now,
        };

        const ref = await db.collection('fields').add(payload);
        const created = await ref.get();
        const field = normalizeField(created.id, created.data());

        if (!field.assignedAgentId) {
            return res.status(201).json(field);
        }

        const usersMap = await getUsersMap([field.assignedAgentId]);
        return res.status(201).json(withAgentInfo(field, usersMap));
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to create field' });
    }
};

const getFields = async (req, res) => {
    try {
        const { stage, status, agentId } = req.query;
        const snapshot = await db.collection('fields').get();

        let fields = snapshot.docs.map((doc) => normalizeField(doc.id, doc.data()));

        if (req.user.role !== 'admin') {
            fields = fields.filter((field) => field.assignedAgentId === req.user._id);
        }

        if (stage && STAGES.includes(stage)) {
            fields = fields.filter((field) => field.currentStage === stage);
        }

        if (status && FIELD_STATUSES.includes(status)) {
            fields = fields.filter((field) => field.computedStatus === status);
        }

        if (agentId) {
            fields = fields.filter((field) => field.assignedAgentId === agentId);
        }

        fields.sort((a, b) => {
            const aTs = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
            const bTs = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
            return bTs - aTs;
        });

        const usersMap = await getUsersMap(fields.map((field) => field.assignedAgentId));
        return res.json(fields.map((field) => withAgentInfo(field, usersMap)));
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to load fields' });
    }
};

const getMyFields = async (req, res) => {
    req.query.agentId = req.user._id;
    return getFields(req, res);
};

const getGlobalFields = async (req, res) => {
    try {
        const snapshot = await db.collection('fields').get();
        const fields = snapshot.docs.map((doc) => {
            const data = doc.data();
            const normalized = normalizeField(doc.id, data);
            
            // If it's not the owner or an admin, return restricted data
            if (req.user.role !== 'admin' && data.assignedAgentId !== req.user._id) {
                return {
                    _id: doc.id,
                    name: "Field Location", // Anonymize name
                    cropType: data.cropType,
                    currentStage: data.currentStage,
                    location: data.location,
                    computedStatus: normalized.computedStatus,
                    isGlobal: true, // Mark as global for frontend styling
                };
            }
            return normalized;
        });

        return res.json(fields);
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to load global fields' });
    }
};

const assignField = async (req, res) => {
    try {
        const { assignedAgentId } = req.body;

        if (!assignedAgentId) {
            return res.status(400).json({ message: 'assignedAgentId is required' });
        }

        const agentDoc = await db.collection('users').doc(assignedAgentId).get();
        if (!agentDoc.exists) {
            return res.status(404).json({ message: 'Agent not found' });
        }

        const agent = agentDoc.data();
        if (!['field_agent', 'user'].includes(agent.role)) {
            return res.status(400).json({ message: 'Selected user is not a field agent' });
        }

        const fieldRef = db.collection('fields').doc(req.params.id);
        const fieldDoc = await fieldRef.get();
        if (!fieldDoc.exists) {
            return res.status(404).json({ message: 'Field not found' });
        }

        await fieldRef.update({
            assignedAgentId,
            updatedAt: new Date(),
        });

        const updated = await fieldRef.get();
        const field = normalizeField(updated.id, updated.data());
        const usersMap = await getUsersMap([assignedAgentId]);
        return res.json(withAgentInfo(field, usersMap));
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to assign field' });
    }
};

const ensureCanAccessField = (field, user) => {
    if (user.role === 'admin') return true;
    return field.assignedAgentId === user._id;
};

const addFieldUpdate = async (req, res) => {
    try {
        const { stage, notes, imageUrl } = req.body;
        const fieldRef = db.collection('fields').doc(req.params.id);
        const fieldDoc = await fieldRef.get();

        if (!fieldDoc.exists) {
            return res.status(404).json({ message: 'Field not found' });
        }

        const field = normalizeField(fieldDoc.id, fieldDoc.data());
        if (!ensureCanAccessField(field, req.user)) {
            return res.status(403).json({ message: 'Not authorized for this field' });
        }

        const nextStage = stage && STAGES.includes(stage) ? stage : field.currentStage;
        const now = new Date();

        const updatePayload = {
            fieldId: field._id,
            agentId: req.user._id,
            stage: nextStage,
            notes: typeof notes === 'string' ? notes.trim() : '',
            imageUrl: typeof imageUrl === 'string' ? imageUrl.trim() : '',
            createdAt: now,
            updatedAt: now,
        };

        await db.collection('fieldUpdates').add(updatePayload);
        await fieldRef.update({
            currentStage: nextStage,
            lastUpdateAt: now,
            updatedAt: now,
        });

        const updatedFieldDoc = await fieldRef.get();
        const updatedField = normalizeField(updatedFieldDoc.id, updatedFieldDoc.data());
        const usersMap = await getUsersMap([updatedField.assignedAgentId]);

        return res.status(201).json(withAgentInfo(updatedField, usersMap));
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to add field update' });
    }
};

const updateFieldStage = async (req, res) => {
    req.body = {
        stage: req.body.stage,
        notes: req.body.notes || '',
        imageUrl: req.body.imageUrl || '',
    };
    return addFieldUpdate(req, res);
};

const getFieldUpdates = async (req, res) => {
    try {
        const fieldRef = db.collection('fields').doc(req.params.id);
        const fieldDoc = await fieldRef.get();
        if (!fieldDoc.exists) {
            return res.status(404).json({ message: 'Field not found' });
        }

        const field = normalizeField(fieldDoc.id, fieldDoc.data());
        if (!ensureCanAccessField(field, req.user)) {
            return res.status(403).json({ message: 'Not authorized for this field' });
        }

        const snapshot = await db.collection('fieldUpdates').where('fieldId', '==', field._id).get();
        const updates = snapshot.docs
            .map((doc) => ({
                _id: doc.id,
                ...doc.data(),
                createdAt: toDate(doc.data().createdAt),
                updatedAt: toDate(doc.data().updatedAt),
            }))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        const usersMap = await getUsersMap(updates.map((item) => item.agentId));
        const enriched = updates.map((item) => ({
            ...item,
            agent: usersMap[item.agentId] || null,
        }));

        return res.json(enriched);
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to load field updates' });
    }
};

module.exports = {
    createField,
    getFields,
    getMyFields,
    getGlobalFields,
    assignField,
    updateFieldStage,
    addFieldUpdate,
    getFieldUpdates,
};
