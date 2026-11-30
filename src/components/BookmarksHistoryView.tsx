import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Clock,
  Edit2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BookmarkItem, HistoryEntry } from '../types/browser';
import { formatHostLabel, formatTimestampTime, isValidHttpUrl } from '../utils/url';
import { triggerHaptic } from '../utils/haptics';
import { SiteFavicon } from './SiteFavicon';

interface BookmarksHistoryViewProps {
  initialTab?: 'bookmarks' | 'history';
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  onOpenUrl: (url: string) => void;
  onAddBookmark: (title: string, url: string, folder: string) => void;
  onUpdateBookmark: (id: string, title: string, folder: string) => void;
  onDeleteBookmark: (id: string) => void;
  onDeleteHistoryEntry: (id: string) => void;
  onClearAllHistory: () => void;
}

const BOOKMARK_FOLDERS = ['General', 'Reading', 'Tools', 'Work'];

export const BookmarksHistoryView: React.FC<BookmarksHistoryViewProps> = ({
  initialTab = 'bookmarks',
  bookmarks,
  history,
  onOpenUrl,
  onAddBookmark,
  onUpdateBookmark,
  onDeleteBookmark,
  onDeleteHistoryEntry,
  onClearAllHistory,
}) => {
  const [section, setSection] = useState<'bookmarks' | 'history'>(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('All');

  // Add Bookmark state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newFolder, setNewFolder] = useState('General');
  const [formError, setFormError] = useState('');

  // Edit Bookmark state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editFolder, setEditFolder] = useState('General');

  // Confirm Clear History state
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  React.useEffect(() => {
    setSection(initialTab);
  }, [initialTab]);

  const filteredBookmarks = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return bookmarks.filter((bm) => {
      const matchesFolder = folderFilter === 'All' || bm.folder === folderFilter;
      const matchesQuery =
        !q || bm.title.toLowerCase().includes(q) || bm.url.toLowerCase().includes(q);
      return matchesFolder && matchesQuery;
    });
  }, [bookmarks, folderFilter, searchTerm]);

  const filteredHistory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return history;
    return history.filter(
      (entry) => entry.title.toLowerCase().includes(q) || entry.url.toLowerCase().includes(q)
    );
  }, [history, searchTerm]);

  const handleAddBookmarkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const { valid, normalized } = isValidHttpUrl(newUrl);
    if (!title) {
      setFormError('Enter a bookmark title.');
      return;
    }
    if (!valid) {
      setFormError('Enter a valid website address (e.g., example.com).');
      return;
    }
    triggerHaptic('light');
    onAddBookmark(title, normalized, newFolder);
    setNewTitle('');
    setNewUrl('');
    setNewFolder('General');
    setFormError('');
    setShowAddForm(false);
  };

  const startEdit = (bm: BookmarkItem) => {
    setEditingId(bm.id);
    setEditTitle(bm.title);
    setEditFolder(bm.folder);
  };

  const saveEdit = (id: string) => {
    if (!editTitle.trim()) return;
    triggerHaptic('light');
    onUpdateBookmark(id, editTitle.trim(), editFolder);
    setEditingId(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 pt-safe">
      <header className="py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#F5F5F5]">
            Library
          </h1>
          <p className="text-xs text-[#858991] mt-0.5">
            {bookmarks.length} bookmarks · {history.length} history entries
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex items-center p-1 rounded-xl border border-white/[0.08] bg-[#101216] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSection('bookmarks')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              section === 'bookmarks'
                ? 'bg-[#D6A85C] text-[#08090B] font-semibold'
                : 'text-[#858991] hover:text-[#F5F5F5]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Bookmarks</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('history')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              section === 'history'
                ? 'bg-[#D6A85C] text-[#08090B] font-semibold'
                : 'text-[#858991] hover:text-[#F5F5F5]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>History</span>
          </button>
        </div>
      </header>

      {/* Search & Contextual Toolbar */}
      <div className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1 flex items-center">
          <Search className="w-4 h-4 text-[#858991] absolute left-3.5 pointer-events-none" />
          <label htmlFor="library-search" className="sr-only">
            Search {section}
          </label>
          <input
            id="library-search"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={section === 'bookmarks' ? 'Search bookmarks...' : 'Search history...'}
            className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#101216] pl-10 pr-10 text-sm text-[#F5F5F5] placeholder:text-[#858991] focus:outline-none focus:border-[#D6A85C]"
          />
          {searchTerm && (
            <button
              type="button"
              aria-label="Clear library search"
              onClick={() => setSearchTerm('')}
              className="absolute right-2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#858991] hover:text-[#F5F5F5]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {section === 'bookmarks' ? (
          <button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setFormError('');
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs sm:text-sm font-semibold hover:bg-[#F0D5A0] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bookmark</span>
          </button>
        ) : (
          history.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClearAll ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      onClearAllHistory();
                      setConfirmClearAll(false);
                    }}
                    className="min-h-[44px] px-4 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-500 whitespace-nowrap"
                  >
                    Confirm Clear All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="min-h-[44px] px-3 rounded-xl border border-white/[0.08] bg-[#101216] text-xs text-[#858991] hover:text-[#F5F5F5]"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="min-h-[44px] px-4 rounded-xl border border-white/[0.08] bg-[#101216] text-xs font-medium text-[#F5F5F5] hover:border-red-500/50 hover:text-red-300 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All History</span>
                </button>
              )}
            </div>
          )
        )}
      </div>

      {/* Bookmarks Panel */}
      {section === 'bookmarks' && (
        <div className="mt-4 space-y-4">
          {showAddForm && (
            <form
              onSubmit={handleAddBookmarkSubmit}
              className="rounded-2xl border border-white/[0.08] bg-[#101216] p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="bm-title" className="block text-xs text-[#858991] mb-1">
                    Title
                  </label>
                  <input
                    id="bm-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Bookmark name"
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] placeholder:text-[#858991] focus:outline-none focus:border-[#D6A85C]"
                  />
                </div>
                <div>
                  <label htmlFor="bm-url" className="block text-xs text-[#858991] mb-1">
                    URL
                  </label>
                  <input
                    id="bm-url"
                    type="text"
                    inputMode="url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] placeholder:text-[#858991] focus:outline-none focus:border-[#D6A85C]"
                  />
                </div>
                <div>
                  <label htmlFor="bm-folder" className="block text-xs text-[#858991] mb-1">
                    Folder
                  </label>
                  <select
                    id="bm-folder"
                    value={newFolder}
                    onChange={(e) => setNewFolder(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-white/[0.08] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C]"
                  >
                    {BOOKMARK_FOLDERS.map((f) => (
                      <option key={f} value={f} className="bg-[#101216]">
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {formError && (
                <p role="alert" className="text-xs text-amber-400">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium text-[#858991] hover:text-[#F5F5F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs font-semibold hover:bg-[#F0D5A0]"
                >
                  Save Bookmark
                </button>
              </div>
            </form>
          )}

          {/* Folder Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', ...BOOKMARK_FOLDERS].map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setFolderFilter(folder)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  folderFilter === folder
                    ? 'bg-[#15181D] border border-[#D6A85C]/60 text-[#F0D5A0]'
                    : 'border border-white/[0.08] bg-[#101216] text-[#858991] hover:text-[#F5F5F5]'
                }`}
              >
                {folder}
              </button>
            ))}
          </div>

          {filteredBookmarks.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#101216]/85 p-8 text-center flex flex-col items-center gap-2.5">
              <Bookmark className="w-6 h-6 text-[#858991]/80" aria-hidden="true" />
              <p className="text-sm text-[#858991]">
                {bookmarks.length === 0
                  ? 'No bookmarks saved yet.'
                  : 'No matching bookmarks found.'}
              </p>
              {bookmarks.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs font-semibold hover:bg-[#F0D5A0]"
                >
                  Add First Bookmark
                </button>
              )}
            </div>
          ) : (
            <ul className="rounded-2xl border border-white/[0.08] bg-[#101216]/90 divide-y divide-white/[0.06]">
              {filteredBookmarks.map((bm) => (
                <li key={bm.id} className="p-3.5 sm:p-4">
                  {editingId === bm.id ? (
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <input
                        type="text"
                        aria-label="Edit bookmark title"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="flex-1 min-h-[44px] rounded-xl border border-white/[0.12] bg-[#15181D] px-3 text-sm text-[#F5F5F5] focus:outline-none focus:border-[#D6A85C]"
                      />
                      <select
                        aria-label="Edit bookmark folder"
                        value={editFolder}
                        onChange={(e) => setEditFolder(e.target.value)}
                        className="min-h-[44px] rounded-xl border border-white/[0.12] bg-[#15181D] px-3 text-sm text-[#F5F5F5]"
                      >
                        {BOOKMARK_FOLDERS.map((f) => (
                          <option key={f} value={f} className="bg-[#101216]">
                            {f}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Save changes to ${bm.title}`}
                          onClick={() => saveEdit(bm.id)}
                          className="min-h-[44px] px-3.5 rounded-xl bg-[#D6A85C] text-[#08090B] text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          aria-label="Cancel edit"
                          onClick={() => setEditingId(null)}
                          className="min-h-[44px] px-3 rounded-xl border border-white/[0.08] text-xs text-[#858991]"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenUrl(bm.url)}
                        className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                      >
                        <SiteFavicon url={bm.url} title={bm.title} size="md" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#F5F5F5] group-hover:text-[#F0D5A0] transition-colors">
                            {bm.title}
                          </p>
                          <p className="truncate text-xs text-[#858991]">
                            {bm.folder} · {formatHostLabel(bm.url)}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Open ${bm.title}`}
                          onClick={() => onOpenUrl(bm.url)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#858991] hover:text-[#D6A85C] hover:bg-white/[0.05]"
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Edit bookmark ${bm.title}`}
                          onClick={() => startEdit(bm)}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#858991] hover:text-[#F5F5F5] hover:bg-white/[0.05]"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete bookmark ${bm.title}`}
                          onClick={() => {
                            triggerHaptic('light');
                            onDeleteBookmark(bm.id);
                          }}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#858991] hover:text-red-400 hover:bg-white/[0.05]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* History Panel */}
      {section === 'history' && (
        <div className="mt-4">
          {filteredHistory.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#101216]/85 p-8 text-center flex flex-col items-center gap-2">
              <Clock className="w-6 h-6 text-[#858991]/80" aria-hidden="true" />
              <p className="text-sm text-[#858991]">
                {history.length === 0
                  ? 'Your browsing history is empty.'
                  : 'No history entries match your search.'}
              </p>
            </div>
          ) : (
            <ul className="rounded-2xl border border-white/[0.08] bg-[#101216]/90 divide-y divide-white/[0.06]">
              {filteredHistory.map((entry) => (
                <li key={entry.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenUrl(entry.url)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                  >
                    <SiteFavicon url={entry.url} title={entry.title} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#F5F5F5] group-hover:text-[#F0D5A0] transition-colors">
                        {entry.title}
                      </p>
                      <p className="truncate text-xs text-[#858991] font-mono-tabular">
                        {formatHostLabel(entry.url)} · {formatTimestampTime(entry.visitedAt)}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-label={`Remove ${entry.title} from history`}
                    onClick={() => {
                      triggerHaptic('light');
                      onDeleteHistoryEntry(entry.id);
                    }}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#858991] hover:text-red-400 hover:bg-white/[0.05] shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
