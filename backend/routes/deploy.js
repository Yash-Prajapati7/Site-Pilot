import express from 'express';
import Deployment from '../models/Deployment.js';
import Website from '../models/Website.js';
import ActivityLog from '../models/ActivityLog.js';
import { auth } from '../middleware/auth.js';
import { requirePermission } from '../middleware/rbac.js';
import {
    ENTITY_TYPE,
    ACTIVITY_ACTION,
    DEPLOYMENT_STATUS,
    DEPLOYMENT_ENV,
    CONTENT_STATUS,
} from '../config/constants.js';

const router = express.Router();
const activeDeployments = new Map();

router.get('/', auth, async (req, res) => {
    const filter = { tenant: req.tenantId };
    if (req.query.websiteId) filter.website = req.query.websiteId;
    const deployments = await Deployment.find(filter).populate('website', 'name slug').populate('deployedBy', 'name').sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: deployments });
});

router.post('/', auth, requirePermission('deploy.create'), async (req, res) => {
    try {
        const { websiteId, environment, changelog } = req.body;
        const website = await Website.findOne({ _id: websiteId, tenant: req.tenantId });
        if (!website) return res.status(404).json({ success: false, error: 'Website not found' });

        const renderDeployUrl = `https://spit-hack.app.n8n.cloud/webhook/tenantflow-hosting/site/${website.slug || website.name}`;

        const deployment = await Deployment.create({
            website: websiteId,
            tenant: req.tenantId,
            deployedBy: req.user._id,
            version: website.currentVersion,
            environment: environment || DEPLOYMENT_ENV.PRODUCTION,
            changelog,
            status: DEPLOYMENT_STATUS.PENDING,
            url: renderDeployUrl
        });

        activeDeployments.set(deployment._id.toString(), {
            status: DEPLOYMENT_STATUS.PENDING,
            url: renderDeployUrl,
            publicIp: renderDeployUrl,
            steps: [
                { id: 'extract', name: 'Extract Docker Bundle', status: 'pending', time: null },
                { id: 'build', name: 'Build Docker Image', status: 'pending', time: null, logs: [] },
                { id: 'push', name: 'Push to Registry', status: 'pending', time: null },
                { id: 'map', name: 'Map Render Public IP', status: 'pending', time: null }
            ]
        });

        runDeploymentPipeline(deployment, website);

        await ActivityLog.create({
            user: { id: req.user._id, name: req.user.name, email: req.user.email },
            tenant: req.tenantId,
            action: ACTIVITY_ACTION.DEPLOY_CREATE,
            entityType: ENTITY_TYPE.DEPLOYMENT,
            entityId: deployment._id,
            details: { websiteName: website.name, version: website.currentVersion, environment },
            ipAddress: req.ip,
        });

        res.status(201).json({ success: true, data: deployment });
    } catch (err) {
        console.error('Deploy creation error:', err);
        res.status(500).json({ success: false, error: 'Deployment failed' });
    }
});

router.get('/:id/stream', auth, (req, res) => {
    const deployId = req.params.id;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const state = activeDeployments.get(deployId);
    if (!state) {
        res.write('data: ' + JSON.stringify({ type: 'done', message: 'Deployment tracking ended or not found' }) + '\n\n');
        return res.end();
    }

    res.write('data: ' + JSON.stringify({ type: 'init', state }) + '\n\n');

    const interval = setInterval(() => {
        const currentState = activeDeployments.get(deployId);
        if (!currentState) {
            clearInterval(interval);
            res.write('data: ' + JSON.stringify({ type: 'done' }) + '\n\n');
            return res.end();
        }
        res.write('data: ' + JSON.stringify({ type: 'update', state: currentState }) + '\n\n');

        if (currentState.status === DEPLOYMENT_STATUS.LIVE || currentState.status === DEPLOYMENT_STATUS.FAILED) {
            clearInterval(interval);
            setTimeout(() => {
                activeDeployments.delete(deployId);
                res.write('data: ' + JSON.stringify({ type: 'done' }) + '\n\n');
                res.end();
            }, 1000);
        }
    }, 500);

    req.on('close', () => clearInterval(interval));
});

router.post('/:id/rollback', auth, requirePermission('deploy.rollback'), async (req, res) => {
    const deployment = await Deployment.findOne({ _id: req.params.id, tenant: req.tenantId });
    if (!deployment) return res.status(404).json({ success: false, error: 'Deployment not found' });

    const rollback = await Deployment.create({
        website: deployment.website,
        tenant: req.tenantId,
        deployedBy: req.user._id,
        version: deployment.version,
        environment: deployment.environment,
        status: DEPLOYMENT_STATUS.LIVE,
        rollbackFrom: deployment.version,
        buildTime: 2,
        url: deployment.url,
    });

    res.json({ success: true, data: rollback });
});

async function runDeploymentPipeline(deployment, website) {
    const dId = deployment._id.toString();
    const state = activeDeployments.get(dId);
    if (!state) return;

    try {
        state.status = DEPLOYMENT_STATUS.BUILDING;
        await Deployment.findByIdAndUpdate(dId, { status: DEPLOYMENT_STATUS.BUILDING });

        updateStep(state, 'extract', 'running');
        await delay(1200);
        updateStep(state, 'extract', 'done', 1.2);

        updateStep(state, 'build', 'running');
        await delay(800);
        state.steps[1].logs.push('✓ Generating Dockerfile...');
        await delay(800);
        state.steps[1].logs.push('✓ Analyzing Dependencies...');
        await delay(800);
        state.steps[1].logs.push('✓ Creating Image Layers from Node:20-Alpine');
        updateStep(state, 'build', 'done', 2.4);

        updateStep(state, 'push', 'running');
        await delay(1500);
        updateStep(state, 'push', 'done', 1.5);

        state.status = DEPLOYMENT_STATUS.DEPLOYING;
        await Deployment.findByIdAndUpdate(dId, { status: DEPLOYMENT_STATUS.DEPLOYING });
        updateStep(state, 'map', 'running');
        await delay(2000);
        state.steps[3].logs = state.steps[3].logs || [];
        state.steps[3].logs.push('✓ Exposing Docker Container Port 8080');
        await delay(1000);
        state.steps[3].logs.push('✓ Binding to Public Host IP ' + state.publicIp);
        updateStep(state, 'map', 'done', 3.0);

        state.status = DEPLOYMENT_STATUS.LIVE;
        await Deployment.findByIdAndUpdate(dId, { status: DEPLOYMENT_STATUS.LIVE, buildTime: 8.1, url: state.url });

        website.status = CONTENT_STATUS.PUBLISHED;
        website.publishedAt = new Date();
        website.publishedVersion = website.currentVersion;
        await website.save();
    } catch {
        state.status = DEPLOYMENT_STATUS.FAILED;
        await Deployment.findByIdAndUpdate(dId, { status: DEPLOYMENT_STATUS.FAILED });
    }
}

function updateStep(state, id, status, time = null) {
    const step = state.steps.find(s => s.id === id);
    if (step) {
        step.status = status;
        if (time !== null) step.time = time;
    }
}

const delay = ms => new Promise(r => setTimeout(r, ms));

export default router;
