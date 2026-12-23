const mongoose = require('mongoose');

// سجل عمليات الأدمن (مين عمل إيه وعلى مين)
const auditSchema = new mongoose.Schema({
    admin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    adminName: { type: String, default: '' },
    action: { type: String, required: true },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    targetName: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed },
    ip: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditSchema);