import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { fetchCurrentUser, fetchWebsites, fetchPages, deployWebsite, removePageById, modifyWebsite } from '../services/api';
import { ArrowLeft, Globe, Paintbrush, Rocket } from 'lucide-react';
import toast from 'react-hot-toast';
import { EMPTY_STRING } from '../constants/common.js';

export default function WebsiteDetailPage() {
    const navigate = useNavigate();
    const { id } = useParams();
    const [website, setWebsite] = useState(null);
    const [pages, setPages] = useState([]);
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('pages');
    const [deploying, setDeploying] = useState(false);
    const [showAddPagePrompt, setShowAddPagePrompt] = useState(false);
    const [settingsForm, setSettingsForm] = useState({ name: EMPTY_STRING, favicon: EMPTY_STRING, language: 'en' });
    const [savingSettings, setSavingSettings] = useState(false);

    useEffect(() => { loadData(); }, [id]);

    async function loadData() {
        const u = await fetchCurrentUser();
        const w = await fetchWebsites();
        const p = await fetchPages(id);
        const currentWebsite = w.websites?.find(s => s.id === id);
        const fetchedPages = p.pages || [];

        if (currentWebsite) {
            setSettingsForm({
                name: currentWebsite.name || EMPTY_STRING,
                favicon: currentWebsite.settings?.favicon || EMPTY_STRING,
                language: currentWebsite.settings?.language || 'en',
            });
        }

        const pagesForView = fetchedPages.length > 0
            ? fetchedPages
            : (currentWebsite?.activeVersion?.htmlCode
                ? [{
                    id: `virtual-home-${id}`,
                    title: 'Home',
                    slug: 'home',
                    components: [],
                    version: currentWebsite.activeVersion?.versionNumber || 1,
                    status: currentWebsite.status || 'draft',
                    isVirtual: true,
                }]
                : []);

        setUser(u.user);
        setWebsite(currentWebsite);
        setPages(pagesForView);
        setLoading(false);
    }

    async function handleDeploy() {
        setDeploying(true);
        await deployWebsite(id);
        setTimeout(() => { setDeploying(false); loadData(); }, 800);
    }

    async function handleDeletePage(pageId) {
        if (!confirm('Delete this page?')) return;
        const result = await removePageById(pageId);
        if (!result.ok) {
            alert(result.error || 'Failed to delete page');
            return;
        }
        await loadData();
    }

    async function handleSaveSettings(e) {
        e.preventDefault();
        if (!settingsForm.name.trim()) {
            toast.error('Website name cannot be empty');
            return;
        }
        setSavingSettings(true);
        const res = await modifyWebsite(id, {
            name: settingsForm.name.trim(),
            settings: {
                ...(website.settings || {}),
                favicon: settingsForm.favicon,
                language: settingsForm.language,
            },
        });
        setSavingSettings(false);
        if (res.ok && res.website) {
            setWebsite(res.website);
            toast.success('Website settings saved');
        } else {
            toast.error(res.error || 'Failed to save settings');
        }
    }

    function openAddPagePrompt() {
        setShowAddPagePrompt(true);
    }

    function handleAddPageDesignChoice(designMode) {
        setShowAddPagePrompt(false);
        navigate(`/dashboard/websites/${id}/builder?addPage=1&design=${designMode}`);
    }

    if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" style={{ width: 32, height: 32 }} /></div>;
    if (!website) return <div className="empty-state"><h3>Website not found</h3></div>;

    return (
        <div className="animate-slide-up">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 40 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
                    <button className="btn btn-ghost mono" style={{ textTransform: 'uppercase', display:'flex', alignItems:'center', gap:4 }} onClick={() => navigate('/dashboard/websites')}><ArrowLeft size={14}/> Back</button>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 8 }}>
                            <div style={{ width: 40, height: 40, background: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-hard)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{website.settings?.favicon ? website.settings?.favicon : <Globe size={20} />}</div>
                            <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', textTransform: 'uppercase' }}>{website.name}</h1>
                            <span className="badge mono" style={{ textTransform: 'uppercase' }}>{website.status}</span>
                        </div>
                        <p className="mono" style={{ color: 'var(--text-muted)', fontSize: 13, textTransform: 'uppercase' }}>{website.domain?.subdomain}{website.domain?.custom ? ` · ${website.domain.custom}` : EMPTY_STRING}</p>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 16 }}>
                    <button className="btn btn-ghost mono" style={{ textTransform: 'uppercase' }} onClick={() => navigate(`/dashboard/websites/${id}/builder`)}><Paintbrush size={16}/> Open Builder</button>
                    <button className="btn btn-primary mono" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }} onClick={handleDeploy} disabled={deploying}>
                        {deploying ? 'Deploying...' : <> <Rocket size={16}/> Deploy</>}
                    </button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 32, borderBottom: '1px solid var(--border-color)', paddingBottom: 16 }}>
                {['pages', 'settings', 'seo'].map(t => (
                    <button key={t} className="mono" style={{ background: activeTab === t ? 'var(--text-high)' : 'transparent', color: activeTab === t ? 'var(--bg-primary)' : 'var(--text-muted)', border: '1px solid', borderColor: activeTab === t ? 'var(--text-high)' : 'transparent', padding: '8px 16px', borderRadius: 'var(--radius-hard)', cursor: 'pointer', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', transition: 'all 0.2s' }} onClick={() => setActiveTab(t)}>
                        {t}
                    </button>
                ))}
            </div>

            {activeTab === 'pages' && (
                <div className="card" style={{ padding: 32, borderRadius: 'var(--radius-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                        <h2 style={{ fontSize: 16, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Pages <span className="mono" style={{ color: 'var(--text-muted)' }}>({pages.length})</span></h2>
                        <button className="btn btn-primary btn-sm mono" style={{ textTransform: 'uppercase' }} onClick={openAddPagePrompt}>+ Add Page</button>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr>
                                    {['Page', 'Slug', 'Components', 'Version', 'Status', 'Actions'].map(h => (
                                        <th key={h} className="mono" style={{ padding: '16px 24px', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {pages.map(page => (
                                    <tr key={page.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '16px 24px', fontWeight: 700, color: 'var(--text-high)' }}>{page.title}</td>
                                        <td className="mono" style={{ padding: '16px 24px', color: 'var(--text-muted)', fontSize: 12 }}>{page.slug}</td>
                                        <td className="mono" style={{ padding: '16px 24px', color: 'var(--text-high)', fontSize: 12 }}>{page.components?.length || 0}</td>
                                        <td style={{ padding: '16px 24px' }}><span className="badge mono" style={{ textTransform: 'uppercase' }}>v{page.version}</span></td>
                                        <td style={{ padding: '16px 24px' }}><span className="badge mono" style={{ textTransform: 'uppercase' }}>{page.status}</span></td>
                                        <td style={{ padding: '16px 24px' }}>
                                            <div style={{ display: 'flex', gap: 8 }}>
                                                <button className="btn btn-ghost btn-sm mono" style={{ textTransform: 'uppercase' }} onClick={() => navigate(`/dashboard/websites/${id}/builder${page.isVirtual ? EMPTY_STRING : `?page=${page.id}`}`)}>{page.isVirtual ? 'Open Builder' : 'Edit'}</button>
                                                {!page.isVirtual && <button className="btn btn-ghost btn-sm mono" style={{ color: 'var(--error)', textTransform: 'uppercase' }} onClick={() => handleDeletePage(page.id)}>Delete</button>}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'settings' && (
                <div className="card" style={{ maxWidth: 600, padding: 32, borderRadius: 'var(--radius-subtle)' }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 24, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Website Settings</h3>
                    <form onSubmit={handleSaveSettings}>
                        <div style={{ marginBottom: 24 }}>
                            <label className="mono" style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Website Name</label>
                            <input
                                className="input"
                                value={settingsForm.name}
                                onChange={e => setSettingsForm({ ...settingsForm, name: e.target.value })}
                                required
                                disabled={savingSettings}
                                style={{ width: '100%' }}
                            />
                        </div>
                        <div style={{ marginBottom: 24 }}>
                            <label className="mono" style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Favicon</label>
                            <input
                                className="input"
                                value={settingsForm.favicon}
                                onChange={e => setSettingsForm({ ...settingsForm, favicon: e.target.value })}
                                disabled={savingSettings}
                                style={{ width: '100%' }}
                            />
                        </div>
                        <div style={{ marginBottom: 32 }}>
                            <label className="mono" style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Language</label>
                            <select
                                className="input"
                                value={settingsForm.language}
                                onChange={e => setSettingsForm({ ...settingsForm, language: e.target.value })}
                                disabled={savingSettings}
                                style={{ width: '100%' }}
                            >
                                <option value="en">English</option>
                                <option value="es">Spanish</option>
                                <option value="fr">French</option>
                            </select>
                        </div>
                        <button
                            type="submit"
                            className="btn btn-primary mono"
                            disabled={savingSettings || !settingsForm.name.trim()}
                            style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}
                        >
                            {savingSettings ? 'Saving...' : 'Save Settings'}
                        </button>
                    </form>
                </div>
            )}

            {activeTab === 'seo' && (
                <div className="card" style={{ maxWidth: 600, padding: 32, borderRadius: 'var(--radius-subtle)' }}>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 24, textTransform: 'uppercase', letterSpacing: '0.05em' }}>SEO Settings</h3>
                    <div style={{ marginBottom: 24 }}>
                        <label className="mono" style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Page Title</label>
                        <input className="input" defaultValue={website.settings?.seo?.title} style={{ width: '100%' }} />
                    </div>
                    <div style={{ marginBottom: 32 }}>
                        <label className="mono" style={{ display: 'block', fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Meta Description</label>
                        <textarea className="input" defaultValue={website.settings?.seo?.description} rows={4} style={{ width: '100%', resize: 'vertical' }} />
                    </div>
                    <button className="btn btn-primary mono" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>Save SEO</button>
                </div>
            )}

            {showAddPagePrompt && (
                <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }} onClick={() => setShowAddPagePrompt(false)}>
                    <div className="card" style={{ width: '100%', maxWidth: 520, padding: 28, borderRadius: 'var(--radius-subtle)', animation: 'slideUp 0.25s ease' }} onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                            <h3 style={{ fontSize: 18, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Add New Page</h3>
                            <button style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 16 }} onClick={() => setShowAddPagePrompt(false)}>✕</button>
                        </div>
                        <p className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 20 }}>
                            Choose how the new page should be styled
                        </p>
                        <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
                            <button className="btn btn-primary mono" style={{ width: '100%', justifyContent: 'center', textTransform: 'uppercase' }} onClick={() => handleAddPageDesignChoice('consistent')}>
                                Continue With Existing Design
                            </button>
                            <button className="btn btn-ghost mono" style={{ width: '100%', justifyContent: 'center', textTransform: 'uppercase' }} onClick={() => handleAddPageDesignChoice('different')}>
                                Start With Different Style
                            </button>
                        </div>
                        <p className="mono" style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', margin: 0 }}>
                            Consistent opens chat-based editing. Different opens the design selector.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
}
