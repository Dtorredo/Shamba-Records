const mongoose = require('mongoose');

const plantingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point',
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            required: true,
        },
    },
    numberPlanted: {
        type: Number,
        required: true,
    },
    species: {
        type: String,
    },
    status: {
        type: String,
        enum: ['pending', 'verified'],
        default: 'pending',
    },
    imageUrl: {
        type: String, // (Optional: A photo for verification)
    },
    landSize: {
        type: Number, // (Optional: Land area in acres)
    },
    notes: {
        type: String,
    },
}, {
    timestamps: true,
});

// Index for geospatial queries
plantingSchema.index({ location: '2dsphere' });

const Planting = mongoose.model('Planting', plantingSchema);
module.exports = Planting;
