import React, { useState, useEffect, useMemo } from 'react';

// WICHTIG: Hier muss ein ECHTER WEB-LINK (URL) rein. KEIN Passwort!
// Beispiel: 'https://deine-website.de/get_jobs.php' ODER 'http://localhost/get_jobs.php' (wenn du XAMPP/MAMP nutzt)
const JOBS_API_URL = 'https://webdesign-koch.de/get_jobs.php';

export default function JobDashboard() {
    const [jobs, setJobs] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'createdAt', direction: 'desc' });
    const [toastMessage, setToastMessage] = useState('');

    // Lokaler Zustand für Favoriten und Tags (jetzt mit echtem LocalStorage-Save für Persistenz)
    const [favorites, setFavorites] = useState(() => {
        const saved = localStorage.getItem('jobFavorites');
        return saved ? new Set(JSON.parse(saved)) : new Set();
    });

    const [jobTags, setJobTags] = useState(() => {
        const saved = localStorage.getItem('jobTags');
        return saved ? JSON.parse(saved) : {};
    });

    useEffect(() => {
        localStorage.setItem('jobFavorites', JSON.stringify(Array.from(favorites)));
    }, [favorites]);

    useEffect(() => {
        localStorage.setItem('jobTags', JSON.stringify(jobTags));
    }, [jobTags]);

    const handleCopyLink = async (link) => {
        if (!link) return;
        try {
            await navigator.clipboard.writeText(link);
            showToast('Link kopiert!');
        } catch (err) {
            console.error('Fehler beim Kopieren:', err);
            showToast('Fehler beim Kopieren');
        }
    };

    const handleShare = async (job) => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: job.title,
                    text: `Interessante Jobanzeige: ${job.title}`,
                    url: job.link || ''
                });
            } catch (err) {
                console.log('Teilen abgebrochen oder fehlerhaft');
            }
        } else {
            // Fallback: Mailto-Link
            const subject = encodeURIComponent(`Interessante Jobanzeige: ${job.title}`);
            const body = encodeURIComponent(`Schau dir diesen Job an:\n${job.link}`);
            window.location.href = `mailto:?subject=${subject}&body=${body}`;
        }
    };

    const handleDelete = (id) => {
        if (window.confirm("Bist du sicher, dass du dieses Inserat ausblenden möchtest?")) {
            setJobs(prevJobs => prevJobs.filter(job => job.id !== id));
            showToast('Inserat gelöscht');
        }
    };

    const showToast = (msg) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(''), 3000);
    };

    const fetchJobs = async () => {
        setIsLoading(true);
        try {
            // Echter Fetch-Aufruf an das PHP-Backend
            const response = await fetch(JOBS_API_URL, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();

            // Sicherheitshalber prüfen, ob data ein Array ist
            if (Array.isArray(data)) {
                // Map die von PHP / SQL kommenden Felder (id, title, link, createdAt) 
                // auf die von React erwarteten Props
                const mappedJobs = data.map(job => ({
                    id: job.id,
                    title: job.title,
                    link: job.link,
                    createdAt: job.createdAt,
                    updatedAt: job.createdAt
                }));
                setJobs(mappedJobs);
            } else {
                console.error('Erhaltene Daten sind kein Array:', data);
                setJobs([]);
            }
        } catch (error) {
            console.error('Fehler beim Laden der Jobs:', error);
            // Keine Dummy-Daten mehr anzeigen, wenn ein Fehler auftritt
            setJobs([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchJobs();
    }, []);

    const toggleFavorite = (id) => {
        const newFavs = new Set(favorites);
        if (newFavs.has(id)) newFavs.delete(id);
        else newFavs.add(id);
        setFavorites(newFavs);
    };

    const addTag = (id) => {
        const tag = prompt('Neuer Tag:');
        if (!tag) return;
        setJobTags(prev => ({
            ...prev,
            [id]: [...(prev[id] || []), tag]
        }));
    };

    const removeTag = (id, tagToRemove) => {
        setJobTags(prev => ({
            ...prev,
            [id]: prev[id].filter(t => t !== tagToRemove)
        }));
    };

    const requestSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
        setSortConfig({ key, direction });
    };

    const filteredAndSortedJobs = useMemo(() => {
        let sortedJobs = [...jobs];

        // Filter
        if (searchTerm) {
            const lowerSearch = searchTerm.toLowerCase();
            sortedJobs = sortedJobs.filter(job =>
                job.title?.toLowerCase().includes(lowerSearch) ||
                job.id.toString().includes(lowerSearch) ||
                (jobTags[job.id] && jobTags[job.id].some(t => t.toLowerCase().includes(lowerSearch)))
            );
        }

        // Sort
        sortedJobs.sort((a, b) => {
            if (sortConfig.key === 'favorite') {
                const aFav = favorites.has(a.id);
                const bFav = favorites.has(b.id);
                if (aFav === bFav) return 0;
                return sortConfig.direction === 'asc' ? (aFav ? -1 : 1) : (aFav ? 1 : -1);
            }

            const aVal = a[sortConfig.key];
            const bVal = b[sortConfig.key];

            if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });

        return sortedJobs;
    }, [jobs, sortConfig, searchTerm, favorites, jobTags]);

    const formatDate = (dateString) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('de-DE', {
            day: '2-digit', month: '2-digit', year: 'numeric'
        });
    };

    return (
        <div className="min-h-screen flex flex-col bg-[#F5F5F7] text-[#1D1D1F] font-sans antialiased">
            {/* Professional Admin Top App Bar */}
            <header className="fixed top-0 w-full bg-white border-b border-gray-200 z-50">
                <div className="w-full px-6 h-14 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-sm">
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <h1 className="text-lg font-bold tracking-tight text-gray-900">Job Board Admin</h1>
                    </div>
                </div>
            </header>

            <main className="w-full px-6 py-20 flex-1">
                <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-1">Stellenübersicht</h2>
                        <p className="text-sm text-gray-500 font-medium">Verwaltung der aktuellen Inserate und Ausschreibungen.</p>
                    </div>

                    <div className="flex items-center gap-4">
                        {/* Google style search bar */}
                        <div className="relative group">
                            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                <svg className="h-4 w-4 text-gray-400 group-focus-within:text-blue-600 transition-colors" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Suchen..."
                                className="block w-full md:w-64 rounded-md border border-gray-300 py-2 pl-9 pr-3 text-gray-900 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent bg-white transition-all text-sm"
                            />
                        </div>

                        <button
                            onClick={fetchJobs}
                            className="hidden md:flex items-center justify-center p-2 rounded-md bg-white border border-gray-300 text-gray-600 shadow-sm hover:text-gray-900 hover:bg-gray-50 transition-all active:scale-95"
                            title="Aktualisieren"
                        >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Structured Admin Table Card */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-gray-200 bg-gray-50">
                                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-[5%] cursor-pointer select-none hover:text-gray-800 transition-colors" onClick={() => requestSort('favorite')}>
                                        {/* Favoriten Icon entfernt nach User Wunsch */}
                                        <div className="flex items-center gap-1 w-4 h-4"></div>
                                    </th>
                                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-[25%] cursor-pointer select-none hover:text-gray-800 transition-colors" onClick={() => requestSort('title')}>
                                        Titel {sortConfig.key === 'title' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                    </th>
                                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-[20%] text-center">Tags</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-[15%]">Link</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-[15%] cursor-pointer select-none hover:text-gray-800 transition-colors" onClick={() => requestSort('createdAt')}>
                                        Erstellt {sortConfig.key === 'createdAt' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                                    </th>
                                    <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider w-[10%] text-right">Aktionen</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100/60">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-20 text-center">
                                            <div className="flex flex-col items-center justify-center">
                                                <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mb-4"></div>
                                                <p className="text-sm font-medium text-gray-500">Daten werden synchronisiert...</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredAndSortedJobs.length === 0 ? (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-20 text-center text-sm font-medium text-gray-500">
                                            Keine Inserate passend zur Suche gefunden.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredAndSortedJobs.map(job => {
                                        const isFavorite = favorites.has(job.id);
                                        const tags = jobTags[job.id] || [];
                                        return (
                                            <tr key={job.id} className="hover:bg-blue-50/50 transition-colors group">
                                                <td className="px-6 py-3 align-top">
                                                    <button
                                                        onClick={() => toggleFavorite(job.id)}
                                                        className={`p-1 rounded-md transition-all hover:bg-gray-200 ${isFavorite ? 'text-yellow-500' : 'text-gray-300 hover:text-yellow-500'}`}
                                                    >
                                                        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                        </svg>
                                                    </button>
                                                </td>
                                                <td className="px-6 py-3 align-top">
                                                    {/* whitespace-pre-line sorgt dafür, dass echte Zeilenumbrüche im Titel auch die Zeile vergrößern */}
                                                    <p className="text-sm font-semibold text-gray-900 group-hover:text-blue-700 transition-colors whitespace-pre-line leading-relaxed">{job.title}</p>
                                                </td>
                                                <td className="px-6 py-3 text-center align-top">
                                                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                                                        {tags.map((tag, idx) => (
                                                            <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20 cursor-pointer hover:bg-blue-100 transition-colors" onClick={() => removeTag(job.id, tag)}>
                                                                {tag} <span className="ml-1 opacity-50 hover:opacity-100">&times;</span>
                                                            </span>
                                                        ))}
                                                        <button onClick={() => addTag(job.id)} className="inline-flex items-center justify-center w-5 h-5 rounded-full text-gray-400 hover:bg-gray-200 hover:text-gray-700 transition-colors mt-0.5">
                                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                                                        </button>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-3 align-top">
                                                    {job.link ? (
                                                        <a href={job.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-blue-600 hover:text-blue-700 hover:underline">
                                                            Link öffnen
                                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                                                        </a>
                                                    ) : (
                                                        <span className="text-[13px] text-gray-400 inline-block">Kein Link</span>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-3 text-sm text-gray-600 align-top">
                                                    <span>{formatDate(job.createdAt)}</span>
                                                </td>
                                                <td className="whitespace-nowrap px-6 py-3 text-right align-top">
                                                    <div className="flex justify-end gap-1 opacity-100">
                                                        <button
                                                            title="Link kopieren"
                                                            onClick={() => handleCopyLink(job.link)}
                                                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                                                        </button>
                                                        <button
                                                            title="Teilen"
                                                            onClick={() => handleShare(job)}
                                                            className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-xl transition-colors"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            title="Ausblenden"
                                                            onClick={() => handleDelete(job.id)}
                                                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            {/* Toast Notification */}
            <div
                className={`fixed bottom-8 left-1/2 transform -translate-x-1/2 px-6 py-3 rounded-full bg-gray-900 text-white text-sm font-medium shadow-2xl transition-all duration-300 z-50 flex items-center gap-2 ${toastMessage ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0 pointer-events-none'}`}
            >
                <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {toastMessage}
            </div>
        </div>
    );
}