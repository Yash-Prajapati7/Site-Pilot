import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchCurrentUser, fetchWebsites, createWebsite, removeWebsiteById } from '../services/api';
import { Globe, FileText, Globe2, Trash2, Pencil } from 'lucide-react';
import RenameWebsiteModal from '../components/RenameWebsiteModal';
import { EMPTY_STRING } from '../constants/common.js';

function formatLimit(limit) {
    return limit === -1 ? 'Unlimited' : String(limit);
}

function usagePercent(used, total) {
    if (total === -1 || total === 0) return 0;
    return Math.min((used / total) * 100, 100);
}

export default function WebsitesPage() {
    const navigate = useNavigate();
    const [websites, setWebsites] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [newSite, setNewSite] = useState({ name: EMPTY_STRING, slug: EMPTY_STRING });
    const [renamingSite, setRenamingSite] = useState(null);
    const [creating, setCreating] = useState(false);
    const [error, setError] = useState(EMPTY_STRING);
    const canManageWebsites = ['admin', 'owner'].includes(user?.role);
    const canEditWebsite = ['admin', 'owner', 'editor'].includes(user?.role);
    const websiteLimit = user?.tenant?.limits?.websites ?? 1;
    const pageLimit = user?.tenant?.limits?.pages ?? 5;
    const aiLimit = user?.tenant?.limits?.aiGenerations ?? 10;
    const websiteUsage = user?.tenant?.usage?.websites ?? websites.length;
    const pageUsage = user?.tenant?.usage?.pages ?? 0;
    const aiUsage = user?.tenant?.usage?.aiGenerations ?? 0;
    const canCreateWebsite = canManageWebsites && (websiteLimit === -1 || websiteUsage < websiteLimit);

    useEffect(() => { loadData(); }, []);

    async function loadData() {
        const u = await fetchCurrentUser();
        const s = await fetchWebsites();
        setUser(u.user);
        setWebsites(s.websites || []);
        setLoading(false);
    }

    async function handleCreateWebsite(e) {
        e.preventDefault();
        setCreating(true); setError(EMPTY_STRING);
        const result = await createWebsite(newSite);
        if (result.ok) { setShowCreate(false); setNewSite({ name: EMPTY_STRING, slug: EMPTY_STRING }); loadData(); }
        else { setError(result.error || 'Failed to create'); }
        setCreating(false);
    }

    async function deleteSite(id) {
        if (!confirm('Delete this website? This cannot be undone.')) return;
        await removeWebsiteById(id);
        loadData();
    }

    if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 32, height: 32 }} /></div>;

    return (
        <div className="animate-slide-up">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
                <div>
                    <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8, letterSpacing: '-0.03em', textTransform: 'uppercase' }}>Websites</h1>
                    <p className="mono" style={{ color: 'var(--text-muted)', fontSize: 13, textTransform: 'uppercase' }}>Manage your websites and pages</p>
                </div>
                {canManageWebsites && (
                    <button
                        className="btn btn-primary mono"
                        style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
                        onClick={() => canCreateWebsite && setShowCreate(true)}
                        disabled={!canCreateWebsite}
                        title={!canCreateWebsite ? 'Website quota reached for current plan' : undefined}
                    >
                        + New Website
                    </button>
                )}
            </div>

            <div className="card" style={{ padding: 24, borderRadius: 'var(--radius-subtle)', marginBottom: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <h2 style={{ fontSize: 14, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Plan Usage</h2>
                    <span className="badge mono" style={{ textTransform: 'uppercase' }}>{user?.tenant?.plan || 'free'}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
                    {[
                        { label: 'Websites', used: websiteUsage, total: websiteLimit },
                        { label: 'Pages', used: pageUsage, total: pageLimit },
                        { label: 'AI Generations', used: aiUsage, total: aiLimit },
                    ].map((metric) => (
                        <div key={metric.label} style={{ border: '1px solid var(--border-color)', borderRadius: 'var(--radius-hard)', padding: 12 }}>
                            <div className="mono" style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 6 }}>{metric.label}</div>
                            <div className="mono" style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>
                                {metric.used} / {formatLimit(metric.total)}
                            </div>
                            <div style={{ height: 4, background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-hard)', overflow: 'hidden' }}>
                                <div style={{ height: '100%', width: `${usagePercent(metric.used, metric.total)}%`, background: usagePercent(metric.used, metric.total) > 90 ? 'var(--error)' : 'var(--text-high)' }} />
                            </div>
                        </div>
                    ))}
                </div>
                {!canCreateWebsite && canManageWebsites && (
                    <p className="mono" style={{ marginTop: 12, fontSize: 11, color: 'var(--error)', textTransform: 'uppercase' }}>
                        Website limit reached. Upgrade plan to create more websites.
                    </p>
                )}
            </div>

            <div className="grid grid-3" style={{ gap: 24 }}>
                {websites.map((site, i) => (
                    <div key={site.id} className="card" style={{ animation: `slideUp 0.4s ease ${i * 0.1}s both`, padding: 24, borderRadius: 'var(--radius-subtle)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 200 }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
                                <div style={{ width: 48, height: 48, background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-hard)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>{site.settings?.favicon || <Globe size={24} />}</div>
                                <span className="badge mono" style={{ textTransform: 'uppercase' }}>{site.status}</span>
                            </div>
                            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: 'var(--text-high)' }}>{site.name}</h3>
                            <p className="mono" style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>{site.domain?.subdomain}</p>
                            <div className="mono" style={{ display: 'flex', gap: 16, marginBottom: 24, fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                                <span><FileText size={14}/> {site.pageCount || 0} pages</span>
                                {site.domain?.custom && <span><Globe2 size={14}/> {site.domain.custom}</span>}
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-primary btn-sm mono" style={{ flex: 1, textTransform: 'uppercase' }} onClick={() => navigate(`/dashboard/websites/${site.id}`)}>Manage</button>
                            {canEditWebsite && (
                                <button
                                    className="btn btn-ghost btn-sm mono"
                                    style={{ textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 4 }}
                                    onClick={() => setRenamingSite(site)}
                                    title="Rename Website"
                                >
                                    <Pencil size={13} /> Rename
                                </button>
                            )}
                            {user?.role !== 'viewer' && <button className="btn btn-ghost btn-sm mono" style={{ textTransform: 'uppercase' }} onClick={() => navigate(`/dashboard/websites/${site.id}/builder`)}>Builder</button>}
                            {canManageWebsites && <button className="btn btn-ghost btn-sm mono" style={{ color: 'var(--error)', borderColor: 'var(--error)' }} onClick={() => deleteSite(site.id)} title="Delete"><Trash2 size={16} /></button>}
                        </div>
                    </div>
                ))}
            </div>

            {websites.length === 0 && (
                <div style={{ padding: 64, textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-subtle)' }}>
                    <Globe size={32} style={{ marginBottom: 16 }} />
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>No websites yet</h3>
                    <p className="mono" style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24, textTransform: 'uppercase' }}>Create your first website to start building</p>
                    {canManageWebsites && <button className="btn btn-primary mono" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }} onClick={() => canCreateWebsite && setShowCreate(true)} disabled={!canCreateWebsite}>Create Website</button>}
                </div>
            )}

            {showCreate && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={() => setShowCreate(false)}>
                    <div className="card" style={{ width: '100%', maxWidth: 400, padding: 32, borderRadius: 'var(--radius-subtle)', animation: 'slideUp 0.3s ease' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Create New Website</h3>
                            <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16 }} onClick={() => setShowCreate(false)}>✕</button>
                        </div>
                        {error && <div className="mono" style={{ background: 'var(--bg-primary)', border: '1px solid var(--error)', padding: 12, marginBottom: 24, color: 'var(--error)', fontSize: 11, textTransform: 'uppercase' }}>{error}</div>}
                        <form onSubmit={handleCreateWebsite}>
                            <div style={{ marginBottom: 24 }}>
                                <label className="mono" style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Website Name</label>
                                <input className="input" value={newSite.name} onChange={e => setNewSite({ name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })} placeholder="My Awesome Website" required style={{ width: '100%' }} />
                            </div>
                            <div style={{ marginBottom: 32 }}>
                                <label className="mono" style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>URL Slug</label>
                                <input className="input" value={newSite.slug} onChange={e => setNewSite({ ...newSite, slug: e.target.value })} placeholder="my-website" style={{ width: '100%', marginBottom: 8 }} />
                                <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>{user?.tenant?.slug}-{newSite.slug || 'slug'}.tenantflow.app</span>
                            </div>
                            <div style={{ display: 'flex', gap: 16 }}>
                                <button type="button" className="btn btn-ghost mono" style={{ flex: 1, textTransform: 'uppercase' }} onClick={() => setShowCreate(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary mono" disabled={creating} style={{ flex: 1, textTransform: 'uppercase' }}>{creating ? 'Creating...' : 'Create Website'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <RenameWebsiteModal
                isOpen={Boolean(renamingSite)}
                website={renamingSite}
                onClose={() => setRenamingSite(null)}
                onSuccess={(updatedSite) => {
                    setWebsites(prev => prev.map(w => w.id === updatedSite.id ? { ...w, ...updatedSite } : w));
                }}
            />
        </div>
    );
}
