const STAGES = ['Planted', 'Growing', 'Ready', 'Harvested'];
const FIELD_STATUSES = ['Active', 'At Risk', 'Completed'];

const STALE_DAYS_THRESHOLD = 10;

const STAGE_MAX_AGE_DAYS = {
    Planted: 21,
    Growing: 120,
    Ready: 45,
};

const toDate = (value) => {
    if (!value) return null;
    if (typeof value?.toDate === 'function') return value.toDate();
    if (value instanceof Date) return value;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const daysBetween = (older, newer) => {
    const ms = newer.getTime() - older.getTime();
    return Math.floor(ms / (1000 * 60 * 60 * 24));
};

const computeFieldStatus = (field, now = new Date()) => {
    const stage = STAGES.includes(field.currentStage) ? field.currentStage : 'Planted';

    if (stage === 'Harvested') {
        return { status: 'Completed', reasons: ['harvested'] };
    }

    const reasons = [];

    const lastUpdateAt = toDate(field.lastUpdateAt);
    if (!lastUpdateAt) {
        reasons.push('no_updates');
    } else {
        const staleDays = daysBetween(lastUpdateAt, now);
        if (staleDays > STALE_DAYS_THRESHOLD) {
            reasons.push('stale_updates');
        }
    }

    const plantingDate = toDate(field.plantingDate);
    if (plantingDate) {
        const daysSincePlanting = daysBetween(plantingDate, now);
        const stageLimit = STAGE_MAX_AGE_DAYS[stage];
        if (stageLimit && daysSincePlanting > stageLimit) {
            reasons.push('stage_delay');
        }
    }

    if (reasons.length > 0) {
        return { status: 'At Risk', reasons };
    }

    return { status: 'Active', reasons: [] };
};

module.exports = {
    STAGES,
    FIELD_STATUSES,
    computeFieldStatus,
};
