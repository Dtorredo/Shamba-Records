const { db } = require('../config/firebase');
const { computeFieldStatus } = require('../services/fieldStatus');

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
        lastUpdateAt: toDate(data.lastUpdateAt),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
        computedStatus: statusInfo.status,
        riskFlags: statusInfo.reasons,
    };
};

const breakdownBy = (items, keyFn) => items.reduce((acc, item) => {
    const key = keyFn(item);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
}, {});

const getDashboardSummary = async (req, res) => {
    try {
        const fieldSnapshot = await db.collection('fields').get();
        let fields = fieldSnapshot.docs.map((doc) => normalizeField(doc.id, doc.data()));

        if (req.user.role !== 'admin') {
            fields = fields.filter((field) => field.assignedAgentId === req.user._id);
        }

        const statusBreakdown = breakdownBy(fields, (field) => field.computedStatus);
        const stageBreakdown = breakdownBy(fields, (field) => field.currentStage || 'Planted');

        const updatesSnapshot = await db.collection('fieldUpdates').get();
        let updates = updatesSnapshot.docs.map((doc) => ({
            _id: doc.id,
            ...doc.data(),
            createdAt: toDate(doc.data().createdAt),
            updatedAt: toDate(doc.data().updatedAt),
        }));

        if (req.user.role !== 'admin') {
            updates = updates.filter((update) => update.agentId === req.user._id);
        }

        updates.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        const baseResponse = {
            totalFields: fields.length,
            statusBreakdown,
            stageBreakdown,
            totalUpdates: updates.length,
            recentUpdates: updates.slice(0, 10),
        };

        if (req.user.role !== 'admin') {
            return res.json({
                ...baseResponse,
                assignedFields: fields,
            });
        }

        const usersSnapshot = await db.collection('users').get();
        const users = usersSnapshot.docs
            .map((doc) => ({ _id: doc.id, ...doc.data() }))
            .filter((user) => ['field_agent', 'user'].includes(user.role));

        const fieldsByAgent = users.map((agent) => ({
            agent: {
                _id: agent._id,
                email: agent.email,
                role: agent.role,
            },
            totalFields: fields.filter((field) => field.assignedAgentId === agent._id).length,
            atRiskFields: fields.filter(
                (field) => field.assignedAgentId === agent._id && field.computedStatus === 'At Risk'
            ).length,
        }));

        const atRiskFields = fields
            .filter((field) => field.computedStatus === 'At Risk')
            .slice(0, 10)
            .map((field) => ({
                _id: field._id,
                name: field.name,
                cropType: field.cropType,
                currentStage: field.currentStage,
                riskFlags: field.riskFlags,
                assignedAgentId: field.assignedAgentId || null,
                lastUpdateAt: field.lastUpdateAt,
            }));

        return res.json({
            ...baseResponse,
            fieldsByAgent,
            atRiskFields,
        });
    } catch (error) {
        return res.status(500).json({ message: error.message || 'Failed to load dashboard summary' });
    }
};

module.exports = {
    getDashboardSummary,
};
